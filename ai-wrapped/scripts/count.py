#!/usr/bin/env python3
"""count.py: counts a person's year with an AI agent, from the records on their own computer. Sends nothing anywhere.

  python3 count.py count <out>  [--from 2026-01-01] [--to 2026-12-31] [--claude DIR] [--codex DIR] [--events FILE] [--tz Europe/London] [--prices prices.json]
  python3 count.py read  <out>  [--n 40]     picks conversations to read closely, spread over the whole time
  python3 count.py sorted <out>              hours by kind of work and by project, once <out>/sorted.json is filled in

Writes into <out>:
  numbers.json   only counts, safe to look at
  private.json   titles, first messages, repeated phrases and what came before them. Stays on this computer.
Claude Code records come from ~/.claude (or CLAUDE_CONFIG_DIR), Codex records from ~/.codex (or CODEX_HOME). For any other agent, see references/other-agents.md.
"""
import argparse, collections, datetime as dt, glob, json, os, random, re, statistics, sys
from multiprocessing import Pool
try: from zoneinfo import ZoneInfo
except ImportError: ZoneInfo = None

LONG = 600          # a single step longer than ten minutes is cut to ten
AWAY = 3 * 3600     # quiet for three hours or more counts as being away
WAITS = {'AskUserQuestion', 'ExitPlanMode', 'request_user_input'}   # tools that wait for the person
# Parts of a message that a program put there, not the person
MACHINE = re.compile(r'<(system-reminder|task-notification|local-command-caveat|local-command-stdout|command-name|command-message|ide_opened_file|ide_selection|environment_context|user_instructions|artifact-view-context|new-diagnostics)\b[^>]*>.*?</\1>', re.S)
NOTME = re.compile(r'^\s*(\[Request interrupted|This session is being continued|Caveat:|<scheduled-task|<(task|teammate|agent|cross-session)[-\w]*|(Background|Task) \(from the session|Reply with (only )?the single word|\[(Workflow|SYSTEM)|# AGENTS\.md|<[a-z]+[-_][a-z_-]+>)', re.I)
KINDS = {'documents': 'md markdown docx doc pdf txt rtf tex pages odt', 'slides': 'pptx ppt key odp', 'spreadsheets': 'xlsx xls csv tsv numbers ods', 'web pages': 'html htm', 'pictures': 'png jpg jpeg svg gif webp', 'code': 'py js mjs ts tsx jsx css scss swift go rs java kt rb php c cpp h cs sh sql svelte vue ipynb r lua dart'}
EXT = {e: k for k, v in KINDS.items() for e in v.split()}

def when(s):
    try: return dt.datetime.fromisoformat(s.replace('Z', '+00:00')).timestamp()
    except Exception: return None

SETUP = re.compile(r'<command-name>/?(model|effort|config|fast|login|logout|resume|permissions|mcp|theme|add-dir|rename|plugin|agents|hooks|clear|compact|memory|status|usage|cost|exit)</command-name>')

def clean(text):
    if SETUP.search(text): return ''
    m = re.search(r'<command-args>(.*?)</command-args>', text, re.S)
    if m: return m.group(1).strip()
    text = MACHINE.sub('', text)
    text = re.sub(r'\[Image[^\]]*\]|\[Pasted text[^\]]*\]', '', text)
    return text.strip()

def words_of(c):
    if isinstance(c, str): return c
    return '\n'.join(x.get('text') or '' for x in c if isinstance(x, dict) and x.get('type') in ('text', 'input_text', 'output_text')) if isinstance(c, list) else ''

