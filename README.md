# prompt-master

A Claude Code mod that rewrites a rough prompt into a clearer, more precise one before you send it.

## What it does

- **✦ Prompt Master button** in the row directly above the prompt box. Type a rough prompt, press the button, and the rewrite replaces your draft. Nothing is sent until you send it.
- **Cancel** stops a rewrite that is running and leaves your draft as it was.
- **Undo** puts your original text back. It goes away once you send.
- **Empty prompt box:** the button opens a small field in the row to type the rough prompt into.
- **`/pm <rough prompt>`** does the same from the keyboard (`/prompt-master` also works).
- **If the prompt box can't be filled**, or you typed something else while it was rewriting, the rewrite is shown in the row with Send, Put in prompt box, Copy and Dismiss, so your own text is never overwritten.

The rewrite keeps your intent and every concrete detail (paths, names, code, numbers), states the goal and what done looks like, and never answers the prompt or invents requirements. Slash commands and shell lines are left alone; a prompt that starts with a file path is rewritten like any other.

A rewrite usually takes one to three seconds. If the model does not answer within about 12 seconds (longer for long prompts), or is overloaded, the mod tries once more with another model: `haiku`, or `sonnet` if you chose `haiku`.

## Install

You need [Claude Code](https://code.claude.com/docs/en/overview), signed in. The mod has been run on versions 2.1.341 to 2.1.358; if you are on an older one, run `claude update` first.

### Terminal (macOS, Windows, Linux)

Run this in any shell. It installs the mod for your user, so it is active in every project:

```bash
claude plugin install prompt-master --marketplace thojo00/prompt-master
```

Then start a new `claude` session.

Already in a session? Type this at the prompt instead, answer `y` to add the marketplace, and press Enter to accept the user scope:

```
/plugin install prompt-master --marketplace thojo00/prompt-master
```

### Desktop app

1. Click **+** next to the prompt box, then **Plugins**.
2. Choose **Add marketplace** and enter `thojo00/prompt-master`.
3. Choose **Add plugin** for prompt-master.
4. Start a new session.

### Check that it works

Type a rough prompt such as `why is build failing` and press **✦ Prompt Master** above the prompt box, or run:

```
/pm why is build failing
```

If it says that Claude Code is not signed in, run `/login` and try again.

The button is drawn by Claude Code once it has loaded its mods, so it can appear a moment after the prompt box when a session starts. If it is still missing, send your first message: some sessions load mods only then.

### Update

```bash
claude plugin marketplace update prompt-master
```

```bash
claude plugin update prompt-master@prompt-master
```

### Uninstall

```bash
claude plugin uninstall prompt-master@prompt-master
```

## Settings

| Option | Default | What it does |
| --- | --- | --- |
| Rewrite model | `sonnet` | The model that rewrites your prompt: `opus` is the most careful; `haiku` and `sonnet` take about the same time. |
| Use recent conversation | on | Lets the rewrite read the last six messages, so it can spell out what "it" or "that bug" refers to. |

Change them in a session with:

```
/plugin configure prompt-master@prompt-master
```

Each rewrite is one small model call (two if the first gets no answer) on your own Claude Code account and counts towards your usage. Your rough prompt, and the recent messages when that setting is on, go to the model through Claude Code; the mod sends nothing anywhere else.

## Develop

```bash
claude plugin validate .
```

```bash
claude plugin test .
```

## License

[MIT](LICENSE)
