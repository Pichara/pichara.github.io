import { useState, type FormEvent } from "react";
import type { DecodedJwt } from "../utils/jwt";
import { BUTTON, FIELD, PANEL, PANEL_HEADING } from "../styles";
import { isShortHs256Secret, verifyHs256 } from "../utils/jwt";

type SignaturePanelProps = {
  jwt: DecodedJwt;
  initialSecret: string;
};

type Verification = {
  kind: "pending" | "match" | "error";
  message: string;
};

const VERIFICATION_COLORS = {
  pending: "text-[var(--muted)]",
  match: "text-[var(--accent-soft)]",
  error: "text-rose-200",
};

export default function SignaturePanel({ jwt, initialSecret }: SignaturePanelProps) {
  const [secret, setSecret] = useState(initialSecret);
  const [verification, setVerification] = useState<Verification>();
  const checking = verification?.kind === "pending";
  const shortSecret = Boolean(secret) && isShortHs256Secret(secret);

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setVerification({ kind: "pending", message: "Checking signature…" });

    try {
      const matches = await verifyHs256(jwt, secret);
      setVerification(matches
        ? { kind: "match", message: "Signature matches this secret." }
        : { kind: "error", message: "Signature does not match this secret." });
    } catch (error) {
      setVerification({
        kind: "error",
        message: error instanceof Error ? error.message : "Signature verification failed.",
      });
    }
  }

  return (
    <section className={PANEL} aria-labelledby="jwt-signature-title">
      <div className={PANEL_HEADING}>
        <h2 id="jwt-signature-title" className="font-display text-lg font-semibold">Signature</h2>
      </div>
      {jwt.algorithm === "HS256" ? (
        <form className="space-y-4 p-4 sm:p-5" onSubmit={verify}>
          <div className="space-y-2">
            <label htmlFor="jwt-secret" className="block text-sm font-semibold">HS256 secret</label>
            <input
              id="jwt-secret"
              className={FIELD}
              type="password"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={secret}
              onChange={(event) => {
                setSecret(event.currentTarget.value);
                setVerification(undefined);
              }}
              disabled={checking}
              aria-describedby={shortSecret ? "jwt-secret-hint jwt-secret-warning" : "jwt-secret-hint"}
            />
            <p id="jwt-secret-hint" className="text-sm leading-relaxed text-[var(--muted)]">
              {initialSecret
                ? "The sample uses a public demo secret, filled in above."
                : "Enter the shared secret as text to check the signature."}
            </p>
            {shortSecret && (
              <p id="jwt-secret-warning" className="text-sm text-amber-200">
                Weak secret length. HS256 requires at least 32 bytes of key material.
              </p>
            )}
          </div>
          <button type="submit" className={BUTTON} disabled={!secret || checking}>
            Verify signature
          </button>
          <div role="status" className="text-sm">
            {verification && <p className={VERIFICATION_COLORS[verification.kind]}>{verification.message}</p>}
          </div>
        </form>
      ) : (
        <p className="p-4 text-sm text-[var(--muted)] sm:p-5">
          Signature verification is available for HS256 tokens.
        </p>
      )}
    </section>
  );
}
