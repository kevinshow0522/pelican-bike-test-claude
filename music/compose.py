#!/usr/bin/env python3
"""Score for 鹈鹕骑车六千年: one leitmotif re-orchestrated for every era.

python3 music/compose.py [--cues music/cues.json] [--out music/score.wav]
"""
import json
import os
import sys
import time

import numpy as np
from scipy import signal
from scipy.io import wavfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import synth as S  # noqa: E402

SR = S.SR
BPM = 100
BEAT = 60 / BPM
BAR = BEAT * 4
TIMELINE = [('cave', 6), ('sumer', 4), ('egypt', 4), ('greece', 4), ('pompeii', 4), ('dunhuang', 4), ('bayeux', 4), ('baimiao', 4), ('song', 4), ('shuimo', 4), ('gothic', 4), ('porcelain', 4), ('davinci', 4), ('persian', 4), ('dutch', 4), ('shadow', 4), ('hokusai', 4), ('seurat', 4), ('vangogh', 4), ('nouveau', 4), ('cubism', 4), ('silent', 4), ('surreal', 4), ('ink', 4), ('popart', 4), ('moon', 4), ('pixel', 4), ('app', 4), ('museum', 6), ('finale', 4)]
TAIL = 1.8
START = {}
_t = 0.0
for _id, _bars in TIMELINE:
    START[_id] = _t
    _t += _bars * BAR
TOTAL = _t + TAIL

# ------------------------------------------------------------- theory -------
MODES = {
    'ionian': [0, 2, 4, 5, 7, 9, 11], 'dorian': [0, 2, 3, 5, 7, 9, 10], 'mixo': [0, 2, 4, 5, 7, 9, 10],
    'aeolian': [0, 2, 3, 5, 7, 8, 10], 'hijaz': [0, 1, 4, 5, 7, 8, 10], 'lydian': [0, 2, 4, 6, 7, 9, 11],
    'insen': [0, 1, 5, 5, 7, 8, 10], 'penta': [0, 2, 4, 4, 7, 9, 9], 'phrygian': [0, 1, 3, 5, 7, 8, 10],
}
# leitmotif (degree, beats); None = rest. A = "riding" theme, B = answer phrase
MEL = {
    'A': [(0, .5), (2, .5), (4, 1), (5, .5), (4, .5), (2, 1),
          (1, .5), (2, .5), (1, .5), (0, .5), (-2, 1), (None, 1),
          (0, .5), (2, .5), (4, .5), (7, .5), (5, 1), (4, .5), (5, .5),
          (4, .75), (2, .25), (1, 1), (0, 1), (None, 1)],
    'B': [(4, 1), (5, .5), (4, .5), (2, 1), (0, 1),
          (1, .5), (2, .5), (4, 1), (2, 1), (None, 1),
          (5, .5), (7, .5), (5, .5), (4, .5), (2, .5), (4, .5), (5, 1),
          (4, .5), (2, .5), (1, 1), (0, 1.5), (None, .5)],
}
HARM = {'A': [0, 5, 3, 4], 'B': [0, 1, 3, 4]}


def deg2midi(d, mode, tonic):
    o, i = divmod(d, 7)
    return tonic + 12 * o + MODES[mode][i]


def melody(name, mode, tonic, swing=0.0, bars=None):
    """→ list of (beat, beats, midi)"""
    out, b = [], 0.0
    for d, L in MEL[name]:
        if d is not None and (bars is None or bars[0] <= b / 4 < bars[1]):
            bb = b
            if swing and abs((b * 2) % 2 - 1) < 1e-6:  # offbeat 8th
                bb += swing
            out.append((bb, L, deg2midi(d, mode, tonic)))
        b += L
    return out


def triad(root_deg, mode, tonic, octave=0, seventh=False):
    ds = [root_deg, root_deg + 2, root_deg + 4] + ([root_deg + 6] if seventh else [])
    return [deg2midi(d, mode, tonic) + 12 * octave for d in ds]


# --------------------------------------------------------------- mixer ------
class Mix:
    def __init__(self, dur):
        self.n = int((dur + 6) * SR)
        self.dry = np.zeros((2, self.n), np.float32)
        self.wet = {k: np.zeros((2, self.n), np.float32) for k in ('room', 'hall', 'cave')}

    def add(self, t, x, gain=1.0, pan=0.0, rev=0.2, space='hall'):
        if x is None or len(x) == 0:
            return
        x = np.asarray(x, np.float32)
        if x.ndim == 1:
            a = (pan + 1) * np.pi / 4
            st = np.vstack([x * np.cos(a), x * np.sin(a)]) * 1.41
        else:
            st = x
        i = int(round(t * SR))
        if i < 0:
            st = st[:, -i:]
            i = 0
        j = min(self.n, i + st.shape[1])
        if j <= i:
            return
        seg = st[:, : j - i] * gain
        self.dry[:, i:j] += seg
        if rev > 0:
            self.wet[space][:, i:j] += seg * rev


MX = Mix(TOTAL)
CACHE = {}


def note(fn, t, beats, midi, gain=0.3, pan=0.0, rev=0.2, space='hall', key=None, **kw):
    dur = beats * BEAT
    ck = (fn.__name__, round(dur, 3), midi, tuple(sorted(kw.items())), key)
    if ck not in CACHE or key == 'nocache':
        CACHE[ck] = fn(S.mtof(midi), dur, **kw)
    MX.add(t, CACHE[ck], gain, pan, rev, space)


def hit(buf, t, gain=0.3, pan=0.0, rev=0.15, space='room'):
    MX.add(t, buf, gain, pan, rev, space)


def B2T(t0, beat):
    return t0 + beat * BEAT


def play_mel(t0, fn, name, mode, tonic, gain, pan=0.0, rev=0.25, space='hall', legato=1.0, swing=0.0, octave=0, **kw):
    for b, L, m in melody(name, mode, tonic + 12 * octave, swing):
        note(fn, B2T(t0, b), L * legato, m, gain, pan, rev, space, **kw)


# drum buffers
DR = {
    'kick': S.kick(), 'kick_soft': S.kick(decay=0.25, click=0.1), 'snare': S.snare(), 'clap': S.clap(),
    'hat': S.hat(), 'ohat': S.hat(open_=True), 'dum': S.frame_drum('dum'), 'tek': S.frame_drum('tek'),
    'dum_hi': S.frame_drum('dum', 1.6), 'tek_lo': S.frame_drum('tek', 0.7), 'taiko': S.taiko(), 'taiko_s': S.taiko(1.6, big=False),
    'wood': S.woodblock(), 'wood_lo': S.woodblock(520, 0.08), 'shaker': S.shaker(), 'tamb': S.tambourine(),
    'tabor': S.snare(0.35, tone=140, decay=0.12, bright=3500, mix=0.5), 'muyu': S.woodblock(380, 0.09),
    'chip_k': S.chipnoise(0.12, period=60, decay=0.05), 'chip_s': S.chipnoise(0.15, period=12, decay=0.07),
    'chip_h': S.chipnoise(0.05, period=3, decay=0.015, short=True),
}


