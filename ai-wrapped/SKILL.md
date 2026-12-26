---
name: ai-wrapped
description: Makes a person's own "AI Wrapped" or year in review from the records their AI agent keeps on their computer (Claude Code or Codex, or any agent whose history can be exported). Counts days, hours, messages, what the agent did alone and how the person asks, then makes a page of wobbly hand-drawn cards that plays by itself, one picture to post and a short video. The files stay on their computer. Use it whenever someone asks for an AI Wrapped, a Claude Wrapped or Codex Wrapped, a year in review of their AI use, "my year with Claude", "how did I use AI this year", or wants their coding agent stats turned into something fun to share.
compatibility: Needs Node 22 or newer, Python 3.9 or newer and Google Chrome (or Chromium or Edge). The video also needs ffmpeg, and its flicker check needs Pillow and numpy. Made and tested on a Mac.
---

# AI Wrapped

You are making a small gift: a person's own year with an AI agent, told in about a dozen cards with one true number each. It should make them smile and be safe to show other people.

Three things matter most:

1. **Private first.** Ask what must stay private before you show or write anything from their records. The skill's own files stay on this computer. Nothing is published or posted, ever, unless they ask for that in so many words.
2. **True.** Every number comes from the counting, and you say how sure each one is. If a joke needs a number to mean something, check that it really means it.
3. **Show it early.** People know what they like when they see it. Get a rough version moving, then shape it with them.

Talk in plain, everyday words. Say "conversation", not "session", and "helper", not "subagent".

`SKILL` below means the folder this file is in. `ME` means the person's own folder for this, for example `my-ai-wrapped` in the folder they are working in. Never write into `SKILL`.

## 1. See what there is

Run these, and tell the person in one or two lines what is missing and what it costs them:

```
node --version && python3 --version && ffmpeg -version | head -1 && python3 -c "import PIL, numpy"
```

No Chrome or Node: stop and help them install it. No ffmpeg: carry on, there will be a page and a picture but no video. No Pillow or numpy: carry on, the video cannot be checked for flicker by itself. Do not install anything without asking.

## 2. Ask what stays private, before counting

Ask these before you look at any titles or messages. If you have a tool for asking questions, use it.

First tell them plainly what will happen: the counting runs on this computer and prints only numbers. After that you will read titles and some of their messages to judge them, and what you read goes to the company behind you, in the same way as this chat. If they do not want that, stay with the numbers: skip step 4 and make the cards that need only counts.

- **Who will see it?** Only them, friends and colleagues, or anyone online.
- **What must never appear?** Say the safe defaults first, so they only add to them: names of employers, clients and other people, money, health, family, and anything they typed word for word.
- **Names to hide.** Ask them to list companies, clients, people and projects that must not show.

Write the names into `ME/private-words.txt`, one a line. Until they have answered, treat everything as private.

The defaults hold even if they forget to mention something. If you later find a client, a health question or a money matter, leave it out without describing it in a file, and add the name to the list. Quote the person only after they have said yes to that exact quote.

## 3. Count

```
python3 SKILL/scripts/count.py count ME/counted --from 2026-01-01 --to 2026-12-31
```

This reads Claude Code and Codex records if they are there. For anything else read `references/other-agents.md`. It prints numbers only. Titles and messages go to `ME/counted/private.json`, which stays on the computer and is never shown as it is.

**Look at how far back it goes first.** Claude Code in a terminal deletes conversations after 30 days unless a setting is changed, so many people have about a month. Name the Wrapped after the time it really covers: "My December with Claude", not "My 2026". If the setting is low, offer to raise it so that next year's covers more. It is `cleanupPeriodDays` in `~/.claude/settings.json`. Change it only if they say yes.

Fewer than about 30 conversations or 10 active days: say so, and suggest five or six cards instead of twelve.

Then read `references/counting.md`. It says what each number means, how sure it is and which mistakes to look for.

## 4. Read, and work out what it means

The best cards are not in the counts. For these you have to read:

