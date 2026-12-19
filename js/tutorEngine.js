/**
 * Generates a 5-step pure binary walkthrough explaining how the subnet was solved.
 */
const TutorEngine = (() => {
  function generateSteps(data) {
    const ipOctets = data.ip.split(".");
    const maskOctets = data.mask.split(".");
    const netOctets = data.network.split(".");
    const bcastOctets = data.broadcast.split(".");
    const info = data.classInfo;
    const isNonAssignable = info.isNonAssignableBlock;
    const isSpecialSpace = info.behavior !== "public" && info.behavior !== "private" && info.behavior !== "cgnat";

    if (data.cidr === 0) {
      return [
        {
          step: 1,
          title: "Identify the /0 Default Route Prefix",
          body: `A <strong>/0</strong> prefix locks <code>0</code> network bits (mask <code>0.0.0.0</code>), meaning all <code>32</code> bits are wildcards.`,
        },
        {
          step: 2,
          title: "Bitwise AND with 0.0.0.0",
          body: `Performing <code>${data.ip} AND 0.0.0.0</code> clears every bit to <code>0</code>, producing the IPv4 default route <code>0.0.0.0/0</code> (RFC 4632).`,
        },
        {
          step: 3,
          title: "Upper Mathematical Boundary",
          body: `Setting all 32 suffix bits to <code>1</code> yields <code>255.255.255.255</code>, spanning all <code>4,294,967,296</code> IPv4 addresses.`,
        },
        {
          step: 4,
          title: "Routing Semantics vs. Host Assignment",
          body: `<code>0.0.0.0/0</code> is a catch-all routing table entry ("route of last resort"), not an assignable host subnet.`,
        },
      ];
    }

    const targetOctetIdx = Math.min(3, Math.floor(data.cidr / 8));
    const octetNames = ["1st", "2nd", "3rd", "4th"];

    let boundarySentence = `The split happens inside the <strong>${octetNames[targetOctetIdx]} octet</strong> (IP: <code>${ipOctets[targetOctetIdx]}</code>, Mask: <code>${maskOctets[targetOctetIdx]}</code>).`;
    if (data.cidr === 32) {
      boundarySentence = `All <strong>32 bits</strong> belong to the prefix (no host bits remain).`;
    } else if (data.cidr % 8 === 0) {
      const leftOctet = octetNames[data.cidr / 8 - 1];
      const rightOctet = octetNames[data.cidr / 8];
      boundarySentence = `Because <strong>/${data.cidr}</strong> is a multiple of 8, the boundary falls cleanly <strong>between the ${leftOctet} and ${rightOctet} octets</strong>.`;
    }

    let step4Title = "Find the Broadcast Address (Set All Host Bits to 1)";
    let step4Body = `Keep the first <strong>${data.cidr} network bits</strong> locked from the Network ID, and flip all <strong>${data.hostBits} host bits</strong> to <code>1</code>.
      <div class="mt-2 p-2 rounded concept-example-box font-monospace small">
        <div><strong>Binary Broadcast:</strong> ${data.bcastBinOctets.join(".")}</div>
        <div><strong>Decimal Broadcast:</strong> <span class="text-primary fw-bold">${data.broadcast}</span> (${bcastOctets.join(" . ")})</div>
      </div>`;

    if (isNonAssignable || info.isInvalidLinkLocalSubnet) {
      step4Title =
        data.cidr === 32
          ? "Single Reserved Address (/32)"
          : "Find the Block End Address (Set All Host Bits to 1)";
      step4Body =
        data.cidr === 32
          ? `Because <strong>/32</strong> has <code>0</code> host bits, the upper boundary <code>${data.broadcast}</code> is identical to the base address.`
          : `Lock the first <strong>${data.cidr} prefix bits</strong> and set all <strong>${data.hostBits} remaining bits</strong> to <code>1</code> to find the upper boundary of this ${info.scope} block: <code>${data.broadcast}</code>.
            <div class="mt-2 p-2 rounded concept-example-box font-monospace small">
              <div><strong>Binary Block End:</strong> ${data.bcastBinOctets.join(".")}</div>
              <div><strong>Decimal Block End:</strong> <span class="text-primary fw-bold">${data.broadcast}</span></div>
            </div>`;
    } else if (data.cidr === 32) {
      step4Title =
        info.behavior === "anycast"
          ? "Reserved Anycast Service Address (/32 — No Broadcast)"
          : "Single Host Address (/32 — No Broadcast)";
      step4Body =
        info.behavior === "anycast"
          ? `Because <strong>/32</strong> locks all 32 bits, <code>${data.broadcast}</code> identifies the single <strong>${info.scope}</strong> service address with no separate broadcast address.`
          : `Because <strong>/32</strong> has <code>0</code> host bits, the single address <code>${data.broadcast}</code> is identical to the Network ID.`;
    } else if (data.cidr === 31) {
      if (isSpecialSpace) {
        step4Title = "Find the Upper /31 Block Endpoint";
        step4Body = `Mathematically, flipping the single suffix bit to <code>1</code> gives <code>${data.broadcast}</code>. However, because this block is inside <strong>${info.scope}</strong>, it is governed by that special-purpose range rather than an ordinary RFC 3021 point-to-point link.`;
      } else {
        step4Title = "Find the Second Point-to-Point Endpoint (/31)";
        step4Body = `Under <strong>RFC 3021 (/31)</strong>, there is no traditional broadcast address—flipping the single host bit to <code>1</code> gives the second usable point-to-point endpoint: <code>${data.broadcast}</code>.`;
      }
    }

    let step5Title = "Calculate Usable Hosts & Valid Range";
    let step5Body = "";

    if (isNonAssignable) {
      step5Title = "Theoretical Block Size (Reserved / Non-Assignable Range)";
      if (data.cidr >= 31) {
        step5Body = `Mathematically, <strong>/${data.cidr}</strong> covers <code>2<sup>${data.hostBits}</sup> = ${data.totalAddresses}</code> address(es) (<code>${data.firstHost}</code> to <code>${data.lastHost}</code>). However, because this block is <strong>${info.scope}</strong>, these addresses are <strong>not assignable to ordinary unicast hosts</strong>.`;
      } else {
        step5Body = `Mathematically, <strong>${data.hostBits} suffix ${data.hostBits === 1 ? "bit" : "bits"}</strong> yields <code>2<sup>${data.hostBits}</sup> = ${data.totalAddresses.toLocaleString()}</code> total addresses (<code>${data.network}</code> through <code>${data.broadcast}</code>, with inner range <code>${data.firstHost}</code> to <code>${data.lastHost}</code>). However, because this block is <strong>${info.scope}</strong>, these addresses are <strong>not assignable to ordinary unicast hosts</strong>.`;
      }
    } else if (info.behavior === "link-local") {
      if (data.cidr === 16) {
        step5Title = "RFC 3927 APIPA Dynamic Pool vs. Mathematical Range";
        step5Body = `Mathematically, <strong>16 host bits</strong> yields <code>2<sup>16</sup> − 2 = 65,534</code> addresses (<code>169.254.0.1</code> to <code>169.254.255.254</code>). However, <strong>RFC 3927</strong> reserves the first and last 256 addresses (<code>169.254.0.0/24</code> and <code>169.254.255.0/24</code>), leaving <strong>65,024 dynamic APIPA addresses</strong> in <code>169.254.1.0</code> through <code>169.254.254.255</code> on a single local link.`;
      } else {
        step5Title = "Mathematical Calculation Only (RFC 3927 Subnetting Restriction)";
        step5Body = `Mathematically, <strong>/${data.cidr}</strong> produces <code>${data.usableHosts.toLocaleString()}</code> inner address(es) from <code>${data.firstHost}</code> to <code>${data.lastHost}</code>. However, <strong>RFC 3927 §2.8</strong> explicitly states that <code>169.254.0.0/16</code> must not be subnetted; valid APIPA configuration operates across the unsubnetted <code>/16</code> using <code>169.254.1.0</code>–<code>169.254.254.255</code> (65,024 addresses).`;
      }
    } else if (info.subnetContainment === "partial-overlap") {
      const hasNonAssignableOverlap = info.intersections.some((r) => r.isNonAssignableBlock);
      step5Title = "Calculate Mathematical Range & Boundary Overlap Note";
      step5Body = hasNonAssignableOverlap
        ? `Mathematically, <strong>${data.hostBits} host bits</strong> yields <code>2<sup>${data.hostBits}</sup> − 2 = ${data.usableHosts.toLocaleString()}</code> addresses from <code>${data.firstHost}</code> to <code>${data.lastHost}</code>. Because this block crosses non-assignable special-purpose space (<strong>${info.scope}</strong>), addresses inside the reserved portion cannot be assigned to ordinary unicast hosts.`
        : `Mathematically, <strong>${data.hostBits} host bits</strong> yields <code>2<sup>${data.hostBits}</sup> − 2 = ${data.usableHosts.toLocaleString()}</code> addresses from <code>${data.firstHost}</code> to <code>${data.lastHost}</code>. Because this block crosses special-purpose unicast space (<strong>${info.scope}</strong>), those sub-ranges follow their respective local-link, loopback, anycast, or benchmarking rules rather than ordinary global unicast routing.`;
    } else if (data.cidr >= 31) {
      if (isSpecialSpace) {
        step5Title = "Special-Purpose Prefix Semantics";
        step5Body = `Mathematically, <strong>/${data.cidr}</strong> spans <code>${data.usableHosts}</code> address(es) (<code>${data.firstHost}</code> to <code>${data.lastHost}</code>), governed by <strong>${info.scope}</strong> rules rather than an ordinary host or point-to-point link assignment.`;
      } else {
        step5Body = `Because <strong>/${data.cidr}</strong> has ${data.hostBits} host bit(s), this is a special ${
          data.cidr === 32 ? "single-host route (/32)" : "RFC 3021 point-to-point link (/31)"
        } with <strong>${data.usableHosts}</strong> usable address(es): <code>${data.firstHost}</code> to <code>${data.lastHost}</code>.`;
      }
    } else {
      const specialUnicastNote =
        info.behavior === "loopback"
          ? ` (valid only for host-local loopback traffic per RFC 1122)`
          : info.behavior === "anycast"
          ? ` (reserved for ${info.scope} infrastructure)`
          : info.behavior === "benchmarking"
          ? ` (reserved for RFC 2544 lab benchmarking)`
          : "";
      step5Body = `With <strong>${data.hostBits} host bits</strong>, there are <code>2<sup>${data.hostBits}</sup> = ${data.totalAddresses.toLocaleString()}</code> total IP addresses. Subtract 2 (one for the Network ID and one for the Broadcast Address) to get <strong>${data.usableHosts.toLocaleString()} usable hosts</strong>${specialUnicastNote}:
        <ul class="mb-0 mt-1 small">
          <li><strong>First Usable Host:</strong> Network ID + 1 = <code>${data.firstHost}</code></li>
          <li><strong>Last Usable Host:</strong> Broadcast − 1 = <code>${data.lastHost}</code></li>
        </ul>`;
    }

    return [
      {
        step: 1,
        title: "Convert IP Address & Subnet Mask to 32-Bit Binary",
        body: `Write each decimal octet as an 8-bit binary number using bit weights (128, 64, 32, 16, 8, 4, 2, 1).
          <div class="mt-2 p-2 rounded concept-example-box font-monospace small">
            <div><strong>IP (${data.ip}):</strong> ${data.ipBinOctets.join(".")}</div>
            <div><strong>Mask (/${data.cidr}):</strong> ${data.maskBinOctets.join(".")}</div>
          </div>`,
      },
      {
        step: 2,
        title: "Identify the Network vs. Host Bit Boundary",
        body: `A <strong>/${data.cidr}</strong> prefix means the first <strong>${data.cidr} ${data.cidr === 1 ? "bit" : "bits"}</strong> (marked as <code>1</code> in the subnet mask) identify the prefix, and the remaining <strong>${data.hostBits} ${data.hostBits === 1 ? "bit" : "bits"}</strong> (marked as <code>0</code>) form the suffix. ${boundarySentence}`,
      },
      {
        step: 3,
        title: "Find the Network ID Using Bitwise AND",
        body: `Compare each IP bit with its Subnet Mask bit vertically. Only <code>1 AND 1 = 1</code>; everything else becomes <code>0</code> (which clears all suffix bits to zero).
          <div class="mt-2 p-2 rounded concept-example-box font-monospace small">
            <div><strong>Binary Base Address:</strong> ${data.netBinOctets.join(".")}</div>
            <div><strong>Decimal Base Address:</strong> <span class="text-primary fw-bold">${data.network}</span> (${netOctets.join(" . ")})</div>
          </div>`,
      },
      {
        step: 4,
        title: step4Title,
        body: step4Body,
      },
      {
        step: 5,
        title: step5Title,
        body: step5Body,
      },
    ];
  }

  return { generateSteps };
})();
