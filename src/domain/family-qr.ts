/**
 * The QR on the owner's phone carries the house code, so a new phone can scan it instead of
 * typing eight characters. Scanning only fills in the code: the owner still has to approve.
 */

const SCHEME = 'baytna://join/';
/** A house code is eight hex digits, upper case: see create_household in schema.sql. */
const CODE_PATTERN = /^[0-9A-F]{8}$/;

/** What the QR holds for this house code. */
export function familyQrPayload(code: string): string {
  return `${SCHEME}${code.trim().toUpperCase()}`;
}

/** The house code in a scanned QR, or null when it is anything else. Nothing else is trusted. */
export function parseFamilyQr(scanned: string): string | null {
  const text = scanned.trim();
  const withoutScheme = text.toLowerCase().startsWith(SCHEME) ? text.slice(SCHEME.length) : text;
  const code = withoutScheme.toUpperCase();
  return CODE_PATTERN.test(code) ? code : null;
}
