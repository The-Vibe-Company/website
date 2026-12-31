---
title: "Claude Desktop: free or paid, and should you install it?"
seoTitle: "Claude Desktop: free or paid, and should you install it?"
seoDescription: "Claude Desktop: find out what Anthropic's desktop app does, what's free or paid, how it differs from ChatGPT, and how to install it on your computer."
slug: claude-desktop-guide
translationKey: claude-desktop
language: en
summary: "What you can do for free in Claude Desktop, when a subscription makes sense, and how to install the app on Windows, Mac, or Linux."
publishedAt: 2026-12-29
complexity: beginner
topics: AI Adoption, Claude, Productivity
author: stan-girard
coverImage: /images/resources/claude-desktop/cover.webp
coverAlt: "Claude Desktop, Anthropic's application running on a computer"
ogImage: /images/resources/claude-desktop/cover.webp
---

Claude Desktop is Anthropic’s free app for chatting with Claude, its AI assistant, on Windows, Mac, or Linux. Stick with your browser for occasional questions. Install the app if you’d like a keyboard shortcut or access to local files through extensions. Cowork and Claude Code require a subscription.

*Updated December 29, 2026.*

Here’s what you need for each task.

- Ask occasional questions about notes in Google Drive or Slack: your browser is enough (Free).
- Open Claude with a keyboard shortcut: Claude Desktop with Quick Entry (Free).
- Give Claude access to a local folder or tool: Claude Desktop with an extension (Free).
- Organize a folder and get a summary of its contents: [Claude Desktop with Cowork](/en/resources/articles/claude-cowork-for-business) (paid).
- Edit code in your project: the Code tab in Claude Desktop (paid).

## What does Claude Desktop add to the browser experience?

You can bring up Claude with a keyboard shortcut while you’re reading a document in another window. Desktop extensions also let Claude work with tools and files on your computer.

