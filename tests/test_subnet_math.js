#!/usr/bin/env node
/**
 * Automated regression test suite for SubnetMath & TutorEngine (zero dependencies).
 * Usage: node tests/test_subnet_math.js
 */
const fs = require("fs");
const vm = require("vm");
const assert = require("assert");

const context = vm.createContext({ console, Math, Number, parseInt });
const subnetMathCode = fs.readFileSync(require.resolve("../js/subnetMath.js"), "utf8");
const tutorEngineCode = fs.readFileSync(require.resolve("../js/tutorEngine.js"), "utf8");
vm.runInContext(subnetMathCode + "\n" + tutorEngineCode + "\nthis.SubnetMath = SubnetMath; this.TutorEngine = TutorEngine;", context);
const { SubnetMath, TutorEngine } = context;

function refIntToIp(v) {
  return [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255].join(".");
}

function refCalc(ip, cidr) {
  const parts = ip.split(".").map(Number);
  const ipInt = (((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0);
  const maskInt = cidr === 0 ? 0 : ((~0 << (32 - cidr)) >>> 0);
  const wildInt = (~maskInt) >>> 0;
  const netInt = (ipInt & maskInt) >>> 0;
  const bcastInt = (netInt | wildInt) >>> 0;
  const total = Math.pow(2, 32 - cidr);
  let usable = Math.max(0, total - 2);
  let first = refIntToIp((netInt + 1) >>> 0);
  let last = refIntToIp((bcastInt - 1) >>> 0);
  if (cidr === 32) {
    usable = 1;
    first = refIntToIp(netInt);
    last = refIntToIp(netInt);
  } else if (cidr === 31) {
    usable = 2;
    first = refIntToIp(netInt);
    last = refIntToIp(bcastInt);
  }
  return {
    network: refIntToIp(netInt),
    broadcast: refIntToIp(bcastInt),
    mask: refIntToIp(maskInt),
    wildcard: refIntToIp(wildInt),
    firstHost: first,
    lastHost: last,
    usableHosts: usable,
    totalAddresses: total,
  };
}

let passed = 0;

// 1. Test 200 deterministic IPs across every prefix /1../32 (6,400 checks)
for (let cidr = 1; cidr <= 32; cidr++) {
  for (let i = 0; i < 200; i++) {
    const o1 = (i * 37 + cidr) % 256;
    const o2 = (i * 73 + cidr * 3) % 256;
    const o3 = (i * 19 + cidr * 7) % 256;
    const o4 = (i * 97 + cidr * 11) % 256;
    const ip = `${o1}.${o2}.${o3}.${o4}`;
    const actual = SubnetMath.calculate(ip, cidr);
    const expected = refCalc(ip, cidr);
    for (const key of Object.keys(expected)) {
      assert.strictEqual(actual[key], expected[key], `Mismatch for ${ip}/${cidr} on ${key}`);
    }
    passed++;
  }
}

// 2. Input validation edge cases
["0.0.0.0", "192.168.1.99", "255.255.255.255", "10.0.0.1"].forEach((valid) => {
  assert.strictEqual(SubnetMath.isValidIp(valid), true, `Expected valid: ${valid}`);
  passed++;
});
["01.2.3.4", "192.168.01.1", "256.0.0.1", "1.2.3", "1.2.3.4.5", "", "abc", "1.2.3.-1"].forEach((invalid) => {
  assert.strictEqual(SubnetMath.isValidIp(invalid), false, `Expected invalid: ${invalid}`);
  passed++;
});

// 3. Same-subnet consistency regardless of which host IP is entered
const pcp24 = SubnetMath.calculate("192.0.0.9", 24);
const ietf24 = SubnetMath.calculate("192.0.0.100", 24);
assert.strictEqual(pcp24.classInfo.subnetContainment, "contained");
assert.strictEqual(pcp24.classInfo.isNonAssignableBlock, true);
assert.strictEqual(ietf24.classInfo.isNonAssignableBlock, true);
passed++;

const s6to4 = SubnetMath.calculate("192.88.99.2", 24);
assert.strictEqual(s6to4.classInfo.isNonAssignableBlock, true);
passed++;

// 4. Multi-range completely reserved blocks (224.0.0.5/3 & 240.0.0.1/3)
const dPlusE = SubnetMath.calculate("224.0.0.5", 3);
assert.strictEqual(dPlusE.classInfo.isNonAssignableBlock, true);
assert.strictEqual(dPlusE.classInfo.subnetContainment, "contained-multi");
passed++;

// 5. Partial overlaps & accurate Step 5 behavior-aware warnings
const docOverlap = SubnetMath.calculate("192.0.2.1", 23);
assert.strictEqual(docOverlap.classInfo.subnetContainment, "partial-overlap");
assert.strictEqual(docOverlap.classInfo.isNonAssignableBlock, false);
assert.ok(TutorEngine.generateSteps(docOverlap)[4].body.includes("cannot be assigned to ordinary unicast hosts"));
passed++;

const privPubOverlap = SubnetMath.calculate("10.1.1.1", 7);
assert.strictEqual(privPubOverlap.classInfo.subnetContainment, "partial-overlap");
assert.ok(!TutorEngine.generateSteps(privPubOverlap)[4].body.includes("cannot be assigned to ordinary unicast hosts"));
passed++;

const wideOverlap = SubnetMath.calculate("8.8.8.8", 4);
assert.ok(wideOverlap.classInfo.scope.includes("0.0.0.0/8"));
assert.ok(wideOverlap.classInfo.scope.includes("10.0.0.0/8"));
passed++;

// 6. Link-Local RFC 3927 APIPA pool (65,024) & invalid subnetting (/24)
const llValid = SubnetMath.calculate("169.254.1.1", 16);
assert.strictEqual(llValid.classInfo.apipaPoolCount, 65024);
assert.strictEqual(llValid.classInfo.apipaRange, "169.254.1.0 — 169.254.254.255");
assert.strictEqual(llValid.classInfo.isInvalidLinkLocalSubnet, false);
passed++;

const llSubnetted = SubnetMath.calculate("169.254.1.1", 24);
assert.strictEqual(llSubnetted.classInfo.isInvalidLinkLocalSubnet, true);
assert.ok(llSubnetted.classInfo.warning.includes("RFC 3927 §2.8"));
passed++;

// 7. Special /31 loopback, /32 anycast, 0.0.0.0/32 vs 0.0.0.0/8, and /0 default route
const lo31 = SubnetMath.calculate("127.0.0.1", 31);
assert.ok(!TutorEngine.generateSteps(lo31)[3].body.includes("RFC 3021"));
passed++;

const pcp32 = SubnetMath.calculate("192.0.0.9", 32);
assert.strictEqual(pcp32.classInfo.behavior, "anycast");
assert.strictEqual(pcp32.classInfo.isNonAssignableBlock, false);
passed++;

const thisHost = SubnetMath.calculate("0.0.0.0", 32);
assert.ok(thisHost.classInfo.scope.includes("This Host on This Network"));
const thisNet = SubnetMath.calculate("0.0.0.1", 8);
assert.strictEqual(thisNet.classInfo.badgeText, "This Network (RFC 791 §3.2)");
passed++;

const defRoute = SubnetMath.calculate("0.0.0.0", 0);
assert.strictEqual(defRoute.classInfo.subnetContainment, "default-route");
assert.strictEqual(defRoute.classInfo.isNonAssignableBlock, true);
passed++;

// 8. Table window & current-row alignment
const largeClassA = SubnetMath.getPossibleNetworks(SubnetMath.calculate("10.200.123.45", 18));
assert.strictEqual(largeClassA.totalSubnets, 1024);
assert.strictEqual(largeClassA.subnets.length, 128);
assert.strictEqual(largeClassA.subnets.filter((s) => s.isCurrent).length, 1);
passed++;

console.log(`ALL ${passed} AUTOMATED TESTS PASSED!`);
