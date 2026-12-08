"""Synthesize all SFX and music beds for the deck (deterministic, no external samples).

Usage: python3 -I tools/make_audio.py <project_root>
Writes assets/audio/sfx/*.ogg and assets/audio/music/*.ogg (via ffmpeg), plus assets/img/grain.png.
"""
import os
import subprocess
import sys

import numpy as np
from PIL import Image
from scipy import signal

ROOT = sys.argv[1]
SR = 44100
rng = np.random.default_rng(463)
OUT_S = os.path.join(ROOT, 'assets/audio/sfx')
OUT_M = os.path.join(ROOT, 'assets/audio/music')
os.makedirs(OUT_S, exist_ok=True)
os.makedirs(OUT_M, exist_ok=True)


def t_(d):
    return np.arange(int(d * SR)) / SR


def env(n, a, d, s=0.0, r=0.0, sus=0.0):
    """ADSR in seconds -> array of length n."""
    A, D, R = int(a * SR), int(d * SR), int(r * SR)
    S = max(0, n - A - D - R)
    e = np.concatenate([np.linspace(0, 1, max(A, 1)), np.linspace(1, s, max(D, 1)), np.full(S, s), np.linspace(s, 0, max(R, 1))])
    return np.pad(e, (0, max(0, n - len(e))))[:n]


def noise(d, color='white'):
    x = rng.standard_normal(int(d * SR))
    if color == 'pink':
        b, a = [0.049922035, -0.095993537, 0.050612699, -0.004408786], [1, -2.494956002, 2.017265875, -0.522189400]
        x = signal.lfilter(b, a, x)
    elif color == 'brown':
        x = np.cumsum(x); x = signal.lfilter([1, -1], [1, -0.995], x)
    return x / (np.abs(x).max() + 1e-9)


def bp(x, lo, hi, order=2):
    sos = signal.butter(order, [lo, hi], 'band', fs=SR, output='sos')
    return signal.sosfilt(sos, x)


def lp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, 'low', fs=SR, output='sos'), x)


def hp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, 'high', fs=SR, output='sos'), x)


def sweep_bp(x, f0, f1, q=3.0, steps=64):
    """band-pass whose centre glides f0->f1 (block-wise)."""
    out = np.zeros_like(x); n = len(x); blk = n // steps + 1
    for i in range(steps):
        a, b = i * blk, min(n, (i + 1) * blk)
        if a >= n: break
        f = f0 * (f1 / f0) ** (i / (steps - 1))
        lo, hi = max(30, f / (1 + 1 / q)), min(SR / 2 - 100, f * (1 + 1 / q))
        seg = x[max(0, a - 2048):b]
        out[a:b] = bp(seg, lo, hi)[-(b - a):]
    return out


def reverb(x, dur=2.2, wet=0.3, damp=4000):
    n = int(dur * SR)
    ir = rng.standard_normal(n) * np.exp(-np.linspace(0, 7, n))
    ir = lp(ir, damp)
    ir[0] = 0
    y = signal.fftconvolve(x, ir)[:len(x) + n]
    y = np.pad(y, (0, len(x) + n - len(y)))
    y = y / (np.abs(y).max() + 1e-9) * (np.abs(x).max() + 1e-9)
    xx = np.pad(x, (0, n))
    return (1 - wet) * xx + wet * y


def norm(x, peak=0.89):
    return x / (np.abs(x).max() + 1e-9) * peak


