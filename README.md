# AI Wrapped

A skill that lets your AI agent make your own year in review: what you did with it, when, how much it worked while you slept, and how you ask for things.

You get:

- **a page** of hand-drawn cards that plays by itself
- **one picture** to post
- **a short video**, 1080 by 1350, with no sound

![The page playing by itself](pictures/playing.gif)

![Eight of the cards](pictures/cards.png)

The person in the pictures is invented. So are their numbers.

## Install

You need Node 22 or newer, Python 3.9 or newer, and Google Chrome. The video also needs ffmpeg, plus Pillow and numpy for Python. Without ffmpeg you still get the page and the picture.

**Claude Code**

```bash
git clone https://github.com/justerification/ai-wrapped.git
mkdir -p ~/.claude/skills && cp -R ai-wrapped/ai-wrapped ~/.claude/skills/
```

**Claude app**

Download [`ai-wrapped.skill`](ai-wrapped.skill) and add it where the app lets you upload a skill. It can only read your records if it runs on your own computer.

**Codex**

```bash
mkdir -p ~/.agents/skills && cp -R ai-wrapped/ai-wrapped ~/.agents/skills/
```

Then ask your agent: *"Make my AI Wrapped."*

## What it reads, and where that goes

- It reads the records your agent keeps on your computer: `~/.claude` for Claude Code, `~/.codex` for Codex. It does not change them.
- The counting runs on your computer and goes nowhere.
- To work out things like what you spent time on, your agent then reads titles and some of your messages. What it reads goes to the company that runs your agent, the same as anything you type to it. You can say no to this part and still get the cards that need only numbers.
- The results are files in a folder you choose. One of them, `counted/private.json`, holds your own messages. Delete the `counted` folder when you are done.
- It never posts anything. Before you share the result, it asks what to keep private, checks for those names, and asks which cards to leave out.

Look at every card yourself before you post it. The check finds the names you listed and some common private things. It cannot know everything.

## Good to know

- **How far back it goes.** Claude Code in a terminal deletes conversations after 30 days unless you change `cleanupPeriodDays` in `~/.claude/settings.json`. Raise it now if you want a full year next time.
- **How sure the numbers are.** Days and messages are exact for the records on your computer. Hours are close. Which of the eight kinds of prompter you are is your agent's opinion, for fun.
- **You don't need to have made apps.** Lessons, letters and plans work just as well.
- **What has been tested.** Claude Code records on a Mac. The Codex part has been tried on very few records, and Windows and Linux have not been tried at all.
- **Other agents** work if you can export their history. See `ai-wrapped/references/other-agents.md`.

## Try it with invented records

```bash
mkdir -p ~/ai-wrapped-try
python3 ai-wrapped/scripts/make_sample.py ~/ai-wrapped-try/sample
python3 ai-wrapped/scripts/count.py count ~/ai-wrapped-try/counted --claude ~/ai-wrapped-try/sample
node ai-wrapped/scripts/studio.mjs new ~/ai-wrapped-try/page --sample
```

Then open `~/ai-wrapped-try/page/index.html`.

## Licence

MIT, see `LICENSE`. The typeface, Urbanist, has its own: the SIL Open Font License, in `ai-wrapped/assets/page/`.