def pattern(t0, bars, steps, name, gain, pan=0.0, rev=0.12, space='room', per_bar=8, humanize=0.0):
    """steps: string per bar, e.g. 'x.x.x.x.' (8ths) ; uppercase = accent"""
    r = np.random.default_rng(hash(name) % 1000)
    for bar in range(bars):
        for i, ch in enumerate(steps):
            if ch in 'xX':
                b = bar * 4 + i * 4 / per_bar
                g = gain * (1.0 if ch == 'X' else 0.7) * (1 + r.uniform(-humanize, humanize))
                hit(DR[name], B2T(t0, b), g, pan, rev, space)


def strum(t0, beat, notes, fn_kind, gain, pan=0.0, spread=0.03, beats=1.5, rev=0.2):
    for i, m in enumerate(notes):
        note(S.pluck, B2T(t0, beat) + i * spread, beats, m, gain * (0.85 ** i), pan + (i - 1) * 0.1, rev, kind=fn_kind)


# ======================================================== arrangements ======
D = 62  # tonic D4


def arr_cave(t0):
    # ambience: low drone + air
    dr = S.bowed(S.mtof(38), 9.0, att=2.5, rel=2.0, bright=700) + 0.6 * S.bowed(S.mtof(45), 9.0, att=3.0, rel=2.0, bright=600)
    MX.add(t0 + 0.2, dr, 0.10, 0, 0.5, 'cave')
    air = S.lp(S._rng.standard_normal(int(10 * SR)), 400) * np.sin(np.pi * np.arange(int(10 * SR)) / (10 * SR))
    MX.add(t0, air, 0.05, 0.3, 0.4, 'cave')
    # water drips
    r = np.random.default_rng(3)
    for k in range(9):
        tt = r.uniform(0.2, 5.5)
        MX.add(t0 + tt, S.woodblock(r.uniform(1300, 2100), 0.02), 0.06, r.uniform(-0.6, 0.6), 0.7, 'cave')
    # bone flute: the order (do mi sol) then a sigh (la sol mi)
    for b, L, d in ((1.0, 1, 0), (2.0, 1, 2), (3.0, 2, 4), (5.0, 1, 5), (6.0, 1, 4), (7.0, 2.4, 2)):
        note(S.flute, B2T(t0, b), L, deg2midi(d, 'dorian', D + 12), 0.16, -0.1, 0.5, 'cave', kind='bone')
    # heartbeat when the pelican wakes, groove after the bell
    for b in (7.0, 8.0):
        hit(DR['dum'], B2T(t0, b), 0.25, 0, 0.3, 'cave')
    pattern(B2T(t0, 10), 2, 'X..xX.x.', 'dum', 0.28, 0, 0.3, 'cave')
    pattern(B2T(t0, 10), 2, '..x...x.', 'tek', 0.16, 0.2, 0.3, 'cave')
    pattern(B2T(t0, 10), 2, '.x.x.x.x', 'shaker', 0.08, -0.3, 0.2, 'cave')
    # bone flute takes the last two bars of the theme as the pelican rides off
    for b, L, m in melody('A', 'dorian', D + 12):
        if b >= 8:
            note(S.flute, B2T(t0, b + 4 - 8 + 4), L, m, 0.18, -0.1, 0.45, 'cave', kind='bone')
    # riser into the title
    n = int(2.4 * SR)
    rise = S.bp(S._rng.standard_normal(n), 300, 6000) * np.linspace(0, 1, n) ** 3
    MX.add(B2T(t0, 12.5), rise, 0.12, 0, 0.3, 'hall')
    # TITLE (bars 4-5): fanfare on brass + strings + timpani + gong
    tb = 16
    hit(S.gong(73, 5.0), B2T(t0, tb), 0.28, 0, 0.5)
    for i, ch in enumerate(([0, 4, 7, 12], [-3, 0, 4, 9])):
        for m in ch:
            note(S.bowed, B2T(t0, tb + i * 4), 4.2, D - 12 + m, 0.07, (m % 5 - 2) * 0.15, 0.45, att=0.3, rel=0.8, bright=2600)
        hit(S.timpani(S.mtof(38 if i == 0 else 35)), B2T(t0, tb + i * 4), 0.3, 0, 0.3)
    for b, L, m in melody('A', 'ionian', D):
        if b < 8:
            note(S.brass, B2T(t0, tb + b), L, m, 0.22, -0.05, 0.35)
            note(S.brass, B2T(t0, tb + b), L, m - 12, 0.12, 0.15, 0.35)
    pattern(B2T(t0, tb), 2, 'x.x.x.xx', 'taiko_s', 0.14, 0, 0.25, 'hall')


def arr_sumer(t0):
    mode = 'dorian'
    play_mel(t0, S.pluck, 'A', mode, D, 0.30, -0.15, 0.25, kind='lyre')
    for bar, deg in enumerate(HARM['A']):
        root = deg2midi(deg, mode, D - 12)
        for i, off in enumerate((0, 7, 12, 7, 0, 7, 12, 7)):
            note(S.pluck, B2T(t0, bar * 4 + i * 0.5), 0.5, root + off + 12, 0.08, 0.25, 0.2, kind='lyre')
    note(S.reed, t0, 16, D - 12, 0.06, 0.1, 0.3, bright=0.3)
    pattern(t0, 4, 'X...x.x.', 'dum', 0.12)
    pattern(t0, 4, '..x...xx', 'wood', 0.08, 0.4)


def arr_egypt(t0):
    mode = 'hijaz'
    play_mel(t0, S.flute, 'B', mode, D + 12, 0.17, 0.1, 0.35, kind='ney')
    for bar, deg in enumerate(HARM['B']):
        ch = triad(deg, mode, D - 12)
        seq = [ch[0], ch[1], ch[2], ch[1] + 12, ch[2], ch[1] + 12, ch[2] + 12, ch[1] + 12]
        for i, m in enumerate(seq):
            note(S.pluck, B2T(t0, bar * 4 + i * 0.5), 1.0, m, 0.085, -0.3, 0.3, kind='harp')
        note(S.pluck, B2T(t0, bar * 4), 3, ch[0] - 12, 0.09, 0, 0.25, kind='harp')
    pattern(t0, 4, 'Xx.xX.x.', 'dum', 0.14)  # maqsum
    pattern(t0, 4, '.x.x.x.x', 'tamb', 0.08, 0.35)