# Every reader returns: dict(file, helper, auto, project, title, events, files, use)
# An event is [time, kind, session, record id, text, before, fault]. Kinds: ask (the person typed), nudge (a program sent it), step (the agent wrote or acted),
# result (a tool came back), wait (a tool came back after the person answered something).
def read_claude(path):
    out = dict(file=path, helper=os.sep + 'subagents' + os.sep in path, auto=False, project='', title='', events=[], files=[], use=[])
    said, fault, waiting = '', False, set()
    try: lines = open(path, encoding='utf-8', errors='replace')
    except OSError: return out
    with lines:
        for l in lines:
            if '"type"' not in l: continue
            try: o = json.loads(l)
            except ValueError: continue
            ty = o.get('type')
            if ty in ('custom-title', 'ai-title'): out['title'] = o.get('customTitle') or o.get('aiTitle') or out['title']; continue
            if ty == 'system' and o.get('subtype') == 'api_error': fault = True; continue
            if ty not in ('user', 'assistant'): continue
            t = when(o.get('timestamp') or '')
            if not t: continue
            if o.get('cwd') and not out['project']: out['project'] = o['cwd']
            if str(o.get('entrypoint') or '').startswith('sdk'): out['auto'] = True
            if o.get('isSidechain'): out['helper'] = True
            m = o.get('message') or {}; c = m.get('content'); sid = o.get('sessionId') or ''; rid = o.get('uuid') or ''
            if ty == 'assistant':
                x = words_of(c)
                if x.strip(): said = x
                fault = bool(o.get('isApiErrorMessage')) or x.lstrip().startswith('API Error')
                for b in c if isinstance(c, list) else []:
                    if b.get('type') == 'tool_use':
                        if b.get('name') in WAITS: waiting.add(b.get('id'))
                        p = (b.get('input') or {}).get('file_path') if b.get('name') in ('Write', 'Edit', 'MultiEdit') else None
                        if isinstance(p, str): out['files'].append(p)
                u = m.get('usage') or {}
                if u and m.get('model') and m['model'][0] != '<':
                    cc = u.get('cache_creation') or {}
                    out['use'].append((m.get('id') or rid, t, m['model'], u.get('input_tokens') or 0, u.get('output_tokens') or 0, u.get('cache_creation_input_tokens') or 0, cc.get('ephemeral_1h_input_tokens') or 0, u.get('cache_read_input_tokens') or 0))
                out['events'].append([t, 'step', sid, rid, '', '', False]); continue
            res = [b for b in c if isinstance(b, dict) and b.get('type') == 'tool_result'] if isinstance(c, list) else []
            if res:
                if any(b.get('is_error') for b in res): fault = True
                out['events'].append([t, 'wait' if any(b.get('tool_use_id') in waiting for b in res) else 'result', sid, rid, '', '', False]); continue
            src = o.get('origin'); src = src.get('kind') if isinstance(src, dict) else src
            raw = words_of(c); x = clean(raw); mine = not (o.get('isMeta') or o.get('isSidechain') or o.get('isCompactSummary') or out['helper'] or (src and src != 'human') or NOTME.match(raw) and '<command-args>' not in raw)
            seen = isinstance(c, list) and any(isinstance(b, dict) and b.get('type') in ('image', 'document') for b in c)
            out['events'].append([t, 'ask' if mine and (x or seen) else 'nudge', sid, rid, x if mine else '', said[-200:] if mine else '', fault]); fault = False
    return out

def read_codex(path):
    out = dict(file=path, helper=False, auto=False, project='', title='', events=[], files=[], use=[])
    said, sid, waiting, fault, n = '', os.path.basename(path), set(), False, 0
    try: lines = open(path, encoding='utf-8', errors='replace')
    except OSError: return out
    with lines:
        for l in lines:
            try: o = json.loads(l)
            except ValueError: continue
            t = when(o.get('timestamp') or ''); p = o.get('payload') if isinstance(o.get('payload'), dict) else {}
            if not t: continue
            n += 1; ty, pt = o.get('type'), p.get('type')
            if ty == 'session_meta':
                sid = p.get('id') or sid; out['project'] = p.get('cwd') or ''; s = p.get('source')
                out['auto'] = s == 'exec' or 'exec' in str(p.get('originator')); out['helper'] = isinstance(s, dict) or str(p.get('thread_source')) == 'subagent'; continue
            rid = f"{sid}:{n}"
            if ty == 'event_msg' and pt == 'user_message':
                x = clean(p.get('message') or ''); mine = bool(x) and not out['helper'] and not NOTME.match(p.get('message') or '')
                out['events'].append([t, 'ask' if mine else 'nudge', sid, rid, x if mine else '', said[-200:] if mine else '', fault]); fault = False
            elif ty == 'event_msg' and pt in ('error', 'stream_error'): fault = True
            elif ty == 'response_item' and pt in ('function_call', 'custom_tool_call', 'local_shell_call', 'reasoning', 'web_search_call') or ty == 'response_item' and pt == 'message' and p.get('role') == 'assistant':
                if pt == 'message': said = words_of(p.get('content')) or said
                if p.get('name') in WAITS: waiting.add(p.get('call_id'))
                body = p.get('input') or p.get('arguments')
                if isinstance(body, str) and '*** Begin Patch' in body: out['files'] += [os.path.join(out['project'], f.split('\\n')[0].strip()) for f in re.findall(r'\*\*\* (?:Add|Update) File: ([^\n]+)', body)]
                out['events'].append([t, 'step', sid, rid, '', '', False])
            elif ty == 'response_item' and pt in ('function_call_output', 'custom_tool_call_output'):
                out['events'].append([t, 'wait' if p.get('call_id') in waiting else 'result', sid, rid, '', '', False])
    return out

