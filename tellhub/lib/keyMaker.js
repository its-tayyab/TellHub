import crypto from "crypto";

export function createSessionKey() {
  const minDigits = 10;
  const maxDigits = 15;
  const length = crypto.randomInt(minDigits, maxDigits + 1);

  let key = "";
  for (let i = 0; i < length; i++) {
    const digit = i === 0 ? crypto.randomInt(1, 10) : crypto.randomInt(0, 10);
    key += digit.toString();
  }

  return { pinkey: key };
}