def arr_greece(t0):
    mode = 'dorian'
    play_mel(t0, S.reed, 'A', mode, D + 12, 0.11, -0.1, 0.3, bright=0.75)
    note(S.reed, t0, 15.5, D + 7, 0.05, 0.2, 0.3, bright=0.5)  # second pipe drone (A)
    for bar, deg in enumerate(HARM['A']):
        ch = triad(deg, mode, D - 12)
        for b in (0, 2, 3):
            strum(t0, bar * 4 + b, ch, 'kithara', 0.11, 0.3)
    pattern(t0, 4, 'X..xx.x.', 'dum_hi', 0.17)
    pattern(t0, 4, '..x...x.', 'tek', 0.08, -0.3)


def arr_dunhuang(t0):
    mode = 'penta'
    for b, L, m in melody('B', mode, D + 12):
        if L >= 1:  # pipa tremolo on long notes
            k = int(L * BEAT / 0.075)
            for i in range(k):
                note(S.pluck, B2T(t0, b) + i * 0.075, 0.3, m, 0.18 * (0.85 if i else 1), -0.15, 0.3, kind='pipa')
        else:
            note(S.pluck, B2T(t0, b), L + 0.3, m, 0.24, -0.15, 0.3, kind='pipa')
    # guzheng glissandi + arpeggios
    pent = [deg2midi(d, mode, D - 12) for d in (0, 1, 2, 4, 5, 7, 8, 9, 11, 12, 14)]
    for bar in (0, 2):
        for i, m in enumerate(pent):
            note(S.pluck, B2T(t0, bar * 4) + i * 0.035, 1.5, m, 0.06, 0.3, 0.35, kind='guzheng')
    for bar, deg in enumerate(HARM['B']):
        root = deg2midi([0, 1, 4, 4][bar], mode, D - 12)
        for i, off in enumerate((0, 7, 12, 14, 12, 7)):
            note(S.pluck, B2T(t0, bar * 4 + 1 + i * 0.5), 1.0, root + off, 0.07, 0.35, 0.3, kind='guzheng')
    for bar in range(4):
        hit(S.fmbell(S.mtof(50 if bar % 2 == 0 else 57), 3.0, ratio=1.41, index=2.5, t60=2.5), B2T(t0, bar * 4), 0.09, 0, 0.4)
    pattern(t0, 4, 'x...x.x.', 'dum_hi', 0.10)
    pattern(t0, 4, '..x...x.', 'wood', 0.05, 0.3)


def arr_bayeux(t0):
    mode = 'mixo'
    # hurdy-gurdy drone with rhythmic buzz
    dr = S.bowed(S.mtof(50), 9.6, att=0.4, rel=0.4, bright=2500, voices=2) + 0.8 * S.bowed(S.mtof(57), 9.6, att=0.4, rel=0.4, bright=2500, voices=2)
    MX.add(t0, dr, 0.07, 0.15, 0.25)
    buzz = S.bp(S._rng.standard_normal(int(9.6 * SR)), 300, 2500)
    tt = np.arange(len(buzz)) / SR
    env = (np.mod(tt / BEAT, 1) < 0.18).astype(float) * (np.mod(np.floor(tt / BEAT), 2) == 1)
    MX.add(t0, buzz * S.lp(env, 60) * 0.5, 0.05, 0.15, 0.2)
    play_mel(t0, S.reed, 'A', mode, D + 12, 0.12, -0.15, 0.3, bright=0.95, formants=((1400, 1.5, 8), (3000, 2.0, 5)))
    pattern(t0, 4, 'X.x.X.xx', 'tabor', 0.16)
    pattern(t0, 4, '....x...', 'dum', 0.12)


def arr_song(t0):
    mode = 'penta'
    for b, L, m in melody('B', mode, D):
        note(S.pluck, B2T(t0, b), max(L, 1.5) + 0.8, m, 0.26, -0.1, 0.45, kind='guqin')
    for b, L, m in melody('B', mode, D + 12):
        if L >= 1:
            note(S.flute, B2T(t0, b) + 0.05, L * 0.95, m, 0.09, 0.25, 0.55, kind='xiao')
    for bar in range(4):
        note(S.pluck, B2T(t0, bar * 4), 4, deg2midi([0, 1, 4, 4][bar], mode, D - 24), 0.2, 0, 0.4, kind='guqin')
        hit(DR['muyu'], B2T(t0, bar * 4 + 2), 0.07, 0.3, 0.4)
    hit(S.fmbell(S.mtof(45), 4.0, ratio=1.41, index=2, t60=3.5), t0, 0.08, 0, 0.5)


def arr_davinci(t0):
    mode = 'ionian'
    play_mel(t0, S.flute, 'A', mode, D + 12, 0.16, 0.1, 0.3, kind='recorder')
    for bar, deg in enumerate(HARM['A']):
        ch = triad(deg, mode, D - 12)
        seq = [ch[0], ch[2], ch[1] + 12, ch[2], ch[0] + 12, ch[2], ch[1] + 12, ch[2]]
        for i, m in enumerate(seq):
            note(S.pluck, B2T(t0, bar * 4 + i * 0.5), 0.9, m, 0.10, -0.3, 0.25, kind='lute')
        for b in (0, 2):
            note(S.bowed, B2T(t0, bar * 4 + b), 1.6, ch[0] - 12, 0.08, 0.1, 0.25, att=0.03, rel=0.15, bright=1800, voices=1)
    pattern(t0, 4, '..x...x.', 'tamb', 0.09, 0.3)
    pattern(t0, 4, 'x...x...', 'dum_hi', 0.08)


def arr_hokusai(t0):
    mode = 'insen'
    play_mel(t0, S.flute, 'B', mode, D + 12, 0.17, -0.1, 0.35, kind='shakuhachi')
    for bar, deg in enumerate(HARM['B']):
        root = deg2midi(deg, mode, D - 12)
        for i, off in enumerate((0, 7, 12, 13, 12, 7, 0, 7)):
            note(S.pluck, B2T(t0, bar * 4 + i * 0.5), 0.8, root + off, 0.09, 0.3, 0.25, kind='koto')
    pattern(t0, 4, 'X...x.X.', 'taiko', 0.22, 0, 0.3, 'hall')
    pattern(t0, 4, '..x.x..x', 'taiko_s', 0.12, 0.2, 0.2)
    hit(DR['wood'], B2T(t0, 15), 0.1)


