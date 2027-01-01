"use client";
import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { fold, searchHub } from "@/lib/data-search";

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
      rays: rays.map(({ set, about, figure, label }) => ({
        set,
        text: fold(`${about} ${figure} ${label}`),
      })),
      sets: sets.map(({ topic, title, text }) => ({
        topic,
        text: fold(`${title} ${text}`),
      })),
    }),
    [rays, sets],
  );
  const value = useMemo(
    () => ({
      fr,
      rays,
      sets,
      topics,
      query,
      setQuery,
      topic,
      setTopic,
      ...searchHub(index, query, topic),
    }),
    [fr, rays, sets, topics, index, query, topic],
  );
  return <Context value={value}>{children}</Context>;
}
