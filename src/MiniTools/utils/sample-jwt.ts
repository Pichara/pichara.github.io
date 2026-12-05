export const SAMPLE_SECRET = "public-jwt-inspector-demo-secret-only";

function encodeBase64Url(bytes: Uint8Array): string {
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join("");
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function createSampleJwt(): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error("Generating the sample requires a secure browser context with Web Crypto.");

  const issuedAt = Math.floor(Date.now() / 1000);
  const header = { alg: "HS256", typ: "JWT" };
  const payload = {
    exp: issuedAt + 3600,
    iat: issuedAt,
    iss: "https://example.com",
    aud: ["jwt-inspector"],
    sub: "sample-user",
  };
  const encoder = new TextEncoder();
  const encodedHeader = encodeBase64Url(encoder.encode(JSON.stringify(header)));
  const encodedPayload = encodeBase64Url(encoder.encode(JSON.stringify(payload)));
  const signingInput = `${encodedHeader}.${encodedPayload}`;

  try {
    const key = await subtle.importKey("raw", encoder.encode(SAMPLE_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const signature = await subtle.sign("HMAC", key, encoder.encode(signingInput));
    return `${signingInput}.${encodeBase64Url(new Uint8Array(signature))}`;
  } catch {
    throw new Error("The browser could not generate the sample token.");
  }
}