def arr_seurat(t0):
    mode = 'ionian'
    play_mel(t0, S.accordion, 'A', mode, D + 12, 0.11, 0.1, 0.25, swing=0.08)
    for bar, deg in enumerate(HARM['A']):
        ch = triad(deg, mode, D)
        for b in (0, 2):
            note(S.accordion, B2T(t0, bar * 4 + b), 0.45, ch[0] - 24, 0.10, -0.2, 0.2)
        for b in (1, 3):
            for m in ch:
                note(S.accordion, B2T(t0, bar * 4 + b), 0.4, m - 12, 0.035, -0.2, 0.2)
    for bar in range(4):
        hit(S.celesta(S.mtof(deg2midi(HARM['A'][bar], mode, D + 24))), B2T(t0, bar * 4 + 3.5), 0.06, 0.4, 0.4)
    pattern(t0, 4, 'x.x.x.x.', 'shaker', 0.04, 0.3)


def arr_silent(t0):
    mode = 'ionian'
    # stride left hand
    for bar, deg in enumerate(HARM['B']):
        ch = triad(deg, mode, D - 12)
        for b in (0, 2):
            note(S.piano, B2T(t0, bar * 4 + b), 0.45, ch[0] - 12 + (7 if b == 2 else 0), 0.14, -0.2, 0.12, honky=True)
        for b in (1, 3):
            for m in ch:
                note(S.piano, B2T(t0, bar * 4 + b), 0.35, m, 0.07, -0.1, 0.12, honky=True)
    # syncopated right hand with octaves
    for b, L, m in melody('B', mode, D + 12):
        bb = b - 0.5 if (b % 2 == 0 and b > 0 and L >= 1) else b
        note(S.piano, B2T(t0, bb), L * 0.8, m, 0.17, 0.15, 0.12, honky=True)
        note(S.piano, B2T(t0, bb), L * 0.8, m - 12, 0.08, 0.15, 0.12, honky=True)
    pattern(t0, 4, '..x...x.', 'wood_lo', 0.05)


def arr_moon(t0):
    chords = [[50, 54, 57, 62, 66], [52, 56, 59, 62, 64], [47, 50, 54, 59, 62], [45, 49, 52, 57, 64]]
    for bar, ch in enumerate(chords):
        for m in ch:
            note(S.bowed, B2T(t0, bar * 4), 4.4, m, 0.035, ((m * 7) % 11 - 5) / 6, 0.6, att=1.2, rel=1.5, bright=1800)
    notes = [(b * BEAT, L * BEAT * 0.98, m) for b, L, m in melody('A', 'lydian', D + 12)]
    th = S.theremin_line(notes, 16 * BEAT + 1.0)
    MX.add(t0, th, 0.13, -0.1, 0.55)
    for bar in range(4):
        hit(DR['kick_soft'], B2T(t0, bar * 4), 0.18, 0, 0.3)
        hit(S.glock(S.mtof(deg2midi([4, 2, 0, 1][bar], 'lydian', D + 24))), B2T(t0, bar * 4 + 2.5), 0.04, 0.5, 0.6)


def arr_pixel(t0):
    mode = 'ionian'
    for b, L, m in melody('B', mode, D + 12):
        MX.add(B2T(t0, b), S.pulse(S.mtof(m), L * BEAT * 0.92, 0.25, vib=0.006), 0.13, -0.05, 0.08, 'room')
    for bar, deg in enumerate(HARM['B']):
        ch = triad(deg, mode, D)
        arp = [0, ch[1] - ch[0], ch[2] - ch[0]]
        MX.add(B2T(t0, bar * 4), S.pulse(S.mtof(ch[0]), 4 * BEAT, 0.125, vol=0.6, arp=arp), 0.05, 0.25, 0.05, 'room')
        root = ch[0] - 24
        for i in range(8):
            MX.add(B2T(t0, bar * 4 + i * 0.5), S.tri(S.mtof(root + (12 if i % 2 else 0)), 0.5 * BEAT * 0.9), 0.14, 0, 0.0)
    pattern(t0, 4, 'X...x.X.', 'chip_k', 0.20)
    pattern(t0, 4, '..x...x.', 'chip_s', 0.10)
    pattern(t0, 4, 'xxxxxxxx', 'chip_h', 0.03)


def arr_app(t0):
    mode = 'ionian'
    chords = [[62, 66, 69, 73], [59, 62, 66, 69], [55, 59, 62, 66], [57, 62, 64, 67]]  # Dmaj7 Bm7 Gmaj7 A7sus
    for bar, ch in enumerate(chords):
        for b in (0, 1.5, 3):
            for m in ch:
                note(S.epiano, B2T(t0, bar * 4 + b), 1.2 if b < 3 else 0.9, m - 12, 0.08, ((m % 4) - 1.5) * 0.2, 0.2)
        note(S.wind, B2T(t0, bar * 4), 3.8, ch[0] - 24, 0.09, 0, 0.0, harm=(1, 0.05), breath=0.0, vib=0.0)
    for b, L, m in melody('A', mode, D + 12):
        MX.add(B2T(t0, b), S.lp(S.pulse(S.mtof(m), L * BEAT * 0.8, 0.5, decay=0.25), 3500), 0.15, 0.1, 0.2, 'room')
    pattern(t0, 4, 'X..x..X.', 'kick', 0.24)
    pattern(t0, 4, '..x...x.', 'clap', 0.14, 0, 0.15)
    pattern(t0, 4, 'xxxxxxxx', 'hat', 0.05, 0.3)


def arr_pompeii(t0):
    mode = 'mixo'
    play_mel(t0, S.reed, 'B', mode, D + 12, 0.11, -0.1, 0.3, bright=0.6, formants=((900, 1.5, 6), (2400, 2.0, 3)))
    for bar, deg in enumerate(HARM['B']):
        ch = triad(deg, mode, D - 12)
        for b in (0, 1.5, 2, 3):
            strum(t0, bar * 4 + b, ch, 'kithara', 0.09, 0.3)
    pattern(t0, 4, 'X..x.xX.', 'dum', 0.13)
    pattern(t0, 4, '.x.x.x.x', 'tamb', 0.07, -0.35)
    # Vesuvius: a low rumble swelling from beat 6
    n = int(5.5 * SR)
    rum = S.lp(S._rng.standard_normal(n), 120) * np.sin(np.pi * np.arange(n) / n) ** 1.5
    MX.add(B2T(t0, 6), rum, 0.25, 0, 0.3)


