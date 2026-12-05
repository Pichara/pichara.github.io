import { useEffect, useState } from "react";
import type { DecodedJwt } from "../utils/jwt";
import CopyButton from "./CopyButton";
import { PANEL, PANEL_HEADING } from "../styles";
import { CLAIM_NAMES, formatNumericDate, getExpiryStatus } from "../utils/jwt";

const EXPIRY_LABELS = {
  valid: { label: "Valid", color: "border-emerald-400/30 text-emerald-200" },
  "expires-soon": { label: "Expires soon", color: "border-amber-400/30 text-amber-200" },
  expired: { label: "Expired", color: "border-rose-400/30 text-rose-200" },
  missing: { label: "No exp claim", color: "border-[var(--line)] text-[var(--muted)]" },
  invalid: { label: "Invalid exp claim", color: "border-rose-400/30 text-rose-200" },
};

const CLAIM_LABELS: Record<(typeof CLAIM_NAMES)[number], string> = {
  exp: "Expires",
  iat: "Issued at",
  iss: "Issuer",
  aud: "Audience",
  sub: "Subject",
};

export default function ClaimsPanel({ claims }: { claims: DecodedJwt["claims"] }) {
  const [status, setStatus] = useState(() => getExpiryStatus(claims.exp));
  const { label, color } = EXPIRY_LABELS[status];

  useEffect(() => {
    const initialStatus = getExpiryStatus(claims.exp);
    setStatus(initialStatus);
    if (initialStatus !== "valid" && initialStatus !== "expires-soon") return;

    const timer = window.setInterval(() => {
      const nextStatus = getExpiryStatus(claims.exp);
      setStatus(nextStatus);
      if (nextStatus === "expired") window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [claims.exp]);

  return (
    <section className={PANEL} aria-labelledby="jwt-claims-title">
      <div className={PANEL_HEADING}>
        <h2 id="jwt-claims-title" className="font-display text-lg font-semibold">Claims</h2>
        <CopyButton label="Claims" text={JSON.stringify(claims, null, 2)} />
      </div>
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--line)] px-4 py-3 text-sm sm:px-5" role="status">
        <span className="text-[var(--muted)]">Expiry</span>
        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${color}`}>{label}</span>
      </div>
      <table className="w-full table-fixed text-left text-sm">
        <colgroup>
          <col className="w-28 sm:w-32" />
          <col />
        </colgroup>
        <thead className="sr-only">
          <tr>
            <th scope="col">Claim</th>
            <th scope="col">Value</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--line)]">
          {CLAIM_NAMES.map((name) => {
            const value = claims[name];
            const timestamp = name === "exp" || name === "iat" ? formatNumericDate(value) : null;

            return (
              <tr key={name}>
                <th scope="row" className="px-4 py-3 align-top font-normal sm:px-5">
                  <code className="font-mono font-medium text-[var(--accent)]">{name}</code>
                  <span className="block text-xs text-[var(--muted)]">{CLAIM_LABELS[name]}</span>
                </th>
                <td className="py-3 pr-4 align-top [overflow-wrap:anywhere] sm:pr-5">
                  {value === undefined ? (
                    <span className="text-[var(--muted)]">Not set</span>
                  ) : (
                    <code className="whitespace-pre-wrap font-mono text-emerald-100">{JSON.stringify(value)}</code>
                  )}
                  {timestamp && (
                    <time className="mt-1 block text-xs text-[var(--muted)]" dateTime={timestamp}>
                      {timestamp}
                    </time>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
