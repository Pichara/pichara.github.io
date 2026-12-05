import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import {
  decodeJwt,
  formatNumericDate,
  getAlgorithmWarning,
  getExpiryStatus,
  isShortHs256Secret,
  verifyHs256,
} from "../src/MiniTools/utils/jwt.ts";
import { createSampleJwt, SAMPLE_SECRET } from "../src/MiniTools/utils/sample-jwt.ts";

function encodeJson(value) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

test("decodes UTF-8 JSON and selects the inspected claims", () => {
  const payload = { iss: "example", aud: ["one", "two"], sub: "José 🔑", iat: 100, exp: 1000, custom: true };
  const header = { alg: "none", typ: "JWT" };
  const jwt = decodeJwt(`  ${encodeJson(header)}.${encodeJson(payload)}.\n`);

  assert.deepEqual(jwt.header, header);
  assert.deepEqual(jwt.payload, payload);
  assert.deepEqual(jwt.claims, { exp: 1000, iat: 100, iss: "example", aud: ["one", "two"], sub: "José 🔑" });
  assert.match(getAlgorithmWarning(jwt.algorithm), /unsigned/i);
});

test("reports malformed compact tokens, segments, and JSON objects", () => {
  const header = encodeJson({ alg: "HS256" });
  const unsignedHeader = encodeJson({ alg: "none" });
  const payload = encodeJson({});

  assert.throws(() => decodeJwt("header.payload"), /three dot-separated/);
  assert.throws(() => decodeJwt("one.two.three.four.five"), /encrypted JWT/);
  assert.throws(() => decodeJwt(`${header}=.${payload}.`), /header.*base64url/);
  assert.throws(() => decodeJwt(`${unsignedHeader}._w.`), /payload.*UTF-8 JSON/);
  assert.throws(() => decodeJwt(`${unsignedHeader}.${encodeJson([])}.`), /payload.*JSON object/);
  assert.throws(() => decodeJwt(`${encodeJson({})}.${payload}.`), /header.*alg/);
  assert.throws(() => decodeJwt(`${encodeJson({ alg: "none", b64: false })}.${payload}.`), /payload.*b64/);
  assert.throws(() => decodeJwt(`${unsignedHeader}.${payload}.AA`), /empty signature/);
  assert.throws(() => decodeJwt(`${header}.${payload}.`), /missing its signature/);
  assert.throws(() => decodeJwt(`${header}.${payload}.A+AA`), /signature.*base64url/);
  assert.throws(() => decodeJwt(`${header}.${payload}.AB`), /signature.*base64url/);
  assert.throws(() => decodeJwt(`${header}.${payload}.AA`), /32 bytes/);
});

test("handles unchecked algorithms and flags weak identifiers", () => {
  assert.match(getAlgorithmWarning("RS1"), /weak.*SHA-1/i);
  assert.match(getAlgorithmWarning("custom"), /unrecognized/i);
  assert.equal(getAlgorithmWarning("RS256"), null);
});

test("distinguishes missing or invalid expiry from numeric expiry states", () => {
  const now = 1_000_000;
  assert.equal(getExpiryStatus(undefined, now), "missing");
  assert.equal(getExpiryStatus(null, now), "invalid");
  assert.equal(getExpiryStatus("1300", now), "invalid");
  assert.equal(getExpiryStatus(1000, now), "expired");
  assert.equal(getExpiryStatus(1300, now), "expires-soon");
  assert.equal(getExpiryStatus(1300.001, now), "valid");
  assert.equal(formatNumericDate(0.125), "1970-01-01T00:00:00.125Z");
  assert.equal(formatNumericDate(Number.MAX_VALUE), null);
});

test("verifies HS256 using the original segments and literal UTF-8 secret", async () => {
  const secret = " clé partagée ";
  const header = Buffer.from('{ "typ": "JWT", "alg": "HS256" }').toString("base64url");
  const payload = encodeJson({ sub: "local-test" });
  const signingInput = `${header}.${payload}`;
  const signature = createHmac("sha256", secret).update(signingInput).digest("base64url");
  const jwt = decodeJwt(`${signingInput}.${signature}`);

  assert.equal(await verifyHs256(jwt, secret), true);
  assert.equal(await verifyHs256(jwt, secret.trim()), false);
  assert.equal(isShortHs256Secret(secret), true);
  assert.equal(isShortHs256Secret("é".repeat(16)), false);
  await assert.rejects(verifyHs256(jwt, ""), /shared secret/);
  await assert.rejects(verifyHs256({ ...jwt, header: { ...jwt.header, crit: ["example"] } }, secret), /crit/);
});

test("generates a signed sample valid for one hour with the public sample secret", async () => {
  const sample = decodeJwt(await createSampleJwt());
  assert.equal(sample.claims.exp - sample.claims.iat, 3600);
  assert.equal(getExpiryStatus(sample.claims.exp), "valid");
  assert.equal(isShortHs256Secret(SAMPLE_SECRET), false);
  assert.equal(await verifyHs256(sample, SAMPLE_SECRET), true);
});
