/**
 * The generation of every model the price history draws.
 *
 * Models are listed by their exact names, as the spreadsheet and both languages
 * of the page write them. No name is ever parsed for a number: one that is not
 * here stops the build, and the test suite reads the spreadsheet row by row to
 * say it first. To add a model, add its name to its generation, or a generation
 * at the end of its provider.
 */
export type Generation = {
  /** Its name, in full: `lead` holds the start a narrow screen leaves out. */
  lead: string;
  name: string;
  models: string[];
};

/** By provider, in the order the filter lists them, each generation after the one before. */
export const GENERATIONS: Record<string, Generation[]> = {
  OpenAI: [
    {
      lead: "GPT-",
      name: "3.5",
      models: [
        "gpt-3.5-turbo",
        "gpt-3.5-turbo (0613)",
        "gpt-3.5-turbo-1106",
        "gpt-3.5-turbo-0125",
      ],
    },
    { lead: "GPT-", name: "4", models: ["gpt-4 (8K)", "gpt-4-32k", "gpt-4-turbo (1106)"] },
    {
      lead: "GPT-",
      name: "4o",
      models: ["gpt-4o (2024-05-13)", "gpt-4o-mini", "gpt-4o (2024-08-06)"],
    },
    { lead: "", name: "o1", models: ["o1-preview", "o1-mini"] },
    { lead: "GPT-", name: "4.1", models: ["gpt-4.1", "gpt-4.1-nano"] },
    { lead: "GPT-", name: "5", models: ["gpt-5", "gpt-5.6"] },
    {
      lead: "GPT-",
      name: "6",
      models: ["gpt-6.3-astra", "GPT-6.3 Astra", "GPT-6.2 Sol", "GPT-6.1 Terra", "GPT-6 Luna"],
    },
  ],
  Anthropic: [
    { lead: "Claude ", name: "1/Instant", models: ["Claude 1", "Claude Instant"] },
    { lead: "Claude ", name: "2", models: ["Claude 2", "Claude 2.0", "Claude 2.1"] },
    {
      lead: "Claude ",
      name: "3",
      models: ["Claude 3 Opus", "Claude 3 Sonnet", "Claude 3 Haiku"],
    },
    {
      lead: "Claude ",
      name: "3.5/3.7",
      models: ["Claude 3.5 Sonnet", "Claude 3.5 Haiku", "Claude 3.7 Sonnet"],
    },
    {
      lead: "Claude ",
      name: "4",
      models: [
        "Claude Opus 4",
        "Claude Sonnet 4",
        "Claude Sonnet 4.5",
        "Claude Haiku 4.5",
        "Claude Opus 4.5",
      ],
    },
    {
      lead: "Claude ",
      name: "5",
      models: [
        "Claude Fable 5",
        "Claude Sonnet 5",
        "Claude Haiku 5.5",
        "Claude Opus 5.6",
        "Claude Fable 5.2",
        "Claude Sonnet 5.6",
      ],
    },
  ],
  Google: [
    { lead: "Gemini ", name: "1.0", models: ["Gemini 1.0 Pro"] },
    {
      lead: "Gemini ",
      name: "1.5",
      models: [
        "Gemini 1.5 Pro (preview)",
        "Gemini 1.5 Pro",
        "Gemini 1.5 Flash",
        "Gemini 1.5 Flash (avant baisse du 12 août)",
        "Gemini 1.5 Flash (before the August 12 cut)",
        "Gemini 1.5 Pro (après baisse)",
        "Gemini 1.5 Pro (after the cut)",
      ],
    },
    { lead: "Gemini ", name: "2.0", models: ["Gemini 2.0 Flash"] },
    { lead: "Gemini ", name: "2.5", models: ["Gemini 2.5 Pro", "Gemini 2.5 Flash"] },
    { lead: "Gemini ", name: "3", models: ["Gemini 3 Pro Preview", "Gemini 3 Flash"] },
    {
      lead: "Gemini ",
      name: "4",
      models: ["Gemini 4 Carbon", "Gemini 4 Neon", "Gemini 4 Hydrogen"],
    },
    // Its name gives no number and no source of the page ties it to one: it stands alone.
    { lead: "Gemini ", name: "Helium", models: ["Gemini Helium"] },
  ],
  "Mistral AI": [
    {
      lead: "Large ",
      name: "1",
      models: [
        "Mistral Large 1 (mistral-large-2402)",
        "Mistral Large 1 (mistral-large-2402, après baisse)",
        "Mistral Large 1 (mistral-large-2402, after the cut)",
      ],
    },
    {
      lead: "Large ",
      name: "2",
      models: [
        "Mistral Large 2 (tarif initial)",
        "Mistral Large 2 (initial price)",
        "Mistral Large 2",
      ],
    },
    {
      lead: "",
      name: "Small/Nemo",
      models: [
        "Mistral Small (avant baisse)",
        "Mistral Small (before the cut)",
        "Mistral Small",
        "Mistral Nemo (tarif initial)",
        "Mistral Nemo (initial price)",
        "Mistral Nemo",
      ],
    },
    { lead: "Medium ", name: "3", models: ["Mistral Medium 3"] },
    { lead: "Small/Large ", name: "4", models: ["Mistral Small 4", "Mistral Large 4"] },
    { lead: "Mistral ", name: "5", models: ["Mistral 5 Flash"] },
  ],
  DeepSeek: [
    { lead: "", name: "V2", models: ["DeepSeek-V2"] },
    { lead: "", name: "R1", models: ["DeepSeek-R1"] },
    { lead: "", name: "V3", models: ["DeepSeek-V3", "DeepSeek-V3.2-Exp"] },
    {
      lead: "",
      name: "V4",
      models: [
        "DeepSeek-V4 Pro",
        "DeepSeek V4 Pro",
        "DeepSeek-V4.1 Flash",
        "DeepSeek V4.1 Flash",
      ],
    },
  ],
  xAI: [
    { lead: "Grok ", name: "2", models: ["Grok-2 (grok-2-1212)"] },
    { lead: "Grok ", name: "3", models: ["Grok 3"] },
    { lead: "Grok ", name: "4", models: ["Grok 4 (grok-4-0709)", "Grok 4.6", "Grok 4.7"] },
    { lead: "Grok ", name: "5", models: ["Grok 5 (beta)"] },
  ],
  "Moonshot AI": [
    { lead: "moonshot-", name: "v1", models: ["moonshot-v1-8k", "moonshot-v1-32k"] },
    { lead: "Kimi ", name: "K2", models: ["kimi-k2 (0711 / 0905)"] },
    { lead: "Kimi ", name: "K3", models: ["Kimi K3.1 Pro", "Kimi K3.2 Flash"] },
  ],
  MiniMax: [
    { lead: "", name: "Text-01", models: ["MiniMax-Text-01"] },
    { lead: "", name: "M1", models: ["MiniMax-M1"] },
    { lead: "", name: "M2", models: ["MiniMax-M2"] },
    { lead: "", name: "M3", models: ["MiniMax-M3"] },
    { lead: "", name: "M4", models: ["MiniMax-M4"] },
  ],
};

/** What a generation is known by, here and in the filter: "GPT-4o", "Claude 3.5/3.7". */
export const fullName = ({ lead, name }: Pick<Generation, "lead" | "name">) => lead + name;

/** The generation a model belongs to. Unknown, it stops the build rather than go missing. */
export function generationOf(provider: string, model: string): Generation {
  const found = Object.hasOwn(GENERATIONS, provider)
    ? GENERATIONS[provider].find(({ models }) => models.includes(model))
    : undefined;
  if (!found)
    throw new Error(`${model} (${provider}): add it to its generation, in src/lib/data-generations.ts`);
  return found;
}