def arr_gothic(t0):
    mode = 'dorian'
    for b, L, m in melody('A', mode, D):
        note(S.choir, B2T(t0, b), L * 1.05, m, 0.10, -0.1, 0.6, vowel='oo')
    note(S.choir, t0, 15.6, D - 12, 0.05, 0.1, 0.6, vowel='ah', key='nocache')
    note(S.choir, t0, 15.6, D - 5, 0.04, 0.2, 0.6, vowel='ah', key='nocache')
    note(S.organ, t0, 15.6, D - 24, 0.05, 0, 0.5, drawbars=(0.6, 1, 0.5, 0.3, 0, 0, 0, 0), leslie=False)
    for bar in range(4):
        hit(S.glock(S.mtof(deg2midi([0, 4, 2, 4][bar], mode, D + 24))), B2T(t0, bar * 4), 0.05, 0.3, 0.6)
        hit(S.fmbell(S.mtof(50), 3.0, ratio=2.0, index=1.5, t60=2.5), B2T(t0, bar * 4), 0.05, -0.3, 0.6)


def arr_dutch(t0):
    mode = 'ionian'
    play_mel(t0, S.flute, 'B', mode, D + 12, 0.15, 0.15, 0.3, kind='recorder')
    for bar, deg in enumerate(HARM['B']):
        ch = triad(deg, mode, D - 12)
        seq = [ch[0], ch[1], ch[2], ch[1] + 12, ch[2] + 12, ch[1] + 12, ch[2], ch[1]]
        for i, m in enumerate(seq):
            note(S.pluck, B2T(t0, bar * 4 + i * 0.5), 0.6, m, 0.075, -0.25, 0.22, kind='harpsichord')
        for b in (0, 2):
            note(S.bowed, B2T(t0, bar * 4 + b), 1.8, ch[0] - 12, 0.08, 0.1, 0.25, att=0.04, rel=0.15, bright=1600, voices=1)


def arr_nouveau(t0):
    mode = 'ionian'
    for b, L, m in melody('B', mode, D + 24):
        hit(S.celesta(S.mtof(m), 1.6), B2T(t0, b), 0.16, 0.1, 0.45)
        hit(S.glock(S.mtof(m), 1.2), B2T(t0, b), 0.03, 0.1, 0.45)
    for bar, deg in enumerate(HARM['B']):
        ch = triad(deg, mode, D - 12)
        for m in ch:
            note(S.bowed, B2T(t0, bar * 4), 4.2, m + 12, 0.035, ((m % 5) - 2) * 0.2, 0.45, att=0.5, rel=0.8, bright=2600)
        note(S.pluck, B2T(t0, bar * 4), 3, ch[0] - 12, 0.12, 0, 0.3, kind='harp')
        for i, m in enumerate([ch[0], ch[1], ch[2], ch[1] + 12, ch[2] + 12, ch[0] + 24]):
            note(S.pluck, B2T(t0, bar * 4 + 1 + i * 0.4), 1.2, m, 0.05, -0.3, 0.35, kind='harp')


def arr_cubism(t0):
    mode = 'phrygian'
    play_mel(t0, S.pluck, 'A', mode, D, 0.26, 0.1, 0.25, kind='guitar')
    for bar, deg in enumerate([0, 1, 0, 6]):
        ch = triad(deg % 7, mode, D - 12) + [deg2midi(deg % 7, mode, D)]
        for b in (0, 1.5, 3):  # rasgueado strums
            strum(t0, bar * 4 + b, ch, 'guitar', 0.07, -0.3, spread=0.018, beats=1.2)
    pattern(t0, 4, '..x.x..x', 'clap', 0.09, 0.3, 0.15)  # palmas
    pattern(t0, 4, 'x...x...', 'kick_soft', 0.12)


def arr_popart(t0):
    mode = 'ionian'
    play_mel(t0, S.pluck, 'A', mode, D, 0.20, -0.2, 0.35, kind='eguitar')
    chords = [0, 5, 3, 4]
    for bar, deg in enumerate(chords):
        ch = triad(deg, mode, D - 12)
        for b in (0.5, 1.5, 2.5, 3.5):
            for m in ch:
                note(S.organ, B2T(t0, bar * 4 + b), 0.4, m, 0.03, 0.3, 0.2)
        root = ch[0] - 12
        for i, off in enumerate((0, 4, 7, 9, 12, 9, 7, 4)):
            note(S.pluck, B2T(t0, bar * 4 + i * 0.5), 0.45, root + off, 0.09, 0, 0.1, kind='guitar')
    pattern(t0, 4, 'X...x.X.', 'kick', 0.20)
    pattern(t0, 4, '..x...x.', 'snare', 0.10, 0, 0.2)
    pattern(t0, 4, 'xxxxxxxx', 'hat', 0.04, 0.3)


def melt_note(f, dur, sag=0.07):
    """vibraphone-like tone whose pitch sags as it sustains (Dali)"""
    n = int((dur + 0.8) * SR)
    t = np.arange(n) / SR
    fr = f * (1 - sag * np.clip((t - 0.25) / max(dur, 0.3), 0, 1.4) ** 2)
    ph = 2 * np.pi * np.cumsum(fr) / SR
    y = (np.sin(ph) + 0.25 * np.sin(4 * ph) * np.exp(-t / 0.15)) * np.exp(-t / 1.8)
    y *= 1 + 0.35 * np.sin(2 * np.pi * 5.5 * t)  # motor tremolo
    return y * np.clip(t / 0.002, 0, 1)


def arr_porcelain(t0):
    mode = 'penta'
    play_mel(t0, S.wind, 'B', mode, D + 12, 0.14, 0.1, 0.35, breath=0.18, vib=0.007, harm=(1, 0.45, 0.2, 0.12, 0.06), att=0.03)
    for bar, deg in enumerate(HARM['B']):
        root = deg2midi([0, 1, 4, 4][bar], mode, D - 12)
        for i, off in enumerate((0, 7, 12, 16, 19, 16, 12, 7)):
            note(S.pluck, B2T(t0, bar * 4 + i * 0.5), 0.9, root + off, 0.07, -0.3, 0.3, kind='guzheng')
        hit(DR['muyu'], B2T(t0, bar * 4), 0.08, 0.3, 0.3)
        hit(DR['wood'], B2T(t0, bar * 4 + 2), 0.05, -0.3, 0.3)
    hit(S.fmbell(S.mtof(69), 3.0, ratio=2.0, index=1.2, t60=2.2), t0, 0.05, 0.4, 0.5)


