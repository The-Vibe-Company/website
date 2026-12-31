---
title: "Claude Code plugins: share your skills, and where they stop"
seoTitle: "Claude Code plugins: share your skills, and where they stop"
seoDescription: "A Claude Code plugin bundles skills, agents, hooks and MCP servers. The commands to build one, share it with a whole team, and the places where it stops."
slug: claude-code-plugins
translationKey: claude-code-plugin
language: en
summary: "What a Claude Code plugin holds, the documented commands to build one and get it to a team, then a table of the places it reaches and the places where it stops. Stan Girard's view on sharing skills sits next to the documented facts."
publishedAt: 2026-12-11
complexity: intermediate
topics: Claude Code, Skills, AI Adoption, Engineering
author: stan-girard
coverImage: /images/resources/claude-code-plugin/cover-mascotte.webp
coverAlt: "The mascot hands a box of skills to developers while a robot and a colleague wait at another door"
ogImage: /images/resources/claude-code-plugin/cover-mascotte.webp
---

A Claude Code plugin is a directory of skills, agents, hooks and MCP servers that Claude Code installs and loads as one unit. It hands one setup to a whole team, but not everywhere. Stan Girard says the skills created in Claude Code are "only compatible with Claude". The docs qualify that: `SKILL.md` follows an open standard.

Stan Girard (The Vibe Company) puts the need this way: "But when you work inside a company, you need to share skills easily […]." (translated from French) A plugin answers that, up to a point.

This guide follows the plugin from an empty directory to a table of the places it reaches. Stan's view on sharing skills sits there next to the facts in the Anthropic, OpenAI and OpenCode documentation.

*Updated December 11, 2026.*

## What's inside a Claude Code plugin?

A plugin holds components and, usually, a manifest. The manifest is a JSON file at `.claude-plugin/plugin.json`. It gives the plugin its name and can add a version, a description and other metadata.

