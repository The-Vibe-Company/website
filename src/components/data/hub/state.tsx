"use client";
import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { fold, matcher } from "@/lib/data-search";

/** One verified figure, as a ray of the dial. */
export type Ray = {
  id: string;
  /** Index of its dataset. */
  set: number;
  figure: string;
  /** What the figure measures, as the dataset words it. */
  label: string;
  /** Model or place, and publisher: for the search only. */
  about: string;
  /** Length, in percent. */
  h: number;
  top: boolean;
};
export type HubSet = {
  title: string;
  url: string;
  topic: string;
  /** What the search reads besides the title: description and questions. */
  text: string;
  count: number;
};
export type Topic = { id: string; label: string };

type Value = {
  fr: boolean;
  rays: Ray[];
  sets: HubSet[];
  topics: Topic[];
  query: string;
  setQuery: (query: string) => void;
  topic: string;
  setTopic: (topic: string) => void;
  /** Figures and datasets left by the search and the theme. */
  lit: boolean[];
  shown: boolean[];
  /** Figures that match by themselves, not through their dataset. */
  hits: number[];
  narrowed: boolean;
};

const Context = createContext<Value | null>(null);

export function useHub() {
  const value = useContext(Context);
  if (!value) throw new Error("useHub needs HubState");
  return value;
}

/** Search and theme, shared by the dial, the search box and the cards. */
export function HubState({
  fr,
  rays,
  sets,
  topics,
  children,
}: Pick<Value, "fr" | "rays" | "sets" | "topics"> & { children: ReactNode }) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("");
  const index = useMemo(
    () => ({
      rays: rays.map((ray) => fold(`${ray.about} ${ray.figure} ${ray.label}`)),
      sets: sets.map((set) => fold(`${set.title} ${set.text}`)),
    }),
    [rays, sets],
  );
  const value = useMemo(() => {
    const found = matcher(query);
    const asked = query.trim() !== "";
    const open = sets.map((set) => !topic || set.topic === topic);
    const named = index.sets.map((text, i) => open[i] && found(text));
    const own = index.rays.map((text, i) => open[rays[i].set] && found(text));
    const lit = rays.map((ray, i) => own[i] || named[ray.set]);
    return {
      fr,
      rays,
      sets,
      topics,
      query,
      setQuery,
      topic,
      setTopic,
      lit,
      shown: sets.map(
        (_, i) => named[i] || rays.some((ray, k) => ray.set === i && lit[k]),
      ),
      hits: asked ? rays.flatMap((_, i) => (own[i] ? [i] : [])) : [],
      narrowed: asked || topic !== "",
    };
  }, [fr, rays, sets, topics, index, query, topic]);
  return <Context value={value}>{children}</Context>;
}