def arr_persian(t0):
    mode = 'phrygian'
    for b, L, m in melody('B', mode, D + 12):
        k = max(1, int(L * BEAT / 0.09))
        for i in range(k):  # santur tremolo
            note(S.pluck, B2T(t0, b) + i * 0.09, 0.35, m, 0.15 * (0.8 if i else 1), -0.1, 0.3, kind='koto')
    for b, L, m in melody('B', mode, D):
        if L >= 1:
            note(S.flute, B2T(t0, b) + 0.04, L * 0.9, m, 0.07, 0.25, 0.45, kind='ney')
    note(S.reed, t0, 15.6, D - 12, 0.04, 0, 0.3, bright=0.35)
    pattern(t0, 4, 'X.xX..x.', 'dum', 0.14)
    pattern(t0, 4, '.x..x.xx', 'tek', 0.08, 0.3)


def arr_shadow(t0):
    mode = 'penta'
    play_mel(t0, S.reed, 'A', mode, D + 12, 0.11, -0.1, 0.25, bright=0.95, vib=0.009, formants=((1600, 2.0, 9), (3200, 2.5, 5)))
    for bar, deg in enumerate(HARM['A']):
        root = deg2midi([0, 4, 1, 4][bar], mode, D - 12)
        for i, off in enumerate((0, 7, 12, 7)):
            note(S.pluck, B2T(t0, bar * 4 + i), 0.9, root + off, 0.07, 0.3, 0.2, kind='pipa')
    pattern(t0, 4, '.x.x.x.x', 'wood', 0.09, 0.35)   # 梆子 on the off-beats
    pattern(t0, 4, 'x...x...', 'dum_hi', 0.10)
    for b in (0, 8):  # gongs + cymbal crash (锣鼓)
        hit(S.gong(196, 2.5), B2T(t0, b), 0.10, -0.2, 0.3)
        n = int(1.2 * SR)
        cym = S.hp(S._rng.standard_normal(n), 4000) * np.exp(-np.arange(n) / SR / 0.35)
        MX.add(B2T(t0, b + 4), cym, 0.05, 0.3, 0.3)


def arr_vangogh(t0):
    mode = 'ionian'
    play_mel(t0, S.bowed, 'B', mode, D + 12, 0.10, 0.1, 0.45, att=0.08, rel=0.3, voices=1, vib=0.007, bright=5200)
    for bar, deg in enumerate(HARM['B']):
        ch = triad(deg, mode, D - 12)
        arp = [ch[0], ch[1], ch[2], ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 12, ch[2]]
        for i, m in enumerate(arp):
            note(S.piano, B2T(t0, bar * 4 + i * 0.5), 0.9, m, 0.07, -0.25, 0.4, vel=0.55)
        for m in ch:
            note(S.bowed, B2T(t0, bar * 4), 4.2, m, 0.03, ((m % 5) - 2) * 0.2, 0.55, att=0.6, rel=0.9, bright=2400)
        for k in range(3):
            hit(S.celesta(S.mtof(deg2midi([4, 7, 9][k] if k < 3 else 4, mode, D + 24)), 1.2), B2T(t0, bar * 4 + 0.75 + k * 1.1), 0.04, 0.4 - k * 0.3, 0.6)


def arr_surreal(t0):
    mode = 'aeolian'
    for b, L, m in melody('A', mode, D + 12):
        MX.add(B2T(t0, b), melt_note(S.mtof(m), L * BEAT, sag=0.05 if L < 1 else 0.11), 0.13, 0.0, 0.5)
    for bar, deg in enumerate((0, 5, 3, 4)):
        for m in triad(deg, mode, D - 12):
            note(S.bowed, B2T(t0, bar * 4), 4.3, m, 0.03, ((m % 5) - 2) * 0.2, 0.6, att=0.9, rel=1.0, bright=1600)
    for b in range(16):
        hit(S.woodblock(1800 if b % 2 else 1500, 0.015), B2T(t0, b), 0.035, 0.5, 0.3)


def arr_ink(t0):
    mode = 'penta'
    for i, (b, L, m) in enumerate(melody('B', mode, D + 12)):
        if L >= 1 or i % 2 == 0:  # sparse: leave room (留白)
            hit(S.glock(S.mtof(m), 2.5) * 0.7 + S.celesta(S.mtof(m), 2.5)[: int(2.5 * SR)] * 0.3, B2T(t0, b), 0.10, -0.1, 0.6)  # guqin harmonics 泛音
    for bar in range(4):
        note(S.pluck, B2T(t0, bar * 4), 4, deg2midi([0, 1, 4, 4][bar], mode, D - 24), 0.16, 0, 0.45, kind='guqin')
    for b, L, m in melody('B', mode, D + 12):
        if L >= 1:
            note(S.flute, B2T(t0, b) + 0.1, L, m, 0.06, 0.25, 0.6, kind='xiao')
    r = np.random.default_rng(11)
    for k in range(6):
        MX.add(t0 + r.uniform(0.3, 9.0), S.woodblock(r.uniform(1400, 2200), 0.02), 0.04, r.uniform(-0.6, 0.6), 0.6)


def arr_baimiao(t0):
    mode = 'penta'
    play_mel(t0, S.pluck, 'A', mode, D + 12, 0.22, -0.1, 0.35, kind='pipa')
    for bar, deg in enumerate(HARM['A']):
        root = deg2midi([0, 4, 1, 4][bar], mode, D)
        for m in (root, root + 7, root + 12, root + 14):  # sheng cluster chords
            note(S.organ, B2T(t0, bar * 4), 3.8, m, 0.022, ((m % 5) - 2) * 0.2, 0.45, drawbars=(0, 1, 0.3, 0.6, 0.4, 0.3, 0.2, 0.15), leslie=False)
        hit(S.fmbell(S.mtof(deg2midi([0, 4, 2, 4][bar], mode, D - 12)), 3.0, ratio=1.41, index=2.0, t60=2.6), B2T(t0, bar * 4), 0.06, 0, 0.45)
    pattern(t0, 4, 'x.......', 'muyu', 0.07, 0.3)


