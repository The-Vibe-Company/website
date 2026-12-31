---
title: "MCP in 2026: what skills and WebMCP change for your agents"
seoTitle: "MCP in 2026: what skills and WebMCP change for your agents"
seoDescription: "MCP explained for business teams: the definition, how agents find and use tools, the December 2026 status of skills and WebMCP, and where to start."
slug: mcp-skills-webmcp-explained
translationKey: mcp-skills-webmcp
language: en
summary: "What MCP is, what the 2026-07-28 version changes, why MCP servers now ship skills with their tools, where WebMCP really stands, and where to start."
publishedAt: 2026-12-02
dateModified: 2026-12-30
complexity: intermediate
topics: AI Infrastructure, AI Agents
author: stan-girard
coverImage: /images/resources/mcp-definition-skills-webmcp/cover-mascotte.webp
coverAlt: "The Vibe Company mascot opens a toolbox and a booklet, linked by glowing wires to a browser window"
ogImage: /images/resources/mcp-definition-skills-webmcp/cover-mascotte.webp
---

MCP (Model Context Protocol) is an open protocol that different AI applications can use to connect to the same tools and data. MCP servers can send along skills that explain how to use those tools. WebMCP lets a website offer tools to agents in the browser.

A list of tools tells an agent what it can do. It says nothing about the right way to do it, the way your teams know.

This guide covers the definition, then the three changes of recent months, with the artefact, the status and what it means for your company.

*Updated December 30, 2026.*

## What is MCP, in practice?

