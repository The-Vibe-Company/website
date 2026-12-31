"use client";
import { useEffect, useState } from "react";

type Props = {
  value?: string;
  /** Same-origin file to copy instead of `value`, fetched on click. */
  url?: string;
  fr: boolean;
  label: string;
  /** Accessible name, when the label alone is ambiguous in a list. */
  name?: string;
  small?: boolean;
  main?: boolean;
};

/**
 * Copies a text, or the body of one of our own export URLs. A single element,
 * its icon drawn by the stylesheet: the explorer holds two per row.
 */
export function Copy({
  value,
  url,
  fr,
  label,
  name,
  small,
  main,
}: Props) {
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
    <>
      <button
        type="button"
        className={main ? "dh-btn-main" : "dh-btn"}
        data-copy={status === "ok" ? "done" : ""}
        data-small={small || undefined}
        aria-label={name}
        aria-live="polite"
        onClick={copy}
      >
        {status === "ok" ? (fr ? "Copié" : "Copied") : label}
      </button>
      {status === "manual" && (
        <textarea
          className="dh-copied"
          aria-label={fr ? "Texte à copier" : "Text to copy"}
          readOnly
          value={manual}
          onFocus={(e) => e.target.select()}
        />
      )}
    </>
  );
}

/** The same beside other things: the text it may hand over stays under it. */
export function CopyButton(props: Props) {
  return (
    <span className="dh-copy">
      <Copy {...props} />
    </span>
  );
}
