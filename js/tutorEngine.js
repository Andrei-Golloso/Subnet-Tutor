/**
 * Generates a 5-step pure binary walkthrough explaining how the subnet was solved.
 */
const TutorEngine = (() => {
  function generateSteps(data) {
    const ipOctets = data.ip.split(".");
    const maskOctets = data.mask.split(".");
    const netOctets = data.network.split(".");
    const bcastOctets = data.broadcast.split(".");

    const targetOctetIdx = Math.min(3, Math.floor(data.cidr / 8));
    const octetNames = ["1st", "2nd", "3rd", "4th"];

    let boundarySentence = `The split happens inside the <strong>${octetNames[targetOctetIdx]} octet</strong> (IP: <code>${ipOctets[targetOctetIdx]}</code>, Mask: <code>${maskOctets[targetOctetIdx]}</code>).`;
    if (data.cidr === 32) {
      boundarySentence = `All <strong>32 bits</strong> belong to the single host address (no host bits remain).`;
    } else if (data.cidr % 8 === 0) {
      const leftOctet = octetNames[data.cidr / 8 - 1];
      const rightOctet = octetNames[data.cidr / 8];
      boundarySentence = `Because <strong>/${data.cidr}</strong> is a multiple of 8, the boundary falls cleanly <strong>between the ${leftOctet} and ${rightOctet} octets</strong>.`;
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
        body: `A <strong>/${data.cidr}</strong> prefix means the first <strong>${data.cidr} bits</strong> (marked as <code>1</code> in the subnet mask) identify the network, and the remaining <strong>${data.hostBits} bits</strong> (marked as <code>0</code>) identify individual hosts. ${boundarySentence}`,
      },
      {
        step: 3,
        title: "Find the Network ID Using Bitwise AND",
        body: `Compare each IP bit with its Subnet Mask bit vertically. Only <code>1 AND 1 = 1</code>; everything else becomes <code>0</code> (which clears all host bits to zero).
          <div class="mt-2 p-2 rounded concept-example-box font-monospace small">
            <div><strong>Binary Network ID:</strong> ${data.netBinOctets.join(".")}</div>
            <div><strong>Decimal Network ID:</strong> <span class="text-primary fw-bold">${data.network}</span> (${netOctets.join(" . ")})</div>
          </div>`,
      },
      {
        step: 4,
        title:
          data.cidr === 31
            ? "Find the Second Point-to-Point Endpoint (/31)"
            : "Find the Broadcast Address (Set All Host Bits to 1)",
        body:
          data.cidr === 32
            ? `Because <strong>/32</strong> has <code>0</code> host bits, the single host address <code>${data.broadcast}</code> is identical to the Network ID.`
            : data.cidr === 31
            ? `Under <strong>RFC 3021 (/31)</strong>, there is no traditional broadcast address—flipping the single host bit to <code>1</code> gives the second usable point-to-point endpoint: <code>${data.broadcast}</code>.`
            : `Keep the first <strong>${data.cidr} network bits</strong> locked from the Network ID, and flip all <strong>${data.hostBits} host bits</strong> to <code>1</code>.
          <div class="mt-2 p-2 rounded concept-example-box font-monospace small">
            <div><strong>Binary Broadcast:</strong> ${data.bcastBinOctets.join(".")}</div>
            <div><strong>Decimal Broadcast:</strong> <span class="text-primary fw-bold">${data.broadcast}</span> (${bcastOctets.join(" . ")})</div>
          </div>`,
      },
      {
        step: 5,
        title: "Calculate Usable Hosts & Valid Range",
        body:
          data.cidr >= 31
            ? `Because <strong>/${data.cidr}</strong> has ${data.hostBits} host bit(s), this is a special ${
                data.cidr === 32 ? "single-host route (/32)" : "RFC 3021 point-to-point link (/31)"
              } with <strong>${data.usableHosts}</strong> usable address(es): <code>${data.firstHost}</code> to <code>${data.lastHost}</code>.`
            : `With <strong>${data.hostBits} host bits</strong>, there are <code>2<sup>${data.hostBits}</sup> = ${data.totalAddresses.toLocaleString()}</code> total IP addresses. Subtract 2 (one for the Network ID and one for the Broadcast Address) to get <strong>${data.usableHosts.toLocaleString()} usable hosts</strong>:
              <ul class="mb-0 mt-1 small">
                <li><strong>First Usable Host:</strong> Network ID + 1 = <code>${data.firstHost}</code></li>
                <li><strong>Last Usable Host:</strong> Broadcast − 1 = <code>${data.lastHost}</code></li>
              </ul>`,
      },
    ];
  }

  return { generateSteps };
})();