Take a folder of research notes. Where do you keep it? If it’s in Google Drive, you can already connect Drive to [Claude in your browser](https://claude.ai). Like the Slack connector, it works on your phone and in the desktop app, too.

If the folder lives on your PC, you have a reason to install the app. A [desktop extension](https://claude.com/download) can give Claude access to those files.

Leave Claude running in the background. As you read through your notes on Windows or Linux, press `Ctrl+Alt+Space`. A small window pops up. Type your question there.

On a Mac, press Option twice.

The shortcut opens [Quick Entry](https://claude.com/docs/desktop/quick-entry). With macOS 14 or later, you can also share the window you’re reading or take a screenshot. Prefer to dictate your question? Enable the voice shortcut, then press Caps Lock.

## Is Claude free to use on a computer?

Yes, you can chat and install desktop extensions for free. Consider Pro if you keep hitting usage limits or want Cowork to take a task through several steps.

Free includes web search and memory across conversations. Claude can also create files and run code.

Anthropic sets a limit for each 5-hour window and another for the week. A long conversation or a large file can affect how soon you hit either limit. The model matters, too.

These are [Anthropic’s individual plan prices](https://claude.com/pricing) as of December 29, 2026. Anthropic quotes prices in dollars before tax. Prices can change.

| Plan | Monthly price | Usage and features |
|---|---|---|
| Free | $0 | Chat, connectors, and extensions with usage limits |
| Pro | $20 | More usage, projects, Cowork, and Claude Code |
| Max | $100 | 5 times the usage of Pro |
| Ultra | $200 | Includes chat, Cowork, and Claude Code |

Considering the annual Pro subscription? Anthropic lists it at $17 a month, but the amount you’ll pay up front is $200 for the year. Pro also gives you more models to choose from.

Back to that research folder. With [Cowork](https://claude.com/docs/desktop/install), you can ask Claude to organize the files and write a summary without uploading each document yourself. Keep the app open while Cowork works with files on your computer.

Cowork can read and write files only in folders you connect. If you’re [building AI agents for production use](/en/ai-agents-in-production), decide which folders each agent needs before granting access.

Since Free can already run code, you might wonder [whether Claude Code is paid](/en/resources/articles/claude-code-pricing). With Pro, open [the Code tab](https://code.claude.com/docs/en/desktop-quickstart) at the top of the sidebar, then choose a local environment and a project folder.

You can outline a change by [using Claude Code's plan mode](/en/resources/articles/claude-code-plan-mode) before handing off the task. Review the edits in the app. You won’t need a terminal. For the command-line option, follow [the steps to install Claude Code](/en/resources/articles/claude-code-installation-teams) in a terminal.

## Where can you download Claude for Windows or Mac?

Both installers are available from [Anthropic’s download page](https://claude.com/download). Windows users can also follow the link to the Microsoft Store.

Check the [system requirements](https://claude.com/docs/desktop/install) before downloading.

For a PC, you’ll need Windows 10 version 2004 (build 19041) or later. The Windows download is for x64 processors, and ARM64 on Windows 11; for ARM64 on Windows 10, Anthropic offers a separate ARM64 installer.

The Mac installer works with Intel and Apple Silicon. The app runs on macOS 13 Ventura or later. Cowork requires at least macOS 14 Sonoma.

1. Choose Windows or macOS on the download page.
2. Click Download.
3. Open the downloaded file to finish the installation.
4. Launch Claude from the Start menu on Windows or the Applications folder on Mac.
5. Sign in with your Claude account.

Planning to use Cowork on a work PC? Check your permissions before paying. Windows lets you install Claude without administrator privileges. If you do, even a Pro subscription won’t give you access to Cowork in the desktop app.

When [setting up Cowork on Windows](https://support.claude.com/en/articles/12622703-deploy-claude-desktop-for-windows), approve the Windows prompt with administrator privileges. Enable Virtual Machine Platform, then restart your PC.

## What are desktop extensions for?

An extension installs a program on your computer that connects Claude to a tool using an open standard called the Model Context Protocol (MCP). That program is an MCP server.

When you connect your calendar, [the MCP server](/en/resources/articles/mcp-skills-webmcp-explained) gives Claude access to your calendar’s tools.

The extension handles the technical setup. There’s no need to edit JSON files or manage dependencies yourself.

To [install a desktop extension](https://support.claude.com/en/articles/10949351-getting-started-with-local-mcp-servers-on-claude-desktop), open `Settings > Desktop app`. Click Manage next to Extensions. In the older interface, start at `Settings > Extensions` instead.

In Browse extensions, pick an extension Anthropic has reviewed. Click Install and fill in the requested settings.

A calendar is one possible connection. Extensions can also reach your email or your company’s internal wiki. Before you add one, decide which information Claude needs for the task at hand.

Extensions can give Claude access to local files, and a public report examines what the app itself may have read on your computer.

The [LiteLoaderCC report](https://github.com/LiteLoaderCC/claude-risk-control-report/blob/main/README.en.md) describes an encrypted module called umber-finch that reportedly collected computer information including usernames. On December 28, 2026, the authors said they had verified that stable version 20.3155.2 no longer contained the module on macOS arm64 and Windows x64.

## What’s different about ChatGPT?

OpenAI’s [ChatGPT download page](https://chatgpt.com/download/) highlights the app’s ability to use what’s on your screen as context. Claude Desktop can read files in a local folder through an extension.

- Choose ChatGPT to ask questions about what’s on your screen, in your emails, or in your screenshots.
- Choose Claude Desktop to read a local folder through an extension and open Claude with Quick Entry.
- Choose Cowork (paid) to have Claude organize your files and summarize your research.

According to [OpenAI’s pricing page](https://chatgpt.com/pricing/) on December 29, 2026, free accounts have file upload limits. ChatGPT Plus costs €23 a month and gives you more access to Codex. If you’re [comparing ChatGPT and Claude for business](/en/resources/articles/claude-vs-chatgpt-for-business), check which coding tools your developers would use.

## Which settings matter when installing Claude for a team?

Start with Windows installation permissions and the extensions people can use on their work computers. Company policies on the device override settings in Claude.

[Claude Team](https://claude.com/pricing) covers groups of 2 to 150 people. As of December 29, 2026, a Standard seat costs $20 a month on an annual plan or $25 if you pay monthly. Both prices exclude tax.

Team puts billing and administration in one place. By default, Anthropic excludes Team content from model training.

Team and Enterprise administrators can automate installation with MSIX packages on Windows or PKG installers on Mac. Owners can [manage public extensions](https://support.claude.com/en/articles/12702546-deploying-enterprise-grade-mcp-servers-with-desktop-extensions) and offer custom extensions. If your developers need the Code tab, plan for [rolling out Claude Code for enterprise teams](/en/resources/articles/claude-code-enterprise-rollout).

Start with the PC your colleague uses to write the research summary. For Cowork on Windows, install Claude with administrator privileges and enable Virtual Machine Platform. Then restart the PC. Check that your organization allows the extensions you need.

## FAQ

### Does Claude Desktop run on Linux?

Yes, Anthropic offers [Claude Desktop for Linux](https://support.claude.com/en/articles/10065433-install-claude-desktop) in beta for Ubuntu 22.04 LTS or later and Debian 12 or later. Both x64 and arm64 are supported. [Computer use](https://code.claude.com/docs/en/desktop#let-claude-use-your-computer) is unavailable on Linux. This feature lets Claude open your apps and control your screen.

The app can’t update itself, so Anthropic recommends its apt repository. Run these three commands to install Claude Desktop.

```bash
sudo curl -fsSLo /usr/share/keyrings/claude-desktop-archive-keyring.asc https://downloads.claude.ai/claude-desktop/key.asc
echo "deb [signed-by=/usr/share/keyrings/claude-desktop-archive-keyring.asc] https://downloads.claude.ai/claude-desktop/apt/stable stable main" | sudo tee /etc/apt/sources.list.d/claude-desktop.list
sudo apt update && sudo apt install claude-desktop
```

### Can you use the same account on the web and mobile?

Yes, use [the same Claude account](https://claude.com/download) on each device. Claude syncs your projects and conversations along with memory and preferences. Local Cowork sessions are the exception. You’ll find them on the device where you started them, even after signing in elsewhere.

### Where do you check for Claude Desktop updates?

On a Mac, open `Claude > Check for Updates` to [check for updates](https://support.claude.com/en/articles/10065433-install-claude-desktop). On Windows, select `Help > Check for Updates`. Both use the Stable channel by default. If you installed Claude through the apt repository on Linux, run `sudo apt update && sudo apt upgrade`.

### Why aren’t the tools from an installed extension showing up?

Restart Claude Desktop, then check your extension settings and API keys. To see which tools Claude can find, click the + button at the bottom of the chat box. Select Connectors to see the [connected MCP servers and their tools](https://support.claude.com/en/articles/10949351-getting-started-with-local-mcp-servers-on-claude-desktop).

[Book a call about installing Claude for your team](https://cal.com/stangirard/thevibecompany).
