#!/usr/bin/env python3
"""Claude's voice lab: renders voices headlessly through voice/lab.html and prints their measurements.

Needs Python Playwright and a local server at the repo root (python3 -m http.server 8765).

  python3 tools/voice/lab.py                      every voice and moment, as a table
  python3 tools/voice/lab.py --save base          ...and keep the numbers as tools/voice/runs/base.json
  python3 tools/voice/lab.py --compare base       ...and show what changed against a saved run
  python3 tools/voice/lab.py --voice eyrie --kind march --wav /tmp/v   one line, WAV written there
  python3 tools/voice/lab.py --voice narrator --text "Gather round."   any words, in any voice
  python3 tools/voice/lab.py --voice marquise --profile '{"pitch":130}' a trial profile laid over it
  python3 tools/voice/lab.py --tuned              use the Forge tuning in the browser's storage (--tuning FILE loads one)
  python3 tools/voice/lab.py --summary            one averaged row per voice

Add --seeds 3 to average each line over several takes (steadier numbers).
"""
import argparse, asyncio, base64, json, os, statistics, sys
from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
RUNS = os.path.join(HERE, 'runs')
COLS = ['dur', 'sylps', 'f0', 'range', 'centroid', 'hiss', 'chest', 'voiced', 'pause', 'rms']
HEAD = ['len', 'syl/s', 'pitch', 'range', 'bright', 'hiss%', 'chest%', 'voiced', 'pause%', 'dB']


def key(spec):
    return f"{spec['group']}:{spec['id']}:{spec.get('kind') or 'text'}"


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--url', default='http://localhost:8765/voice/lab.html')
    ap.add_argument('--voice'); ap.add_argument('--kind'); ap.add_argument('--text')
    ap.add_argument('--profile', help='JSON laid over the voice')
    ap.add_argument('--seed', type=int, default=7); ap.add_argument('--seeds', type=int, default=1)
    ap.add_argument('--tuned', action='store_true'); ap.add_argument('--tuning', help='Forge JSON file to load first')
    ap.add_argument('--wav', help='folder to write WAVs to')
    ap.add_argument('--save'); ap.add_argument('--compare')
    ap.add_argument('--summary', action='store_true')
    a = ap.parse_args()

    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page()
        await pg.goto(a.url)
        if a.tuning:
            t = open(a.tuning).read()
            await pg.evaluate("t => localStorage.setItem('woodland-voice-tuning', t)", t)
            await pg.reload(); a.tuned = True
        await pg.wait_for_function('window.labReady === true')
        if a.voice:
            g = 'narrator' if a.voice == 'narrator' else 'beasts' if a.voice in await pg.evaluate("async () => Object.keys((await import('../js/voices.js')).SHIPPED.beasts)") else 'voices'
            specs = [{'group': g, 'id': a.voice, 'kind': a.kind, 'text': a.text}]
            if not a.kind and not a.text and g != 'narrator':
                specs = [s for s in await pg.evaluate('lab.allSpecs(1)') if s['id'] == a.voice]
            if g == 'narrator' and not a.text:
                specs = [s for s in await pg.evaluate('lab.allSpecs(1)') if s['group'] == 'narrator']
        else:
            specs = await pg.evaluate('lab.allSpecs(1)')
        if a.profile:
            base = await pg.evaluate("async ([g, id]) => { const m = await import('../js/voices.js'); return g === 'narrator' ? { ...m.VOICE_DEFAULTS, ...m.TABLES.narrator } : g === 'beasts' ? { ...m.TABLES.beasts[id] } : { ...m.VOICE_DEFAULTS, ...m.TABLES.voices[id] }; }", [specs[0]['group'], specs[0]['id']])
            prof = {**base, **json.loads(a.profile)}
            for s in specs: s['profile'] = prof
        rows = {}
        for s in specs:
            takes = []
            for k in range(a.seeds):
                spec = {**{x: y for x, y in s.items() if y is not None}, 'seed': a.seed + k * 101, 'tuned': a.tuned}
                r = await pg.evaluate('([s, w]) => lab.run(s, w)', [spec, bool(a.wav) and k == 0])
                if a.wav and k == 0:
                    os.makedirs(a.wav, exist_ok=True)
                    fn = os.path.join(a.wav, key(s).replace(':', '-') + '.wav')
                    open(fn, 'wb').write(base64.b64decode(r['wav']))
                takes.append(r)
            m = {c: round(statistics.mean(t['metrics'][c] for t in takes), 2) for c in COLS}
            rows[key(s)] = {'text': takes[0]['text'], 'metrics': m}
        await b.close()

    old = None
    if a.compare:
        old = json.load(open(os.path.join(RUNS, a.compare + '.json')))
    if a.summary:
        by = {}
        for k, r in rows.items():
            v = ':'.join(k.split(':')[:2]); by.setdefault(v, []).append(r['metrics'])
        rows = {v: {'text': '', 'metrics': {c: round(statistics.mean(m[c] for m in ms), 2) for c in COLS}} for v, ms in by.items()}
        if old:
            ob = {}
            for k, r in old.items():
                v = ':'.join(k.split(':')[:2]); ob.setdefault(v, []).append(r['metrics'])
            old = {v: {'metrics': {c: round(statistics.mean(m[c] for m in ms), 2) for c in COLS}} for v, ms in ob.items()}
    W = 15 if old else 9
    print(f"{'line':34}" + ''.join(f'{h:>{W}}' for h in HEAD))
    for k, r in rows.items():
        cells = ''
        for c in COLS:
            v = r['metrics'][c]; cell = f'{v:g}'
            if old and k in old:
                d = v - old[k]['metrics'][c]
                if abs(d) >= max(0.05 * abs(old[k]['metrics'][c]), 0.05): cell += f" ({'+' if d > 0 else ''}{d:.2g})"
            cells += f'{cell:>{W}}'
        print(f'{k[:34]:34}' + cells)
        if r['text'] and not a.summary and len(rows) <= 12: print(f"{'':4}“{r['text']}”")
    if a.save:
        os.makedirs(RUNS, exist_ok=True)
        json.dump(rows, open(os.path.join(RUNS, a.save + '.json'), 'w'), indent=1)
        print('saved', a.save)

asyncio.run(main())
