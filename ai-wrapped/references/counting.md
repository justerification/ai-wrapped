# What each number means, and how sure it is

Tell the person which of these a card rests on. "Exact" still means exact for the records on this computer.

| number | how it is counted | how sure |
|---|---|---|
| Days, longest run | days with at least one message they typed | exact |
| Messages, busiest hour | messages they typed | exact, apart from automated runs that could not be spotted |
| Their hours | ten-minute blocks in which they sent something | close. It leaves out time spent reading, so it is on the low side |
| The agent's hours | from a message or a tool result to the agent's next step, each cut at ten minutes. Never the wait for the person | close. Say "about". Time spent waiting for a permission click can be inside it |
| Work while they were away | the agent's hours in a gap of three hours or more | close. Helpers side by side are each counted, so it can be more than the clock. Say so on the card |
| Most at once | conversations and helpers working at the same moment | close |
| Repeated phrases | the same words, up to six of them, ignoring capitals and full stops | exact, but the meaning needs reading |
| Kinds of work, style | your own reading | a judgement. Whole numbers only. Check 20 of your own answers again and say how many held |
| Files made | files the agent wrote, by type | rough. It has drafts and changed files in it |

## Mistakes to look for

- **Automated runs.** Left out are conversations started by a program, ones nobody typed in, and ones where the same long first message came five times or more with no reply. The numbers left out are printed. Then read the first messages of the 20 longest and 20 random conversations in `private.json`. If something there was not typed by the person, tell them, and leave those out by hand.
- **Copies.** A moved project or a continued conversation leaves the same records twice. They are dropped. If "copied files left out" is large, say so when you hand over.
- **Two ranges.** For people who use a terminal, their typed messages can go back further than the conversations. Then days and hours of the day cover longer than the agent's hours. Never compare the two on one card unless you count both again with `--from` set to the later date.
- **Travel.** Hours are in this computer's own time zone. Show them the busiest hour and ask if it looks like their day. Use `--tz` only if it does not, for example because they travelled or the records came from another computer.
- **Repeated phrases.** `after_a_fault` says how often a phrase followed a lost connection or an error. Read `came_after` for the rest. A phrase that is only a yes to a question is not a habit.
- **One strange day.** Open the biggest day before you put it on a card. It may be one long job.
