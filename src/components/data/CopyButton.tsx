"use client";
import { useEffect, useState } from "react";

/** Copies a text, or the body of one of our own export URLs. */
export function CopyButton({
  value,
  url,
  fr,
  label,
  name,
  small,
  main,
}: {
  value?: string;
  /** Same-origin file to copy instead of `value`, fetched on click. */
  url?: string;
  fr: boolean;
  label: string;
  /** Accessible name, when the label alone is ambiguous in a list. */
  name?: string;
  small?: boolean;
  main?: boolean;
}) {
  const [status, setStatus] = useState<"" | "ok" | "manual">("");
  const [manual, setManual] = useState("");
  useEffect(() => {
    if (status !== "ok") return;
    const timer = setTimeout(() => setStatus(""), 2500);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
    let text = value ?? "";
    try {
      if (url) {
        const response = await fetch(url);
        if (!response.ok) throw new Error(String(response.status));
        text = await response.text();
      }
      await navigator.clipboard.writeText(text);
      setStatus("ok");
    } catch {
      // Clipboard refused, or too long after the click: hand the text over.
      if (!text) {
        window.open(url);
        return;
      }
      setManual(text);
      setStatus("manual");
    }
  }

  return (
    <span className="dh-copy">
      <button
        type="button"
        className={main ? "dh-btn-main" : "dh-btn"}
        data-small={small || undefined}
        aria-label={name}
        onClick={copy}
      >
        {/* Drawn by the stylesheet: an explorer holds two of these per row. */}
        <i aria-hidden data-done={status === "ok" || undefined} />
        <span aria-live="polite">
          {status === "ok" ? (fr ? "Copié" : "Copied") : label}
        </span>
      </button>
      {status === "manual" && (
        <textarea
          aria-label={fr ? "Texte à copier" : "Text to copy"}
          readOnly
          value={manual}
          onFocus={(e) => e.target.select()}
        />
      )}
    </span>
  );
}