def arr_shuimo(t0):
    mode = 'penta'
    for i, (b, L, m) in enumerate(melody('B', mode, D)):
        note(S.pluck, B2T(t0, b), max(L, 1.2) + 1.2, m, 0.24, -0.1, 0.55, kind='guqin')
        if L >= 1:  # harmonic (泛音) an octave above on long notes
            hit(S.glock(S.mtof(m + 12), 2.2) * 0.6, B2T(t0, b) + 0.02, 0.05, 0.2, 0.6)
    for b, L, m in melody('B', mode, D + 12):
        if L >= 1:
            note(S.flute, B2T(t0, b) + 0.15, L * 1.1, m, 0.06, 0.3, 0.65, kind='xiao')
    n = int(9.6 * SR)
    river = S.lp(S.bp(S._rng.standard_normal(n), 200, 2500), 1800) * (0.6 + 0.4 * np.sin(np.arange(n) / SR * 0.7))
    MX.add(t0, river, 0.025, 0.2, 0.4)


RELAY = [  # (instrument renderer, kwargs) one per note of the theme's last phrase — the whole film in 11 notes
    ('lyre', None), ('harp', None), ('aulos', None), ('pipa', None), ('guqin', None), ('harpsichord', None),
    ('koto', None), ('accordion', None), ('guitar', None), ('ragtime', None), ('square', None),
]


def relay_note(kind, t, beats, m, gain):
    dur = beats * BEAT
    if kind in ('lyre', 'harp', 'pipa', 'guqin', 'lute', 'koto', 'harpsichord', 'guitar'):
        x = S.pluck(S.mtof(m), dur + 0.8, kind)
    elif kind == 'aulos':
        x = S.reed(S.mtof(m), dur, bright=0.75) * 0.5
    elif kind == 'shawm':
        x = S.reed(S.mtof(m), dur, bright=0.95) * 0.5
    elif kind == 'accordion':
        x = S.accordion(S.mtof(m), dur) * 0.6
    elif kind == 'ragtime':
        x = S.piano(S.mtof(m), dur, honky=True)
    else:
        x = S.pulse(S.mtof(m), dur, 0.25) * 0.4
    MX.add(t, x, gain, 0.0, 0.3)


def arr_museum(t0):
    mode = 'ionian'
    # bars 0-3: piano theme with strings — the quiet arrival
    for b, L, m in melody('A', mode, D + 12):
        note(S.piano, B2T(t0, b), L, m, 0.22, 0.05, 0.3, vel=0.75)
    for bar, deg in enumerate(HARM['A']):
        ch = triad(deg, mode, D - 12)
        for m in ch:
            note(S.bowed, B2T(t0, bar * 4), 4.3, m, 0.045, ((m % 5) - 2) * 0.2, 0.45, att=0.6, rel=0.9, bright=2400)
        note(S.piano, B2T(t0, bar * 4), 3.5, ch[0] - 12, 0.12, -0.2, 0.3, vel=0.6)
        note(S.piano, B2T(t0, bar * 4 + 2), 1.5, ch[2] - 12, 0.07, -0.2, 0.3, vel=0.5)
    # four painted stars: celesta steps (local 6.0, 6.6, 7.2, 7.8)
    for i, m in enumerate((86, 90, 93, 98)):
        hit(S.celesta(S.mtof(m), 1.6), t0 + 6.6 + i * 0.6, 0.12, -0.3 + i * 0.2, 0.5)
    # bars 4-5: the relay — every era plays one note of the last phrase
    phrase = [(b, L, m) for b, L, m in melody('A', mode, D + 12) if b >= 8]
    for k, (b, L, m) in enumerate(phrase):
        relay_note(RELAY[k][0], B2T(t0, 16 + b - 8), L, m, 0.24)
    for bar, deg in enumerate((3, 4)):
        for m in triad(deg, mode, D - 12):
            note(S.bowed, B2T(t0, 16 + bar * 4), 4.2, m, 0.05, ((m % 5) - 2) * 0.2, 0.45, att=0.4, rel=0.8, bright=2600)
    hit(S.timpani(S.mtof(38)), B2T(t0, 22), 0.25, 0, 0.3)
    for m in (50, 57, 62, 66, 69, 74):  # final D major chord, held into the finale
        note(S.bowed, B2T(t0, 22), 3.0, m, 0.05, ((m % 5) - 2) * 0.2, 0.5, att=0.15, rel=1.5, bright=3200)
        note(S.brass, B2T(t0, 22), 1.8, m, 0.035, 0, 0.4)
    hit(S.glock(S.mtof(86)), B2T(t0, 22), 0.08, 0.2, 0.5)


def arr_finale(t0):
    # deadpan: the phone dings, a held A in the strings, a lonely low piano note
    note(S.bowed, t0 + 0.8, 4.0, 69, 0.03, 0.2, 0.5, att=0.5, rel=0.6, bright=4000)
    note(S.piano, t0 + 2.2, 2.0, 38, 0.18, 0, 0.4, vel=0.5)
    # launch riser
    n = int(1.6 * SR)
    rise = S.bp(S._rng.standard_normal(n), 400, 8000) * np.linspace(0, 1, n) ** 2
    MX.add(t0 + 2.8, rise, 0.10, 0, 0.3)
    for i in range(8):
        hit(S.timpani(S.mtof(38)), t0 + 3.4 + i * 0.1, 0.08 + i * 0.015, 0, 0.3)
    # space: lush lydian pad + celesta theme, final chord
    for m in (50, 57, 62, 64, 66, 69, 76):
        note(S.bowed, t0 + 4.4, 8.2, m, 0.032, ((m % 7) - 3) / 4, 0.65, att=1.0, rel=2.0, bright=2200)
    for b, L, m in melody('A', 'lydian', D + 24):
        if b < 8:
            hit(S.celesta(S.mtof(m), 1.6), t0 + 4.8 + b * BEAT, 0.10, ((m % 5) - 2) * 0.2, 0.6)
    hit(S.glock(S.mtof(74), 3.0), t0 + 9.6, 0.1, 0, 0.7)
    hit(S.sfx('bell'), t0 + 10.2, 0.12, 0.3, 0.6)


