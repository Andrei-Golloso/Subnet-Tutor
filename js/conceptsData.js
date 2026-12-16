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
        `<code>/${d.cidr}</code> locks the first <strong>${d.cidr} bits</strong> for the network and leaves <strong>${d.hostBits} bits</strong> for devices.`,
    },
    {
      key: "networkAddress",
      title: "Network Address (Network ID)",
      category: "Subnet Summary",
      shortDesc:
        "The very first IP address in a subnet where all host bits are 0. Routers use it to identify the entire subnet as a group—you cannot assign this address to a PC or phone.",
      staticExample:
        "In 192.168.1.96/28, 192.168.1.96 is the Network ID (street name), while .97–.110 are individual houses.",
      liveExample: (d) =>
        `Network Address: <code>${d.network}/${d.cidr}</code> (Binary host bits are all <code>0</code>).`,
    },
    {
      key: "usableRange",
      title: "Usable Host Range",
      category: "Subnet Summary",
      shortDesc:
        "The pool of valid IP addresses between the Network Address and the Broadcast Address that you can actually assign to computers, routers, printers, and servers.",
      staticExample:
        "First Usable Host = Network ID + 1. Last Usable Host = Broadcast Address − 1.",
      liveExample: (d) =>
        `Valid device IPs: <code>${d.firstHost}</code> through <code>${d.lastHost}</code> (${d.usableHosts.toLocaleString()} usable addresses).`,
    },
    {
      key: "broadcastAddress",
      title: "Broadcast Address",
      category: "Subnet Summary",
      shortDesc:
        "The very last IP address in a subnet where all host bits are set to 1. Sending a packet to this address delivers it to every device inside that subnet simultaneously.",
      staticExample:
        "In 192.168.1.96/28 (block of 16 IPs from .96 to .111), 192.168.1.111 is reserved as the Broadcast Address.",
      liveExample: (d) =>
        `Broadcast Address: <code>${d.broadcast}</code> (Binary host bits are all <code>1</code>).`,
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
        "Total IPs in a subnet is 2^h (where h is the number of host bits). For standard subnets (/30 and wider), usable hosts is 2^h − 2 (reserving Network ID and Broadcast). Special exceptions: /31 has 2 usable point-to-point endpoints (RFC 3021) and /32 has 1 host route.",
      staticExample:
        "With 4 host bits (/28): Total = 2⁴ = 16 IPs. Usable = 16 − 2 = 14 devices.",
      liveExample: (d) =>
        `With <strong>${d.hostBits} host bit(s)</strong>: Total = <code>2^${d.hostBits} = ${d.totalAddresses.toLocaleString()}</code>, Usable = <strong>${d.usableHosts.toLocaleString()}</strong>.`,
    },
    {
      key: "networkHostBits",
      title: "Network / Host Bits",
      category: "Subnet Summary",
      shortDesc:
        "Every IPv4 address has 32 bits split into two parts: Network Bits (left side, identifies the subnet) and Host Bits (right side, identifies each device). More network bits = more subnets, fewer hosts per subnet.",
      staticExample:
        "A /26 subnet uses 26 bits for the network and leaves 6 bits for hosts (26 + 6 = 32 bits).",
      liveExample: (d) =>
        `<code>${d.cidr}</code> Network bits + <code>${d.hostBits}</code> Host bits = <strong>32 bits</strong>.`,
    },
    {
      key: "classAndScope",
      title: "IP Class (A/B/C) & Private (RFC 1918)",
      category: "IP Classification",
      shortDesc:
        "Legacy IP Classes group addresses by their first octet: Class A (1–126, default /8), Class B (128–191, default /16), Class C (192–223, default /24). Private (RFC 1918) ranges (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16) are free to use inside home/office LANs and are not routed on the public internet.",
      staticExample:
        "192.168.1.99 starts with 192 (Class C, default /24) and falls inside 192.168.0.0/16 (Private RFC 1918).",
      liveExample: (d) =>
        `<code>${d.ip}</code> is <strong>${d.classInfo.ipClass}</strong> (default /${d.classInfo.defaultPrefix}) • Scope: <strong>${d.classInfo.scope}</strong>.`,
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
      title: "Network Bits (Blue)",
      category: "Binary Visualizer",
      shortDesc:
        "The original default network prefix bits determined by the IP's class (8 bits for Class A, 16 for Class B, 24 for Class C).",
      staticExample:
        "In a Class C address like 192.168.1.99, the first 24 bits (192.168.1) are the default Network Bits.",
      liveExample: (d) =>
        d.cidr < d.classInfo.defaultPrefix
          ? `${d.classInfo.ipClass} default is /${d.classInfo.defaultPrefix}, currently supernetted to <strong>/${d.cidr}</strong>.`
          : `${d.classInfo.ipClass} default prefix: first <strong>${d.classInfo.defaultPrefix} bits</strong>.`,
    },
    {
      key: "borrowedBits",
      title: "Borrowed / Subnet Bits (Purple)",
      category: "Binary Visualizer",
      shortDesc:
        "Extra bits 'borrowed' from the host portion to divide a standard network into smaller subnets. Each borrowed bit doubles the number of subnets (2^n).",
      staticExample:
        "Subnetting a Class C (/24) to /28 borrows 4 bits (28 − 24 = 4), creating 2⁴ = 16 smaller subnets.",
      liveExample: (d) =>
        `Borrowed bits beyond /${d.classInfo.defaultPrefix}: <strong>${d.borrowedBits} bit(s)</strong>.`,
    },
    {
      key: "hostBits",
      title: "Host Bits (Green)",
      category: "Binary Visualizer",
      shortDesc:
        "The remaining bits on the right side (32 − CIDR) used to number individual devices inside each subnet.",
      staticExample:
        "In /28, the rightmost 4 bits are Host Bits, allowing 2⁴ − 2 = 14 usable hosts per subnet.",
      liveExample: (d) =>
        `Remaining Host Bits: <strong>${d.hostBits} bit(s)</strong> (<code>${d.usableHosts.toLocaleString()}</code> usable hosts).`,
    },
    {
      key: "possibleNetworks",
      title: "All Possible Networks Table",
      category: "Subnet Planning",
      shortDesc:
        "When you slice a parent network using a smaller subnet mask, you create multiple equal-sized sibling subnets. This table lists every single slice, its usable device range, and its broadcast address.",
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
