/**
 * Pure 32-bit unsigned bitwise IPv4 subnetting utilities.
 * Special-purpose ranges aligned with the IANA IPv4 Special-Purpose Address Registry (Dec 2026).
 */
const SubnetMath = (() => {
  function isValidIp(ipStr) {
    if (typeof ipStr !== "string") return false;
    const parts = ipStr.trim().split(".");
    if (parts.length !== 4) return false;
    return parts.every((part) => {
      if (!/^(0|[1-9]\d{0,2})$/.test(part)) return false;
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

  // Ordered longest-prefix-first IANA IPv4 Special-Purpose Address Registry entries
  const SPECIAL_RANGES = [
    {
      prefix: "0.0.0.0",
      bits: 32,
      scope: "This Host on This Network (RFC 1122)",
      behavior: "this-host",
      isNonAssignableBlock: true,
      warning: "0.0.0.0/32 represents 'this host on this network' (RFC 1122) — valid only as a source address during boot, not an assignable host IP.",
    },
    {
      prefix: "192.0.0.8",
      bits: 32,
      scope: "IPv4 Dummy Address (RFC 7600)",
      behavior: "reserved",
      isNonAssignableBlock: true,
      warning: "192.0.0.8/32 is the IPv4 dummy address (RFC 7600) — reserved for stateless IPv4/IPv6 translation signaling, not general hosts.",
    },
    {
      prefix: "192.0.0.9",
      bits: 32,
      scope: "Port Control Protocol Anycast (RFC 7723)",
      behavior: "anycast",
      isNonAssignableBlock: false,
      warning: "192.0.0.9/32 is a globally reachable anycast address reserved for Port Control Protocol (RFC 7723), not an ordinary host IP.",
    },
    {
      prefix: "192.0.0.10",
      bits: 32,
      scope: "TURN Anycast (RFC 8155)",
      behavior: "anycast",
      isNonAssignableBlock: false,
      warning: "192.0.0.10/32 is a globally reachable anycast address reserved for TURN server discovery (RFC 8155), not an ordinary host IP.",
    },
    {
      prefix: "192.0.0.170",
      bits: 32,
      scope: "NAT64/DNS64 Discovery (RFC 8880)",
      behavior: "reserved",
      isNonAssignableBlock: true,
      warning: "192.0.0.170/32 is reserved for NAT64/DNS64 prefix discovery (RFC 8880) — not assignable to ordinary hosts.",
    },
    {
      prefix: "192.0.0.171",
      bits: 32,
      scope: "NAT64/DNS64 Discovery (RFC 8880)",
      behavior: "reserved",
      isNonAssignableBlock: true,
      warning: "192.0.0.171/32 is reserved for NAT64/DNS64 prefix discovery (RFC 8880) — not assignable to ordinary hosts.",
    },
    {
      prefix: "192.88.99.2",
      bits: 32,
      scope: "6a44 Relay Anycast (RFC 6751)",
      behavior: "anycast",
      isNonAssignableBlock: false,
      warning: "192.88.99.2/32 is reserved for 6a44 relay anycast infrastructure (RFC 6751), not an ordinary host IP.",
    },
    {
      prefix: "255.255.255.255",
      bits: 32,
      scope: "Limited Broadcast (RFC 919)",
      behavior: "broadcast",
      isNonAssignableBlock: true,
      warning: "255.255.255.255/32 is the limited local broadcast destination — cannot be assigned as a unicast host IP.",
    },
    {
      prefix: "192.0.0.0",
      bits: 29,
      scope: "IPv4 Service Continuity Prefix (RFC 7335)",
      behavior: "anycast",
      isNonAssignableBlock: false,
      warning: "192.0.0.0/29 is reserved for DS-Lite / IPv4 service continuity interfaces (RFC 7335).",
    },
    {
      prefix: "192.0.0.0",
      bits: 24,
      scope: "IETF Protocol Assignments (RFC 6890)",
      behavior: "reserved",
      isNonAssignableBlock: true,
      warning: "192.0.0.0/24 is reserved for IETF protocol assignments (RFC 6890) — not general unicast host space unless a more-specific sub-allocation applies.",
    },
    {
      prefix: "192.0.2.0",
      bits: 24,
      scope: "Documentation TEST-NET-1 (RFC 5737)",
      behavior: "documentation",
      isNonAssignableBlock: true,
      warning: "192.0.2.0/24 (TEST-NET-1) is reserved for documentation and examples (RFC 5737) — never routed on live networks.",
    },
    {
      prefix: "192.31.196.0",
      bits: 24,
      scope: "AS112-v4 Anycast (RFC 7535)",
      behavior: "anycast",
      isNonAssignableBlock: false,
      warning: "192.31.196.0/24 is reserved for AS112 reverse-DNS sinkhole anycast nodes (RFC 7535).",
    },
    {
      prefix: "192.52.193.0",
      bits: 24,
      scope: "AMT Anycast (RFC 7450)",
      behavior: "anycast",
      isNonAssignableBlock: false,
      warning: "192.52.193.0/24 is reserved for Automatic Multicast Tunneling anycast relays (RFC 7450).",
    },
    {
      prefix: "192.88.99.0",
      bits: 24,
      scope: "6to4 Relay Anycast (Deprecated — RFC 7526)",
      behavior: "reserved",
      isNonAssignableBlock: true,
      warning: "192.88.99.0/24 is deprecated 6to4 relay anycast space (RFC 7526) — should not be assigned to hosts.",
    },
    {
      prefix: "192.175.48.0",
      bits: 24,
      scope: "Direct Delegation AS112 Service (RFC 7534)",
      behavior: "anycast",
      isNonAssignableBlock: false,
      warning: "192.175.48.0/24 is reserved for Direct Delegation AS112 anycast DNS service (RFC 7534).",
    },
    {
      prefix: "198.51.100.0",
      bits: 24,
      scope: "Documentation TEST-NET-2 (RFC 5737)",
      behavior: "documentation",
      isNonAssignableBlock: true,
      warning: "198.51.100.0/24 (TEST-NET-2) is reserved for documentation and examples (RFC 5737) — never routed on live networks.",
    },
    {
      prefix: "203.0.113.0",
      bits: 24,
      scope: "Documentation TEST-NET-3 (RFC 5737)",
      behavior: "documentation",
      isNonAssignableBlock: true,
      warning: "203.0.113.0/24 (TEST-NET-3) is reserved for documentation and examples (RFC 5737) — never routed on live networks.",
    },
    {
      prefix: "169.254.0.0",
      bits: 16,
      scope: "Link-Local / APIPA (RFC 3927)",
      behavior: "link-local",
      isNonAssignableBlock: false,
      warning: "Link-Local unicast range (169.254.0.0/16, RFC 3927): valid only on a single local link. Per RFC 3927 §2.8, 169.254.0.0/16 must not be subnetted, and dynamic APIPA selection uses 169.254.1.0–169.254.254.255 (65,024 addresses; first and last 256 addresses are reserved).",
    },
    {
      prefix: "192.168.0.0",
      bits: 16,
      scope: "Private (RFC 1918)",
      behavior: "private",
      isNonAssignableBlock: false,
      warning: null,
    },
    {
      prefix: "198.18.0.0",
      bits: 15,
      scope: "Benchmarking (RFC 2544)",
      behavior: "benchmarking",
      isNonAssignableBlock: false,
      warning: "198.18.0.0/15 is unicast space reserved for network device benchmark testing (RFC 2544) — not for production LANs.",
    },
    {
      prefix: "172.16.0.0",
      bits: 12,
      scope: "Private (RFC 1918)",
      behavior: "private",
      isNonAssignableBlock: false,
      warning: null,
    },
    {
      prefix: "100.64.0.0",
      bits: 10,
      scope: "Shared / CGNAT (RFC 6598)",
      behavior: "cgnat",
      isNonAssignableBlock: false,
      warning: null,
    },
    {
      prefix: "0.0.0.0",
      bits: 8,
      scope: "This Network (RFC 791 §3.2)",
      behavior: "this-network",
      isNonAssignableBlock: true,
      warning: "0.0.0.0/8 ('This Network', RFC 791 §3.2) is reserved for local source identification during initialization, not general unicast host assignment.",
    },
    {
      prefix: "10.0.0.0",
      bits: 8,
      scope: "Private (RFC 1918)",
      behavior: "private",
      isNonAssignableBlock: false,
      warning: null,
    },
    {
      prefix: "127.0.0.0",
      bits: 8,
      scope: "Loopback (RFC 1122)",
      behavior: "loopback",
      isNonAssignableBlock: false,
      warning: "Loopback unicast block (127.0.0.0/8, RFC 1122): packets stay inside the local host stack and never leave the machine.",
    },
    {
      prefix: "224.0.0.0",
      bits: 4,
      scope: "Multicast (RFC 5771)",
      behavior: "multicast",
      isNonAssignableBlock: true,
      warning: "Class D multicast space (224.0.0.0/4, RFC 5771): addresses identify multicast groups rather than individual unicast hosts.",
    },
    {
      prefix: "240.0.0.0",
      bits: 4,
      scope: "Reserved / Future Use (RFC 1112)",
      behavior: "reserved",
      isNonAssignableBlock: true,
      warning: "Class E reserved space (240.0.0.0/4, RFC 1112): reserved for future/experimental use and not assignable to ordinary hosts.",
    },
  ].map((entry) => {
    const maskInt = cidrToMaskInt(entry.bits);
    const netInt = (ipToInt(entry.prefix) & maskInt) >>> 0;
    const bcastInt = (netInt | (~maskInt >>> 0)) >>> 0;
    return {
      ...entry,
      netInt,
      bcastInt,
      maskInt,
    };
  });

  function isSubnetCompletelyNonAssignable(networkInt, broadcastInt) {
    // Check if [networkInt, broadcastInt] is 100% covered by non-assignable IANA ranges
    // (e.g., 224.0.0.5/3 covering 224.0.0.0 - 255.255.255.255 across Class D + Class E).
    const nonAssignableIntervals = SPECIAL_RANGES.filter((r) => r.isNonAssignableBlock)
      .map((r) => [r.netInt, r.bcastInt])
      .sort((a, b) => a[0] - b[0]);

    let cursor = networkInt;
    for (const [start, end] of nonAssignableIntervals) {
      if (end < cursor) continue;
      if (start > cursor) return false;
      if (end >= broadcastInt) return true;
      cursor = (end + 1) >>> 0;
      if (cursor === 0) return true; // wrapped past 255.255.255.255
    }
    return false;
  }

  function formatOverlappedList(intersections) {
    // Deduplicate nested sub-entries when their parent prefix is also in the overlap list
    // (e.g., 0.0.0.0/32 inside 0.0.0.0/8) unless there are only 1-2 items.
    const topLevel = intersections.filter(
      (item) =>
        !intersections.some(
          (other) =>
            other !== item &&
            other.bits < item.bits &&
            item.netInt >= other.netInt &&
            item.bcastInt <= other.bcastInt
        )
    );
    const list = topLevel.length > 0 ? topLevel : intersections;
    const shown = list.slice(0, 4).map((r) => `${r.prefix}/${r.bits} (${r.scope})`);
    if (list.length > 4) {
      shown.push(`+${list.length - 4} more`);
    }
    return shown.join(", ");
  }

  function evaluateClassification(firstOctet, ipInt, networkInt, broadcastInt, cidr) {
    let ipClass = "Class E";
    let defaultPrefix = null;
    let isClassfulUnicast = false;

    if (firstOctet === 0) {
      ipClass = "This-Network";
      defaultPrefix = 8;
    } else if (firstOctet >= 1 && firstOctet <= 126) {
      ipClass = "Class A";
      defaultPrefix = 8;
      isClassfulUnicast = true;
    } else if (firstOctet === 127) {
      ipClass = "Loopback";
      defaultPrefix = 8;
    } else if (firstOctet >= 128 && firstOctet <= 191) {
      ipClass = "Class B";
      defaultPrefix = 16;
      isClassfulUnicast = true;
    } else if (firstOctet >= 192 && firstOctet <= 223) {
      ipClass = "Class C";
      defaultPrefix = 24;
      isClassfulUnicast = true;
    } else if (firstOctet >= 224 && firstOctet <= 239) {
      ipClass = "Class D";
    }

    // 1. Dedicated /0 default-route path
    if (cidr === 0) {
      return {
        ipClass,
        defaultPrefix: 0,
        isClassfulUnicast: false,
        ipScope: "Default Route (0.0.0.0/0)",
        scope: "IPv4 Default Route (0.0.0.0/0 — RFC 4632)",
        subnetContainment: "default-route",
        behavior: "default-route",
        isNonAssignableBlock: true,
        isSpecialNonUnicast: true,
        isInvalidLinkLocalSubnet: false,
        apipaPoolCount: null,
        apipaRange: null,
        intersections: [],
        warning:
          "0.0.0.0/0 represents the IPv4 default route matching all 4,294,967,296 IPv4 addresses (including public, private, loopback, multicast, and reserved ranges), not an assignable host subnet.",
        badgeText: "Default Route • 0.0.0.0/0 (RFC 4632)",
      };
    }

    // 2. Narrowest rule matching the single input IP
    let narrowestIpRule = null;
    for (const rule of SPECIAL_RANGES) {
      if (((ipInt & rule.maskInt) >>> 0) === rule.netInt) {
        narrowestIpRule = rule;
        break;
      }
    }

    // 3. All IANA ranges intersecting [networkInt, broadcastInt]
    const intersections = SPECIAL_RANGES.filter(
      (r) => networkInt <= r.bcastInt && broadcastInt >= r.netInt
    );

    // 4. Containing rules: rules that completely cover [networkInt, broadcastInt]
    //    Ordered narrowest-containing first, broadest-containing last.
    const containingRules = intersections.filter(
      (r) => networkInt >= r.netInt && broadcastInt <= r.bcastInt
    );
    const narrowestContaining = containingRules.length > 0 ? containingRules[0] : null;
    const broadestContaining =
      containingRules.length > 0 ? containingRules[containingRules.length - 1] : null;

    const ipScope = narrowestIpRule ? narrowestIpRule.scope : "Public / Standard Unicast";
    let subnetScope = ipScope;
    let subnetContainment = "none";
    let behavior = narrowestIpRule ? narrowestIpRule.behavior : "public";
    let isNonAssignableBlock = false;
    let warning = null;
    let isInvalidLinkLocalSubnet = false;
    let apipaPoolCount = null;
    let apipaRange = null;

    if (narrowestContaining) {
      // The entire calculated subnet lies inside at least one IANA special-purpose block.
      subnetContainment = "contained";
      subnetScope = narrowestContaining.scope;
      behavior = narrowestContaining.behavior;
      // Non-assignable if EITHER the narrowest containing rule OR the broadest containing
      // parent reservation (e.g., 192.0.0.0/24 containing 192.0.0.9/24) is non-assignable.
      isNonAssignableBlock =
        narrowestContaining.isNonAssignableBlock ||
        (broadestContaining ? broadestContaining.isNonAssignableBlock : false) ||
        isSubnetCompletelyNonAssignable(networkInt, broadcastInt);
      warning = narrowestContaining.warning;

      if (
        narrowestIpRule &&
        narrowestIpRule !== narrowestContaining &&
        narrowestContaining.bits < narrowestIpRule.bits
      ) {
        warning = `Entered IP ${intToIp(ipInt)} matches ${narrowestIpRule.prefix}/${narrowestIpRule.bits} (${narrowestIpRule.scope}), while the full /${cidr} block sits inside ${narrowestContaining.prefix}/${narrowestContaining.bits} (${narrowestContaining.scope}).`;
      }

      if (behavior === "link-local") {
        if (cidr === 16) {
          apipaPoolCount = 65024;
          apipaRange = "169.254.1.0 — 169.254.254.255";
        } else {
          isInvalidLinkLocalSubnet = true;
          warning = `Invalid Link-Local subnetting (RFC 3927 §2.8): 169.254.0.0/16 must not be subnetted (currently /${cidr}). The host count below is a mathematical calculation only; valid APIPA dynamic addresses are chosen from 169.254.1.0–169.254.254.255 (65,024 addresses) on a single unsubnetted /16 link.`;
        }
      }
    } else if (isSubnetCompletelyNonAssignable(networkInt, broadcastInt)) {
      // E.g. 224.0.0.5/3 (224.0.0.0 - 255.255.255.255): spans both Multicast (224/4) & Class E Reserved (240/4)
      subnetContainment = "contained-multi";
      subnetScope = `Combined Reserved Space (${formatOverlappedList(intersections)})`;
      behavior = "reserved";
      isNonAssignableBlock = true;
      warning = `Every address in ${intToIp(networkInt)}/${cidr} falls inside non-assignable IANA ranges: ${formatOverlappedList(intersections)}. None of these addresses can be assigned to ordinary unicast hosts.`;
    } else if (intersections.length > 0) {
      // Calculated subnet crosses one or more special-purpose boundaries
      subnetContainment = "partial-overlap";
      const summaryRanges = formatOverlappedList(intersections);
      subnetScope = `Mixed / Overlaps ${summaryRanges}`;
      behavior = "mixed";
      isNonAssignableBlock = false;
      const hasNonAssignableOverlap = intersections.some((r) => r.isNonAssignableBlock);
      warning = hasNonAssignableOverlap
        ? `Boundary overlap: /${cidr} (${intToIp(networkInt)}–${intToIp(broadcastInt)}) crosses special-purpose range(s) ${summaryRanges}; addresses inside the reserved sub-range(s) cannot be assigned to ordinary unicast hosts.`
        : `Boundary overlap: /${cidr} (${intToIp(networkInt)}–${intToIp(broadcastInt)}) crosses special-purpose unicast range(s) ${summaryRanges}; those addresses carry special routing/link restrictions rather than ordinary global unicast behavior.`;
    }

    const effectiveBadgeScope =
      subnetContainment === "partial-overlap" || subnetContainment === "contained-multi"
        ? subnetScope
        : narrowestContaining && narrowestIpRule && narrowestContaining !== narrowestIpRule
        ? `${ipScope} (in ${narrowestContaining.prefix}/${narrowestContaining.bits})`
        : ipScope;

    const badgeText =
      ipClass === "Loopback" && effectiveBadgeScope.startsWith("Loopback")
        ? effectiveBadgeScope
        : ipClass === "This-Network" &&
          (effectiveBadgeScope.startsWith("This Network") ||
            effectiveBadgeScope.startsWith("This Host"))
        ? effectiveBadgeScope
        : `${ipClass} • ${effectiveBadgeScope}`;

    return {
      ipClass,
      defaultPrefix,
      isClassfulUnicast,
      ipScope,
      scope: subnetScope,
      subnetContainment,
      behavior,
      isNonAssignableBlock,
      isSpecialNonUnicast: isNonAssignableBlock,
      isInvalidLinkLocalSubnet,
      apipaPoolCount,
      apipaRange,
      intersections,
      warning,
      badgeText,
    };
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
      usableHosts = 2;
      firstHostIp = intToIp(networkInt);
      lastHostIp = intToIp(broadcastInt);
    } else {
      usableHosts = Math.max(0, totalAddresses - 2);
      firstHostIp = intToIp((networkInt + 1) >>> 0);
      lastHostIp = intToIp((broadcastInt - 1) >>> 0);
    }

    const firstOctet = (ipInt >>> 24) & 255;
    const classInfo = evaluateClassification(firstOctet, ipInt, networkInt, broadcastInt, cidr);
    const borrowedBits =
      classInfo.isClassfulUnicast && classInfo.defaultPrefix !== null
        ? Math.max(0, cidr - classInfo.defaultPrefix)
        : 0;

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
      networkInt,
    };
  }

  function getPossibleNetworks(data) {
    const ipInt = ipToInt(data.ip);
    const cidr = data.cidr;

    if (cidr === 0) {
      return {
        parentLabel: "0.0.0.0/0 (IPv4 Default Route — RFC 4632)",
        parentPrefix: 0,
        isAssumedClassful: false,
        isNonClassfulBlock: true,
        totalSubnets: 1,
        truncated: false,
        windowStart: 1,
        windowEnd: 1,
        subnets: [
          {
            index: 1,
            network: "0.0.0.0",
            range: "All IPv4 destinations (Default Route)",
            broadcast: "N/A (Default Route)",
            isCurrent: true,
          },
        ],
      };
    }

    if (data.classInfo.defaultPrefix === null) {
      let rangeStr = "";
      if (cidr === 32) {
        rangeStr = data.network;
      } else if (cidr === 31) {
        rangeStr = `${data.network} - ${data.broadcast}`;
      } else {
        rangeStr = `${data.firstHost} - ${data.lastHost}`;
      }
      return {
        parentLabel: `${data.network}/${cidr} (Non-Classful Block)`,
        parentPrefix: cidr,
        isAssumedClassful: false,
        isNonClassfulBlock: true,
        totalSubnets: 1,
        truncated: false,
        windowStart: 1,
        windowEnd: 1,
        subnets: [
          {
            index: 1,
            network: data.network,
            range: rangeStr,
            broadcast: data.broadcast,
            isCurrent: true,
          },
        ],
      };
    }

    let parentPrefix = data.classInfo.defaultPrefix;
    let isAssumedClassful = data.classInfo.isClassfulUnicast;
    if (cidr < parentPrefix) {
      parentPrefix = Math.floor((cidr - 1) / 8) * 8;
      isAssumedClassful = false;
    }

    const subnetBits = cidr - parentPrefix;
    const totalSubnets = Math.pow(2, subnetBits);
    const parentMaskInt = cidrToMaskInt(parentPrefix);
    const baseNetworkInt = (ipInt & parentMaskInt) >>> 0;
    const blockSize = Math.pow(2, 32 - cidr);

    const parentLabel = isAssumedClassful
      ? `${intToIp(baseNetworkInt)}/${parentPrefix} (Assumed ${data.classInfo.ipClass} Parent)`
      : `${intToIp(baseNetworkInt)}/${parentPrefix}`;

    const maxRows = 128;
    const currentIndex = Math.floor(((data.networkInt - baseNetworkInt) >>> 0) / blockSize);
    let startIdx = 0;
    let endIdx = totalSubnets;

    if (totalSubnets > maxRows) {
      const halfWindow = Math.floor(maxRows / 2);
      startIdx = Math.max(0, currentIndex - halfWindow);
      endIdx = startIdx + maxRows;
      if (endIdx > totalSubnets) {
        endIdx = totalSubnets;
        startIdx = Math.max(0, endIdx - maxRows);
      }
    }

    const subnets = [];

    for (let i = startIdx; i < endIdx; i++) {
      const netInt = (baseNetworkInt + i * blockSize) >>> 0;
      const bcastInt = (netInt + blockSize - 1) >>> 0;

      let rangeStr = "";
      if (cidr === 32) {
        rangeStr = intToIp(netInt);
      } else if (cidr === 31) {
        rangeStr = `${intToIp(netInt)} - ${intToIp(bcastInt)}`;
      } else {
        rangeStr = `${intToIp((netInt + 1) >>> 0)} - ${intToIp((bcastInt - 1) >>> 0)}`;
      }

      subnets.push({
        index: i + 1,
        network: intToIp(netInt),
        range: rangeStr,
        broadcast: intToIp(bcastInt),
        isCurrent: netInt === data.networkInt,
      });
    }

    return {
      parentLabel,
      parentPrefix,
      isAssumedClassful,
      isNonClassfulBlock: false,
      totalSubnets,
      truncated: totalSubnets > maxRows,
      windowStart: startIdx + 1,
      windowEnd: endIdx,
      subnets,
    };
  }

  return {
    isValidIp,
    ipToInt,
    intToIp,
    cidrToMaskInt,
    calculate,
    getPossibleNetworks,
  };
})();
