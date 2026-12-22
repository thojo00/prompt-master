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

You need [Claude Code](https://code.claude.com/docs/en/overview), signed in. The mod has been run on versions 2.1.341 and 2.1.352; if you are on an older one, run `claude update` first.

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

If it says "The model could not be reached", your sign-in has probably expired: run `/login` and try again.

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
| Rewrite model | `sonnet` | The model that rewrites your prompt: `haiku` is fastest, `opus` the most careful. |
| Use recent conversation | on | Lets the rewrite read the last six messages, so it can spell out what "it" or "that bug" refers to. |

Change them in a session with:

```
/plugin configure prompt-master@prompt-master
```

Each rewrite is one small model call on your own Claude Code account and counts towards your usage. Your rough prompt, and the recent messages when that setting is on, go to the model through Claude Code; the mod sends nothing anywhere else.

## Develop

```bash
claude plugin validate .
```

```bash
claude plugin test .
```

## License

[MIT](LICENSE)