def read_events(path):
    """Any other agent. One JSON object a line: time, session, who (me, ai, tool), and if known text, project, title, helper, file."""
    by = {}
    for i, l in enumerate(open(path, encoding='utf-8')):
        if not l.strip(): continue
        o = json.loads(l); t = o['time'] if isinstance(o['time'], (int, float)) else when(o['time'])
        k = (o['session'], bool(o.get('helper'))); d = by.setdefault(k, dict(file=f'{path}:{k}', helper=k[1], auto=False, project='', title='', events=[], files=[], use=[], said=''))
        d['project'] = o.get('project') or d['project']; d['title'] = o.get('title') or d['title']
        if o.get('file'): d['files'].append(o['file'])
        kind = {'me': 'ask', 'ai': 'step', 'tool': 'result'}[o['who']]
        if k[1] and kind == 'ask': kind = 'nudge'
        d['events'].append([t, kind, str(o['session']), f'{k}:{i}', clean(o.get('text') or '') if kind == 'ask' else '', d['said'][-200:] if kind == 'ask' else '', bool(o.get('fault'))])
        if kind == 'step' and o.get('text'): d['said'] = o['text']
    return list(by.values())

def spans(ev):
    """The agent's own working time: from a message or a result to its next step. Never the wait for the person."""
    out = []
    for a, b in zip(ev, ev[1:]):
        if b[1] not in ('step', 'result') or b[0] <= a[0]: continue
        e = min(b[0], a[0] + LONG)
        if out and a[0] <= out[-1][1]: out[-1][1] = max(out[-1][1], e)
        else: out.append([a[0], e])
    return out

def gather(o):
    claude = o.claude or os.environ.get('CLAUDE_CONFIG_DIR') or os.path.expanduser('~/.claude'); codex = o.codex or os.environ.get('CODEX_HOME') or os.path.expanduser('~/.codex')
    only = o.claude or o.codex or o.events   # if any folder is named, read just the named ones
    note = {}; files = []; read = []
    if o.claude or not only:
        files = glob.glob(os.path.join(claude, 'projects', '**', '*.jsonl'), recursive=True); best = {}
        # A moved project leaves the same conversation under its old and new folder name. Keep the larger file.
        for p in files:
            k = os.path.relpath(p, os.path.join(claude, 'projects')).split(os.sep, 1)[-1]
            if k not in best or os.path.getsize(p) > os.path.getsize(best[k]): best[k] = p
        note['claude files'] = len(files); note['copied files left out'] = len(files) - len(best); files = sorted(best.values(), key=os.path.getsize, reverse=True)
        for f in ('settings.json', 'settings.local.json'):
            try: note['claude keeps (days)'] = json.load(open(os.path.join(claude, f), encoding='utf-8')).get('cleanupPeriodDays') or note.get('claude keeps (days)', 30)
            except (OSError, ValueError): note.setdefault('claude keeps (days)', 30)
        with Pool(min(6, os.cpu_count() or 2)) as p: read += p.map(read_claude, files, chunksize=20)
    if o.codex or not only:
        c = [p for d in ('sessions', 'archived_sessions') for p in glob.glob(os.path.join(codex, d, '**', '*.jsonl'), recursive=True)]; note['codex files'] = len(c)
        if c:
            with Pool(min(6, os.cpu_count() or 2)) as p: read += p.map(read_codex, c, chunksize=20)
    if o.events: read += read_events(o.events)
    # Then drop single records that sit in more than one file, as they do when a conversation is continued or split.
    have = set(); twice = 0
    for f in read:
        keep = []
        for e in f['events']:
            if e[3] and e[3] in have: twice += 1; continue
            have.add(e[3]); keep.append(e)
        f['events'] = sorted(keep, key=lambda e: e[0])
    note['copied records left out'] = twice
    typed = []
    h = os.path.join(claude, 'history.jsonl')
    if (o.claude or not only) and os.path.exists(h):   # what was typed in a terminal. Kept after the conversations themselves are deleted.
        for l in open(h, encoding='utf-8', errors='replace'):
            try: x = json.loads(l)
            except ValueError: continue
            s = x.get('display') or ''; s = '' if re.match(r'/(model|effort|config|fast|login|resume|permissions|mcp|theme|add-dir|rename|plugin|agents|hooks|clear|compact|exit)\b', s) else re.sub(r'^/[\w:-]+(\s+|$)', '', s); s = clean(s)
            if s and x.get('timestamp'): typed.append([x['timestamp'] / 1000, s, x.get('sessionId') or f"day {int(x['timestamp'] / 864e5)} {x.get('project')}", x.get('project') or ''])
    return read, typed, note

