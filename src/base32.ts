const charTable = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const byteTable = new Uint8Array([
  0xff, 0xff, 0x1a, 0x1b, 0x1c, 0x1d, 0x1e, 0x1f, 0xff, 0xff, 0xff, 0xff, 0xff,
  0xff, 0xff, 0xff, 0xff, 0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08,
  0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x0e, 0x0f, 0x10, 0x11, 0x12, 0x13, 0x14, 0x15,
  0x16, 0x17, 0x18, 0x19, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0x00, 0x01, 0x02,
  0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x0e, 0x0f,
  0x10, 0x11, 0x12, 0x13, 0x14, 0x15, 0x16, 0x17, 0x18, 0x19, 0xff, 0xff, 0xff,
  0xff, 0xff
]);

/**
 *
 *
 * @param {Uint8Array} buffer
 * @return {number}
 */
function quintetCount(buffer: Uint8Array) {
  // const quintets = Math.floor(buffer.length / 5);
  // return buffer.length % 5 === 0 ? quintets : quintets + 1;
  return Math.ceil(buffer.length / 5);
}

/**
 *
 *
 * @export
 * @param {Uint8Array} plain
 * @return {string}  {string}
 */
export function encode(plain: Uint8Array, { pad = true } = {}): string {
  let index = 0;
  let encodedIndex = 0;
  let shiftIndex = 0;
  let digit: number;
  const encoded = Array.from<number>({ length: quintetCount(plain) * 8 });
  /* byte by byte isn't as pretty as quintet by quintet but tests a bit
        faster. will have to revisit. */
  while (index < plain.length) {
    const current = plain[+index];
    if (shiftIndex > 3) {
      digit = current & (0xff >> shiftIndex);
      shiftIndex = (shiftIndex + 5) % 8;
      digit =
        (digit << shiftIndex) |
        ((index + 1 < plain.length ? plain[index + 1] : 0) >> (8 - shiftIndex));
      index++;
    } else {
      digit = (current >> (8 - (shiftIndex + 5))) & 0x1f;
      shiftIndex = (shiftIndex + 5) % 8;
      if (shiftIndex === 0) index++;
    }
    encoded[+encodedIndex] = charTable.codePointAt(digit) as number;
    encodedIndex++;
  }

  if (pad) {
    for (index = encodedIndex; index < encoded.length; index++) {
      encoded[+index] = 0x3d; // '='.charCodeAt(0)
    }
  } else {
    encoded.splice(encodedIndex);
  }

  return String.fromCharCode(...encoded);
}

/**
 *
 *
 * @export
 * @param {string} encoded
 * @return {Uint8Array}  {Uint8Array}
 */
export function decode(encoded: string): Uint8Array {
  const invalidInput = "Invalid input - it is not base32 encoded string";
  const paddingStart = encoded.indexOf("=");
  const dataLength = paddingStart === -1 ? encoded.length : paddingStart;
  const tailLength = dataLength % 8;

  if (![0, 2, 4, 5, 7].includes(tailLength)) {
    throw new Error(invalidInput);
  }

  if (paddingStart !== -1) {
    const padding = encoded.slice(paddingStart);

    if (
      tailLength === 0 ||
      padding.length !== 8 - tailLength ||
      /[^=]/.test(padding)
    ) {
      throw new Error(invalidInput);
    }
  }

  const decoded = new Uint8Array(Math.floor((dataLength * 5) / 8));
  let pending = 0;
  let pendingBits = 0;
  let outputIndex = 0;

  for (let index = 0; index < dataLength; index++) {
    const digit = byteTable[encoded.charCodeAt(index) - 0x30];

    if (digit === undefined || digit === 0xff) {
      throw new Error(invalidInput);
    }

    pending = (pending << 5) | digit;
    pendingBits += 5;

    if (pendingBits >= 8) {
      pendingBits -= 8;
      decoded[outputIndex++] = pending >>> pendingBits;
      pending &= (1 << pendingBits) - 1;
    }
  }

  return decoded;
}
