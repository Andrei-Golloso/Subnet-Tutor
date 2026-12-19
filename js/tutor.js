const BinaryTutor = (() => {
  const BASE_NAMES = {
    2: 'Binary',
    8: 'Octal',
    10: 'Decimal',
    16: 'Hexadecimal'
  };

  function explainConversion(rawVal, fromBase, toBase) {
    const val = rawVal.trim().toUpperCase();
    const f = Number(fromBase);
    const t = Number(toBase);
    const all = BinaryMath.convertAll(val, f);
    const steps = [];
    let bridgeLabel = 'Direct Conversion';

    if (f === t) {
      steps.push({
        title: 'Same Base',
        body: `Source and target bases are both <strong>${BASE_NAMES[f]} (Base ${f})</strong>, so the value remains <code>${val}</code>.`
      });
      return { result: val, all, steps, bridgeLabel: 'Identity' };
    }

    // Binary Bridge for Octal <-> Hex or non-binary shortcuts
    if ((f === 8 && t === 16) || (f === 16 && t === 8)) {
      bridgeLabel = 'Binary Bridge (Base 2)';
      const groupFrom = f === 8 ? 3 : 4;
      const groupTo = t === 8 ? 3 : 4;
      const bin = all[2];
      const paddedLen = Math.ceil(bin.length / groupTo) * groupTo;
      const paddedBin = bin.padStart(paddedLen, '0');
      const chunks = paddedBin.match(new RegExp(`.{1,${groupTo}}`, 'g')) || [];

      steps.push({
        title: `Step 1: Expand ${BASE_NAMES[f]} to Binary (${groupFrom}-bit groups)`,
        body: `Convert each ${BASE_NAMES[f]} digit into ${groupFrom} binary bits: <span class="bit-box">${bin}</span>`
      });
      steps.push({
        title: `Step 2: Regroup Binary into ${groupTo}-bit chunks`,
        body: `Pad with leading zeros to fit ${groupTo}-bit groups: ${chunks.map(c => `<span class="bit-box">${c}</span>`).join(' ')}`
      });
      steps.push({
        title: `Step 3: Map each chunk to ${BASE_NAMES[t]}`,
        body: chunks.map(c => `<code>${c}</code> &rarr; <strong>${parseInt(c, 2).toString(t).toUpperCase()}</strong>`).join(' &nbsp;|&nbsp; ')
      });
    } else if (f === 10 && t === 2) {
      bridgeLabel = 'Repeated Division by 2';
      let n = Number(val);
      const rows = [];
      if (n === 0) rows.push('0 &divide; 2 = 0 remainder <strong>0</strong>');
      while (n > 0) {
        rows.push(`${n} &divide; 2 = ${Math.floor(n / 2)} remainder <strong>${n % 2}</strong>`);
        n = Math.floor(n / 2);
      }
      steps.push({
        title: 'Step 1: Divide repeatedly by 2',
        body: rows.join('<br/>')
      });
      steps.push({
        title: 'Step 2: Read remainders from bottom to top',
        body: `Reading the remainders upwards gives <code>${all[2]}<sub>2</sub></code>.`
      });
    } else if (f === 2 && t === 10) {
      bridgeLabel = 'Positional Powers of 2';
      const bits = val.split('');
      const terms = bits.map((b, idx) => {
        const power = bits.length - 1 - idx;
        return `(${b} &times; 2<sup>${power}</sup>)`;
      });
      steps.push({
        title: 'Step 1: Multiply each bit by its positional power of 2',
        body: terms.join(' + ')
      });
      steps.push({
        title: 'Step 2: Sum the active bit values',
        body: `Total = <strong>${all[10]}<sub>10</sub></strong>`
      });
    } else if ((f === 2 && (t === 8 || t === 16)) || ((f === 8 || f === 16) && t === 2)) {
      bridgeLabel = 'Bit-Grouping Shortcut';
      const bitsPerDigit = (f === 8 || t === 8) ? 3 : 4;
      const bin = all[2];
      const padded = bin.padStart(Math.ceil(bin.length / bitsPerDigit) * bitsPerDigit, '0');
      const groups = padded.match(new RegExp(`.{1,${bitsPerDigit}}`, 'g')) || [];
      steps.push({
        title: `Group into ${bitsPerDigit}-bit blocks`,
        body: groups.map(g => `<span class="bit-box">${g}</span> = <strong>${parseInt(g, 2).toString(16).toUpperCase()}</strong>`).join(' &nbsp; ')
      });
    } else {
      bridgeLabel = 'Binary & Decimal Bridge';
      steps.push({
        title: `Step 1: Convert ${BASE_NAMES[f]} to Binary & Decimal`,
        body: `<code>${val}<sub>${f}</sub></code> = <code>${all[2]}<sub>2</sub></code> = <code>${all[10]}<sub>10</sub></code>`
      });
      steps.push({
        title: `Step 2: Convert to ${BASE_NAMES[t]} (Base ${t})`,
        body: `Grouping/dividing into Base ${t} yields <strong>${all[t]}<sub>${t}</sub></strong>.`
      });
    }

    return {
      result: all[t],
      all,
      steps,
      bridgeLabel
    };
  }

  function explainArithmetic(a, op, b) {
    const cleanA = a.trim();
    const cleanB = b.trim();
    const decA = BinaryMath.toDecimal(cleanA, 2);
    const decB = BinaryMath.toDecimal(cleanB, 2);
    const steps = [];

    if (op === '+') {
      const res = BinaryMath.addBinary(cleanA, cleanB);
      steps.push({
        title: 'Step 1: Align Bits Right-to-Left',
        body: `<div class="work-align">Carry: ${res.carries}
  A  :  ${res.paddedA}  (${decA})
+ B  :  ${res.paddedB}  (${decB})
${'-'.repeat(res.paddedA.length + 14)}
Sum  : ${res.result.padStart(res.paddedA.length + 1, ' ')}  (${decA + decB})</div>`
      });
      steps.push({
        title: 'Step 2: Column-by-Column Rules',
        body: res.columnSteps.map(s => `Col ${s.col}: ${s.bitA} + ${s.bitB} + carry(${s.carryIn}) &rarr; write <strong>${s.sum}</strong>, carry <strong>${s.carryOut}</strong>`).join('<br/>')
      });
      return {
        banner: `${cleanA}<sub>2</sub> + ${cleanB}<sub>2</sub> = ${res.result}<sub>2</sub>`,
        steps
      };
    }

    if (op === '-') {
      const res = BinaryMath.subtractBinary(cleanA, cleanB);
      steps.push({
        title: 'Step 1: Compare Decimal Values',
        body: `<code>${cleanA}<sub>2</sub></code> = ${res.decA}<sub>10</sub> and <code>${cleanB}<sub>2</sub></code> = ${res.decB}<sub>10</sub>.`
      });
      steps.push({
        title: 'Step 2: Borrow & Compute Difference',
        body: `Difference = ${res.decA} &minus; ${res.decB} = ${res.decA - res.decB}<sub>10</sub> = <strong>${res.result}<sub>2</sub></strong>.`
      });
      return {
        banner: `${cleanA}<sub>2</sub> &minus; ${cleanB}<sub>2</sub> = ${res.result}<sub>2</sub>`,
        steps
      };
    }

    if (op === '*') {
      const res = BinaryMath.multiplyBinary(cleanA, cleanB);
      const partialLines = res.partials.map(p => `Bit ${p.bit} (shift ${p.shift}): ${p.value}`).join('
');
      steps.push({
        title: 'Step 1: Generate Shifted Partial Products',
        body: `<div class="work-align">${partialLines}</div>`
      });
      steps.push({
        title: 'Step 2: Sum Partial Products',
        body: `${decA} &times; ${decB} = ${decA * decB}<sub>10</sub> = <strong>${res.result}<sub>2</sub></strong>.`
      });
      return {
        banner: `${cleanA}<sub>2</sub> &times; ${cleanB}<sub>2</sub> = ${res.result}<sub>2</sub>`,
        steps
      };
    }

    if (op === '/') {
      const res = BinaryMath.divideBinary(cleanA, cleanB);
      if (res.error) {
        return { banner: res.error, steps: [{ title: 'Error', body: res.error }] };
      }
      steps.push({
        title: 'Step 1: Perform Binary Long Division',
        body: `${res.decA} &divide; ${res.decB} gives quotient <strong>${res.decQ}</strong> with remainder <strong>${res.decR}</strong>.`
      });
      steps.push({
        title: 'Step 2: Convert Quotient & Remainder to Binary',
        body: `Quotient = <strong>${res.quotient}<sub>2</sub></strong>, Remainder = <strong>${res.remainder}<sub>2</sub></strong>.`
      });
      return {
        banner: `${cleanA}<sub>2</sub> &divide; ${cleanB}<sub>2</sub> = ${res.quotient}<sub>2</sub> R ${res.remainder}<sub>2</sub>`,
        steps
      };
    }
  }

  return {
    explainConversion,
    explainArithmetic
  };
})();
