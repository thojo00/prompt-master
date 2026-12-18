# prompt-master

A Claude Code mod that rewrites a rough prompt into a clearer, more precise one before you send it.

## What it does

- **✦ Prompt Master button** in the row directly above the prompt box. Type a rough prompt, press the button, and the rewrite replaces your draft. Nothing is sent until you send it.
- **Undo** puts your original text back. It goes away once you send.
- **Empty prompt box:** the button opens a small field in the row to type the rough prompt into.
- **`/pm <rough prompt>`** does the same from the keyboard (`/prompt-master` also works).
- **If the prompt box can't be filled**, or you typed something else while it was rewriting, the rewrite is shown in the row with Send, Put in prompt box, Copy and Dismiss, so your own text is never overwritten.

The rewrite keeps your intent and every concrete detail (paths, names, code, numbers), states the goal and what done looks like, and never answers the prompt or invents requirements. Slash commands and shell lines are left alone.

## Install

At the prompt of a terminal session:

```
/plugin install prompt-master --marketplace thojo00/prompt-master
```

From a shell:

```bash
claude plugin install prompt-master --marketplace thojo00/prompt-master
```

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `thojo00/prompt-master`, then Add plugin.

Answer `y` to add the marketplace, then pick a scope (user is the default).

This repository is private: installing works only for people who can read it on GitHub and whose machine already holds a git credential for github.com (an SSH key, or `gh auth login` then `gh auth setup-git`).

## Settings

| Option | Default | What it does |
| --- | --- | --- |
| Rewrite model | `sonnet` | The model that rewrites your prompt: `haiku` is fastest, `opus` the most careful. |
| Use recent conversation | on | Lets the rewrite read the last six messages, so it can spell out what "it" or "that bug" refers to. |

Each rewrite is one small model call billed to your session.

## Develop

```bash
claude plugin validate .
```

```bash
claude plugin test .
```
