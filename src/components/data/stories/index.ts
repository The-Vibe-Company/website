import type { Reader } from "@/lib/data-reader";
import type { Section } from "../parts";
import { adoption } from "./adoption";
import { benchmarks } from "./benchmarks";
import { codingAgents } from "./coding-agents";
import { openWeight } from "./open-weight";
import { priceIntelligence } from "./price-intelligence";
import { pricing } from "./pricing";
import { projectCost } from "./project-cost";
import { releases } from "./releases";
import { sovereign } from "./sovereign";

/** The chapters of each dataset, keyed by its French slug as in DATASETS. */
export const STORIES: Record<string, (r: Reader) => Section[]> = {
  "prix-modeles-ia": pricing,
  "prix-intelligence-ia": priceIntelligence,
  "benchmarks-modeles-ia": benchmarks,
  "coding-agents": codingAgents,
  "sorties-modeles-ia": releases,
  "modeles-open-weight": openWeight,
  "adoption-ia-entreprise": adoption,
  "ia-souveraine": sovereign,
  "cout-projet-ia": projectCost,
};