def count(o):
    read, typed, note = gather(o)
    tz = ZoneInfo(o.tz) if o.tz else None
    L = lambda t: dt.datetime.fromtimestamp(t, tz)
    day = lambda t: L(t).strftime('%Y-%m-%d')
    first = dt.datetime.fromisoformat(o.start).replace(tzinfo=tz).timestamp() if o.start else 0
    last = (dt.datetime.fromisoformat(o.end).replace(tzinfo=tz) + dt.timedelta(days=1)).timestamp() if o.end else 9e12
    S = {}
    for f in read:
        for e in f['events']:
            s = S.setdefault(e[2], dict(asks=[], project='', title='', auto=False)); 
            if e[1] == 'ask' and first <= e[0] < last: s['asks'].append((e[0], e[4], e[5], e[6]))
            if not f['helper']: s['project'] = s['project'] or f['project']; s['title'] = f['title'] or s['title']; s['auto'] = s['auto'] or f['auto']
    # Automated: started by a program, or nobody ever typed in it, or the same long first message began five or more conversations that nobody replied in.
    firsts = collections.Counter(s['asks'][0][1][:200] for s in S.values() if len(s['asks']) == 1)   # only where nobody ever replied: a person who starts each time with the same paragraph is not a robot
    why = collections.Counter()
    for s in S.values():
        if s['auto']: why['started by a program'] += 1
        elif not s['asks']: s['auto'] = True; why['nobody typed in it'] += 1
        elif len(s['asks']) == 1 and len(min(s['asks'])[1]) >= 120 and firsts[min(s['asks'])[1][:200]] >= 5: s['auto'] = True; why['same long first message five times or more, and no reply'] += 1
    asks = []
    for k, s in S.items():
        if s['auto']: continue
        s['asks'] = sorted({(round(a[0]), a[1]): a for a in s['asks']}.values()); asks += [(a[0], a[1], k, a[2], a[3]) for a in s['asks']]
    near = collections.defaultdict(list)
    for a in asks: near[a[1][:60]].append(a[0])
    robots = {k for k, s in S.items() if s['auto']}; older = 0
    for t, x, k, p in typed:
        if not first <= t < last or k in robots or any(abs(t - q) < 300 for q in near.get(x[:60], [])): continue
        if k in S and S[k]['asks']: continue
        asks.append((t, x, k, '', False)); older += 1; S.setdefault(k, dict(asks=[], project=p, title='', auto=False, older=True))
    for a in asks:
        if S[a[2]].get('older'): S[a[2]]['asks'].append((a[0], a[1], a[3], a[4]))
    asks.sort()
    if not asks: sys.exit('No messages typed by a person were found. Check the folders, or see references/other-agents.md.')
    out = dict(records=note, left_out=dict(why)); out['records']['older messages found in the typed history'] = older
    d0, d1 = L(asks[0][0]).date(), L(asks[-1][0]).date(); total = (d1 - d0).days + 1
    active = {L(a[0]).date() for a in asks}; row = [(d0 + dt.timedelta(days=i)) in active for i in range(total)]
    best = run = end = 0
    for i, v in enumerate(row):
        run = run + 1 if v else 0
        if run > best: best, end = run, i
    out['days'] = dict(first=str(d0), last=str(d1), all=total, active=len(active), longest_run=best, run_from=str(d0 + dt.timedelta(days=end - best + 1)), run_to=str(d0 + dt.timedelta(days=end)),
        dots=''.join('2' if end - best < i <= end else '1' if v else '0' for i, v in enumerate(row)))
    per = lambda key: [[k, round(len(v) / len({day(t) for t in v})), len(v)] for k, v in sorted(key.items())]
    mo, wk, hr = collections.defaultdict(list), collections.defaultdict(list), [0] * 24
    for a in asks: d = L(a[0]); mo[d.strftime('%Y-%m')].append(a[0]); wk[str(d.date() - dt.timedelta(days=d.weekday()))].append(a[0]); hr[d.hour] += 1
    out['messages'] = dict(all=len(asks), conversations=len({a[2] for a in asks}), a_normal_day_by_month=per(mo), a_normal_day_by_week=per(wk), by_hour=hr, busiest_hour=hr.index(max(hr)), quiet_hours=[h for h in range(24) if hr[h] == 0])
    # The person's hours: ten-minute blocks in which they sent something, split when two conversations share a block
    blocks = collections.defaultdict(set)
    for a in asks: blocks[int(a[0] // 600)].add(a[2])
    mine = collections.Counter()
    for ks in blocks.values():
        for k in ks: mine[k] += 1 / len(ks) / 6
    bd = collections.Counter(day(b * 600) for b in blocks)
    out['your_hours'] = dict(all=round(len(blocks) / 6), longest_days=[[d, round(n / 6, 1)] for d, n in bd.most_common(3)], how='ten-minute blocks in which you sent a message')
    I = []; auto_h = 0
    for f in read:
        by = collections.defaultdict(list)
        for e in f['events']: by[e[2]].append(e)
        for k, ev in by.items():
            for a, b in spans(ev):
                a, b = max(a, first), min(b, last)
                if b <= a: continue
                if S[k]['auto']: auto_h += (b - a) / 3600
                else: I.append((a, b, f['helper'], k))
    hours = lambda r: round(sum(b - a for a, b, *_ in r) / 3600)
    if I:
        ev = sorted([(a, 1) for a, *_ in I] + [(b, -1) for _, b, *_ in I]); c = 0; peak = {}
        for t, k in ev:
            c += k
            if c > peak.get(day(t), (0, 0))[0]: peak[day(t)] = (c, t)
        top = sorted(((n, t) for n, t in peak.values()), reverse=True)[:3]; ts = sorted(a[0] for a in asks); away = []
        for a, b in zip(ts, ts[1:]):
            if b - a >= AWAY:
                r = [(max(a, x), min(b, y), h, k) for x, y, h, k in I if y > a and x < b]; w = sum(y - x for x, y, *_ in r) / 3600
                if w > .5: away.append(dict(work=round(w, 1), quiet_for=round((b - a) / 3600, 1), quiet_from=L(a).strftime('%Y-%m-%d %H:%M'), quiet_to=L(b).strftime('%Y-%m-%d %H:%M'), helpers=any(h for _, _, h, _ in r), on=sorted({S[k]['title'] or os.path.basename(S[k]['project']) or k for *_, k in r})[:6]))
        away.sort(key=lambda x: -x['work'])
        out['its_hours'] = dict(all=hours(I), in_conversations=hours([i for i in I if not i[2]]), by_helpers=hours([i for i in I if i[2]]), first=day(min(i[0] for i in I)), in_automated_runs_left_out=round(auto_h),
            while_you_were_away=[{k: v for k, v in a.items() if k != 'on'} for a in away[:5]], away_total=round(sum(a['work'] for a in away)), most_at_once=[dict(n=n, at=L(t).strftime('%Y-%m-%d %H:%M')) for n, t in top],
            how='from a message or a tool result to the next step, each step cut at ten minutes, never the wait for you. Helpers that worked side by side are each counted.')
    else: away = []
    T = [a[1] for a in asks if a[1]]; n = [len(x.split()) for x in T]; conv = collections.Counter(a[2] for a in asks); low = [x.lower() for x in T]
    share = lambda r: round(100 * sum(bool(re.search(r, x)) for x in low) / len(low))
    fw = [len(min(s['asks'])[1].split()) for s in S.values() if s['asks'] and not s['auto']]
    out['how_you_ask'] = dict(words_in_a_typical_message=round(statistics.median(n)), words_in_a_typical_first_message=round(statistics.median(fw)), messages_in_a_typical_conversation=round(statistics.median(conv.values())), longest_conversation=max(conv.values()),
        percent_of_messages=dict(with_a_question_mark=share(r'\?'), five_words_or_fewer=round(100 * sum(x <= 5 for x in n) / len(n)), over_100_words=round(100 * sum(x > 100 for x in n) / len(n)), with_a_file_or_link=share(r'https?://|\.(md|html|xlsx|docx|pdf|png|csv|pptx)\b|(^|\s)[~/][\w.-]+/')),
        percent_of_conversations=dict(one_message_only=round(100 * sum(v == 1 for v in conv.values()) / len(conv)), first_message_over_100_words=round(100 * sum(x > 100 for x in fw) / len(fw)), ten_messages_or_more=round(100 * sum(v >= 10 for v in conv.values()) / len(conv))))
    same = collections.defaultdict(list)
    for a in asks:
        w = re.sub(r"[^\w' ]", '', a[1].lower()).strip()
        if w and len(w.split()) <= 6: same[re.sub(r'\s+', ' ', w)].append(a)
    phrases = sorted(same.items(), key=lambda x: -len(x[1]))[:15]
    out['repeated'] = [dict(times=len(v), after_a_fault=sum(bool(a[4]) for a in v)) for _, v in phrases]
    made = collections.defaultdict(dict)
    for f in read:
        if f['events'] and S[f['events'][0][2]]['auto']: continue
        for p in f['files']:
            e = EXT.get(p.rsplit('.', 1)[-1].lower())
            if e and not re.search(r'[/\\](tmp|temp|scratchpad|node_modules|\.claude|\.codex|private/tmp|var/folders)[/\\]', p, re.I): made[e][p] = 1
    out['files_made_or_changed'] = {k: len(v) for k, v in sorted(made.items(), key=lambda x: -len(x[1]))}
    use = {}
    for f in read:
        for u in f['use']:
            if first <= u[1] < last and (u[0] not in use or u[4] > use[u[0]][4]): use[u[0]] = u
    tok = collections.defaultdict(lambda: [0] * 5)
    for _, _, m, i, w, cw, c1, cr in use.values():
        for j, v in enumerate((i, w, cw - c1, c1, cr)): tok[m][j] += v
    out['tokens'] = {m: dict(zip(('in', 'out', 'cache_write_5m', 'cache_write_1h', 'cache_read'), v)) for m, v in tok.items()}
    if o.prices:
        P = json.load(open(o.prices, encoding='utf-8')); miss = [m for m in tok if not any(m.startswith(k) for k in P['models'])]
        out['list_price'] = dict(all=round(sum(sum(v * r for v, r in zip(row, P['models'][max((k for k in P['models'] if m.startswith(k)), key=len)])) for m, row in tok.items() if m not in miss) / 1e6), currency=P.get('currency', 'USD'), prices_from=P.get('from'), seen_on=P.get('date'), models_without_a_price=miss, how='public price per token. Includes automated runs. Not what you pay on a monthly plan.')
    json.dump(out, open(os.path.join(o.out, 'numbers.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    ses = [dict(id=k, started=L(min(s['asks'])[0]).strftime('%Y-%m-%d'), folder=os.path.basename(s['project'].rstrip('/\\')), title=s['title'], first=min(s['asks'])[1][:300], messages=conv[k], your_hours=round(mine[k], 2)) for k, s in S.items() if s['asks'] and not s['auto']]
    ses.sort(key=lambda s: -s['your_hours'])
    json.dump(dict(conversations=ses, away=away[:5], phrases=[dict(phrase=p, times=len(v), came_after=[dict(at=L(a[0]).strftime('%Y-%m-%d %H:%M'), fault=bool(a[4]), it_had_said=a[3]) for a in v]) for p, v in phrases], files={k: sorted(v) for k, v in made.items()},
        texts={k: [[L(a[0]).strftime('%Y-%m-%d %H:%M'), a[1]] for a in S[k]['asks']] for k in [s['id'] for s in ses]}), open(os.path.join(o.out, 'private.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    show = dict(out); show.pop('tokens'); print(json.dumps(show, indent=1, ensure_ascii=False)); keeps = note.get('claude keeps (days)')
    print(f"\nThis covers {d0} to {d1}, {total} days.", f"Claude Code in a terminal deletes conversations after {keeps} days here (cleanupPeriodDays)." if keeps else '')
    if I and total - (d1 - L(min(i[0] for i in I)).date()).days > 7: print(f"Hours for the agent only go back to {day(min(i[0] for i in I))}. Your own messages go back further. Never put the two on one card without saying so.")

def read_some(o):
    p = json.load(open(os.path.join(o.out, 'private.json'), encoding='utf-8')); g = {}; f = os.path.join(o.out, 'sorted.json')
    if os.path.exists(f): g = json.load(open(f, encoding='utf-8'))
    hide = {k for k, v in g.items() if v.get('kind') == 'private'}; c = [s for s in p['conversations'] if s['messages'] >= 3 and s['id'] not in hide]; random.seed(7)
    c.sort(key=lambda s: s['started']); n = min(o.n, len(c)); pick = [random.choice(c[i * len(c) // n:(i + 1) * len(c) // n]) for i in range(n)]
    f = os.path.join(o.out, 'to-read.md')
    with open(f, 'w', encoding='utf-8') as w:
        for s in pick:
            w.write(f"\n## {s['id']}\n{s['started']}, {s['messages']} messages. {s['title']}\n\n"); [w.write(f"- {t}: {re.sub(chr(10) + '+', ' / ', x)[:700]}\n") for t, x in p['texts'][s['id']]]
    print(f"{n} of {len(c)} conversations with three messages or more, spread over the whole time: {f}" + (f'. {len(hide)} marked private were left out.' if hide else ' Sort them first if some are private, so that those are left out.'))

def by_sort(o):
    """sorted.json: {"conversation id": {"kind": "documents", "project": "name or empty"}}"""
    p = json.load(open(os.path.join(o.out, 'private.json'), encoding='utf-8')); g = json.load(open(os.path.join(o.out, 'sorted.json'), encoding='utf-8')); res = {}
    for key in ('kind', 'project'):
        c = collections.Counter(); left = 0
        for s in p['conversations']:
            v = (g.get(s['id']) or {}).get(key)
            if v: c[v] += s['your_hours']
            else: left += s['your_hours']
        t = sum(c.values()) or 1; res[key] = dict(hours={k: round(v, 1) for k, v in c.most_common()}, percent={k: round(100 * v / t) for k, v in c.most_common()}, hours_not_sorted=round(left, 1))
    json.dump(res, open(os.path.join(o.out, 'by-kind.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False); print(json.dumps(res, indent=1, ensure_ascii=False))

def lock(folder):
    """Private messages end up in this folder, so only its owner may open it. (On Windows a person's own folders already work that way.)"""
    os.umask(0o077); os.makedirs(folder, mode=0o700, exist_ok=True)
    if os.name == 'posix':
        os.chmod(folder, 0o700)
        for f in ('numbers.json', 'private.json', 'to-read.md', 'sorted.json', 'by-kind.json'):
            if os.path.exists(os.path.join(folder, f)): os.chmod(os.path.join(folder, f), 0o600)

if __name__ == '__main__':
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); a.add_argument('do', choices=['count', 'read', 'sorted']); a.add_argument('out')
    a.add_argument('--from', dest='start'); a.add_argument('--to', dest='end'); a.add_argument('--claude'); a.add_argument('--codex'); a.add_argument('--events'); a.add_argument('--tz'); a.add_argument('--prices'); a.add_argument('--n', type=int, default=40)
    o = a.parse_args(); lock(o.out); {'count': count, 'read': read_some, 'sorted': by_sort}[o.do](o)
