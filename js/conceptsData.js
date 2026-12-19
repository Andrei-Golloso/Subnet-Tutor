/**
 * Beginner-friendly definitions, explanations, and live examples for every IPv4 subnetting term.
 */
const ConceptsData = (() => {
  const glossary = [
    {
      key: "ipv4",
      title: "IPv4 Address",
      category: "Addressing Basics",
      shortDesc:
        "A 32-bit unique identifier assigned to a device on a network, written as four decimal numbers (octets) from 0 to 255 separated by dots.",
      staticExample:
        "192.168.1.99 has 4 octets (192, 168, 1, 99). Each octet equals 8 binary bits (4 × 8 = 32 bits total).",
      liveExample: (d) =>
        `Current IP: <code>${d.ip}</code> → Binary: <code>${d.ipBinOctets.join(".")}</code> (32 bits total).`,
    },
    {
      key: "cidr",
      title: "CIDR Prefix (/Notation)",
      category: "Addressing Basics",
      shortDesc:
        "Classless Inter-Domain Routing notation (like /24 or /28). The number after the slash tells you exactly how many bits from the left belong to the Network portion.",
      staticExample:
        "/28 means the first 28 bits are locked as the Network ID, leaving 32 − 28 = 4 bits for hosts.",
      liveExample: (d) =>
        `<code>/${d.cidr}</code> locks the first <strong>${d.cidr} ${d.cidr === 1 ? "bit" : "bits"}</strong> for the prefix and leaves <strong>${d.hostBits} ${d.hostBits === 1 ? "bit" : "bits"}</strong> for the host/suffix portion.`,
    },
    {
      key: "networkAddress",
      title: "Network Address (Network ID)",
      category: "Subnet Summary",
      shortDesc:
        "The very first IP address in a subnet where all host bits are 0. In standard subnets (/30 and wider), routers use it to identify the subnet and it cannot be assigned to a host—exceptions are /31 point-to-point links (RFC 3021, where both IPs are usable endpoints) and /32 single-host routes.",
      staticExample:
        "In 192.168.1.96/28, 192.168.1.96 is the Network ID (street name), while .97–.110 are individual houses.",
      liveExample: (d) =>
        d.classInfo.isNonAssignableBlock || d.classInfo.isInvalidLinkLocalSubnet
          ? `Block Base Address: <code>${d.network}/${d.cidr}</code> (first address of this ${d.classInfo.scope} block; binary suffix bits are all <code>0</code>).`
          : d.cidr === 31 && d.classInfo.behavior === "loopback"
          ? `Base Loopback Address: <code>${d.network}/31</code> (inside 127.0.0.0/8 loopback space).`
          : d.cidr === 31
          ? `Base Address: <code>${d.network}/31</code> — usable as the first endpoint in an RFC 3021 point-to-point link.`
          : d.cidr === 32 && d.classInfo.behavior === "anycast"
          ? `Anycast Service Address: <code>${d.network}/32</code> — ${d.classInfo.scope}.`
          : d.cidr === 32
          ? `Host Route: <code>${d.network}/32</code> — identifies this single IP address directly.`
          : `Network Address: <code>${d.network}/${d.cidr}</code> (Binary host bits are all <code>0</code>).`,
    },
    {
      key: "usableRange",
      title: "Usable Host Range",
      category: "Subnet Summary",
      shortDesc:
        "The pool of valid IP addresses assignable to devices. For standard subnets (/30 and wider), this spans from Network ID + 1 to Broadcast − 1; for /31 point-to-point links both addresses are usable, and for /32 only the single host IP is usable. Reserved/non-unicast blocks and RFC 3927 link-local prefixes have stricter protocol rules.",
      staticExample:
        "First Usable Host = Network ID + 1. Last Usable Host = Broadcast Address − 1.",
      liveExample: (d) =>
        d.classInfo.isNonAssignableBlock
          ? `Mathematical inner bounds: <code>${d.firstHost}</code> through <code>${d.lastHost}</code> (not assignable to ordinary unicast hosts because this block is <strong>${d.classInfo.scope}</strong>).`
          : d.classInfo.behavior === "link-local" && d.cidr === 16
          ? `Dynamic APIPA selection pool: <code>169.254.1.0</code> through <code>169.254.254.255</code> (65,024 addresses; first & last 256 addresses of <code>169.254.0.0/16</code> are reserved by RFC 3927).`
          : d.classInfo.isInvalidLinkLocalSubnet
          ? `Mathematical inner bounds: <code>${d.firstHost}</code> through <code>${d.lastHost}</code> (invalid subnetting per RFC 3927 §2.8 — <code>169.254.0.0/16</code> must not be subnetted).`
          : d.classInfo.behavior === "anycast"
          ? `Anycast allocation: <code>${d.firstHost}</code> through <code>${d.lastHost}</code> (${d.classInfo.scope} — reserved for service infrastructure, not ordinary hosts).`
          : d.classInfo.behavior === "loopback"
          ? `Loopback unicast range: <code>${d.firstHost}</code> through <code>${d.lastHost}</code> (host-local loopback traffic only per RFC 1122).`
          : `Valid device IPs: <code>${d.firstHost}</code> through <code>${d.lastHost}</code> (${d.usableHosts.toLocaleString()} usable ${d.usableHosts === 1 ? "address" : "addresses"}).`,
    },
    {
      key: "broadcastAddress",
      title: "Broadcast Address",
      category: "Subnet Summary",
      shortDesc:
        "In standard subnets (/30 and wider), the very last IP address where all host bits are 1—packets sent here reach every device in the subnet. Special cases: /31 links (RFC 3021) have no broadcast address and use the second IP as a point-to-point endpoint, while /32 represents a single host route.",
      staticExample:
        "In 192.168.1.96/28 (block of 16 IPs from .96 to .111), 192.168.1.111 is reserved as the Broadcast Address.",
      liveExample: (d) =>
        d.classInfo.isNonAssignableBlock || d.classInfo.isInvalidLinkLocalSubnet
          ? `Block End Address: <code>${d.broadcast}</code> (upper boundary of this ${d.classInfo.scope} block where all suffix bits are <code>1</code>).`
          : d.cidr === 31 && d.classInfo.behavior === "loopback"
          ? `Upper /31 Loopback Endpoint: <code>${d.broadcast}</code> (inside 127.0.0.0/8 loopback space, not an RFC 3021 link).`
          : d.cidr === 31
          ? `Under RFC 3021, <code>/31</code> has no broadcast address—<code>${d.broadcast}</code> acts as the second usable point-to-point endpoint.`
          : d.cidr === 32 && d.classInfo.behavior === "anycast"
          ? `Anycast Service Address: <code>${d.broadcast}</code> (${d.classInfo.scope}) with no broadcast address.`
          : d.cidr === 32
          ? `A <code>/32</code> host route represents a single IP (<code>${d.broadcast}</code>) with no separate broadcast address.`
          : `Broadcast Address: <code>${d.broadcast}</code> (Binary host bits are all <code>1</code>).`,
    },
    {
      key: "subnetMask",
      title: "Subnet Mask",
      category: "Subnet Summary",
      shortDesc:
        "A 32-bit filter made of consecutive 1s (network portion) followed by consecutive 0s (host portion). Devices use it to tell which part of an IP is the network and which part is the host.",
      staticExample:
        "/24 in binary is 11111111.11111111.11111111.00000000, which converts to 255.255.255.0 in decimal.",
      liveExample: (d) =>
        `Mask <code>${d.mask}</code> (/${d.cidr}) = <code>${d.maskBinOctets.join(".")}</code>.`,
    },
    {
      key: "wildcardMask",
      title: "Wildcard Mask",
      category: "Subnet Summary",
      shortDesc:
        "The exact binary inverse of a Subnet Mask (0s become 1s and 1s become 0s, or 255 − each mask octet). Used heavily in Cisco Router Access Control Lists (ACLs) and OSPF routing.",
      staticExample:
        "For Subnet Mask 255.255.255.240, subtracting from 255.255.255.255 gives Wildcard Mask 0.0.0.15.",
      liveExample: (d) =>
        `255.255.255.255 − <code>${d.mask}</code> = Wildcard Mask <code>${d.wildcard}</code>.`,
    },
    {
      key: "usableTotalHosts",
      title: "Usable / Total Hosts",
      category: "Subnet Summary",
      shortDesc:
        "Total IPs in a subnet is 2^h (where h is the number of host bits). For standard subnets (/30 and wider), usable hosts is 2^h − 2 (reserving Network ID and Broadcast). Special exceptions: /31 has 2 usable point-to-point endpoints (RFC 3021), /32 has 1 host route, and RFC 3927 Link-Local /16 reserves 512 addresses (leaving 65,024 dynamic APIPA IPs).",
      staticExample:
        "With 4 host bits (/28): Total = 2⁴ = 16 IPs. Usable = 16 − 2 = 14 devices.",
      liveExample: (d) =>
        d.classInfo.isNonAssignableBlock
          ? `With <strong>${d.hostBits} suffix ${d.hostBits === 1 ? "bit" : "bits"}</strong>: Total block size = <code>2^${d.hostBits} = ${d.totalAddresses.toLocaleString()}</code> (theoretical inner count = <strong>${d.usableHosts.toLocaleString()}</strong>, not assignable to ordinary hosts).`
          : d.classInfo.behavior === "link-local" && d.cidr === 16
          ? `Dynamic APIPA pool = <strong>65,024</strong> addresses (<code>169.254.1.0–169.254.254.255</code>), out of <code>2^16 − 2 = 65,534</code> mathematical inner IPs and <code>65,536</code> total IPs.`
          : d.classInfo.isInvalidLinkLocalSubnet
          ? `Mathematical inner count = <strong>${d.usableHosts.toLocaleString()}</strong> of <code>${d.totalAddresses.toLocaleString()}</code> total IPs (theoretical only — RFC 3927 forbids subnetting <code>169.254.0.0/16</code>).`
          : `With <strong>${d.hostBits} host ${d.hostBits === 1 ? "bit" : "bits"}</strong>: Total = <code>2^${d.hostBits} = ${d.totalAddresses.toLocaleString()}</code>, Usable = <strong>${d.usableHosts.toLocaleString()}</strong>.`,
    },
    {
      key: "networkHostBits",
      title: "Prefix / Host Bits",
      category: "Subnet Summary",
      shortDesc:
        "Every IPv4 address has 32 bits split into two parts: Prefix Bits (left side, comprising default classful network bits plus any borrowed subnet bits) and Host Bits (right side, identifying individual devices).",
      staticExample:
        "A /26 subnet uses 26 prefix bits (24 default Class C + 2 borrowed subnet bits) and leaves 6 host bits.",
      liveExample: (d) =>
        `<code>${d.cidr}</code> Prefix ${d.cidr === 1 ? "bit" : "bits"} + <code>${d.hostBits}</code> Host ${d.hostBits === 1 ? "bit" : "bits"} = <strong>32 bits</strong>.`,
    },
    {
      key: "classAndScope",
      title: "IP Class & IANA Scope",
      category: "IP Classification",
      shortDesc:
        "Legacy IP Classes group unicast addresses by their first octet: Class A (1–126, default /8), Class B (128–191, default /16), Class C (192–223, default /24). Class D (224–239) is Multicast, and Class E (240–255) is Reserved. Special-purpose scopes (RFC 1918 Private, Loopback, Link-Local, Documentation, Anycast, etc.) follow IANA's IPv4 Special-Purpose Address Registry.",
      staticExample:
        "192.168.1.99 starts with 192 (Class C, default /24) and falls inside 192.168.0.0/16 (Private RFC 1918).",
      liveExample: (d) =>
        `IP <code>${d.ip}</code> is <strong>${d.classInfo.ipClass}</strong> (${d.classInfo.ipScope}); calculated /${d.cidr} scope is <strong>${d.classInfo.scope}</strong>.`,
    },
    {
      key: "placeValue",
      title: "Binary Place Values (128 to 1)",
      category: "Binary Visualizer",
      shortDesc:
        "Each of the 8 bits in an octet represents a power of 2 from left to right: 128, 64, 32, 16, 8, 4, 2, 1. To convert binary to decimal, add up the place values wherever there is a 1.",
      staticExample:
        "Binary 01100011 = 64 + 32 + 2 + 1 = 99 in decimal.",
      liveExample: (d) =>
        `First octet <code>${d.ip.split(".")[0]}</code> in binary is <code>${d.ipBinOctets[0]}</code>.`,
    },
    {
      key: "bitwiseAnd",
      title: "Network ID (Bitwise AND)",
      category: "Binary Visualizer",
      shortDesc:
        "Bitwise AND compares each IP bit vertically with the Subnet Mask bit: 1 AND 1 = 1, while any combination with 0 results in 0. This automatically erases the host bits and reveals the Network ID.",
      staticExample:
        "IP bit 1 AND Mask bit 1 = 1 (kept). IP bit 1 AND Mask bit 0 = 0 (cleared).",
      liveExample: (d) =>
        `<code>${d.ip}</code> AND <code>${d.mask}</code> = <code>${d.network}</code>.`,
    },
    {
      key: "networkBits",
      title: "Network Bits (Solid Blue)",
      category: "Binary Visualizer",
      shortDesc:
        "The base network prefix bits (8 bits for Class A, 16 for Class B, 24 for Class C, or all prefix bits for non-classful ranges).",
      staticExample:
        "In a Class C address like 192.168.1.99, the first 24 bits (192.168.1) are the default Network Bits.",
      liveExample: (d) =>
        !d.classInfo.isClassfulUnicast
          ? `${d.classInfo.ipClass} has no Class A/B/C borrowed boundary; all <strong>${d.cidr}</strong> prefix ${d.cidr === 1 ? "bit is" : "bits are"} treated as Network Bits.`
          : d.cidr < d.classInfo.defaultPrefix
          ? `${d.classInfo.ipClass} default is /${d.classInfo.defaultPrefix}, currently supernetted to <strong>/${d.cidr}</strong>.`
          : `${d.classInfo.ipClass} default prefix: first <strong>${d.classInfo.defaultPrefix} bits</strong>.`,
    },
    {
      key: "borrowedBits",
      title: "Borrowed / Subnet Bits (Dashed Purple)",
      category: "Binary Visualizer",
      shortDesc:
        "Extra bits 'borrowed' from the host portion beyond a Class A/B/C default boundary to divide a network into smaller subnets. Each borrowed bit doubles the number of subnets (2^n).",
      staticExample:
        "Subnetting a Class C (/24) to /28 borrows 4 bits (28 − 24 = 4), creating 2⁴ = 16 smaller subnets.",
      liveExample: (d) =>
        d.classInfo.isClassfulUnicast
          ? `Borrowed bits beyond /${d.classInfo.defaultPrefix}: <strong>${d.borrowedBits} ${d.borrowedBits === 1 ? "bit" : "bits"}</strong>.`
          : `Borrowed bits: <strong>0</strong> (${d.classInfo.ipClass} is not a Class A/B/C unicast block).`,
    },
    {
      key: "hostBits",
      title: "Host Bits (Dotted Green)",
      category: "Binary Visualizer",
      shortDesc:
        "The remaining bits on the right side (32 − CIDR) used to number individual devices inside each subnet.",
      staticExample:
        "In /28, the rightmost 4 bits are Host Bits, allowing 2⁴ − 2 = 14 usable hosts per subnet.",
      liveExample: (d) =>
        d.classInfo.isNonAssignableBlock
          ? `Remaining Suffix Bits: <strong>${d.hostBits} ${d.hostBits === 1 ? "bit" : "bits"}</strong> (<code>${d.totalAddresses.toLocaleString()}</code> total addresses in this reserved block).`
          : `Remaining Host Bits: <strong>${d.hostBits} ${d.hostBits === 1 ? "bit" : "bits"}</strong> (<code>${d.usableHosts.toLocaleString()}</code> mathematical host ${d.usableHosts === 1 ? "address" : "addresses"}).`,
    },
    {
      key: "possibleNetworks",
      title: "Possible Networks Table",
      category: "Subnet Planning",
      shortDesc:
        "When you slice an assumed parent network using a longer CIDR prefix, you create equal-sized sibling subnets. This table lists mathematical block boundaries (Network Address, Inner/Host Range, and Broadcast/End Address); special-purpose IANA restrictions apply separately.",
      staticExample:
        "Slicing 192.168.1.0/24 into /28 produces 16 blocks of 16 IPs (.0, .16, .32, .48, .64, .80, .96...).",
      liveExample: (d) =>
        `Your IP <code>${d.ip}</code> sits inside the <code>${d.network}/${d.cidr}</code> slice (highlighted as Current).`,
    },
  ];

  function getByKey(key) {
    return glossary.find((item) => item.key === key) || null;
  }

  function getAll() {
    return glossary;
  }

  return { getByKey, getAll };
})();
