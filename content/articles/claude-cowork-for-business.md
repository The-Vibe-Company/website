---
title: "Claude Cowork for business: delegate a task without drift"
seoTitle: "Claude Cowork for business: delegate a task without drift"
seoDescription: "Claude Cowork for business: limit access, write a clear brief, review the plan and check the result so the task you delegate stays on course."
slug: claude-cowork-for-business
translationKey: claude-cowork
language: en
summary: "Follow one office task from granting Claude access to reviewing the result, with the instructions and checks that keep Cowork on course."
publishedAt: 2026-12-31
complexity: beginner
topics: AI Agents, Claude, Productivity
author: stan-girard
coverImage: /images/resources/claude-cowork/cover.webp
coverAlt: "Folder of documents linked through two checkpoints to a summary examined under a magnifying glass"
ogImage: /images/resources/claude-cowork/cover.webp
---

Give Claude Cowork copies of the notes you want summarized and name the people who'll read the draft. Ask to approve the plan before Claude changes any files. Otherwise, it may start right away. Have someone compare the summary with the notes before sending it out.

*Updated December 31, 2026.*

Suppose you're getting ready for an internal meeting about customer feedback. The notes disagree. That's what you want to discuss. You'd like to put the relevant passages side by side in the meeting so the team can work out why the accounts differ.

## What makes a good first task for Claude Cowork?

Claude Cowork can carry out a series of steps for you without a terminal. Start with a piece of office work you can check against the original files, such as a feedback summary that cites the notes behind each point.