def save(x, path, stereo_w=0.0):
    x = norm(x)
    if x.ndim == 1:
        L = x; R = x
        if stereo_w:
            d = int(0.011 * SR)
            R = np.concatenate([np.zeros(d), x[:-d]]) * (1 - stereo_w) + x * stereo_w
        x = np.stack([L, R], 1)
    wav = path.replace('.ogg', '.wav')
    from scipy.io import wavfile
    wavfile.write(wav, SR, (x * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-c:a', 'libvorbis', '-q:a', '5', path], check=True)
    os.remove(wav)


def sine(f, d, ph=0):
    t = t_(d)
    if callable(f):
        fr = f(t)
        return np.sin(2 * np.pi * np.cumsum(fr) / SR + ph)
    return np.sin(2 * np.pi * f * t + ph)


# ----------------------------------------------------------------- SFX
S = {}
d = 2.4; t = t_(d)
vib = 1 + 0.012 * np.sin(2 * np.pi * 7 * t)
squeal = (sine(lambda tt: 3150 * vib[:len(tt)], d) + 0.45 * sine(lambda tt: 6300 * vib[:len(tt)], d) + 0.2 * sine(lambda tt: 9450 * vib[:len(tt)], d))
grind = bp(noise(d, 'pink'), 300, 3000) * 0.9
S['screech'] = reverb((squeal * 0.55 * env(len(t), 0.18, 0.4, 0.75, 0.9) + grind * env(len(t), 0.02, 0.3, 0.6, 1.2)), 1.2, 0.22)

d = 1.6; x = np.zeros(int(d * SR))
for i in range(90):
    p = int(rng.uniform(0, 0.75) ** 1.6 * d * SR); L = int(rng.uniform(0.002, 0.01) * SR)
    seg = rng.standard_normal(L) * np.exp(-np.linspace(0, 6, L)) * rng.uniform(0.3, 1)
    x[p:p + L] += seg[:len(x[p:p + L])]
S['sparks'] = reverb(hp(x, 2500), 0.8, 0.25)

d = 1.1; n = noise(d, 'pink')
S['whoosh'] = sweep_bp(n, 300, 2600, 2.2) * env(int(d * SR), 0.45, 0.65)

d = 0.8; t = t_(d)
S['thud'] = sine(lambda tt: 40 + 110 * np.exp(-tt[:len(tt)] * 18), d) * np.exp(-t * 7) + 0.3 * lp(noise(d), 500) * np.exp(-t * 25)

d = 2.2; t = t_(d)
body = sine(lambda tt: 34 + 120 * np.exp(-tt * 14), d) * np.exp(-t * 4.5)
crackl = bp(noise(d), 1200, 5000) * np.exp(-t * 40)
S['slam'] = reverb(body + 0.6 * crackl + 0.4 * lp(noise(d, 'brown'), 300) * np.exp(-t * 6), 2.0, 0.35, 2500)

d = 0.7; t = t_(d)
S['stamp'] = reverb(0.9 * sine(lambda tt: 60 + 90 * np.exp(-tt * 30), d) * np.exp(-t * 14) + 0.7 * bp(noise(d), 800, 4000) * np.exp(-t * 60), 0.6, 0.18)

d = 2.0; t = t_(d)
spl = lp(noise(d, 'pink'), 2500) * env(len(t), 0.01, 0.5, 0.2, 1.3)
bub = np.zeros_like(t)
for i in range(22):
    p = rng.uniform(0.1, 1.6); L = rng.uniform(0.03, 0.09); f0 = rng.uniform(500, 1500)
    tt = t_(L); s = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 2.5 * tt / L)) / SR) * np.sin(np.pi * tt / L) ** 2
    a = int(p * SR); bub[a:a + len(s)] += s[:len(bub[a:a + len(s)])] * rng.uniform(0.2, 0.6)
S['splash'] = reverb(spl + bub, 1.4, 0.3)
S['bubbles'] = reverb(bub * 1.0, 1.2, 0.35)

d = 1.3; x = np.zeros(int(d * SR))
for i in range(14):
    p = int((0.04 + i * 0.075 + rng.uniform(-0.01, 0.01)) * SR); L = int(0.03 * SR)
    seg = bp(rng.standard_normal(L), 1500, 6000) * np.exp(-np.linspace(0, 9, L)) + 0.5 * sine(170, 0.03) * np.exp(-np.linspace(0, 12, L))
    x[p:p + L] += seg * (0.6 + 0.4 * rng.random())
S['flap'] = reverb(x, 0.5, 0.15)

d = 0.25; t = t_(d)
S['pop'] = sine(lambda tt: 300 + 900 * np.exp(-tt * 40), d) * np.exp(-t * 26)
d = 0.08; t = t_(d)
S['tick'] = bp(noise(d), 2000, 7000) * np.exp(-t * 120) + 0.5 * sine(2400, d) * np.exp(-t * 90)
S['click'] = S['tick'] * 0.6

d = 1.0; t = t_(d)
trill = 0.55 + 0.45 * np.sign(np.sin(2 * np.pi * 26 * t))
S['whistle'] = reverb((sine(2950, d) + 0.25 * sine(5900, d)) * trill * env(len(t), 0.02, 0.1, 0.9, 0.15) + 0.15 * bp(noise(d), 2500, 4000), 0.9, 0.2)

