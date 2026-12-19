const BinaryMath = (() => {
  const BASE_REGEX = {
    2: /^[01]+$/,
    8: /^[0-7]+$/,
    10: /^[0-9]+$/,
    16: /^[0-9A-Fa-f]+$/
  };

  function isValidForBase(value, base) {
    const clean = String(value).trim();
    if (!clean) return false;
    return BASE_REGEX[base]?.test(clean) ?? false;
  }

  function toDecimal(value, base) {
    return parseInt(String(value).trim(), Number(base));
  }

  function fromDecimal(dec, base) {
    return Number(dec).toString(Number(base)).toUpperCase();
  }

  function convertAll(value, fromBase) {
    const dec = toDecimal(value, fromBase);
    return {
      2: fromDecimal(dec, 2),
      8: fromDecimal(dec, 8),
      10: fromDecimal(dec, 10),
      16: fromDecimal(dec, 16)
    };
  }

  function padBinary(bin, length) {
    return bin.padStart(length, '0');
  }

  function addBinary(a, b) {
    const maxLen = Math.max(a.length, b.length);
    const pa = padBinary(a, maxLen);
    const pb = padBinary(b, maxLen);
    let carry = 0;
    const carries = Array(maxLen + 1).fill(0);
    const sumBits = [];
    const columnSteps = [];

    for (let i = maxLen - 1; i >= 0; i--) {
      const bitA = Number(pa[i]);
      const bitB = Number(pb[i]);
      const total = bitA + bitB + carry;
      const resultBit = total % 2;
      const nextCarry = Math.floor(total / 2);
      sumBits.unshift(resultBit);
      carries[i] = nextCarry;
      columnSteps.push({
        col: maxLen - i,
        bitA,
        bitB,
        carryIn: carry,
        sum: resultBit,
        carryOut: nextCarry
      });
      carry = nextCarry;
    }
    if (carry > 0) sumBits.unshift(carry);

    return {
      result: sumBits.join(''),
      paddedA: pa,
      paddedB: pb,
      carries: carries.join(''),
      columnSteps
    };
  }

  function subtractBinary(a, b) {
    const decA = toDecimal(a, 2);
    const decB = toDecimal(b, 2);
    const negative = decA < decB;
    const diff = Math.abs(decA - decB);
    return {
      result: (negative ? '-' : '') + fromDecimal(diff, 2),
      decA,
      decB,
      negative
    };
  }

  function multiplyBinary(a, b) {
    const partials = [];
    for (let i = b.length - 1; i >= 0; i--) {
      const shift = b.length - 1 - i;
      const bit = b[i];
      const raw = bit === '1' ? a : '0'.repeat(a.length);
      partials.push({
        bit,
        shift,
        value: raw + '0'.repeat(shift)
      });
    }
    const decProduct = toDecimal(a, 2) * toDecimal(b, 2);
    return {
      result: fromDecimal(decProduct, 2),
      partials
    };
  }

  function divideBinary(a, b) {
    const decA = toDecimal(a, 2);
    const decB = toDecimal(b, 2);
    if (decB === 0) return { error: 'Division by zero is undefined.' };
    const quotient = Math.floor(decA / decB);
    const remainder = decA % decB;
    return {
      quotient: fromDecimal(quotient, 2),
      remainder: fromDecimal(remainder, 2),
      decA,
      decB,
      decQ: quotient,
      decR: remainder
    };
  }

  return {
    isValidForBase,
    toDecimal,
    fromDecimal,
    convertAll,
    addBinary,
    subtractBinary,
    multiplyBinary,
    divideBinary
  };
})();
