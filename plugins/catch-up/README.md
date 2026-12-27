# catch-up

A Claude Code mod for when you have lost track of a chat: one press gives you a quick overview.

## What it does

- **≡ Catch Up** sits above the prompt box, next to Prompt Master if you have that mod too.
- Press it and a pane beside the chat shows, in the language you write in:
  - **Right now**: what the chat is about and where it stands
  - **Done**: what has been achieved
  - **Missing**: what was asked for and is not done, failed, or was never checked
  - **Waiting for you**: questions, approvals and steps only you can take
  - **Good to know**: decisions, limits, and where things are
- If there is an obvious next step, it comes as a ready prompt with **Put in prompt box**. Nothing is sent until you send it, and text already in the box is never written over.
- **Refresh** writes the overview again; a note says when the chat has gone on since.
- **`/catch-up`** does the same from the keyboard.

Where no pane can be shown, the overview is drawn in the row above the prompt box instead.

## Install

You need [Claude Code](https://code.claude.com/docs/en/overview), signed in. Run this in any shell, then start a new session:

```bash
claude plugin install catch-up --marketplace thojo00/prompt-master
```

In the desktop app: click **+** next to the prompt box, then **Plugins**, **Add marketplace**, enter `thojo00/prompt-master`, and choose **Add plugin** for catch-up.

### Update

```bash
claude plugin marketplace update prompt-master
```

```bash
claude plugin update catch-up@prompt-master
```

### Uninstall

```bash
claude plugin uninstall catch-up@prompt-master
```

## What it uses

Each press is one model call (two if the first gets no answer) on your own Claude Code account, and counts towards your usage. It reads the chat's text and the names of the tools used, not what the tools returned, up to about 90,000 characters: the beginning and the newest part. The mod sends nothing anywhere else, and the overview is not added to the chat Claude reads.

The model is `sonnet` by default; `haiku` and `opus` can be chosen in the mod's settings.

## License

[MIT](LICENSE)