ARR = {
    'cave': arr_cave, 'sumer': arr_sumer, 'egypt': arr_egypt, 'greece': arr_greece, 'pompeii': arr_pompeii, 'dunhuang': arr_dunhuang,
    'gothic': arr_gothic, 'dutch': arr_dutch, 'nouveau': arr_nouveau, 'cubism': arr_cubism, 'popart': arr_popart,
    'baimiao': arr_baimiao, 'shuimo': arr_shuimo,
    'porcelain': arr_porcelain, 'persian': arr_persian, 'shadow': arr_shadow, 'vangogh': arr_vangogh, 'surreal': arr_surreal, 'ink': arr_ink,
    'bayeux': arr_bayeux, 'song': arr_song, 'davinci': arr_davinci, 'hokusai': arr_hokusai, 'seurat': arr_seurat,
    'silent': arr_silent, 'moon': arr_moon, 'pixel': arr_pixel, 'app': arr_app, 'museum': arr_museum, 'finale': arr_finale,
}
SFX_GAIN = {'bell': 0.42, 'whoosh': 0.3, 'swish': 0.22, 'pop': 0.3, 'boing': 0.3, 'slide_up': 0.25, 'slide_down': 0.25,
            'thud': 0.4, 'crash': 0.38, 'clang': 0.3, 'chisel': 0.32, 'scratch': 0.3, 'stamp': 0.4, 'splash': 0.32,
            'wave': 0.35, 'coin': 0.35, 'jump8': 0.3, 'stomp8': 0.35, 'powerup8': 0.32, 'whistle': 0.3, 'buzz': 0.3,
            'beep': 0.25, 'static': 0.25, 'ding': 0.42, 'chime': 0.3, 'sparkle': 0.3, 'gong': 0.3, 'pluck': 0.3,
            'arrow': 0.32, 'thunk': 0.35, 'honk': 0.3, 'ooh': 0.3, 'cheer': 0.3, 'flap': 0.3, 'sip': 0.3, 'rocket': 0.42}
TRANS_SFX = {'wipe': ('swish', 0.14), 'ink': ('swish', 0.16), 'iris': ('static', 0.08), 'pixel': ('powerup8', 0.10),
             'tv': ('static', 0.12), 'flash': ('chime', 0.18), 'fade': (None, 0)}


def reverb_ir(rt60, length, seed, damp=6000, pre=0.015):
    n = int(length * SR)
    r = np.random.default_rng(seed)
    t = np.arange(n) / SR
    ir = np.zeros((2, n))
    for c in range(2):
        x = r.standard_normal(n)
        lo = S.lp(x, damp * 0.35) * np.exp(-6.9 * t / rt60)
        hi = (x - S.lp(x, damp * 0.35)) * np.exp(-6.9 * t / (rt60 * 0.45))
        ir[c] = lo + hi * 0.6
        ir[c, : int(pre * SR)] = 0
    ir /= np.sqrt(np.sum(ir ** 2, axis=1, keepdims=True))
    return ir


def main():
    args = sys.argv[1:]
    cues_path = args[args.index('--cues') + 1] if '--cues' in args else os.path.join(os.path.dirname(__file__), 'cues.json')
    out = args[args.index('--out') + 1] if '--out' in args else os.path.join(os.path.dirname(__file__), 'score.wav')
    t_start = time.time()
    for sid, fn in ARR.items():
        fn(START[sid])
        print(f'  arranged {sid:9s} {time.time() - t_start:5.1f}s', flush=True)
    # per-scene loudness balancing of the music stem (smooth gain curve)
    TARGET = {'cave': -19, 'song': -19, 'moon': -18, 'museum': -17.5, 'finale': -18.5}
    curve_t, curve_g = [], []
    for sid, bars in TIMELINE:
        a, b = int(START[sid] * SR), int((START[sid] + bars * BAR) * SR)
        seg = MX.dry[:, a:b]
        rms = 20 * np.log10(np.sqrt(np.mean(seg.astype(np.float64) ** 2)) + 1e-9)
        g = 10 ** ((TARGET.get(sid, -17) - rms) / 20)
        curve_t += [START[sid] + 0.25, START[sid] + bars * BAR - 0.25]
        curve_g += [g, g]
        print(f'  {sid:9s} music rms {rms:6.1f} dB -> gain {20*np.log10(g):+5.1f} dB')
    tt = np.arange(MX.n) / SR
    gc = np.interp(tt, curve_t, curve_g).astype(np.float32)
    MX.dry *= gc
    for k in MX.wet:
        MX.wet[k] *= gc
    cues, trans = [], {}
    if os.path.exists(cues_path):
        data = json.load(open(cues_path))
        cues = data.get('cues', [])
        trans = {s['id']: s.get('transitionIn') for s in data.get('timeline', [])}
    for c in cues:
        try:
            buf = S.sfx(c['sfx'])
        except KeyError:
            print('  unknown sfx', c['sfx'])
            continue
        g = SFX_GAIN.get(c['sfx'], 0.3) * c.get('gain', 1.0)
        MX.add(c['t'], buf, g, c.get('pan', 0.0), 0.18, 'room')
    for sid, _ in TIMELINE[1:]:
        # one continuous take: a soft airy swell that peaks as the seam crosses the pelican
        MX.add(START[sid] - 0.45, S.sfx('whoosh'), 0.05, 0.0, 0.35, 'hall')
    print(f'  sfx placed ({len(cues)} cues)', flush=True)
    # reverbs
    mix = MX.dry.astype(np.float64)
    for space, (rt, ln, damp, lvl) in {'room': (0.8, 1.6, 7000, 0.9), 'hall': (2.3, 3.6, 5500, 1.0), 'cave': (3.2, 4.5, 3500, 1.0)}.items():
        ir = reverb_ir(rt, ln, hash(space) % 999, damp)
        for c in range(2):
            mix[c] += signal.fftconvolve(MX.wet[space][c], ir[c])[: MX.n] * lvl
        print(f'  reverb {space} done {time.time() - t_start:5.1f}s', flush=True)
    # master: HPF, gentle bus compression, limiter, normalise
    for c in range(2):
        mix[c] = S.hp(mix[c], 28, 2)
        mix[c] = S.peak(mix[c], 75, 0.7, -3.0)
        mix[c] = S.peak(mix[c], 3200, 0.8, 1.5)
    level = np.sqrt(S.lp(np.mean(mix ** 2, axis=0), 3, 1).clip(1e-10))
    target = np.percentile(level, 90)
    gain = np.where(level > target * 0.7, (target * 0.7 / level) ** 0.35, 1.0)
    mix *= gain
    mix /= np.max(np.abs(mix)) + 1e-9
    mix = np.tanh(mix * 1.25) / np.tanh(1.25)
    mix *= 0.93
    n_out = int(TOTAL * SR)
    mix = mix[:, :n_out]
    fade = int(1.2 * SR)
    mix[:, -fade:] *= np.linspace(1, 0, fade) ** 2
    wavfile.write(out, SR, (mix.T * 32767).astype(np.int16))
    rms = 20 * np.log10(np.sqrt(np.mean(mix ** 2)) + 1e-9)
    print(f'wrote {out}  {TOTAL:.2f}s  rms {rms:.1f} dBFS  in {time.time() - t_start:.1f}s')


if __name__ == '__main__':
    main()
