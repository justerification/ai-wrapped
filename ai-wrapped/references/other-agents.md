# Agents other than Claude Code

The page, the picture, the video and the checks do not care which agent is running them, or which agent the records came from. Only the counting does.

**Codex.** Read from `~/.codex` (or `CODEX_HOME`). This part has been tried on far fewer records than the Claude Code part, so check a few days by hand. There is no price card for Codex: tokens are not counted.

**Anything else.** Find where the agent keeps its history. If it cannot be found, ask the person to export it. Then write a small script that turns it into one line of JSON for each thing that happened, and run `python3 SKILL/scripts/count.py count ME/counted --events ME/events.jsonl`:

```
{"time": "2026-10-01T09:00:00Z", "session": "a1", "who": "me", "text": "plan my week", "project": "home", "title": "Weekly plan"}
{"time": "2026-10-01T09:00:40Z", "session": "a1", "who": "ai", "text": "Here is a first version."}
{"time": "2026-10-01T09:01:10Z", "session": "a1", "who": "tool"}
```

- `time`, `session` and `who` (`me`, `ai` or `tool`) are needed. Use `me` only for what the person typed.
- Add `"helper": true` for work by a helper, `"fault": true` on a message that came right after a lost connection or an error, and `"file": "path"` when a file was written.
- If there are only the person's messages and no times for the agent, leave out every card about the agent's hours. Do not guess them.

**Records from more than one agent.** Name each one: `--claude ~/.claude --codex ~/.codex --events ME/events.jsonl`. Once you name one, only the named ones are read.

On the cards, say the name of the agent they really used. The prompter types and the other cards work for any of them.

To use this skill in Codex, put its folder in `~/.agents/skills/`. Other agents that read `SKILL.md` files have a folder of their own for them.
