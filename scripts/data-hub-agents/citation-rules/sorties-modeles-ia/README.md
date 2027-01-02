# AI model releases offline evidence

Run `bun test scripts/data-hub-agents/sorties-modeles-ia.test.ts` to check both
locales. CI runs this suite as part of `bun run test`. The check replays the
immutable announcement observations and compares their linked rows against the
current editorial inputs. The page-local rules supplement that published
series and keep the source URLs, public replays, capture pins and exact excerpts
together. Run `bun scripts/data-hub-agents/sorties-modeles-ia.ts` for the inventory.

The OpenAI update notices supply three dates for the GPT-6 cadence calculation.
The December update dates GPT-6.3 Astra separately from the original article.
The other cadence calculations use the published release observations.

The Claude 2 capture followed Anthropic's redirect from research to news. Its
public replay uses the news URL. The DeepSeek context and output values both
come from the pricing table. The Gemma values are context for two size groups
as identified in the official model card.

The three new captures came from the public Wayback copies of the OpenAI and
Z.ai posts and the official Grok 5 launch post. Firecrawl Local 0.1.1 ran with US
egress and cloud disabled. The evidence concerns dates. Currency is inapplicable
and the capture validator accepts omission of that metadata field.

The two source-date conflicts are tracked in `status.json` for editorial
resolution. The evidence remains offline and unpublished.
