#!/usr/bin/env python3
"""make_sample.py <folder> [truth.json] : invented Claude Code records for trying the skill out. The person, the school and every message are made up.
It includes the things that make counting go wrong: a moved project folder, a continued conversation, automated runs, a scheduled task, helpers at night, and faults."""
import datetime as dt, json, os, random, shutil, sys, uuid
R = random.Random(11); out = sys.argv[1]; P = os.path.join(out, 'projects'); os.makedirs(P, exist_ok=True)
U = lambda: str(uuid.UUID(int=R.getrandbits(128), version=4)); iso = lambda t: dt.datetime.fromtimestamp(t).astimezone(dt.timezone.utc).isoformat(timespec='milliseconds').replace('+00:00', 'Z')
at = lambda d, h, m=0: dt.datetime(d.year, d.month, d.day, h, m).timestamp()
W = {
 'lessons': ('Lesson plans', ['Fractions lesson for year 5', 'Rivers topic, week two', 'Volcano experiment plan', 'Poetry starter activities', 'Times tables games', 'Roman roads lesson', 'Reading group questions', 'Science week timetable'], ['plan a 50 minute lesson on {x} for 28 children, two of them need larger print', 'can you add a quick starter for {x}?', 'why did you put the group work first?', 'what would you cut if we only had 35 minutes?', 'is this right for ten year olds?', 'the ending feels rushed'], ['fractions', 'rivers', 'volcanoes', 'rhyme', 'Roman roads'], 'docx'),
 'letters': ('Letters home', ['Trip letter to parents', 'Snow day message', 'Thank you note to the helpers', 'Letter about lost property'], ['write a short letter to parents about {x}', 'does this sound too strict?', 'how would you say this more warmly?', 'what am I forgetting?'], ['the farm trip', 'the bake sale', 'the lost coats', 'the early finish'], 'docx'),
 'reports': ('Report comments', ['Autumn report comments', 'Reading level summary', 'Marking scheme for the rivers test'], ['help me word a comment for a child who is {x}', 'is that fair?', 'why is that better than what I wrote?', 'can we say it without the word progress?'], ['quiet but doing well', 'behind on reading', 'very quick and a bit bored'], 'md'),
 'slides': ('Class slides', ['Assembly slides on kindness', 'Rivers picture slides', 'Parents evening slides'], ['make six slides about {x}', 'what picture would work here?', 'can the words be bigger?', 'which slide is the weakest?'], ['kindness', 'the water cycle', 'our school year'], 'pptx'),
 'garden': ('School garden', ['Garden club planting plan', 'Seed order for spring'], ['what can we plant in {x} that children can eat by summer?', 'do we need to cover it?', 'how much will that cost?'], ['January', 'February', 'old bathtubs'], 'xlsx'),
 'private': ('Private', ['Knee exercises', 'Pay rise letter to Marrowfield Academy', 'Mortgage sums'], ['which knee exercises are safe after my operation?', 'write to the head at Marrowfield Academy about my pay, I am on 34,200', 'what does the mortgage cost at 4.9 percent?'], [''], 'md')}
REPLY = ['Here is a first version. I kept the instructions short.', 'I moved that part up and trimmed the rest.', 'Good question. I put it there because the children will be fresher.', 'Done. The new version is saved.', 'There are two ways to do this. I would pick the first.']
truth = dict(asks=0, days=set(), hours=0.0, phrases={}); files = []

class Talk:
    def __init__(s, folder, title, sid=None, helper_of=None, entry='cli', count=True):
        s.sid = sid or U(); s.cwd = '/Users/robin/' + folder; s.rec = []; s.entry = entry; s.helper = helper_of; s.count = count; s.last = None; s.parent = None
        base = os.path.join(P, '-Users-robin-' + folder.replace('/', '-').replace(' ', '-')); s.path = os.path.join(base, helper_of, 'subagents', f'agent-{s.sid[:12]}.jsonl') if helper_of else os.path.join(base, s.sid + '.jsonl')
        if title: s.rec.append(dict(type='custom-title', customTitle=title, sessionId=s.sid))
    def add(s, t, ty, content, **k):
        i = U(); s.rec.append(dict(parentUuid=s.parent, isSidechain=bool(s.helper), type=ty, message=content, uuid=i, timestamp=iso(t), userType='external', entrypoint=s.entry, cwd=s.cwd, sessionId=s.helper or s.sid, version='2.1.0', gitBranch='', **k)); s.parent = i
        if s.count and s.last is not None and (ty == 'assistant' or k.get('toolUseResult')): truth['hours'] += min(600, t - s.last) / 3600
        s.last = t
    def ask(s, t, text, **k):
        s.add(t, 'user', dict(role='user', content=text), **k)
        if s.count and not s.helper and not k.get('isMeta') and k.get('origin', {}).get('kind', 'human') == 'human': truth['asks'] += 1; truth['days'].add(dt.datetime.fromtimestamp(t).date())
    def says(s, t, text='', tool=None, model='claude-opus-5-6'):
        c = ([dict(type='text', text=text)] if text else []) + ([dict(type='tool_use', id='toolu_' + U()[:18], name=tool[0], input=tool[1])] if tool else [])
        s.add(t, 'assistant', dict(id='msg_' + U()[:18], role='assistant', model=model, content=c, usage=dict(input_tokens=R.randint(300, 2500), output_tokens=R.randint(150, 1800), cache_creation_input_tokens=R.randint(2000, 14000), cache_read_input_tokens=R.randint(30000, 160000), cache_creation=dict(ephemeral_1h_input_tokens=0)))); return c[-1].get('id')
    def result(s, t, i): s.add(t, 'user', dict(role='user', content=[dict(type='tool_result', tool_use_id=i, content='ok')]), toolUseResult=dict(ok=True))
    def work(s, t, steps, ext='docx', name='file', slow=1):
        for n in range(steps):
            t += R.randint(15, 60) * slow; i = s.says(t, '', ('Write', dict(file_path=f'{s.cwd}/{name}.{ext}', content='...')) if n == steps - 1 else ('Read', dict(file_path=f'{s.cwd}/notes.md'))); t += R.randint(5, 40) * slow; s.result(t, i)
        t += R.randint(10, 45); s.says(t, R.choice(REPLY)); return t
    def save(s):
        os.makedirs(os.path.dirname(s.path), exist_ok=True)
        with open(s.path, 'w', encoding='utf-8') as f: f.writelines(json.dumps(r) + '\n' for r in s.rec)
        files.append(s.path); return s