d = 1.4; t = t_(d)
x = bp(noise(d), 1500, 9000) * np.exp(-t * 18)
for f in (2210, 3470, 5130, 6870):
    x += 0.25 * sine(f, d) * np.exp(-t * rng.uniform(6, 12))
S['crack'] = reverb(x, 1.0, 0.3)

d = 2.6; t = t_(d)
S['rise'] = sweep_bp(noise(d, 'pink'), 200, 6000, 3) * (t / d) ** 2 + 0.3 * sine(lambda tt: 120 * (1 + 6 * (tt / d) ** 2), d) * (t / d) ** 2
d = 1.4; t = t_(d)
S['drop'] = sine(lambda tt: 900 * np.exp(-tt * 2.4) + 60, d) * env(len(t), 0.01, 0.3, 0.6, 1.0) * 0.6 + 0.4 * sweep_bp(noise(d), 4000, 200, 2) * env(len(t), 0.02, 1.2)

d = 4.0; t = t_(d); x = np.zeros_like(t)
for f in (130.8, 196.0, 246.9, 329.6, 392.0):
    x += sine(f * (1 + 0.003 * rng.standard_normal()), d) * (1 + 0.2 * np.sin(2 * np.pi * 0.3 * t))
S['swell'] = reverb(lp(x, 1800) * env(len(t), 2.4, 0.4, 0.6, 1.2), 2.0, 0.4)

d = 1.2; t = t_(d)
am = (0.5 + 0.5 * np.sin(2 * np.pi * 17 * t + 2 * np.sin(2 * np.pi * 3 * t))) ** 2
S['scribble'] = bp(noise(d), 2500, 8000) * am * env(len(t), 0.03, 0.2, 0.8, 0.2)

d = 1.3; t = t_(d); x = np.zeros_like(t)
for i in range(40):
    p = i * d / 42; L = 0.03
    tt = t_(L); f0 = 400 + 3000 * (i / 40) ** 1.5
    s = np.sin(2 * np.pi * np.cumsum(np.linspace(f0, f0 * 1.6, len(tt))) / SR) * np.sin(np.pi * tt / L)
    a = int(p * SR); x[a:a + len(s)] += s[:len(x[a:a + len(s)])]
S['rewind'] = reverb(x * 0.6 + 0.2 * bp(noise(d), 1000, 5000), 0.6, 0.2)

d = 0.6; t = t_(d)
S['boing'] = sine(lambda tt: 220 * (1 + 0.35 * np.sin(2 * np.pi * 14 * tt) * np.exp(-tt * 5)), d) * np.exp(-t * 6)
d = 3.0; t = t_(d)
S['hum'] = (sine(55, d) + 0.5 * sine(110, d) + 0.2 * sine(165, d)) * env(len(t), 0.6, 0.2, 0.8, 1.2) * 0.6
d = 2.4; t = t_(d); x = np.zeros_like(t)
for i in range(16):
    f = rng.choice([1567.98, 2093.0, 2349.3, 2637.0, 3135.9, 4186.0]); p = rng.uniform(0, 1.4)
    tt = t_(0.9); s = sine(f, 0.9) * np.exp(-tt * 5)
    a = int(p * SR); x[a:a + len(s)] += s[:len(x[a:a + len(s)])] * rng.uniform(0.2, 0.5)
S['shimmer'] = reverb(x, 2.0, 0.5)

for k, v in S.items():
    save(v, os.path.join(OUT_S, f'{k}.ogg'), stereo_w=0.3)
print('sfx', len(S))

# ----------------------------------------------------------------- music beds (seamless loops)
NOTE = {n: 440 * 2 ** ((i - 9) / 12) for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])}


def hz(name):
    n, o = name[:-1], int(name[-1])
    return NOTE[n] * 2 ** (o - 4)


def pad(freqs, d, bright=1200):
    t = t_(d); x = np.zeros_like(t)
    for f in freqs:
        for det in (-0.004, 0.0, 0.0045):
            ff = f * (1 + det)
            saw = signal.sawtooth(2 * np.pi * ff * t + rng.uniform(0, 6.28))
            x += saw * 0.33
    x = lp(x, bright, 2)
    return x / len(freqs)


