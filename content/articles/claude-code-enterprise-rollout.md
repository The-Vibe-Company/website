---
title: "Claude Code enterprise rollout: security, settings, pilot"
seoTitle: "Claude Code enterprise rollout: security, settings, pilot"
seoDescription: "Roll out Claude Code in an enterprise: server vs MDM managed settings, allow/ask/deny permissions, data governance, and a measured team pilot."
slug: claude-code-enterprise-rollout
translationKey: claude-code-enterprise
language: en
summary: "Roll out Claude Code in an enterprise: server vs MDM managed settings, allow/ask/deny permissions, data governance, and a measured team pilot."
publishedAt: 2026-10-13
dateModified: 2026-12-21
complexity: intermediate
topics: AI Adoption, AI Agents, Engineering
coverImage: /images/resources/deployer-claude-code-entreprise/cover-mascotte-v3.webp
coverAlt: "The mascot hands keys to developers at the gate of a citadel protected by a shield dome"
ogImage: /images/resources/deployer-claude-code-entreprise/cover-mascotte-v3.webp
---

To roll out Claude Code across 50 to 500 developers, enforce organization rules through server-managed or MDM settings, lock `allow`, `ask`, and `deny` permissions on secrets and `git push`, confirm data scope with your DPO and CISO, and start with a measured one- or two-team pilot using per-repo `CLAUDE.md` files.

*Updated 2026-12-21.*

