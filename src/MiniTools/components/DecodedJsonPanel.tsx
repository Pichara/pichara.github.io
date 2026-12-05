import CopyButton from "./CopyButton";
import { PANEL, PANEL_HEADING } from "../styles";

type DecodedJsonPanelProps = {
  label: "Header" | "Payload";
  text: string;
};

export default function DecodedJsonPanel({ label, text }: DecodedJsonPanelProps) {
  return (
    <section className={PANEL} aria-label={label}>
      <div className={PANEL_HEADING}>
        <h2 className="font-display text-lg font-semibold">{label}</h2>
        <CopyButton label={label} text={text} />
      </div>
      <pre className="max-h-80 min-h-32 overflow-auto whitespace-pre-wrap px-4 py-4 font-mono text-sm leading-6 text-emerald-100 [overflow-wrap:anywhere] sm:px-5" tabIndex={0} aria-label={`${label} JSON`}>
        <code>{text}</code>
      </pre>
    </section>
  );
}
