#!/usr/bin/env python3
"""private.py <folder> : looks through everything that could be shown or posted for things the person wants kept private.
Reads <folder>/private-words.txt, one word or name a line. Also looks for shapes that are private for most people. Reads only, changes nothing."""
import os, re, sys, unicodedata
folder = sys.argv[1]; words = []; wf = os.path.join(folder, 'private-words.txt')
if os.path.exists(wf): words = [w.strip() for w in open(wf, encoding='utf-8') if w.strip() and not w.startswith('#')]
SHAPES = {'an email address': r'[\w.+-]+@[\w-]+\.[a-z]{2,}', 'a folder on this computer': r'(/Users/|/home/|[A-Z]:\\\\?Users)[^\s"\'<]*', 'something like a key': r'\b(sk-|ghp_|xox[bp]-|AKIA)[\w-]{8,}', 'a phone number': r'(?<![\w.,])\+\d[\d ()-]{8,}\d', 'a web address': r'https?://(?!www\.w3\.org)[^\s"\'<)]+',
  'an amount of money (fine on the list price card, check any other)': r'[$£€]\s?\d[\d,.]*', 'health': r'\b(doctor|hospital|diagnos\w+|medication|therapy|surgery|blood|weight|pregnan\w+)\b', 'pay or debt': r'\b(salary|mortgage|loan|payslip|pay rise)\b', 'family': r'\b(my (wife|husband|partner|son|daughter|kids?|mum|mom|dad|mother|father))\b',
  'the invented sample person': r'Robin Vale'}
hits = 0

def as_read(t):
    """The words as a person would read them: line breaks and letters written in code are turned back, so a name cannot hide in them."""
    t = re.sub(r'\\u\{([0-9a-fA-F]{1,6})\}|\\u([0-9a-fA-F]{4})|\\x([0-9a-fA-F]{2})', lambda m: chr(min(int(m.group(1) or m.group(2) or m.group(3), 16), 0x10FFFF)), t)
    t = re.sub(r'\\[nrt]', ' ', t); t = re.sub(r'\\(.)', r'\1', t)
    return unicodedata.normalize('NFKC', t).replace('\u2019', "'").replace('\u2018', "'")

def pattern(w):
    # between two words of a name there may be a line break, a new line of a header, or the marks around a number
    return r'(?<!\w)' + r"""[\s*\[\]"',]+""".join(re.escape(x) for x in as_read(w).split()) + r'(?!\w)'

for root, dirs, fs in os.walk(folder):
    dirs[:] = [d for d in dirs if d not in ('counted', 'node_modules')]   # the counted folder is private by design and never shown
    for f in fs:
        if not f.endswith(('.js', '.html', '.json', '.md', '.txt')) or f in ('private-words.txt', 'cards.sample.js', 'pen.js', 'cast.js', 'kinds.js', 'play.js', 'urbanist-licence.txt'): continue
        p = os.path.join(root, f); t = re.sub(r'data:[\w/+-]+;base64,[A-Za-z0-9+/=]+', '', open(p, encoding='utf-8', errors='replace').read())
        # In a finished page look only at what is about the person, not at the page's own code
        own = re.findall(r'/\*SHOWN\*/(.*?)/\*END\*/', t, re.S)
        if own: t = '\n'.join(own)
        t = as_read(t)
        for w in words:
            for m in re.finditer(pattern(w), t, re.I): print(f'PRIVATE WORD "{w}" in {os.path.relpath(p, folder)}, line {t.count(chr(10), 0, m.start()) + 1}'); hits += 1
        for i, l in enumerate(t.split('\n'), 1):
            for n, r in SHAPES.items():
                for m in {m.group(0) for m in re.finditer(r, l, re.I if n != 'something like a key' else 0)}: print(f'check: {n}, "{m[:50]}" in {os.path.relpath(p, folder)}, line {i}'); hits += 1
print(f'{len(words)} private words checked.', 'Nothing found.' if not hits else f'{hits} to look at. A private word must go, also from a card that is left out. The others need the person to say yes.')
sys.exit(1 if hits else 0)