start, end = dt.date(2026, 9, 1), dt.date(2026, 12, 20); d = start; shorter = again = 0; kept = None
while d <= end:
    n = (d - start).days; term = dt.date(2026, 11, 2) <= d <= dt.date(2026, 11, 20); on = term or d in (start, end) or R.random() < (.62 if d.weekday() < 5 else .3)
    if on:
        hour = [6, 7, 7, 7, 12, 16, 16, 20]
        for _ in range(R.choice([1, 2, 2, 3]) + (2 if d.month == 11 else 0)):
            kind = R.choices(list(W), [34, 16, 15, 13, 8, 4])[0]; proj, titles, says, fill, ext = W[kind]; title = R.choice(titles); s = Talk(proj, title); h = R.choice(hour); t = at(d, h, R.randint(0, 50))
            for i in range(R.choice([2, 4, 5, 7, 9]) + (3 if d.month in (10, 11) else 0)):
                text = (says[0] if i == 0 else R.choice(says[1:] or says)).replace('{x}', R.choice(fill))
                if i == 0 and R.random() < .2: text += '. ' + 'The class did something close to this last year and most of them remember it, so please build on that and do not start again from the very beginning. ' * 4
                if i and R.random() < .8: text = R.choice(['', 'ok. ', 'hm, ', 'one more thing, ']) + text.rstrip('?') + R.choice([' for the blue group', ' for week ' + str(R.randint(2, 11)), ' if it rains', ' with only ' + str(R.randint(8, 30)) + ' children', ' on a Friday afternoon', ' without the hall']) + ('?' if text.endswith('?') else '')
                if i and R.random() < .045: text = 'make it shorter'; shorter += 1
                if text != 'make it shorter' and i and R.random() < .02:
                    s.add(t, 'assistant', dict(id='msg_' + U()[:18], role='assistant', model='<synthetic>', content=[dict(type='text', text='API Error: Connection error.')]), isApiErrorMessage=True); t += 20; text = 'try again'; again += 1
                s.ask(t, text); t = s.work(t, R.randint(1, 4), ext, title.lower().replace(' ', '-')) + R.randint(20, 300)
            s.save(); kept = kept or (s if len(s.rec) > 20 else None)
    # what must not be counted
    if n % 3 == 0: s = Talk('Backups', None, entry='sdk-cli', count=False); s.ask(at(d, 3), 'Check the backup folder and list anything older than a week'); s.work(at(d, 3), 3); s.save()
    if n % 7 == 0: s = Talk('Lesson plans', 'Weekly calendar tidy', count=False); s.ask(at(d, 5), '<scheduled-task name="calendar">Tidy the calendar</scheduled-task>', origin=dict(kind='task-notification')); s.work(at(d, 5), 4); s.save()
    d += dt.timedelta(days=1)
# The night the helpers worked: 17 November, asked at 21:48, quiet until the next morning
n = dt.date(2026, 11, 17); s = Talk('Lesson plans', 'Spring term, all twelve weeks'); t = at(n, 21, 48); s.ask(t, 'plan all twelve weeks of the spring term, one file a week, and use helpers so it is ready by breakfast'); t0 = t
i = s.says(t + 30, 'I will send three helpers.', ('Agent', dict(prompt='...'))); s.result(t + 35, i); s.save()
for k in range(3):
    h = Talk('Lesson plans', None, helper_of=s.sid); t = t0 + 60 + k * 30; h.ask(t, 'Plan four weeks of the spring term')
    while t < t0 + 3.4 * 3600: t = h.work(t, 4, 'docx', f'spring-week-{k * 4 + R.randint(1, 4)}', 3)
    h.save()
# A folder was moved: the same conversations are left under the old name, and the older copy is shorter
for f in [f for f in files if '-Lesson-plans' in f and 'subagents' not in f][:25]:
    q = f.replace('-Lesson-plans', '-Old-Lesson-plans'); os.makedirs(os.path.dirname(q), exist_ok=True); L = open(f, encoding='utf-8').readlines(); open(q, 'w', encoding='utf-8').writelines(L[:-1])
# A conversation was continued: the new file starts with all of the old records
c = [dict(r, sessionId='continued-' + kept.sid) for r in kept.rec]; open(os.path.join(os.path.dirname(kept.path), 'continued-' + kept.sid + '.jsonl'), 'w', encoding='utf-8').writelines(json.dumps(r) + '\n' for r in c)
json.dump(dict(cleanupPeriodDays=365), open(os.path.join(out, 'settings.json'), 'w'))
if len(sys.argv) > 2: json.dump(dict(messages=truth['asks'], days_active=len(truth['days']), days_all=(end - start).days + 1, agent_hours=round(truth['hours'], 1), make_it_shorter=shorter, try_again=again), open(sys.argv[2], 'w'), indent=1)
print(f'Invented records in {out}. Count them with: python3 count.py count <out> --claude {out}')
