import "server-only";
import { randomInt } from "node:crypto";

/**
 * Makes a reference number like "ISH26-7KQ3PX".
 * Letters that look alike (0/O, 1/I/L) are left out so students can read it out easily.
 */
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function newReferenceNo(): string {
  const yy = new Date().getFullYear().toString().slice(2);
  let code = "";
  for (let i = 0; i < 6; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return `ISH${yy}-${code}`;
}
