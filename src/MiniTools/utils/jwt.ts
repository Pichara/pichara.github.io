const NON_BASE64URL_CHARACTER = /[^A-Za-z0-9_-]/u;
const EXPIRING_SOON_MS = 5 * 60 * 1000;
const HS256_HASH_BYTES = 32;
const SHA1_ALGORITHMS = new Set(["HS1", "RS1"]);
const RECOGNIZED_SIGNATURE_ALGORITHMS = new Set([
  "HS256", "HS384", "HS512",
  "RS256", "RS384", "RS512",
  "ES256", "ES384", "ES512", "ES256K",
  "PS256", "PS384", "PS512",
  "Ed25519", "Ed448",
  "ML-DSA-44", "ML-DSA-65", "ML-DSA-87",
]);

export const CLAIM_NAMES = ["exp", "iat", "iss", "aud", "sub"] as const;

type ClaimName = (typeof CLAIM_NAMES)[number];
type JsonObject = Record<string, unknown>;

export type ExpiryStatus = "valid" | "expires-soon" | "expired" | "missing" | "invalid";

export interface DecodedJwt {
  header: JsonObject;
  payload: JsonObject;
  claims: Partial<Record<ClaimName, unknown>>;
  algorithm: string;
  signingInput: string;
  signature: string;
}

function decodeBase64Url(segment: string, label: string) {
  const message = `The ${label} must use unpadded base64url encoding.`;
  if (!segment || NON_BASE64URL_CHARACTER.test(segment) || segment.length % 4 === 1) {
    throw new Error(message);
  }

  const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64);
  if (btoa(binary).replace(/=+$/, "") !== base64) {
    throw new Error(message);
  }

  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function decodeObject(segment: string, label: string): JsonObject {
  const bytes = decodeBase64Url(segment, label);
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new Error(`The ${label} must contain valid UTF-8 JSON.`);
  }

  if (!isJsonObject(value)) {
    throw new Error(`The ${label} must be a JSON object.`);
  }

  return value;
}

export function decodeJwt(input: string): DecodedJwt {
  const parts = input.trim().split(".");
  if (parts.length === 5) {
    throw new Error("This looks like an encrypted JWT (JWE). Paste a three-part JWT to inspect it.");
  }

  const [encodedHeader, encodedPayload, signature] = parts;
  if (parts.length !== 3 || !encodedHeader || !encodedPayload) {
    throw new Error("A JWT needs three dot-separated parts (header, payload, and signature).");
  }

  const header = decodeObject(encodedHeader, "header");
  const algorithm = header.alg;
  if (typeof algorithm !== "string" || !algorithm.trim()) {
    throw new Error('The header needs a non-empty "alg" string.');
  }
  if (header.b64 !== undefined && header.b64 !== true) {
    throw new Error('A JWT requires a base64url-encoded payload. Check the header’s "b64" value.');
  }

  if (algorithm === "none") {
    if (signature) throw new Error('An unsigned JWT with "alg": "none" must have an empty signature.');
  } else {
    if (!signature) throw new Error("The JWT is missing its signature.");
    const signatureBytes = decodeBase64Url(signature, "signature");
    if (algorithm === "HS256" && signatureBytes.byteLength !== HS256_HASH_BYTES) {
      throw new Error("An HS256 signature must contain 32 bytes.");
    }
  }

  const payload = decodeObject(encodedPayload, "payload");
  const claims: DecodedJwt["claims"] = {};
  for (const name of CLAIM_NAMES) {
    if (Object.prototype.hasOwnProperty.call(payload, name)) {
      claims[name] = payload[name];
    }
  }

  return { header, payload, claims, algorithm, signingInput: `${encodedHeader}.${encodedPayload}`, signature };
}

export function getAlgorithmWarning(algorithm: string): string | null {
  if (algorithm === "none") return "Unsigned token. The claims have no signature protection.";
  if (SHA1_ALGORITHMS.has(algorithm)) return "Weak algorithm. This SHA-1 identifier is prohibited for JWT signing.";
  if (algorithm === "EdDSA") return "Deprecated algorithm identifier. Use Ed25519 or Ed448 for new tokens.";
  if (!RECOGNIZED_SIGNATURE_ALGORITHMS.has(algorithm)) {
    return "Unrecognized signing algorithm. Treat this token as unverified.";
  }

  return null;
}

function numericDateMilliseconds(value: unknown): number | null {
  if (typeof value !== "number") return null;

  const milliseconds = value * 1000;
  return Number.isNaN(new Date(milliseconds).getTime()) ? null : milliseconds;
}

export function formatNumericDate(value: unknown): string | null {
  const milliseconds = numericDateMilliseconds(value);
  return milliseconds === null ? null : new Date(milliseconds).toISOString();
}

export function getExpiryStatus(exp: unknown, nowMs = Date.now()): ExpiryStatus {
  if (exp === undefined) return "missing";
  const milliseconds = numericDateMilliseconds(exp);
  if (milliseconds === null) return "invalid";
  if (milliseconds <= nowMs) return "expired";
  if (milliseconds - nowMs <= EXPIRING_SOON_MS) return "expires-soon";
  return "valid";
}

export function isShortHs256Secret(secret: string): boolean {
  return new TextEncoder().encode(secret).byteLength < HS256_HASH_BYTES;
}

export async function verifyHs256(jwt: DecodedJwt, secret: string): Promise<boolean> {
  if (jwt.algorithm !== "HS256") throw new Error("Signature verification is available for HS256 tokens.");
  if (jwt.header.crit !== undefined) throw new Error('This inspector cannot verify tokens with a "crit" header.');
  if (!secret) throw new Error("Enter the shared secret to verify this signature.");

  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error("Signature verification requires a secure browser context with Web Crypto.");

  const encoder = new TextEncoder();
  const signature = decodeBase64Url(jwt.signature, "signature");
  try {
    const key = await subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    return await subtle.verify("HMAC", key, signature, encoder.encode(jwt.signingInput));
  } catch {
    throw new Error("The browser could not verify this HS256 signature.");
  }
}
