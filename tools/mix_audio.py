"""Mix the render-mode audio log into a WAV (music beds with crossfades + one-shot SFX).

Usage: python3 -I tools/mix_audio.py <project_root> <log.json> <out.wav>
Levels mirror engine/audio.js: music bus 0.32, sfx bus 0.85, master 0.9.
"""
import json
import subprocess
import sys

import numpy as np
from scipy.io import wavfile

ROOT, LOG, OUT = sys.argv[1:4]
SR = 44100
log = json.load(open(LOG))
t0, t1 = log['t0'], log['t1']
N = int((t1 - t0) * SR) + SR
mix = np.zeros((N, 2))
cache = {}


def load(kind, name):
    key = (kind, name)
    if key not in cache:
        raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'{ROOT}/assets/audio/{kind}/{name}.ogg', '-f', 's16le',
                              '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
        cache[key] = np.frombuffer(raw, np.int16).reshape(-1, 2).astype(np.float32) / 32768
    return cache[key]


def add(buf, at, gain):
    a = int((at - t0) * SR)
    if a >= N:
        return
    if a < 0:
        buf = buf[-a:]; a = 0
    n = min(len(buf), N - a)
    mix[a:a + n] += buf[:n] * gain


# music: segments between change events, looped, 1.2 s fades
mus = [e for e in log['events'] if e['type'] == 'music']
dedup = []
for e in mus:
    if not dedup or dedup[-1]['name'] != e['name']:
        dedup.append(e)
for i, e in enumerate(dedup):
    if not e['name']:
        continue
    start = max(t0, e['t'])
    end = dedup[i + 1]['t'] if i + 1 < len(dedup) else t1
    end = min(t1, end + 1.5)
    L = int((end - start) * SR)
    if L <= 0:
        continue
    src = load('music', e['name'])
    reps = int(np.ceil(L / len(src))) + 1
    seg = np.tile(src, (reps, 1))[:L].copy()
    f = min(int(1.2 * SR), L // 2)
    seg[:f] *= np.linspace(0, 1, f)[:, None]
    seg[-f:] *= np.linspace(1, 0, f)[:, None]
    add(seg, start, 0.32 * 0.9)

for e in log['events']:
    if e['type'] != 'sfx':
        continue
    buf = load('sfx', e['name'])
    r = e.get('rate', 1)
    if r != 1:
        idx = np.arange(0, len(buf) - 1, r)
        buf = np.stack([np.interp(idx, np.arange(len(buf)), buf[:, c]) for c in (0, 1)], 1)
    add(buf, e['t'], 0.85 * 0.9 * e.get('gain', 1))

peak = np.abs(mix).max()
if peak > 0.97:
    mix *= 0.97 / peak
wavfile.write(OUT, SR, (mix * 32767).astype(np.int16))
print('mixed', len([e for e in log['events'] if e['type'] == 'sfx']), 'sfx,', len(dedup), 'music changes')
