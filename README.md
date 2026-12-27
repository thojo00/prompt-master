# Mods for Claude Code

Two small mods that add a button above the prompt box in [Claude Code](https://code.claude.com/docs/en/overview). They work on their own, and share a line when you have both.

| Mod | What it does | Install |
| --- | --- | --- |
| [✦ Prompt Master](plugins/prompt-master/README.md) | Rewrites your rough prompt into a clearer, more precise one before you send it | `claude plugin install prompt-master --marketplace thojo00/prompt-master` |
| [≡ Catch Up](plugins/catch-up/README.md) | Gives you a quick overview of a chat you have lost track of: what is done, what is missing, what waits for you | `claude plugin install catch-up --marketplace thojo00/prompt-master` |

Run the install line in any shell, then start a new session. The mod is then active in every project. Each mod's own page has the steps for the desktop app, updating and uninstalling.

## Develop

Each mod is a folder of its own under `plugins/`:

```bash
claude plugin validate plugins/prompt-master
```

```bash
claude plugin test plugins/prompt-master
```

## License

[MIT](LICENSE)