MCP is a protocol, meaning a shared set of rules for exchanging messages. The [official documentation](https://modelcontextprotocol.io/docs/getting-started/intro) compares it to a USB-C port for AI applications.

The [architecture page](https://modelcontextprotocol.io/docs/learn/architecture) describes three roles. The host is the AI application. The client is the component inside the host that holds the connection to one server. The server is the program that exposes your capabilities: tools, which are functions the AI application can run, resources to read, and prompts, which are reusable instruction templates.

The client sends `tools/list` to find out which tools are available. It passes that list to the model. Say the model picks `list_articles`. The client invokes it with `tools/call`. The server runs the tool and sends the result back to the AI application.

A local server using STDIO typically serves one client. A remote server using Streamable HTTP typically serves many clients.

Anthropic launched MCP two years ago, as its [November 24, 2026 post](https://claude.com/resources/articles/skills-over-mcp-tasks-and-more) recalls. The standard is now hosted by the Agentic AI Foundation.

A separate guide helps you scope a first project: [AI agents for business](/en/resources/articles/ai-agents-for-business). The [MCP server security guide](/en/resources/articles/what-is-an-mcp-server) covers security and the pre-connection checklist.

An MCP is often the simplest way to talk to a system, without wiring up an API. APIs can still be more performant. They also let you do more. From my experience, in about 80% of cases, an MCP covers exactly what I need.

I really like the MCP servers from [Linear](https://linear.app/docs/mcp) and [Excalidraw](https://github.com/excalidraw/excalidraw-mcp), the drawing tool. I also build MCP servers for one of my products. Google's MCPs interest me too. Google announced the general availability of its Workspace MCP servers on November 24, 2026.

That leaves what changed this year, starting with the protocol itself.

## What changes with the 2026-07-28 version?

The 2026-07-28 version makes the protocol core stateless: the server no longer keeps a protocol session between two requests. It was released on July 28, 2026, according to the [official MCP blog](https://blog.modelcontextprotocol.io/posts/2026-07-28/), and follows revision 2025-11-25.

The [changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog) removes the `initialize` handshake and the `Mcp-Session-Id` header. Each request carries its protocol version and the client's capabilities. A new call, `server/discover`, becomes mandatory on the server side. It advertises the server's versions, capabilities and identity.

The version also sets up a formal extensions framework. An extension is an optional module, outside the protocol core, that both client and server have to support. Tasks leaves the core and becomes an official extension, alongside MCP Apps and Enterprise Managed Authorization.

On November 11, 2026, the MCP maintainers announced [two specification releases a year](https://blog.modelcontextprotocol.io/posts/mcp-release-cycle/), generally on the last Tuesday of March and September. Their target for the next release is March 30, 2027 (version 2027-03-30).

On December 17, 2026, [Swift SDK 1.0](https://blog.modelcontextprotocol.io/posts/swift-sdk-tier-1/) reached Tier 1. It fully supports the 2026-07-28 specification and implements the Skills extension. On December 18, 2026, Skills over MCP became generally available in Claude and Claude Code.

That extensions framework is the door skills came through.

## Why do MCP servers now ship skills?

MCP servers ship skills because the way a tool should be used matters as much as the tool. A skill is a folder of instructions that teaches an agent one way of working.

My reaction, on December 2, 2026: "There's a new version of MCP that is really interesting. Skills now come with MCPs, and I think that's really cool."

My reason fits in one sentence: "What's cool with MCPs is that you can bundle business rules, a bit of how you want people to use your MCP. It's not a CLI." A CLI is a command-line tool, and it runs whatever gets typed into it. The business rules travel with the tool.

[SEP-2640](https://modelcontextprotocol.io/seps/2640-skills-extension), the proposal that specifies the extension, states the original problem: "A server and the skill that teaches an agent to use it are versioned, discovered, and installed separately." The server on one side, its instructions on the other, each with its own version.

Skills over MCP entered public beta in Claude and Claude Code on November 24, 2026. [Anthropic's announcement](https://claude.com/resources/articles/skills-over-mcp-tasks-and-more) confirms general availability since December 18, 2026. The MCP Skills extension itself remains in Beta.

Skills over MCP is on by default for Pro, Max and Ultra. On Team and Enterprise, it’s off by default. Your organization can turn it on.

Claude loads a skill only when it's needed, which keeps context use low. Context is the model's working memory. This is [context engineering](/en/resources/articles/context-engineering-ai-agents) applied. Skills also update with the server. Your users have nothing separate to install.

The article on [Claude skills](/en/resources/articles/claude-code-skills-ship-on-gut-feel) explains what a skill is and one way to test it. Third-party skills from a public registry need a read before you enable them, as the guide to [OpenClaw's security risks for a business](/en/resources/articles/openclaw-for-business) shows.

What actually travels between the server and the agent is the next thing to see.

## What does a skill served over MCP look like?

A skill served over MCP is a folder that contains a SKILL.md file and optional supporting files. SKILL.md is a text file that starts with a header (YAML frontmatter). That header gives at least a name and a description, per the Agent Skills specification. The server exposes each file as an MCP resource, by convention under a `skill://` address.

Two methods are mandatory: `skills/list` to list the skills, `skills/get` to fetch one. Here is one `skills/list` entry, taken from the [official extension page](https://modelcontextprotocol.io/extensions/skills/overview):

```json
{
  "uri": "skill://code-review/SKILL.md",
  "frontmatter": {
    "name": "code-review",
    "description": "Review code using the team's checklist."
  },
  "resources": [
    {
      "uri": "skill://code-review/SKILL.md",
      "digest": "sha256:d2489d6c182e8df9c178563ff9f2eac7998a0c1bb1278c52a7fd5306e4259160",
      "size": 149
    },
    {
      "uri": "skill://code-review/references/checklist.md",
      "digest": "sha256:dbab2de7bf7db9cc95cb6ce681c3690b26184db39f75b958a0287ca6d9e24e20",
      "size": 65
    }
  ]
}
```

`uri` says where the skill lives. `frontmatter` repeats its name and description. `resources` is the manifest: every file is listed with its SHA-256 digest and its size in bytes.

The digest works as a seal. Reading SKILL.md is not enough to activate a skill. The host verifies the content and applies any required user approval. The server, for its part, declares the extension (`io.modelcontextprotocol/skills`) in its `server/discover` response.

On the user side, the [Claude Code documentation](https://code.claude.com/docs/en/mcp) shows the result. MCP skills there require Claude Code v2.1.331 or later. A skill's name is `<server>:<skill>`.

```text
/skills
/docs:pdf report.pdf

deny   Skill(mcp__docs__*)
deny   Skill(docs:pdf)
ask    Skill(mcp__docs__*)
allow  Skill(mcp__docs__*)
```

Type `/` or `/skills` to find skills. The second line runs the `pdf` skill of the `docs` server on the file report.pdf. In Manual mode, a prompt offers "Allow this version" to approve the version being loaded.

The last four lines are permission rules. Placed under `deny`, `Skill(mcp__docs__*)` blocks the skills of the `docs` server. `Skill(docs:pdf)` blocks just one. Under `ask`, the rule asks for your approval each time a skill loads. Under `allow`, it approves all versions. For the rest of the settings, see the guide to [Claude Code in the enterprise](/en/resources/articles/claude-code-enterprise-rollout).

One trap: the server has to support protocol revision 2026-07-28 or later.

Other hosts are following. A [community-maintained list](https://github.com/modelcontextprotocol/ext-skills/blob/main/docs/implementations.md) includes VS Code (GitHub Copilot), where the feature has been active by default since version 1.147, with per-server consent.

SEP-2640 is Final, yet the extension is at the Beta stage. Breaking changes are still allowed at that stage, according to the [working group notes](https://github.com/modelcontextprotocol/modelcontextprotocol/discussions/3502) of November 3, 2026. On that date, the TypeScript SDK shipped the extension (v2.4.0). Python and C# were merged and unreleased.

So far, everything happens on a server. WebMCP moves the scene into the browser.

## Does WebMCP turn a website into an MCP server?

Almost. WebMCP lets a web page expose tools to agents, from the browser. The [WebMCP specification](https://webmachinelearning.github.io/webmcp/) describes such pages as MCP servers that implement tools in client-side script instead of on the backend.

I see very good news here: "Now there are web MCPs: your website can directly expose an MCP when an agent is exploring your site. That is brilliant."

A WebMCP tool is a JavaScript function with a natural language description and a structured schema. The API lives under `document.modelContext`: `registerTool()`, `getTools()`, `executeTool()` and `waitForToolsUntil()`. Here is a minimal example, written for this article on the model of the spec:

```js
document.modelContext.registerTool({
  name: "list_articles",
  description: "List the public articles of this site. Read-only.",
  inputSchema: {
    type: "object",
    properties: { locale: { type: "string", enum: ["fr", "en"] } }
  },
  execute: async (input) => {
    /* your existing code, for example a fetch to your own API */
  }
});
```

`name` is the tool's identifier. `description` tells the agent what it is for. `inputSchema` describes the expected parameters. `execute` is the JavaScript function that gets called.

On status, stay careful. The text is a "Draft Community Group Report" dated December 1, 2026, published by the Web Machine Learning Community Group. Its editors come from Microsoft and Google. It states: "It is not a W3C Standard".

The [Chrome documentation](https://developer.chrome.com/docs/ai/webmcp) calls it a "proposed web standard". An origin trial is open from Chrome 149: a trial period a site signs up for to test an experimental feature. For a local test, enable the flag `chrome://flags/#enable-webmcp-testing`.

Three limits frame its use. The API is designed for local browser workflows with a human in the loop. A client or a browser must visit the site to know whether it has callable tools. The `tools` permissions policy defaults to `self`, which rules out cross-origin iframes.

The [Chrome changelog](https://developer.chrome.com/docs/ai/webmcp/updates) notes that `navigator.modelContext` is deprecated in Chrome 150 and removed in Chrome 152, in favor of `document.modelContext`. `waitForToolsUntil()` arrives with Chrome 160.

Tools in the page, then. Skills are not there yet.

## Can a website already hand its skills to agents?

Not yet through WebMCP. Skills are absent from the current API.

That is still where I see the web going: "Now that it comes with skills, you land on a site and you say: here is how to do something in an optimized way, and it's done right away, through the protocol."

For a website, that vision remains an open proposal. [Issue #161](https://github.com/webmachinelearning/webmcp/issues/161) of the WebMCP repository, "Proposal: Skills", dates from April 3, 2026. It carries the enhancement and backlog labels. It sketches a `registerSkill()` method and sums up the stakes: "Tools can tell agents what a site can do, but Skills tell agents how to do it well."

A real site shows where things stand in the field. Checked on December 2, 2026, The Vibe Company's website exposes a public MCP endpoint, `https://www.thevibecompany.co/mcp`. It offers three read-only tools: list_articles, read_article and get_booking_link. The server instructions state: "Public TVC content only. Tools never create bookings or modify data."

That server answers with protocol version 2025-06-18, older than 2026-07-28. The `skills/list` and `server/discover` calls return "Method not found". No skill is served there yet. Since October 30, 2026, the site also registers the same three tools in the browser through WebMCP, when `document.modelContext` (or the older `navigator.modelContext`) exists.

What exists today combines like this: an MCP server that serves your skills, and WebMCP for the tools in the page.

Table updated December 30, 2026.

| Case | Where the code runs | What the agent receives | Status in December 2026 | Sourced example |
| --- | --- | --- | --- | --- |
| MCP server (tools alone) | On a server, on the backend | Tools, resources, prompts | Version 2026-07-28 released on July 28, 2026 | The Vibe Company's website: 3 read-only tools, protocol 2025-06-18 |
| MCP server + skills | On the same server | The tools, plus skills (SKILL.md and supporting files) | SEP-2640 Final, extension at the Beta stage, generally available in Claude and Claude Code since December 18, 2026 | Shopify, setup.shopify.com/mcp: admin-graphql and editing-themes skills (community-maintained list) |
| WebMCP (tools in the page) | In the page, in client-side script | JavaScript tools with a description and a schema | Draft Community Group Report, outside the W3C standards, origin trial from Chrome 149 | The Vibe Company's website registers its 3 tools in the browser |
| WebMCP + skills (proposal #161) | In the page | Tools, plus guidance (`registerSkill()` strawman) | Open proposal, absent from the API | None: issue #161 only |

That leaves the choice of a first step.

## Where should your company start?

Start with a single read-only workflow, and write its skill before adding more tools. Six steps are enough.

1. Pick one to three workflows your teams repeat.
2. Write one SKILL.md per workflow: a name, a description, then your business rules.
3. Serve it from your MCP server with the Skills extension. The TypeScript SDK was shipping it on November 3 (v2.4.0).
4. Test in Claude Code with an `ask` rule: each skill load asks for your approval.
5. Keep tools read-only at first.
6. Reserve WebMCP for your public website. Test it with the Chrome flag.

In my practice: "In the sandboxes, you can connect MCPs, add environment variables, pre-install CLIs." A sandbox is an isolated environment where an agent works. The article on my [AI orchestrator](/en/resources/articles/ai-agent-orchestration) details that setup.

The skill teaches the agent the right way to use your tools. Write yours before the agent improvises.

## FAQ

### What is MCP in AI?

MCP (Model Context Protocol) is an open-source standard for connecting AI applications to external systems. An AI application, the host, connects to MCP servers that expose tools, resources and prompts.

### What is the difference between MCP and an API?

MCP [standardizes communication on top of APIs](https://www.redhat.com/en/topics/ai/what-is-model-context-protocol-mcp) without replacing them. I often find it easier to connect through MCP. Calling the API directly can be faster and give you access to more features.

### What is the difference between MCP and RAG?

[RAG](https://cloud.google.com/discover/what-is-model-context-protocol?hl=en) (retrieval-augmented generation) retrieves information relevant to your question and uses it to generate an answer. MCP gives AI applications a standard way to exchange messages in both directions with tools and data sources. That lets the application look up data and take action. You can use both together.

### Is WebMCP a W3C standard?

No, WebMCP is a "Draft Community Group Report" from the Web Machine Learning Community Group, dated December 1, 2026. The document itself says it is not a W3C Standard. Chrome offers it as an origin trial from version 149.

### Should you move to the 2026-07-28 version?

Yes if you want to serve skills to Claude Code, which requires a server that supports revision 2026-07-28 or later. For everything else, MCP provides a deprecation window of at least twelve months.

### Are skills served over MCP safe?

Skills served over MCP come with two controls. The manifest lists every file with its SHA-256 digest, and the host verifies the content and applies any required user approval before loading the skill. In Claude Code, `Skill(...)` rules placed under deny, ask or allow block a server's skills, require approval for them or approve them.

MCP is the open standard that connects your AI applications to your systems. Skills over MCP is generally available in Claude and Claude Code. The MCP Skills extension remains in Beta, and WebMCP is on trial in Chrome. This guide is for CTOs, lead developers and product or IT leads. For a project of [AI agents in production](/en/ai-agents-in-production) with The Vibe Company, expect €10,000 to €300,000 or €400,000 depending on scope.

To decide what to expose to your agents, [book a call with me](https://cal.com/stangirard/thevibecompany).
