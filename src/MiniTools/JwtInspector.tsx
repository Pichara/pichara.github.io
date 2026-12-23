import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { DecodedJwt } from "./utils/jwt";
import ClaimsPanel from "./components/ClaimsPanel";
import DecodedJsonPanel from "./components/DecodedJsonPanel";
import SignaturePanel from "./components/SignaturePanel";
import { BUTTON, FIELD, PANEL } from "./styles";
import { decodeJwt, getAlgorithmWarning } from "./utils/jwt";
import { createSampleJwt, SAMPLE_SECRET } from "./utils/sample-jwt";

type Inspection =
  | { kind: "empty" }
  | { kind: "error"; message: string }
  | { kind: "decoded"; jwt: DecodedJwt; header: string; payload: string; warning: string | null };

type SampleStatus =
  | { kind: "idle" | "loading" }
  | { kind: "error"; message: string };

export default function JwtInspector() {
  const [input, setInput] = useState({ token: "", initialSecret: "", revision: 0 });
  const [sampleStatus, setSampleStatus] = useState<SampleStatus>({ kind: "idle" });
  const inspection = useMemo<Inspection>(() => {
    if (!input.token.trim()) return { kind: "empty" };

    try {
      const jwt = decodeJwt(input.token);
      return {
        kind: "decoded",
        jwt,
        header: JSON.stringify(jwt.header, null, 2),
        payload: JSON.stringify(jwt.payload, null, 2),
        warning: getAlgorithmWarning(jwt.algorithm),
      };
    } catch (error) {
      if (error instanceof RangeError) {
        return { kind: "error", message: "This JWT is too large or deeply nested to display." };
      }
      return {
        kind: "error",
        message: error instanceof Error ? error.message : "This JWT could not be decoded.",
      };
    }
  }, [input.token]);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "JWT Inspector | Pichara.io";
    window.scrollTo({ top: 0, behavior: "instant" });
    return () => { document.title = previousTitle; };
  }, []);

  async function loadSample() {
    setSampleStatus({ kind: "loading" });

    try {
      const token = await createSampleJwt();
      setInput((previous) => ({ token, initialSecret: SAMPLE_SECRET, revision: previous.revision + 1 }));
      setSampleStatus({ kind: "idle" });
    } catch (error) {
      setSampleStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "The sample token could not be loaded.",
      });
    }
  }

  return (
    <main className="min-h-dvh bg-[#030a07] bg-[radial-gradient(ellipse_at_top,_#0d2718,_transparent_45rem)]">
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-7 sm:px-8 sm:pt-10">
        <nav aria-label="Tools" className="mb-7 sm:mb-9">
          <Link to="/#projects" className="inline-flex items-center gap-2 rounded text-sm font-semibold text-[var(--accent)] hover:text-[var(--accent-soft)]">
            <span aria-hidden="true">←</span> Back to projects
          </Link>
        </nav>
        <header className="mb-6 sm:mb-8">
          <h1 className="font-display text-4xl font-bold tracking-tight text-[var(--accent)] sm:text-5xl">JWT Inspector</h1>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-[var(--muted)]">
            Decode a JSON Web Token and check its expiry or HS256 signature. Your token and secret stay in this browser tab.
          </p>
        </header>

        <section className={`${PANEL} p-4 sm:p-5`} aria-labelledby="jwt-token-label">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <label htmlFor="jwt-token" id="jwt-token-label" className="font-display text-lg font-semibold">Encoded token</label>
            <button type="button" className={BUTTON} onClick={loadSample} disabled={sampleStatus.kind === "loading"}>
              {sampleStatus.kind === "loading" ? "Loading sample…" : "Load sample"}
            </button>
          </div>
          <textarea
            id="jwt-token"
            className={`${FIELD} block resize-y break-all`}
            rows={4}
            placeholder="Paste a JWT"
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            value={input.token}
            onChange={(event) => {
              const token = event.currentTarget.value;
              setInput((previous) => ({ token, initialSecret: "", revision: previous.revision + 1 }));
              setSampleStatus({ kind: "idle" });
            }}
            readOnly={sampleStatus.kind === "loading"}
            aria-invalid={inspection.kind === "error"}
            aria-describedby={inspection.kind === "error" ? "jwt-token-error" : undefined}
          />
          {inspection.kind === "error" && (
            <p id="jwt-token-error" role="alert" className="mt-3 text-sm text-rose-200">{inspection.message}</p>
          )}
          {sampleStatus.kind === "error" && (
            <p role="alert" className="mt-3 text-sm text-rose-200">{sampleStatus.message}</p>
          )}
        </section>

        {inspection.kind === "decoded" && (
          <div className="mt-5 space-y-5">
            {inspection.warning && (
              <aside className="rounded-lg border border-amber-400/30 bg-amber-950/30 px-4 py-3 text-sm text-amber-100" role="status">
                <strong>Algorithm warning.</strong> {inspection.warning}
              </aside>
            )}
            <div className="grid gap-5 md:grid-cols-2">
              <DecodedJsonPanel label="Header" text={inspection.header} />
              <DecodedJsonPanel label="Payload" text={inspection.payload} />
            </div>
            <div className="grid items-start gap-5 md:grid-cols-2">
              <ClaimsPanel claims={inspection.jwt.claims} />
              <SignaturePanel key={input.revision} jwt={inspection.jwt} initialSecret={input.initialSecret} />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
