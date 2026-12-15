/**
 * Pure 32-bit unsigned bitwise IPv4 subnetting utilities.
 */
const SubnetMath = (() => {
  function isValidIp(ipStr) {
    const parts = ipStr.trim().split(".");
    if (parts.length !== 4) return false;
    return parts.every((part) => {
      if (!/^\d{1,3}$/.test(part)) return false;
      const num = Number(part);
      return num >= 0 && num <= 255;
    });
  }

  function ipToInt(ipStr) {
    return (
      ipStr
        .trim()
        .split(".")
        .reduce((acc, octet) => (acc << 8) + parseInt(octet, 10), 0) >>> 0
    );
  }

  function intToIp(intVal) {
    return [
      (intVal >>> 24) & 255,
      (intVal >>> 16) & 255,
      (intVal >>> 8) & 255,
      intVal & 255,
    ].join(".");
  }

  function intToBinaryOctets(intVal) {
    return [
      ((intVal >>> 24) & 255).toString(2).padStart(8, "0"),
      ((intVal >>> 16) & 255).toString(2).padStart(8, "0"),
      ((intVal >>> 8) & 255).toString(2).padStart(8, "0"),
      (intVal & 255).toString(2).padStart(8, "0"),
    ];
  }

  function cidrToMaskInt(cidr) {
    if (cidr === 0) return 0;
    return (~0 << (32 - cidr)) >>> 0;
  }

  function getIpClassInfo(firstOctet, ipInt) {
    let ipClass = "Class E (Experimental)";
    let defaultPrefix = 8;

    if (firstOctet >= 1 && firstOctet <= 126) {
      ipClass = "Class A";
      defaultPrefix = 8;
    } else if (firstOctet === 127) {
      ipClass = "Loopback";
      defaultPrefix = 8;
    } else if (firstOctet >= 128 && firstOctet <= 191) {
      ipClass = "Class B";
      defaultPrefix = 16;
    } else if (firstOctet >= 192 && firstOctet <= 223) {
      ipClass = "Class C";
      defaultPrefix = 24;
    } else if (firstOctet >= 224 && firstOctet <= 239) {
      ipClass = "Class D (Multicast)";
      defaultPrefix = 4;
    }

    // Check RFC 1918 Private ranges
    const o1 = (ipInt >>> 24) & 255;
    const o2 = (ipInt >>> 16) & 255;
    let scope = "Public";
    if (
      o1 === 10 ||
      (o1 === 172 && o2 >= 16 && o2 <= 31) ||
      (o1 === 192 && o2 === 168)
    ) {
      scope = "Private (RFC 1918)";
    } else if (o1 === 127) {
      scope = "Localhost";
    } else if (o1 === 169 && o2 === 254) {
      scope = "APIPA / Link-Local";
    }

    return { ipClass, defaultPrefix, scope };
  }

  function calculate(ipStr, cidr) {
    const ipInt = ipToInt(ipStr);
    const maskInt = cidrToMaskInt(cidr);
    const wildcardInt = ~maskInt >>> 0;
    const networkInt = (ipInt & maskInt) >>> 0;
    const broadcastInt = (networkInt | wildcardInt) >>> 0;

    const hostBits = 32 - cidr;
    const totalAddresses = Math.pow(2, hostBits);

    let usableHosts = 0;
    let firstHostIp = "N/A";
    let lastHostIp = "N/A";

    if (cidr === 32) {
      usableHosts = 1;
      firstHostIp = intToIp(networkInt);
      lastHostIp = intToIp(networkInt);
    } else if (cidr === 31) {
      // RFC 3021 point-to-point link
      usableHosts = 2;
      firstHostIp = intToIp(networkInt);
      lastHostIp = intToIp(broadcastInt);
    } else {
      usableHosts = Math.max(0, totalAddresses - 2);
      firstHostIp = intToIp((networkInt + 1) >>> 0);
      lastHostIp = intToIp((broadcastInt - 1) >>> 0);
    }

    const firstOctet = (ipInt >>> 24) & 255;
    const classInfo = getIpClassInfo(firstOctet, ipInt);
    const borrowedBits = Math.max(0, cidr - classInfo.defaultPrefix);

    return {
      ip: ipStr.trim(),
      cidr,
      mask: intToIp(maskInt),
      wildcard: intToIp(wildcardInt),
      network: intToIp(networkInt),
      broadcast: intToIp(broadcastInt),
      firstHost: firstHostIp,
      lastHost: lastHostIp,
      totalAddresses,
      usableHosts,
      hostBits,
      borrowedBits,
      classInfo,
      ipBinOctets: intToBinaryOctets(ipInt),
      maskBinOctets: intToBinaryOctets(maskInt),
      netBinOctets: intToBinaryOctets(networkInt),
      bcastBinOctets: intToBinaryOctets(broadcastInt),
    };
  }

  return {
    isValidIp,
    ipToInt,
    intToIp,
    cidrToMaskInt,
    calculate,
  };
})();
