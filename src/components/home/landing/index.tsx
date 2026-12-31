import type { RunnerItem } from "@/lib/runner-worlds";
import { FinalCTA } from "../FinalCTA";
import { Built } from "./Built";
import { Clientele } from "./Clientele";
import { Journey } from "./Journey";
import { LandingHero } from "./LandingHero";
import { LitQuote } from "./LitQuote";
import { Offers } from "./Offers";
import { PublicSector } from "./PublicSector";

/**
 * The homepage: the hero with the mascot alone on the ink, then the page
 * turns to warm paper with a clean cut at the mascot's floor (clients, what
 * we do), an ink band for how we carry a project from start to finish, the
 * paper again for what we have built (our own products among it), the client
 * quote as the second ink band, a paper band for public buyers, and the
 * closing question on the ink.
 * The runner game is hidden in the hero: the mascot jumps into it.
 */
export function Landing({ runnerItems }: { runnerItems: RunnerItem[] }) {
  return (
    <>
      <div aria-hidden="true" className="landing-grain" />
      <LandingHero runnerItems={runnerItems} />
      <div data-surface="paper">
        <Clientele />
        <Offers />
      </div>
      <Journey />
      <div data-surface="paper">
        <Built />
      </div>
      <LitQuote />
      <div data-surface="paper">
        <PublicSector />
      </div>
      <FinalCTA />
    </>
  );
}