- **What they spent time on.** Go through `conversations` in `private.json` (longest first, until you have covered about nine tenths of the hours) and write `ME/counted/sorted.json`: `{"conversation id": {"kind": "lesson plans", "project": "a name or empty"}}`. Use 5 to 8 kinds, named in the person's own words. Give health, money, family and anything on their list the kind `private`. Go by the first message, because a title can be wrong. Private ones stay inside the totals, which give nothing away, but never name them: if the bars do not add up to 100, write "smaller things took the rest". Then run `python3 SKILL/scripts/count.py sorted ME/counted`.
- **How they ask, and one thing to do better.** Run `python3 SKILL/scripts/count.py read ME/counted --n 40` and read `ME/counted/to-read.md` closely. Conversations marked private are left out of it. Count what you claim: "in 14 of the 40 I read". If you reword the sentence later, count again.
- **What they typed most.** Open `phrases` in `private.json`. Before you make a joke of one, read what came before it each time. "try again" is often a lost connection, not impatience.
- **What the agent did alone.** Open `away`, and check that the work was something they had asked for.

If they have a lot of records and you can send helpers, ask before you do, because it costs them.

## 5. Make the first version, and show it

```
node SKILL/scripts/studio.mjs new ME/page
```

Write `ME/page/cards.js`. `ME/page/cards.sample.js` is a full example with an invented person. Do not reuse its numbers, name or sentences. Read `references/cards.md` first: it has every kind of card, how to write the sentence, and **what to use when someone made no apps**, which is most people.

- **Characters.** Match the general ones to the person's own things, then draw two to five new ones for the things that are most theirs. See `references/characters.md`. This is what makes it feel like their own.
- **Colours.** `node SKILL/scripts/studio.mjs colours ME/page ME/colours.png` shows their own cards in all four sets. Let them pick, or make a set from colours they name.

Then check it, look at every card yourself, and show them:

```
node SKILL/scripts/studio.mjs fit ME/page
COLS=5 WIDTH=300 node SKILL/scripts/studio.mjs strip ME/page ME/look.png 0:3500 1:4500 2:4500 3:2500 3:7500
node SKILL/scripts/studio.mjs onefile ME/page "ME/first version.html"
```

`fit` says what does not fit. `strip` takes pictures of exact moments: 3:7500 is card 3 after 7500 ms, and cards count from 0. A question shows its answer by about 7500. `onefile` makes one page they can open. Ask what looks off, fix that, then go on.

## 6. Agree which cards to show

Before anything is made for posting:

```
python3 SKILL/scripts/private.py ME
```

It must be clean, or every line it prints must be something the person has agreed to. Then show them all the cards, with `strip` or the page, and ask which to leave out or change. Say how sure each number is, and point out any card that could cause them trouble. For a card they leave out, add `skip: true` to it. The finished page then has no trace of it. Check that no other card or tile still tells what they left out.

## 7. Make the finished things

Run the checks, and look at the pictures they make yourself. In the `film` line, change the card numbers to fit theirs: `3:2500:1` answers a question, so card 3 must be one.

```
node SKILL/scripts/studio.mjs fit ME/page
node SKILL/scripts/studio.mjs leave ME/page
node SKILL/scripts/studio.mjs controls ME/page
node SKILL/scripts/studio.mjs film ME/page ME/film.png 0:3500:next 1:700:next 3:2500:1 4:3000:back
node SKILL/scripts/studio.mjs picture ME/page "ME/card to post.png"
node SKILL/scripts/studio.mjs onefile ME/page "ME/my AI Wrapped.html"
node SKILL/scripts/studio.mjs video ME/page "ME/my AI Wrapped.mp4"
python3 SKILL/scripts/private.py ME
node SKILL/scripts/studio.mjs clean
```

The video takes one to three minutes, so run it in the background if you can. Read `references/checks.md` for what to look for. **Never call a movement done from still pictures.** Look at the film, and at pictures taken from the finished video.

If you change a card after this, make all three again. They are three copies of the same thing.

## 8. Hand it over

Give them the page, the picture and the video, and tell them:

- which numbers are exact, which are close, and which are your judgement
- what you left out and why, in general words
- that nothing has been posted or sent, and that the `counted` folder holds their private messages. Offer to delete it.

If they want words for a post, write a short plain draft for them to change. They post it themselves.

## To try it without anyone's records

`python3 SKILL/scripts/make_sample.py SOMEWHERE` makes four months of invented records, and `new ... --sample` makes a finished page about an invented person. Count the invented ones with `--claude SOMEWHERE`.

The typeface is Urbanist, under the SIL Open Font License. Its licence is in `assets/page/`.