For components, the [plugins overview](https://code.claude.com/docs/en/plugins/overview) lists these among others.

- **Skills**: `SKILL.md` instructions Claude loads when relevant. You can also run them as a command.
- **Agents**: subagent definitions Claude can delegate to.
- **Hooks**: commands Claude Code runs at points in its lifecycle, such as after every edit.
- **MCP servers**: tool servers Claude Code connects to while the plugin is enabled. If the acronym is new to you, start with [what MCP is](/en/resources/articles/mcp-skills-webmcp-explained).

Each kind of component has a fixed location. Here is the tree of a plugin named `my-first-plugin`, rebuilt from the docs.

```text
my-first-plugin/
├── .claude-plugin/
│   └── plugin.json
├── skills/
│   └── hello/
│       └── SKILL.md
├── agents/
├── hooks/
│   └── hooks.json
└── .mcp.json
```

Mind the trap. Only `plugin.json` goes inside `.claude-plugin/`. Components saved there don't load.

What remains is whether this directory beats a skill kept on its own.

## Plugin or standalone skill: which one fits?

A standalone skill is enough while it serves only you. Skills, subagents, hooks and MCP servers all work without a plugin, the docs say. A skill saved in `~/.claude/skills/` is available in every project on your machine.

Stan makes the same point: "When you work alone, it's easy. You can easily create your skills and put them in a repo."

A plugin makes sense, per the docs, when you want several skills, subagents, hooks or MCP servers packaged as one unit. You make one to share your setup. Whoever installs it gets that setup with one command, plus updates from its marketplace, the catalog where it is listed.

That comfort has a cost. An enabled plugin is part of every session, including the ones where you never use it. The name and description of each skill or agent Claude can invoke on its own stay in context on every turn. Those tokens count toward your usage even when nothing from the plugin runs. The full text loads only when it's used.

Once you've chosen, creating one takes a few commands.

## Which commands create your first plugin?

Anthropic's [creation guide](https://code.claude.com/docs/en/plugins/create) starts from an empty directory and takes five steps.

Step one, the directory.

```bash
mkdir -p my-first-plugin/.claude-plugin
```

Step two, the manifest. Save it as `my-first-plugin/.claude-plugin/plugin.json`.

```json
{
  "name": "my-first-plugin",
  "description": "A greeting plugin to learn the basics",
  "version": "1.0.0",
  "author": {
    "name": "Your Name"
  }
}
```

`name` is required. It identifies the plugin and becomes the prefix on every skill and agent the plugin provides. Don't put spaces in it. `version` is optional: setting it keeps users on that version until you change it.

Step three, a skill. Create its directory, then the file `my-first-plugin/skills/hello/SKILL.md`.

```bash
mkdir -p my-first-plugin/skills/hello
```

```markdown
---
name: hello
description: Greet the user with a friendly message
disable-model-invocation: true
---

Greet the user warmly and ask how you can help them today.
```

The `disable-model-invocation: true` line means Claude doesn't run the skill on its own. The skill's command combines the plugin name and the skill name: `/my-first-plugin:hello`.

Step four, validation.

```bash
claude plugin validate ./my-first-plugin
```

Measured on December 11, 2026 with Claude Code 2.1.341, the command lists `skills: my-first-plugin:hello`. It also flags that the directory where plugins are submitted would refuse this folder without a `README.md` and a `LICENSE`, then ends with `✔ Validation passed`. Those directory checks don't change the result.

Step five, the launch.

```bash
claude --plugin-dir ./my-first-plugin
```

The `--plugin-dir` flag loads the plugin for one session without installing it. Run the skill there with `/my-first-plugin:hello`. After an edit on disk, `/reload-plugins` applies it to the running session.

For a larger plugin, Anthropic ships the `plugin-dev` plugin. Once it's installed, run `/plugin-dev:create-plugin` followed by a description of the plugin you want.

`claude plugin eval` works as a last check. It runs your test cases with and without the plugin and scores the difference. The logic matches [testing a skill before it ships](/en/resources/articles/claude-code-skills-ship-on-gut-feel).

`claude plugin details` gives a plugin's inventory and a token estimate. Measured on December 11, 2026 with Claude Code 2.1.341, using `claude --plugin-dir ./my-first-plugin plugin details my-first-plugin`, the test plugin shows one skill, no agent and no hook, and about 15 always-on tokens added to every session. The command states that these counts are estimates.

At this stage the plugin exists only on your machine.

## Which route gets a plugin to a whole team?

The docs give three routes: send the directory or a `.zip` to a few people, list the plugin in your own marketplace, or submit it to Anthropic's directory. With the second, teammates add your marketplace once, install the plugin by name and receive your updates.

A marketplace is a repository or directory with a `.claude-plugin/marketplace.json` file. Anthropic calls it a catalog and rules out the idea of a hosted store. Here is the example from the [publishing docs](https://code.claude.com/docs/en/plugins/publish), for a plugin named `deploy-helper`.

```json
{
  "name": "your-marketplace",
  "owner": { "name": "Your Name" },
  "plugins": [
    { "name": "deploy-helper", "source": "./" }
  ]
}
```

Once the file is in the repository, the plugin is published. No submission form. Run `claude plugin validate .` in the repository before you push.

Anyone who can clone the repository can install from it. Private repository, private marketplace.

On the user's side, two commands do it. The first runs once.

```bash
claude plugin marketplace add your-org/your-marketplace
claude plugin install deploy-helper@your-marketplace
```

From inside a session, one line does both: `/plugin install deploy-helper --marketplace your-org/your-marketplace`. It requires Claude Code v2.1.275 or later.

Updates don't ship on their own. Auto-update is off by default for your marketplace. Each user then runs `claude plugin update deploy-helper@your-marketplace`.

Another route is the shared code repository. At project scope, one of the install scopes Claude Code offers, the plugin is enabled for everyone who works in the repository, through the committed `.claude/settings.json`. Enabled doesn't mean downloaded. Each collaborator still runs `claude plugin install <name>@<marketplace> --scope project`, once per clone. Plan that settings file when you [install Claude Code across a team](/en/resources/articles/claude-code-installation-teams).

For a whole fleet, an administrator sets two keys together in managed settings. `extraKnownMarketplaces` registers the marketplace on each machine. `enabledPlugins` names the plugins to install and enable. Those settings arrive through three mechanisms, according to the [docs for organizations](https://code.claude.com/docs/en/plugins/org): server-managed settings, an MDM policy or a `managed-settings.json` file.

Through the same settings, an organization can allowlist or block marketplaces. The [Claude Code enterprise rollout](/en/resources/articles/claude-code-enterprise-rollout) guide covers managed settings in detail. Someone still has to decide who approves a skill before it leaves. That is the subject of [skills governance](/en/resources/articles/claude-code-skills-governance).

The whole team looks served. The route still has gaps.

## Where does a Claude Code plugin stop in a company?

A Claude Code plugin reaches Claude's own surfaces, on terms that change from one to the next. Stan sees two limits in sharing skills created in Claude Code. This is his view as a practitioner, with what the docs say next to it.

The first is about the tool. In Stan's words, translated: "Claude Code is great for creating skills and putting them in place, but the problem is that they're only compatible with Claude." He adds: "If your company only uses Claude, no problem. Otherwise, you have to be careful."

On the documentation side, the same plugin format also installs on claude.ai and [in Cowork](/en/resources/articles/claude-cowork-for-business), where a different set of components loads. Anthropic's [platform support table](https://claude.com/docs/plugins/platform-support) has the detail. Skills load in chat, in Cowork and in Claude Code. Agents and hooks are ignored in chat, except in a conversation with the unified Claude experience. A local MCP server gets the same treatment in chat: ignored. Put executables in a top-level `bin/` directory, and both chat and Cowork refuse the whole plugin.

Per the same page, a plugin can look complete in one place and partial in another.

Outside Claude, Claude Code skills follow the Agent Skills open standard (agentskills.io), which works across multiple AI tools according to the [skills docs](https://code.claude.com/docs/en/skills). Claude Code extends it with features of its own. OpenCode searches for skills in `~/.claude/skills` and `.claude/skills`, according to [its docs](https://opencode.ai/docs/skills/). The [Codex docs](https://developers.openai.com/codex/skills) list `.agents/skills` directories.

For the wrapper, OpenAI explains [how to submit a Claude Code plugin](https://developers.openai.com/plugins/guides/submit-claude-plugin): its portal converts `.claude-plugin/plugin.json` into `.codex-plugin/plugin.json`, and skills are kept with their `SKILL.md`, with references to Claude to be reworded. For a skills-only submission, commands and agents are to be converted into skills, and hooks removed before a public directory submission. To move to OpenAI, a plugin therefore needs a conversion, while a `SKILL.md` can be read by several tools.

The second limit is about the person. For Stan: "It works really well when you're a developer behind the screen." He goes further: "It's a system that will only work well for a developer, or someone sitting behind their screen, in control." And when the team gets wider: "But when you need something where you don't only have a developer […] or an agent […], it gets a bit more complicated."

Each person has steps to take, and the docs spell them out. A company rollout involves the marketplace owner, an administrator and each person who uses Claude Code, per the [marketplace hosting page](https://code.claude.com/docs/en/plugins/host-marketplace). In a private git marketplace added from Claude Code, each person needs read access to the repository, with credentials already stored on their machine. The same page describes three routes that need no git credentials: claude.ai organization settings, on a Team or Enterprise plan, a pre-populated plugins directory, and sources that need no git account, such as a zip archive, a public repository or a shared directory. Without an administrator, each person runs the add and install commands themselves.

The agent with no screen comes last. In `claude -p` and other non-interactive runs, `/plugin` doesn't run. Plugins already installed do load, and the Agent SDK loads them through its plugin option. The administrator's managed settings apply at startup, with installs running in the background: the plugin can be missing from the first turn, unless `CLAUDE_CODE_SYNC_PLUGIN_INSTALL=1` makes the run wait for the install. A container or CI runner that can't clone uses a pre-populated directory, set with `CLAUDE_CODE_PLUGIN_SEED_DIR`. It all depends on who configured what, per the [docs for organizations](https://code.claude.com/docs/en/plugins/org).

| Destination | Does the plugin arrive? | What the docs say |
| --- | --- | --- |
| Developer's machine, for you alone | Yes | Enabled in every project on this computer |
| Shared repository, for all its collaborators | Yes, after one install per person | The committed entry turns the plugin on without downloading it |
| Cloud session, including claude.ai/code | Not from your local settings | Go through your claude.ai account or server-managed settings |
| `claude -p` and CI | Yes: already installed, or installed by managed settings | Installs run in the background: the plugin can be missing from the first turn |
| claude.ai chat and Cowork | Partly | Skills load. Agents and hooks are ignored in chat |
| OpenCode | Skills yes, plugin not documented | Reads `.claude/skills` |
| Codex | Skills kept, plugin converted | `.agents/skills` directory, OpenAI portal |

Table built from the Anthropic, OpenCode and OpenAI documentation as read on December 11, 2026.

Find the row for each person and each agent on your team.

## What does Skillpack change when skills need to travel?

Skillpack, a project by The Vibe Company shown in its [portfolio](/en/portfolio/skillpack), touches both limits. On the tool side, one command installs an exact version of a skill into Claude Code, Codex and OpenCode. On the person side, agents sign in through Agent Auth, personal access tokens or the Skillpack MCP server, and each connection acts with the consenting member's rights.

It's an in-house project, so read this section as such. Stan introduces it like this: "So we built a project called Skillpack, which improves how skills get handed over."

According to [its website](https://skillpack.app/), Skillpack is an open-source (MIT license), self-hostable skills hub for Claude Code, Codex and OpenCode. It works as a private, versioned skills registry for a team. `SKILL.md` packages are shared across the organization, and the command installs an exact version.

```bash
skillpack install code-review --tools claude-code,codex,opencode
```

A lockfile records the version and the sha256. Skillpack's unit is the `SKILL.md` package. A plugin's unit is the whole directory, agents, hooks and MCP servers included. Skillpack is free, self-hosted or used on skillpack.app.

## FAQ

### Which command installs a plugin in Claude Code?

In a Claude Code session, type `/plugin install commit-commands@claude-plugins-official`. That form installs at user scope, meaning for you in every project on this machine, without a confirmation step and requires Claude Code v2.1.339 or later. From your shell, run `claude plugin marketplace add your-org/your-marketplace` once, then `claude plugin install deploy-helper@your-marketplace`.

### Where can you find Claude Code plugins?

Claude Code plugins live in marketplaces, which are catalogs of plugins. Claude Code adds Anthropic's official marketplace the first time you start an interactive terminal session, unless a managed policy blocks it. Browse it in the Discover tab of `/plugin` or on [Claude Marketplace](https://claude.com/marketplace/plugins).

### Can a Claude Code plugin be dangerous?

Yes. Whatever the tier of its marketplace, a Claude Code plugin you install can run code with your user privileges. The docs sort marketplaces into three tiers (official, community, third-party), and one published by a coworker or your organization is third-party.

### Does a plugin load in a cloud session?

Not from your computer. A cloud session, including one in the browser at claude.ai/code, doesn't load the plugins in your local settings. Add the plugin to your claude.ai account at claude.ai/customize/plugins, then start a new session.

### Do you need a marketplace to share a plugin?

No. You can also share a plugin by sending its directory or a `.zip`, with nothing published, and `claude --plugin-dir` loads it for one session without installing it. A marketplace adds install by name and delivery of your updates.

## Need help equipping your Claude Code teams?

Yes, if your skills have to reach people or agents the table leaves halfway. The Vibe Company takes business AI agents from POC to daily production for SMEs and mid-caps. That [AI agents in production](/en/ai-agents-in-production) offer includes versioned skills, maintained like code and connected to your tools. Bring the list of your destinations.

[Book a call with Stan Girard](https://cal.com/stangirard/thevibecompany)
