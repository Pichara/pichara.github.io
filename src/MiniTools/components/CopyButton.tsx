import { useState } from "react";
import { BUTTON } from "../styles";

type CopyButtonProps = {
  label: string;
  text: string;
};

export default function CopyButton({ label, text }: CopyButtonProps) {
  const [feedback, setFeedback] = useState<{ text: string; message: string }>();

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback({ text, message: `${label} copied.` });
    } catch {
      setFeedback({ text, message: "Clipboard unavailable. Select the text to copy it." });
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="text-xs text-[var(--muted)]" role="status">
        {feedback?.text === text ? feedback.message : ""}
      </span>
      <button type="button" className={BUTTON} onClick={copy} aria-label={`Copy ${label.toLowerCase()}`}>
        Copy
      </button>
    </div>
  );
}
