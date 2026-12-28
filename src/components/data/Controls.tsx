"use client";
import { createContext, useContext, useState, useEffect } from "react";
import { Copy } from "lucide-react";
import type { Stat } from "@/lib/data-hub";
import { providerStyle } from "@/lib/data-viz";

export const Selection = createContext<{
  ids: string[];
  toggle: (s: Stat) => void;
  fr: boolean;
} | null>(null);
export function Pin({ stat }: { stat: Stat }) {
  const selection = useContext(Selection)!;
  const { ids, fr, toggle } = selection;
  const pinned = ids.includes(stat.id);
  const label = pinned
    ? fr
      ? "Épinglé"
      : "Pinned"
    : fr
      ? "+ Comparer"
      : "+ Compare";
  return (
    <button
      className="dh-pin"
      aria-pressed={pinned}
      disabled={!pinned && ids.length >= 4}
      aria-label={label + " " + stat.model}
      onClick={() => toggle(stat)}
    >
      {label}
    </button>
  );
}
export function CopyButton({
  value,
  fr,
  label,
  success,
  primary = false,
}: {
  value: string;
  fr: boolean;
  label: string;
  success?: string;
  primary?: boolean;
}) {
  const [status, set] = useState("");
  useEffect(() => {
    if (status === "ok") {
      const t = setTimeout(() => set(""), 2500);
      return () => clearTimeout(t);
    }
  }, [status]);
  return (
    <span className="inline-block max-w-full">
      <button
        className={primary ? "dh-primary" : "dh-button"}
        aria-live="polite"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            set("ok");
          } catch {
            set("manual");
          }
        }}
      >
        <Copy size={14} />
        {status === "ok" ? (success ?? (fr ? "Copié" : "Copied")) : label}
      </button>
      {status === "manual" && (
        <textarea
          aria-label={fr ? "Copie manuelle" : "Manual copy"}
          className="block w-full border p-2"
          readOnly
          value={value}
          onFocus={(e) => e.target.select()}
        />
      )}
    </span>
  );
}
export function Segments({
  labels,
  index,
  change,
}: {
  labels: string[];
  index: number;
  change: (index: number) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {labels.map((label, i) => (
        <button
          className="dh-button"
          key={label}
          aria-pressed={index === i}
          onClick={() => change(i)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
export function ScaleSwitch({
  fr,
  log,
  set,
}: {
  fr: boolean;
  log: boolean;
  set: (v: boolean) => void;
}) {
  return (
    <Segments
      labels={
        fr ? ["Échelle log", "Échelle linéaire"] : ["Log scale", "Linear scale"]
      }
      index={log ? 0 : 1}
      change={(i) => set(!i)}
    />
  );
}
export function Marker({ provider }: { provider: string }) {
  const { ink, shape } = providerStyle(provider);
  return (
    <g
      fill={shape === "ring" || shape.startsWith("outline") ? "none" : ink}
      stroke={ink}
      strokeWidth={2}
    >
      {shape.includes("square") ? (
        <rect x="-4" y="-4" width="8" height="8" />
      ) : shape.includes("diamond") ? (
        <path d="M0 -6L6 0 0 6 -6 0Z" />
      ) : shape === "up" || shape === "down" ? (
        <path
          transform={shape === "down" ? "rotate(180)" : undefined}
          d="M0 -5L5 4H-5Z"
        />
      ) : (
        <circle r="4.5" />
      )}
    </g>
  );
}
export function Bars({ s, values }: { s: Stat; values: number[] }) {
  return (
    <svg
      role="img"
      aria-label={s.figure}
      viewBox="0 0 100 16"
      preserveAspectRatio="none"
      className="w-full h-4"
      fill={providerStyle(s.provider).ink}
    >
      <desc id={s.id + "-desc"}>{s.figure}</desc>
      {values.map((v, i) => (
        <rect
          key={i}
          width={100 * v}
          height="6"
          y={values.length === 1 ? 5 : 10 * i}
          opacity={i === values.length - 1 ? 1 : 0.55}
        />
      ))}
    </svg>
  );
}