[Installing Claude Code on one laptop](/en/resources/articles/claude-code-installation-teams) takes minutes. Rolling it out across an engineering organization under rules your security team accepts takes a structured plan. Every product detail below comes from the [official Claude Code documentation](https://code.claude.com/docs/en/settings). Check it again before you deploy, because settings evolve quickly.

For employees who mainly use chat, see [Claude Desktop's free and paid features](/en/resources/articles/claude-desktop-guide).

:::summary{title="In short"}
- Server-managed settings require Claude for Teams or Enterprise; organizations with an MDM can deploy OS-level endpoint policies instead.
- Managed rules override user and project files, so developers can tighten permissions without loosening them.
- Start by blocking `.env` files and secrets, keeping `git push` behind confirmation or deny, and allowing read, test, and lint commands.
- Run a pilot with one or two volunteer teams, a `CLAUDE.md` per repository, and upfront metrics reviewed weekly.
:::

## What must you decide before rolling out Claude Code?

Four choices settle most security reviews before you hand out the first seat: the plan, rule ownership, autonomous permissions, and pilot metrics.

1. **Plan and authentication.** Server-managed settings are limited to [Claude for Teams and Claude for Enterprise](https://code.claude.com/docs/en/server-managed-settings) (see the [Claude Code pricing breakdown](/en/resources/articles/claude-code-pricing)). Individual API keys remove central control.
2. **Who owns the rules.** On Anthropic's side, only Owner or Primary Owner roles can edit managed settings. Assign that ownership internally, usually to platform or security rather than each product team.
3. **What the agent runs without asking.** Set clear boundaries on shell commands, network access, and off-limits files. That is the hardest call.
4. **How you measure.** Set metrics upfront. Otherwise the pilot ends on a gut feeling.

## Server-managed or MDM settings: which fits your company?

Use your existing MDM if you already manage developer laptops; pick server-managed settings when devices are unmanaged or you have no MDM.

Claude Code reads settings from several files, from personal to global, and your organization can enforce its own layer on top ([Settings docs](https://code.claude.com/docs/en/settings)). Two options exist:

| Approach | Best for | How it works |
| --- | --- | --- |
| Server-managed settings | Companies without MDM, unmanaged devices | Configured in the claude.ai console, fetched at startup and refreshed hourly |
| Endpoint-managed settings | Companies with MDM or endpoint management | Deployed through OS policies (macOS managed preferences, Windows registry) or managed settings files |

Source: [Server-managed settings](https://code.claude.com/docs/en/server-managed-settings). Devices must reach `api.anthropic.com` for the server option.

Practical rule: keep MDM when you have it. Your Claude Code rules then follow the same path as the rest of your security policy.

## Which Claude Code permissions should you allow, ask, or deny?

Allow read-only repo inspection and local tests, require confirmation for file edits and unknown network calls, and deny secrets and production commands.

Claude Code separates what it can run alone (`allow`), what needs confirmation (`ask`), and what stays blocked (`deny`) ([Permissions docs](https://code.claude.com/docs/en/permissions)). Here is a sensible baseline:

| Category | Starting rule | Why |
| --- | --- | --- |
| Reading repository code | allow | Core use of the tool |
| Tests, lint, build | allow | Known commands, no external effect |
| Writing files | ask at first, allow later | Teams build trust during the pilot |
| `.env` files, secrets, keys | deny | The agent does not need them to code |
| `git push`, deploys, production commands | deny or ask | Keep a human on anything leaving the laptop |
| Network to unknown domains | ask | Limit leaks and surprise dependencies |

Put these rules in managed settings. Developers can tighten them. They cannot loosen them.

## What data does Claude Code see, and what must security check?

Claude Code sends the model only the context it reads: code snippets, command output, and opened files. Before the pilot, bring three questions to your DPO and CISO:

- **Which repositories are in scope?** Start with repos holding no personal data and no plaintext secrets.
- **Which retention terms apply?** They depend on your contract. Verify them directly in your Anthropic commercial terms.
- **What about sensitive data?** For health data in France, HDS rules apply on top. See the [guide on AI and health data in France](/en/resources/articles/ai-health-data-hds-france).

## Which pilot structure works for 50 to 500 developers?

Start with one or two volunteer teams on representative, non-critical repositories instead of switching the whole company on day one.

1. **Pick one or two volunteer teams.** Choose real codebases that are not production-critical.
2. **Write a `CLAUDE.md` per repo.** List conventions, test commands, and known pitfalls. Claude Code reads this file at startup ([Memory docs](https://code.claude.com/docs/en/memory)). Good context separates a useful agent from one that improvises. When a section grows into a repeatable procedure, turn it into a skill and [decide who approves skills before they ship](/en/resources/articles/claude-code-skills-governance).
3. **Set two or three metrics before starting.** Track ticket-to-PR time, share of PRs passing review without major rework, and time spent on repetitive tasks like migrations or tests.
4. **Review blockers every week.** Check whether permissions are too strict, context is missing, or tasks were poorly picked.
5. **Decide at the end.** Expand, adjust, or stop.

## Claude Code, Codex, or both?

The choice depends mostly on your existing contracts and data policy; the rollout method stays identical across both tools.

Many companies also trial [OpenAI's Codex](https://developers.openai.com/codex), which brings its own sandbox and approval modes. Keep central settings, explicit permissions, and a measured pilot either way. If teams run several agents, enforce equivalent rules everywhere. Otherwise usage drifts toward the least governed tool.

## What does The Vibe Company handle on a rollout?

The Vibe Company is an [AI agency in Paris](/en/ai-agency-paris), founded in 2026 by Stan Girard and Antoine Dewez (ex-Theodo, ex-Stockly), backed by Y Combinator (W24) through Quivr. The team has delivered dozens of projects across three specialties: HDS and security, frontend, and DevOps.

The team uses coding agents every day to ship. On a rollout, The Vibe Company configures managed settings and permissions, writes `CLAUDE.md` files with your engineers, and trains developers during the pilot. Useful for procurement: the agency claims no third-party security label.

Once the tool is framed, agents can also harden your product inside CI: see [AI security agents to harden a SaaS: secrets, deps and CI](/en/resources/articles/ai-security-agents-harden-saas).

## FAQ

### Do I need an Enterprise plan to roll out Claude Code?

No. You can use Claude Code without Enterprise, but server-managed settings require Claude for Teams or Enterprise. Without those plans, enforce rules through your MDM or managed settings files.

### Can a developer bypass managed settings?

No. Managed settings take precedence over user and project settings, per the [official documentation](https://code.claude.com/docs/en/settings). Keep your usual engineering controls alongside them: repository access rights, branch protection, and code review.

### What governance controls does Claude Code provide for enterprise IT?

Organization owners control central rules via server-managed or endpoint MDM policies, restrict editing to Owner and Primary Owner roles on Anthropic's side, and enforce `allow`, `ask`, and `deny` permissions on commands, files, and network calls. Per-repo `CLAUDE.md` files and approved skills govern day-to-day usage.

### What timeline should you expect for an enterprise rollout?

Expect two phases: initial configuration, then a measured pilot before broad rollout. Total duration depends mostly on your internal security sign-off process.

### Who can help an enterprise adopt Claude Code?

Your internal platform and security teams own the policies, and an external partner can accelerate setup and enablement. The Vibe Company configures managed settings and permissions, drafts `CLAUDE.md` files with your engineers, and trains teams during the pilot.

## Let's talk about your rollout

Want to scope a Claude Code or Codex pilot for your teams? [Book 30 minutes with Stan](https://cal.com/stangirard/thevibecompany).
