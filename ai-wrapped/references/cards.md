# The cards

`cards.js` sets one thing, `WRAPPED`, with `title`, `name`, `palette` (`harbour`, `orchard`, `sorbet`, `sunset`) and `cards`. To use the person's own colours, add `colours: {sun: '#...', clay: ..., rose: ..., leaf: ..., sky: ..., grape: ...}`. Keep them bright, and light enough for black text.

## Choosing

Ten to fourteen cards, 60 to 90 seconds. Start with the cover, end with the picture. Two to four questions, spread out.

- Extremes and changes beat totals. "I went from 22 messages a day to 64" says more than "4,000 messages".
- What the agent did alone is the card people talk about.
- One card can be honest about something to do better. People like that one.
- Leave out a card that needs explaining. If a stranger cannot tell whether the number is big, it is not a card.
- Never two cards with the same colour side by side.

If the person did not want their messages read, use only `cover`, `days`, `months`, the busiest hour, `race`, `night`, most at once and `picture`.

## If they made no apps

Most people did not. Show what they did make or do. Take the first of these that is true and safe to show:

1. **A few things by name**, as a `things` card: a lesson, a speech, a plan for a trip, a spreadsheet that saved a day. Give each a character.
2. **A lot of one kind**, as a `many` card: "Claude helped me write [41] letters home", with 41 envelopes. `files_made_or_changed` in `numbers.json` helps, but it can be far off, because one file may hold many versions. Counting conversations is often better: "I sat down with Claude to write to parents [32] times."
3. **What they asked about**, as `things`: three to six subjects, such as tax, birdsong, Portuguese.
4. **What they used it for**, when every name is private: writing, checking, planning, working things out. No names needed.
5. **Something that got better**, as a `grew` card: from a first attempt to what it became.

Use the same choice for the last tile of the picture. The header says what it is: "my lessons", "letters home", "what I asked".

## Writing

- One sentence for each card with the number inside it, in the person's own voice, first person. "I went quiet for 7 hours. Claude did [9] hours of work."
- The big header (`word`) names the subject: "my hours", "small apps", "what I can do better". Never one vague word such as "guess" or "wow". Two short lines are fine: `['what I can', 'do better']`.
- Everyday words. No jokes at the person's cost unless they made them.
- Round what is not exact, and say "about". Put what a number leaves out in the `note`.
- The colour of the longest run and the tallest bricks is `clay`, which is orange in one set and red in another. Say "the coloured ones", or choose the set first.
- `[1,250]` makes a boxed number that counts up. `*word*` stops a line from breaking inside it. A card has room for one boxed number.

## Every card can have

`id` (a short name), `kind`, `bg` (`paper`, `sun`, `clay`, `rose`, `leaf`, `sky`, `grape`), `top: ['left', 'right']` (small capitals, `\n` for a new line), `ms` (how long it stays), `box` (the colour behind the number), `note` (a small line that comes last), `skip: true`.

## The kinds

| kind | what it needs | good for |
|---|---|---|
| `cover` | `words: ['my AI', 'wrapped']`, `cast` (8 characters), `line` | the start |
| `days` | `text`, `days` (the `dots` from `numbers.json`: 0 none, 1 a day, 2 the longest run) | how often |
| `months` | `text`, `months: [['Sep', 22], ...]`, `brick` (how many messages one brick is; aim for 8 to 26 bricks at most) | a change over time. Use weeks if there are fewer than three months |
| `question` | `word`, `top` (one text, on the right), `ask`, `options` (4), `answer` (0 to 3), `who`, `title`, `text`, then one of `bars: [['name', 34, '34%'], ...]` with `bar` (a colour), `hours` (24 numbers), or `type: 'detective'` for the kind of prompter | anything with a surprise in it |
| `things` | `word`, `things: [['character', 'Name', 'a few words'], ...]` (3, 4 or 6) | what they made or asked about |
| `race` | `text`, `lanes: [['robot', 'Claude', 214], ['mug', 'Me', 137]]` | the agent's hours against theirs. If theirs is the larger number, leave it out, or turn the sentence round and put `Me` first |
| `night` | `text`, `who` (`cat`), `walker` (`robot`, or the thing it was making) | work done while they were away |
| `many` | `text`, `who`, `count` (up to about 45), nothing else | most at once, letters written, coins |
| `grew` | `text`, `pairs: [['sketch', 'March', 'sprout', 'October'], ...]` (up to 3) | something that improved |
| `better` | `word`, `title`, `text`, `form: ['My first message next year:', 'This is for ____.']` | one thing to do better |
| `plain` | `text`, `who` | one sentence that fits nothing else |
| `picture` | `words`, `side`, `tiles` (four half tiles, then one wide one) | always last |

A half tile has `bg`, `big`, `text`, and one of `days`, `hours` or `who`. `first` puts a line above the big word. The wide tile has `bg`, `big`, `text` and `cast` (3 to 12 characters). Keep `big` under 11 letters on a half tile and under 4 on the wide one. Keep `text` under about 25 letters next to a character, dots or hours.

## Questions

The wrong options must be believable. Keep the answer out of the same place each time. In the video a question waits about three seconds, on the page nine.

## What kind of prompter

There are eight kinds, the same for everyone, so that people can compare. Do not add, drop or rename any. Pick one from how the person really asks. Use the numbers to guess, then read their conversations to decide. Say in the `note` that the eight kinds are for fun and not from a study.

| type | character | looks like |
|---|---|---|
| the planner, who writes it all down first | `map` | long first messages, files attached |
| the boss, who gives one order and leaves | `hat` | many conversations with one or two messages |
| the student, who asks how it works | `bag` | questions to learn from: what is, how does, explain |
| the detective, who checks and asks why | `lens` | tests the work, asks for proof, "why did you" |
| the judge, who picks from what is offered | `scales` | asks for options, then answers with a choice |
| the gambler, who says surprise me | `clover` | open requests, "you decide", little said about what is wanted |
| the talker, who thinks out loud | `bubble` | long loose messages, changes of mind half way |
| the sculptor, who shapes it bit by bit | `vase` | many short messages in each conversation |

Student and detective are easy to mix up: the student wants to understand, the detective wants to be sure. If two fit, name the stronger one and mention the other in `text`.

On the card, `type: 'detective'` shows all eight, and theirs gets its colour. Leave `who` out and the right character comes by itself. The question itself still has four `options`: the right one and the three that a friend might guess.

## The price card

Only if they want it. Look up today's public prices for each model on the maker's own price page, never from memory, and write `prices.json`: `{"currency": "USD", "from": "the page", "date": "today", "models": {"claude-opus-5-6": [in, out, cache write 5 minutes, cache write 1 hour, cache read]}}`, in money for each million tokens. Count again with `--prices`. The card must say it is not their bill, and what one coin stands for. It includes automated runs. Some employers would not like this card, so tell them that.

## Work and school

Tell the person when a card could cause trouble for them at work: letting an agent write about pupils, patients, clients or colleagues, a lot of hours on private things in office time, or work at 3am. Let them decide.
