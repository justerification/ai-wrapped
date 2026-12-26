# Checks

Do these yourself, and look at the pictures. A check that passes only means it found nothing.

- **fit** goes through every card and every answer on eight sizes. The first size is the video and must be clean. If text is too long, make the sentence shorter. Do not make the letters smaller.
- **leave** looks at every single thing on every card and names anything that would be left standing when the card slides away.
- **film** takes 14 pictures of a real change, one row for each. Look for: anything that stops half way, jumps back, flashes, lies on top of something else, or a card that starts before the old one has left. It films the shape of the video. Put `W=390 H=780` before the command to film a phone too. Film at least the cover, an early skip, a question being answered, going back, and any card with a new character. A stall of over 150 ms is worth finding.
- **strip** takes exact moments, for looking closely at one card: `COLS=4 strip ME/page out.png 2:300 2:900 2:2500 2:4500`.
- **controls** taps, holds, swipes and uses keys, and tries it with reduced motion.
- **video** looks for flicker by itself. If it finds odd pictures it saves them next to the video, each one between its neighbours. Something missing from the middle one is a real fault: make the video again. Then take pictures from the finished video and look at them: `ffmpeg -i video.mp4 -vf "fps=1/2.5,scale=200:-1,tile=8x5" -frames:v 1 look.png`
- **private** must be clean after the last change, not only the first.
- **clean** closes any browser that was left behind. On a Mac a left-over one can stop the person's own Chrome from opening. Run it last, always, and also after something failed.

The video starts almost empty, so tell them to use the picture as its cover when they post it.

If Chrome is somewhere unusual, set `CHROME` to its path. The same goes for `FFMPEG`.