def pluck(f, d, decay=3.0, bright=0.5):
    N = int(SR / f); buf_ = rng.uniform(-1, 1, N); out = np.zeros(int(d * SR))
    for i in range(len(out)):
        out[i] = buf_[i % N]
        buf_[i % N] = (buf_[i % N] + buf_[(i + 1) % N]) * 0.5 * (0.996 + 0.003 * bright)
    return out * np.exp(-t_(d) * decay)


def bed(chords, bpm, bars_per_chord, arp=None, pulse=None, bright=1100, arp_gain=0.22, arp_decay=3.0):
    beat = 60 / bpm; bar = 4 * beat
    total = len(chords) * bars_per_chord * bar
    n = int(total * SR); x = np.zeros(n + SR * 4)
    for ci, ch in enumerate(chords):
        start = ci * bars_per_chord * bar; dur = bars_per_chord * bar
        p = pad([hz(c) for c in ch], dur + 1.5, bright) * env(int((dur + 1.5) * SR), 1.2, 0.5, 0.8, 1.6)
        a = int(start * SR); x[a:a + len(p)] += p * 0.5
        if arp:
            steps = int(dur / (beat / 2))
            for s_ in range(steps):
                if arp[s_ % len(arp)] is None: continue
                f = hz(ch[arp[s_ % len(arp)] % len(ch)]) * 2
                pl = pluck(f, 1.2, arp_decay)
                b = int((start + s_ * beat / 2) * SR); x[b:b + len(pl)] += pl * arp_gain
        if pulse:
            for s_ in range(int(dur / beat)):
                if pulse == 'heart' and s_ % 2: continue
                tt = t_(0.35); k = sine(lambda q: 45 + 70 * np.exp(-q * 30), 0.35) * np.exp(-tt * 9)
                b = int((start + s_ * beat) * SR); x[b:b + len(k)] += k * 0.35
                if pulse == 'heart':
                    b2 = b + int(0.22 * SR); x[b2:b2 + len(k)] += k * 0.22
    # wrap tail into head for a seamless loop
    tail = x[n:]; x = x[:n]; x[:len(tail)] += tail
    x = reverb(x, 2.6, 0.32, 3000)[:n]
    fade = int(0.05 * SR); x[:fade] *= np.linspace(0.9, 1, fade)
    return x


M = {
    'act1': bed([['C3', 'E4', 'G4', 'B4'], ['A2', 'C4', 'E4', 'B4'], ['F2', 'A3', 'C4', 'E4'], ['G2', 'B3', 'D4', 'A4']], 76, 2,
                arp=[0, 2, 1, 3, None, 2, 3, 1], bright=1000, arp_gain=0.16),
    'act2': bed([['D3', 'F4', 'A4', 'C5'], ['G2', 'B3', 'D4', 'F4'], ['A2', 'C4', 'E4', 'G4'], ['D3', 'F4', 'A4', 'E5']], 96, 2,
                arp=[0, 1, 2, 3, 2, 1, None, 3], bright=1400, arp_gain=0.2, arp_decay=4.5),
    'act3': bed([['A2', 'C4', 'E4', 'B4'], ['F2', 'A3', 'C4', 'G4'], ['D3', 'F3', 'A3', 'C4'], ['E2', 'G#3', 'B3', 'D4']], 84, 2,
                arp=[0, None, 2, None, 3, None, 1, None], pulse='heart', bright=900, arp_gain=0.14),
    'end': bed([['F2', 'A3', 'C4', 'E4'], ['G2', 'B3', 'D4', 'A4'], ['E2', 'G3', 'B3', 'D4'], ['A2', 'C4', 'E4', 'G4'], ['F2', 'A3', 'C4', 'G4'], ['C3', 'E4', 'G4', 'D5']], 72, 2,
               arp=[0, 2, 3, 1, 2, 3, None, None], bright=1300, arp_gain=0.15),
}
for k, v in M.items():
    save(v, os.path.join(OUT_M, f'{k}.ogg'), stereo_w=0.45)
print('music', {k: round(len(v) / SR, 1) for k, v in M.items()})

# ----------------------------------------------------------------- grain texture
g = rng.normal(128, 46, (512, 512)).clip(0, 255).astype(np.uint8)
Image.fromarray(g, 'L').save(os.path.join(ROOT, 'assets/img/grain.png'))
print('grain ok')