In chat, you might talk through ways to group the feedback. With [Cowork](https://support.claude.com/en/articles/13345190-get-started-with-claude-cowork), you can hand Claude the job of reading the notes and creating the document in your working folder. You can then preview the draft in the session or download a copy.

If you're comparing Cowork with [other kinds of AI agents for business](/en/resources/articles/ai-agents-for-business), picture a colleague asking where a particular point came from. What would you need to find it without reading the whole folder again? A filename and a short passage might do. Put both in the brief.

Part of [putting AI agents into production](/en/ai-agents-in-production) is deciding where each assignment ends. Here, Claude stops at the draft. The reviewer decides whether it's ready for the team and sends it out.

## Which files and apps should Claude have access to?

Give Claude a folder just for the meeting. Put copies of the relevant notes there, strip out sensitive details and keep backups of the originals elsewhere.

Claude can edit local files it can read. It can also delete them permanently. [Anthropic's safety guide](https://support.claude.com/en/articles/13364135-use-claude-cowork-safely) draws a distinction between file access and computer use. In a cloud session, direct access to local files stops at the folders you connect. Computer use can reach further. Leave it off for this assignment.

The desktop installation guide can help if you're still [working out which Claude to download](/en/resources/articles/claude-desktop-guide). On Windows or macOS, keep Claude Desktop open and connected while Claude needs the notes.

Check where the session runs, too. In a cloud session, Anthropic processes files on its servers even when Claude opens them from your laptop.

Your earlier conversations can also shape the summary. Cloud sessions share memory with chat, so details from the task can carry back into later conversations too.

To work without memory, turn off Memory in the + menu before sending the first message. That choice sticks for the task.

In the same menu, review the connectors that give Claude access to your apps. Skip email for this draft. If your team is considering extensions, review [how Model Context Protocol connects AI to tools](/en/resources/articles/mcp-skills-webmcp-explained) before deciding which permissions to grant.

## What should the brief say about conflicting notes?

Ask Claude to show where the accounts differ and cite the notes behind each view. Name the readers and specify which files to read and where to save the draft.

Stan Girard put it this way when discussing the time it takes to brief agents in general.

“These days, if you want to give agents tasks, you have to take the time. It's all very well to write 50,000 tickets, but if you don't explain exactly what you want…”

Choose Cowork in the message box if it's available. If you no longer see separate Chat and Cowork options, any conversation can take the assignment.

**Example brief to adapt**

> Prepare a customer feedback summary for the team attending an internal meeting. Read only the copies of the meeting notes in the Feedback folder. Leave the source files unchanged.
>
> Show me your plan before you create or change any files. Wait for my approval.
>
> Once I approve, create a document called Summary in the Feedback folder. Group the feedback by topic. For each point, include the source filename and the passage that supports it. Where the notes conflict, present each account separately with its source. Leave the question open for the meeting.
>
> Don't send anything to anyone. A person will review the document before it goes out.

As [Claude Academy](https://academy.claude.com/fr/tutorials/delegating-your-first-task-in-claude-cowork) explains, Claude waits for approval when you ask to see the plan first. If you're used to [using plan mode in Claude Code](/en/resources/articles/claude-code-plan-mode), bring the same scrutiny to the verbs in this plan.

Take the difference between flagging a disagreement and resolving it. A plan to search email for a deciding piece of evidence would go beyond the brief. Ask Claude to drop that step. Check that the revised plan keeps both accounts in view before you approve it.

## Which permission settings keep you involved?

Use Manual for the summary so you can answer approval requests yourself. You can change modes in the message box as Claude works.

This table follows [Anthropic's guide to approvals](https://support.claude.com/en/articles/13345190-get-started-with-claude-cowork). In the new interface, the message box offers Manual and Auto.

| Mode | What happens | What to check |
| --- | --- | --- |
| Manual | Claude pauses when an action needs your approval. | Choose Allow or Deny for each request. |
| Auto | An automated check can miss risky actions. | Connector tools set to Always allow bypass the check unless the connector flags them as destructive. |
| Skip | Claude proceeds without pausing or running automatic checks. | Connector tools set to Always ask still require your approval. |

If email needs to stay connected, open the connector's Permissions tab and look for the tool that sends messages. Choose Always ask if it's available. Anthropic is introducing the option gradually. On Team and Enterprise, your organization's settings come first.

That covers the sending tool alone. Claude could still retrieve the same information with a different tool. Check separately which tools can read correspondence and which can send messages in your name.

## Where might the task drift, and what should you check?

Watch for files or sites you didn't mention as you follow Claude's progress. Stop the task immediately if something looks wrong.

Speaking about agents working on longer assignments, Stan Girard noted a tendency to stray. “When you're doing long tasks, sometimes it drifts a little.”

For the feedback summary, even a web search would be a reason to stop. The notes set the limits. If Claude flags a gap as it works, you can steer it toward recording the open question for the meeting.

Open the draft alongside the Feedback folder. Pick a point in the summary and read the cited passage with the sentences around it. Did the original request depend on a condition? Make sure that qualification survived the edit.

Now start from the notes. Find a reservation you think the team should hear and look for it in the draft. This catches omissions you might miss if you followed only the citations in the draft. Restore any missing context before you share the file.

## When should you schedule the summary or involve another team?

Schedule the draft once you know where the notes will come from and who can check each run. Keep sensitive data out of the folder and let the reviewer handle distribution.

Type `/schedule` in the task or choose Scheduled in the sidebar. Your laptop can be off when a scheduled cloud task starts. To read the local Feedback folder, Claude still needs the desktop app open and connected.

Before inviting another team, check the [Team and Enterprise settings](https://support.claude.com/en/articles/13455879-use-claude-cowork-on-team-and-enterprise-plans). Cloud access has its own switch. Run Cowork in the cloud is on by default for Team and off by default for Enterprise. Enterprise owners can use groups and custom roles to limit Cowork access to specific teams.

By default, members of those organizations approve each connector tool with write access on a per-task basis. Scheduling changes that rule. A scheduled run can still use an Always allow preference you saved earlier.

If you're also [rolling out Claude Code across an enterprise](/en/resources/articles/claude-code-enterprise-rollout), review the permissions developers need separately. For the feedback meeting, stick to the folder of copies.

Before the meeting comes around again, name the person who'll check the conflicting accounts against the notes. Pause the schedule if nobody's available.

## FAQ

### What is Cowork in Claude?

Claude Cowork lets you hand off office work that takes several steps without having to open a terminal. Tell Claude what you want it to produce and it draws up a plan. The [types of files Claude can produce](https://support.claude.com/en/articles/13345190-get-started-with-claude-cowork) include formatted documents, PowerPoint presentations and Excel spreadsheets with working formulas.

### What does Claude Cowork cost?

Claude Cowork comes with paid Claude subscriptions. As of December 31, 2026, [Anthropic](https://claude.com/pricing) lists Pro at $20 a month if you pay monthly or $17 a month if you pay $200 up front for the year. Max costs $100 a month and Ultra costs $200 a month. Prices exclude applicable taxes. For developer budgets, see [a breakdown of Claude Code pricing](/en/resources/articles/claude-code-pricing).

### Is Claude Cowork free?

No, Claude Cowork requires Pro, Max, Ultra, Team or Enterprise. You can't hand off or schedule tasks with the [Free plan](https://claude.com/pricing). If you get Claude through work on Team or Enterprise, an organization owner can turn off Cowork even with a paid subscription.

### What's the difference between Claude and Cowork?

In a regular chat, you guide Claude one prompt at a time. With Claude Cowork, you can delegate the sequence of steps. The [new Claude interface](https://support.claude.com/en/articles/13345190-get-started-with-claude-cowork) brings these together on Pro, Max and Ultra. Team and Enterprise organizations get the combined experience when they enable Chat and Cowork unified.

### Does Claude Cowork work on Windows?

Yes, every paid plan includes Claude Cowork in [Claude Desktop](https://support.claude.com/en/articles/13345190-get-started-with-claude-cowork) for Windows. Leave the app open and connected for access to files on your computer. If you close your laptop, a cloud session can keep going, but Claude can't reach local files while the app is offline.

[Talk to Stan Girard about the first task you'd like to delegate](https://cal.com/stangirard/thevibecompany)
