"""Instrument + SFX synthesis for 鹈鹕骑车六千年. Everything is generated from math, no samples."""
import numpy as np
from scipy import signal

SR = 48000
_rng = np.random.default_rng(1234)


def rng():
    return _rng


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)


def tt(n):
    return np.arange(n) / SR


def adsr(n, a, d, s, r, hold):
    """n samples total; note held for `hold` seconds then released over r."""
    t = tt(n)
    e = np.where(t < a, t / max(a, 1e-4), s + (1 - s) * np.exp(-(t - a) / max(d, 1e-4)))
    rel = np.clip((t - hold) / max(r, 1e-4), 0, 1)
    return e * (1 - rel) ** 2


def lp(x, fc, order=2):
    fc = min(fc, SR / 2 - 200)
    sos = signal.butter(order, fc, 'low', fs=SR, output='sos')
    return signal.sosfilt(sos, x)


def hp(x, fc, order=2):
    sos = signal.butter(order, fc, 'high', fs=SR, output='sos')
    return signal.sosfilt(sos, x)


def bp(x, f1, f2, order=2):
    f2 = min(f2, SR / 2 - 200)
    f1 = max(20, min(f1, f2 - 10))
    sos = signal.butter(order, [f1, f2], 'band', fs=SR, output='sos')
    return signal.sosfilt(sos, x)


def peak(x, f, q, gain_db):
    """RBJ peaking EQ."""
    A = 10 ** (gain_db / 40)
    w = 2 * np.pi * f / SR
    al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]
    a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return signal.lfilter(b, a, x)


def norm(x, peak_=1.0):
    m = np.max(np.abs(x)) + 1e-9
    return x / m * peak_


# ------------------------------------------------------------------ plucks --
def ks(f, dur, t60=2.0, bright=0.6, pick=0.13, body=None, noise_amt=0.0):
    """Karplus-Strong with fractional-delay allpass tuning."""
    n = int(dur * SR)
    P = SR / f
    N = int(np.floor(P - 0.5))
    d = P - N - 0.5
    if d < 0.15:
        N -= 1
        d += 1
    c = (1 - d) / (1 + d)
    g = 10 ** (-3 / (t60 * f))  # per-period loss
    g = min(g, 0.99995)
    exc = _rng.uniform(-1, 1, N + 2)
    if bright < 0.98:
        b, a = signal.butter(1, max(0.03, bright * 0.95))
        exc = signal.lfilter(b, a, exc)
    if pick > 0:
        k = max(1, int(pick * N))
        exc = exc - np.roll(exc, k) * 0.9
    x = np.zeros(n)
    m = min(n, len(exc))
    x[:m] = exc[:m]
    a = np.zeros(N + 3)
    a[0] = 1
    a[1] = c
    a[N] -= 0.5 * g * c
    a[N + 1] -= 0.5 * g * (1 + c)
    a[N + 2] -= 0.5 * g
    y = signal.lfilter([1.0, c], a, x)
    if body:
        for (bf, bq, bg) in body:
            y = peak(y, bf, bq, bg)
    if noise_amt:
        y += lp(_rng.standard_normal(n), 4000) * noise_amt * np.exp(-tt(n) / 0.01)
    return norm(y)


def pluck(f, dur, kind='harp'):
    if kind == 'harp':
        y = ks(f, dur, t60=2.4, bright=0.45, pick=0.2, body=[(220, 1.2, 3), (900, 1.5, -2)])
    elif kind == 'lyre':
        y = ks(f, dur, t60=1.6, bright=0.6, pick=0.12, body=[(300, 1.0, 4), (1400, 2, 2)])
    elif kind == 'kithara':
        y = ks(f, dur, t60=1.3, bright=0.7, pick=0.1, body=[(250, 1.0, 4), (1800, 2, 3)])
    elif kind == 'pipa':
        y = ks(f, dur, t60=0.9, bright=0.7, pick=0.08, body=[(450, 1.4, 4), (2600, 2, 2)], noise_amt=0.04)
    elif kind == 'guzheng':
        y = ks(f, dur, t60=2.2, bright=0.75, pick=0.12, body=[(350, 1.2, 3), (2200, 1.5, 2)])
    elif kind == 'guqin':
        y = ks(f, dur, t60=3.5, bright=0.3, pick=0.18, body=[(160, 1.0, 5), (600, 1.5, 2)])
    elif kind == 'koto':
        y = ks(f, dur, t60=1.8, bright=0.9, pick=0.07, body=[(400, 1.2, 4), (3000, 2, 4)], noise_amt=0.06)
    elif kind == 'lute':
        y = ks(f, dur, t60=1.4, bright=0.5, pick=0.17, body=[(200, 1.0, 4), (1100, 1.6, 2)])
    elif kind == 'harpsichord':
        y = ks(f, dur, t60=1.1, bright=0.95, pick=0.06, body=[(500, 1.2, 3), (3500, 2, 4)], noise_amt=0.03)
        y = y + 0.35 * ks(f * 2, dur, t60=0.8, bright=0.95, pick=0.05)
        y = norm(y)
    elif kind == 'guitar':
        y = ks(f, dur, t60=1.6, bright=0.6, pick=0.14, body=[(110, 1.0, 4), (240, 1.2, 5), (2500, 2, 2)])
    elif kind == 'eguitar':
        y = ks(f, dur, t60=2.0, bright=0.8, pick=0.25, body=[(800, 1.0, 4), (2200, 2, 3)])
        y = np.tanh(y * 2.2) / np.tanh(2.2)
        y = y * (1 + 0.25 * np.sin(2 * np.pi * 6.5 * tt(len(y))))
    else:
        y = ks(f, dur)
    n = len(y)
    return y * adsr(n, 0.002, 1, 1, 0.04, dur - 0.04)


# ---------------------------------------------------------------- winds -----
def wind(f, dur, breath=0.12, vib=0.005, vrate=5.2, harm=(1, 0.22, 0.07, 0.03), att=0.05, rel=0.12,
         scoop=0.0, chiff=0.0, wobble=0.0):
    n = int((dur + rel) * SR)
    t = tt(n)
    vibenv = np.clip((t - 0.18) / 0.35, 0, 1)
    fr = f * (1 + vib * vibenv * np.sin(2 * np.pi * vrate * t) - scoop * np.exp(-t / 0.07))
    if wobble:
        fr *= 1 + wobble * lp(_rng.standard_normal(n), 6) * 30
    ph = 2 * np.pi * np.cumsum(fr) / SR
    y = np.zeros(n)
    for k, a in enumerate(harm, 1):
        if k * f < SR / 2 - 1000:
            y += a * np.sin(k * ph)
    nb = bp(_rng.standard_normal(n), f * 0.9, min(f * 7, 12000)) * breath * 3
    e = adsr(n, att, 0.15, 0.85, rel, dur)
    out = y * e + nb * e * (0.5 + 0.8 * np.exp(-t / 0.08))
    if chiff:
        out += bp(_rng.standard_normal(n), 2000, 9000) * chiff * np.exp(-t / 0.015)
    return out


def flute(f, dur, kind='flute'):
    if kind == 'bone':
        return wind(f, dur, breath=0.28, vib=0.004, harm=(1, 0.12, 0.05), att=0.07, wobble=0.0006)
    if kind == 'ney':
        return wind(f, dur, breath=0.3, vib=0.006, vrate=4.6, harm=(1, 0.35, 0.12, 0.05), att=0.08, scoop=0.015)
    if kind == 'xiao':
        return wind(f, dur, breath=0.26, vib=0.006, vrate=4.2, harm=(1, 0.18, 0.05), att=0.12, rel=0.25, scoop=0.01)
    if kind == 'shakuhachi':
        return wind(f, dur, breath=0.35, vib=0.009, vrate=4.0, harm=(1, 0.3, 0.1, 0.04), att=0.09, scoop=0.03, chiff=0.08)
    if kind == 'recorder':
        return wind(f, dur, breath=0.06, vib=0.003, harm=(1, 0.1, 0.12, 0.03), att=0.025, chiff=0.12)
    return wind(f, dur)


def reed(f, dur, bright=0.7, vib=0.004, att=0.03, rel=0.08, buzz=1.0, formants=((1100, 1.5, 6), (2700, 2.0, 4))):
    n = int((dur + rel) * SR)
    t = tt(n)
    fr = f * (1 + vib * np.clip((t - 0.1) / 0.3, 0, 1) * np.sin(2 * np.pi * 5.5 * t))
    ph = 2 * np.pi * np.cumsum(fr) / SR
    y = np.zeros(n)
    K = int(min(40, 9000 / f))
    for k in range(1, K + 1):
        y += (1.0 / k ** (1.2 - 0.4 * bright)) * np.sin(k * ph + (0.3 * k if buzz else 0))
    for (ff, q, gdb) in formants:
        y = peak(y, ff, q, gdb)
    y = hp(y, f * 0.7)
    e = adsr(n, att, 0.1, 0.9, rel, dur)
    return norm(y) * e


def bowed(f, dur, att=0.25, rel=0.4, voices=3, detune=0.004, bright=3000, vib=0.004):
    n = int((dur + rel) * SR)
    t = tt(n)
    out = np.zeros(n)
    for v in range(voices):
        dd = 1 + detune * (v - (voices - 1) / 2)
        fr = f * dd * (1 + vib * np.sin(2 * np.pi * (5 + v * 0.3) * t + v))
        ph = 2 * np.pi * np.cumsum(fr) / SR + _rng.uniform(0, 6)
        K = int(min(30, 10000 / f))
        for k in range(1, K + 1):
            out += np.sin(k * ph) / k
    out = lp(out, bright)
    return norm(out) * adsr(n, att, 0.3, 0.9, rel, dur)


def brass(f, dur, att=0.05, rel=0.15):
    n = int((dur + rel) * SR)
    t = tt(n)
    benv = np.clip(t / 0.08, 0, 1) * (0.75 + 0.25 * np.exp(-t / 0.4))
    fr = f * (1 - 0.01 * np.exp(-t / 0.05)) * (1 + 0.003 * np.sin(2 * np.pi * 5 * t))
    ph = 2 * np.pi * np.cumsum(fr) / SR
    y = np.zeros(n)
    K = int(min(24, 8000 / f))
    for k in range(1, K + 1):
        y += np.exp(-k / (1.5 + 7 * benv)) * np.sin(k * ph)
    return norm(y) * adsr(n, att, 0.2, 0.85, rel, dur)


def accordion(f, dur, att=0.04, rel=0.07):
    n = int((dur + rel) * SR)
    t = tt(n)
    out = np.zeros(n)
    for cents, amp in ((0, 1.0), (13, 0.8), (-11, 0.7)):
        ph = 2 * np.pi * f * 2 ** (cents / 1200) * t + _rng.uniform(0, 6)
        K = int(min(30, 9000 / f))
        for k in range(1, K + 1):
            out += amp * np.sin(k * ph) / k ** 0.85
    out = peak(out, 1500, 1.0, 4)
    out = lp(out, 5500)
    return norm(out) * adsr(n, att, 0.1, 0.92, rel, dur)


def theremin_line(notes, total, glide=0.08, vib=0.012):
    """notes: list of (start, dur, midi) relative; returns continuous theremin phrase."""
    n = int(total * SR)
    t = tt(n)
    fcurve = np.full(n, mtof(notes[0][2]))
    amp = np.zeros(n)
    for (s, d, m) in notes:
        i0, i1 = int(s * SR), int((s + d) * SR)
        fcurve[i0:] = mtof(m)
        a = np.zeros(n)
        a[i0:min(n, i1)] = 1
        amp = np.maximum(amp, a)
    # glide via one-pole smoothing of log-frequency
    lf = np.log(fcurve)
    b, a = signal.butter(1, 1 / (glide * SR) * 2)
    lf = signal.filtfilt(b, a, lf)
    fcurve = np.exp(lf)
    fcurve *= 1 + vib * np.sin(2 * np.pi * 6.2 * t)
    amp = signal.filtfilt(*signal.butter(1, 1 / (0.05 * SR) * 2), amp)
    ph = 2 * np.pi * np.cumsum(fcurve) / SR
    y = np.sin(ph) + 0.12 * np.sin(2 * ph) + 0.04 * np.sin(3 * ph)
    return y * np.clip(amp, 0, 1)


def choir(f, dur, vowel='oo', voices=5, att=0.18, rel=0.35):
    n = int((dur + rel) * SR)
    t = tt(n)
    out = np.zeros(n)
    forms = {'oo': ((320, 3, 14), (800, 3, 8), (2500, 4, 2)), 'ah': ((700, 3, 14), (1150, 3, 10), (2600, 4, 4))}[vowel]
    for v in range(voices):
        det = 1 + (v - (voices - 1) / 2) * 0.0035
        fr = f * det * (1 + 0.006 * np.sin(2 * np.pi * (4.8 + 0.3 * v) * t + v))
        ph = np.cumsum(fr) / SR + _rng.uniform(0, 1)
        out += 2 * (ph % 1) - 1
    for (ff, q, g) in forms:
        out = peak(out, ff, q, g)
    out = lp(out, 3500)
    out += bp(_rng.standard_normal(n), 2000, 6000) * 0.05
    return norm(out) * adsr(n, att, 0.2, 0.9, rel, dur)


def organ(f, dur, drawbars=(1, 0.8, 0.6, 0.5, 0, 0.35, 0, 0.25), rel=0.05, leslie=True):
    n = int((dur + rel) * SR)
    t = tt(n)
    ratios = (0.5, 1, 1.5, 2, 3, 4, 5, 6)
    out = np.zeros(n)
    for r, a in zip(ratios, drawbars):
        if a and f * r < SR / 2 - 500:
            out += a * np.sin(2 * np.pi * f * r * t)
    if leslie:
        out *= 1 + 0.18 * np.sin(2 * np.pi * 6.8 * t)
    out += 0.15 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t / 0.03)  # key click
    return norm(out) * adsr(n, 0.004, 0.1, 1.0, rel, dur)


# ------------------------------------------------------------ keys/bells ----
def piano(f, dur, vel=0.8, detune=1.2, honky=False, rel=0.15):
    tot = dur + rel + 0.05
    if not honky:
        tot = min(max(dur + rel, 0.3) + 1.2, 4.5)
    n = int(tot * SR)
    t = tt(n)
    B = 0.00025
    out = np.zeros(n)
    K = int(min(18, 9000 / f))
    base_t60 = 4.5 * (220 / f) ** 0.45
    cents = [-detune, detune] if not honky else [-9, 7, 0]
    for c in cents:
        ff = f * 2 ** (c / 1200)
        for k in range(1, K + 1):
            r = k * np.sqrt(1 + B * k * k)
            a = (vel ** (0.15 * k)) / k ** 1.05
            t60 = base_t60 / (1 + 0.45 * (k - 1))
            out += a * np.sin(2 * np.pi * ff * r * t + k) * np.exp(-6.9 * t / t60)
    out += lp(_rng.standard_normal(n), 3000) * 0.4 * np.exp(-t / 0.006)
    damp = np.clip((t - dur) / rel, 0, 1)
    out *= (1 - damp) ** 2 if not honky else (1 - damp)
    out *= np.clip(t / 0.002, 0, 1)
    return norm(out) * vel


def epiano(f, dur, vel=0.7, rel=0.3):
    n = int((dur + rel + 0.6) * SR)
    t = tt(n)
    I = (2.0 * vel) * np.exp(-t / 0.3) + 0.25
    y = np.sin(2 * np.pi * f * t + I * np.sin(2 * np.pi * f * t))
    y += 0.25 * vel * np.sin(2 * np.pi * f * 14.1 * t) * np.exp(-t / 0.02)
    y *= np.exp(-t / 2.2)
    y *= 1 - np.clip((t - dur) / rel, 0, 1)
    y *= np.clip(t / 0.002, 0, 1)
    return y * vel


def fmbell(f, dur, ratio=1.41, index=3.0, t60=3.0, att=0.001):
    n = int(dur * SR)
    t = tt(n)
    I = index * np.exp(-t / (t60 * 0.25))
    y = np.sin(2 * np.pi * f * t + I * np.sin(2 * np.pi * f * ratio * t))
    return y * np.exp(-6.9 * t / t60) * np.clip(t / att, 0, 1)


def glock(f, dur=1.8):
    n = int(dur * SR)
    t = tt(n)
    y = np.zeros(n)
    for r, a, t60 in ((1, 1, 1.6), (2.76, 0.45, 0.5), (5.40, 0.25, 0.25), (8.93, 0.12, 0.12)):
        y += a * np.sin(2 * np.pi * f * r * t) * np.exp(-6.9 * t / t60)
    return y * np.clip(t / 0.0008, 0, 1)


def celesta(f, dur=1.4):
    n = int(dur * SR)
    t = tt(n)
    y = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.6) + 0.3 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t / 0.08)
    return y * np.clip(t / 0.001, 0, 1)


# ---------------------------------------------------------------- chip ------
def pulse(f, dur, duty=0.25, vol=1.0, decay=None, arp=None, vib=0.0):
    n = int(dur * SR)
    t = tt(n)
    fr = np.full(n, f)
    if arp:  # list of semitone offsets cycled at 50 Hz (NES-style)
        idx = (np.floor(t * 50).astype(int)) % len(arp)
        fr = f * 2 ** (np.array(arp)[idx] / 12)
    if vib:
        fr *= 1 + vib * np.sin(2 * np.pi * 6 * t) * np.clip((t - 0.15) / 0.2, 0, 1)
    ph = np.cumsum(fr) / SR
    y = np.where((ph % 1) < duty, 1.0, -1.0)
    env = np.ones(n) if decay is None else np.exp(-t / decay)
    env = np.round(env * 15) / 15  # 4-bit volume steps
    y = y * env * vol
    return lp(y, 14000, 1)


def tri(f, dur):
    n = int(dur * SR)
    ph = np.cumsum(np.full(n, f)) / SR
    y = 4 * np.abs((ph % 1) - 0.5) - 1
    y = np.round(y * 7.5) / 7.5
    y *= np.clip(1 - np.clip((tt(n) - dur + 0.02) / 0.02, 0, 1), 0, 1)
    return lp(y, 12000, 1)


def chipnoise(dur, period=8, decay=0.08, short=False):
    n = int(dur * SR)
    reg = 1
    steps = int(n / period) + 2
    vals = np.empty(steps)
    for i in range(steps):
        bit = (reg ^ (reg >> (6 if short else 1))) & 1
        reg = (reg >> 1) | (bit << 14)
        vals[i] = 1.0 if reg & 1 else -1.0
    y = np.repeat(vals, period)[:n]
    env = np.round(np.exp(-tt(n) / decay) * 15) / 15
    return y * env


# --------------------------------------------------------------- drums ------
def kick(dur=0.5, f0=120, f1=45, decay=0.32, click=0.3):
    n = int(dur * SR)
    t = tt(n)
    fr = f1 + (f0 - f1) * np.exp(-t / 0.04)
    y = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / decay)
    y += click * lp(_rng.standard_normal(n), 5000) * np.exp(-t / 0.003)
    return y


def snare(dur=0.3, tone=190, decay=0.14, bright=6000, mix=0.65):
    n = int(dur * SR)
    t = tt(n)
    nz = bp(_rng.standard_normal(n), 1500, bright) * np.exp(-t / decay)
    tn = np.sin(2 * np.pi * tone * t) * np.exp(-t / 0.05)
    return norm(nz * mix + tn * (1 - mix))


def hat(dur=0.08, open_=False):
    n = int((0.35 if open_ else dur) * SR)
    t = tt(n)
    y = hp(_rng.standard_normal(n), 7000) * np.exp(-t / (0.12 if open_ else 0.025))
    return norm(y) * 0.6


def clap():
    n = int(0.3 * SR)
    t = tt(n)
    env = np.zeros(n)
    for k, d in enumerate((0, 0.011, 0.022)):
        env += np.where(t >= d, np.exp(-(t - d) / 0.006), 0) * (1 if k < 2 else 1.2)
    env += np.where(t >= 0.03, np.exp(-(t - 0.03) / 0.09), 0) * 0.5
    return norm(bp(_rng.standard_normal(n), 900, 3500) * env)


def frame_drum(kind='dum', pitch=1.0):
    if kind == 'dum':
        n = int(0.6 * SR)
        t = tt(n)
        fr = 80 * pitch * (1 + 0.6 * np.exp(-t / 0.03))
        y = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / 0.22)
        y += 0.2 * lp(_rng.standard_normal(n), 900) * np.exp(-t / 0.02)
    else:
        n = int(0.25 * SR)
        t = tt(n)
        y = bp(_rng.standard_normal(n), 1500, 6000) * np.exp(-t / 0.025) * 0.8
        y += np.sin(2 * np.pi * 650 * pitch * t) * np.exp(-t / 0.04) * 0.6
    return norm(y)


def taiko(pitch=1.0, big=True):
    n = int((1.6 if big else 0.6) * SR)
    t = tt(n)
    fr = (62 if big else 140) * pitch * (1 + 0.5 * np.exp(-t / 0.05))
    y = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / (0.55 if big else 0.15))
    y += 0.35 * lp(_rng.standard_normal(n), 1200) * np.exp(-t / 0.03)
    return norm(y)


def woodblock(f=900, decay=0.05):
    n = int(0.25 * SR)
    t = tt(n)
    y = np.sin(2 * np.pi * f * t) * np.exp(-t / decay) + 0.5 * np.sin(2 * np.pi * f * 2.7 * t) * np.exp(-t / (decay * 0.4))
    y += 0.3 * bp(_rng.standard_normal(n), 2000, 8000) * np.exp(-t / 0.003)
    return norm(y)


def shaker(dur=0.12, jingle=False):
    n = int(dur * SR)
    t = tt(n)
    e = np.clip(t / 0.01, 0, 1) * np.exp(-t / (dur * 0.35))
    y = hp(_rng.standard_normal(n), 5000) * e
    if jingle:
        for jf in (3100, 4700, 6900):
            y += peak(np.zeros(n) + 0, jf, 1, 0)  # placeholder keeps shapes equal
            y += np.sin(2 * np.pi * jf * t) * np.exp(-t / 0.05) * 0.25 * (_rng.uniform(0.5, 1))
    return norm(y) * 0.7


def tambourine():
    return shaker(0.2, jingle=True)


def timpani(f, dur=1.6):
    n = int(dur * SR)
    t = tt(n)
    y = np.zeros(n)
    for r, a, t60 in ((1, 1, 1.6), (1.5, 0.5, 1.0), (1.98, 0.25, 0.6), (2.44, 0.12, 0.4)):
        y += a * np.sin(2 * np.pi * f * r * t) * np.exp(-6.9 * t / t60)
    y += 0.25 * lp(_rng.standard_normal(n), 800) * np.exp(-t / 0.02)
    return norm(y)


def gong(f=110, dur=5.0):
    n = int(dur * SR)
    t = tt(n)
    y = np.zeros(n)
    for r, a, t60 in ((1, 1, 5), (1.48, 0.7, 4), (2.1, 0.6, 3.2), (2.77, 0.45, 2.6), (3.6, 0.3, 2.0), (4.9, 0.2, 1.4), (6.3, 0.12, 1.0)):
        y += a * np.sin(2 * np.pi * f * r * t * (1 + 0.004 * np.exp(-t / 1.5))) * np.exp(-6.9 * t / t60)
    swell = 1 - 0.6 * np.exp(-t / 0.15)
    y *= swell
    y += 0.2 * lp(_rng.standard_normal(n), 2500) * np.exp(-t / 0.03)
    return norm(y)


# ---------------------------------------------------------------- SFX -------
def sfx(name):
    r = _rng
    if name == 'bell':  # bike bell 叮铃: two quick strikes of a bright bell with ring
        n = int(1.4 * SR)
        t = tt(n)
        y = np.zeros(n)
        for d, f in ((0.0, 2330), (0.11, 2330)):
            tt_ = np.clip(t - d, 0, None)
            on = (t >= d).astype(float)
            for rr, a, t60 in ((1, 1, 1.1), (1.505, 0.6, 0.8), (2.73, 0.35, 0.4), (4.1, 0.15, 0.2)):
                y += on * a * np.sin(2 * np.pi * f * rr * tt_) * np.exp(-6.9 * tt_ / t60)
        y *= 1 + 0.25 * np.sin(2 * np.pi * 22 * t)
        return norm(y) * 0.8
    if name in ('whoosh', 'swish'):
        dur = 0.9 if name == 'whoosh' else 0.35
        n = int(dur * SR)
        t = tt(n)
        x = r.standard_normal(n)
        env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
        out = np.zeros(n)
        segs = 24
        for i in range(segs):
            a, b = int(i * n / segs), int((i + 1) * n / segs)
            fc = 300 + 3500 * np.sin(np.pi * (i + 0.5) / segs)
            out[a:b] = bp(x, fc * 0.6, fc * 1.6)[a:b]
        return norm(out * env) * 0.6
    if name == 'pop':
        n = int(0.15 * SR)
        t = tt(n)
        fr = 900 * np.exp(-t / 0.03) + 300
        return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / 0.035) * 0.8
    if name == 'boing':
        n = int(0.7 * SR)
        t = tt(n)
        fr = 220 * (1 + 0.5 * np.sin(2 * np.pi * 9 * t) * np.exp(-t / 0.25)) * (1 + 0.6 * np.exp(-t / 0.05))
        return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / 0.3) * 0.8
    if name in ('slide_up', 'slide_down'):
        n = int(0.7 * SR)
        t = tt(n)
        k = t / 0.7
        fr = (500 + 1100 * k) if name == 'slide_up' else (1500 - 1150 * k ** 0.8)
        fr = fr * (1 + 0.01 * np.sin(2 * np.pi * 6 * t))
        y = np.sin(2 * np.pi * np.cumsum(fr) / SR) + 0.08 * bp(r.standard_normal(n), 1000, 4000)
        return y * np.sin(np.pi * np.clip(k, 0, 1)) ** 0.5 * 0.5
    if name == 'thud':
        n = int(0.5 * SR)
        t = tt(n)
        y = np.sin(2 * np.pi * np.cumsum(70 * (1 + np.exp(-t / 0.02))) / SR) * np.exp(-t / 0.12)
        y += 0.5 * lp(r.standard_normal(n), 600) * np.exp(-t / 0.04)
        return norm(y)
    if name == 'crash':  # many small tesserae / pieces clattering
        n = int(1.2 * SR)
        y = np.zeros(n)
        for i in range(60):
            s = int(abs(r.normal(0.25, 0.22)) * SR)
            if s >= n - 2000:
                continue
            f = r.uniform(1800, 6000)
            m = int(0.04 * SR)
            tt_ = tt(m)
            g = np.sin(2 * np.pi * f * tt_) * np.exp(-tt_ / 0.008) * r.uniform(0.2, 1)
            y[s:s + m] += g
        y += lp(r.standard_normal(n), 1500) * 0.3 * np.exp(-tt(n) / 0.15)
        return norm(y) * 0.7
    if name == 'clang':
        return norm(fmbell(523, 1.5, ratio=2.41, index=6, t60=1.2)) * 0.6
    if name == 'chisel':
        n = int(0.25 * SR)
        t = tt(n)
        y = np.sin(2 * np.pi * 3100 * t) * np.exp(-t / 0.02) + 0.6 * hp(r.standard_normal(n), 3000) * np.exp(-t / 0.01)
        y += 0.5 * np.sin(2 * np.pi * 180 * t) * np.exp(-t / 0.03)
        return norm(y) * 0.7
    if name == 'scratch':
        n = int(0.6 * SR)
        t = tt(n)
        mod = 0.5 + 0.5 * np.sin(2 * np.pi * 11 * t + 2 * np.sin(2 * np.pi * 3 * t))
        y = bp(r.standard_normal(n), 2500, 9000) * mod * np.sin(np.pi * t / 0.6)
        return norm(y) * 0.35
    if name == 'stamp':
        n = int(0.4 * SR)
        t = tt(n)
        y = np.sin(2 * np.pi * 110 * t) * np.exp(-t / 0.06) + 0.7 * lp(r.standard_normal(n), 2500) * np.exp(-t / 0.02)
        return norm(y) * 0.9
    if name == 'splash':
        n = int(1.0 * SR)
        t = tt(n)
        y = np.zeros(n)
        x = r.standard_normal(n)
        y = lp(x, 6000) * np.exp(-t / 0.18)
        for i in range(18):
            s = int(r.uniform(0.02, 0.5) * SR)
            m = int(0.05 * SR)
            f0 = r.uniform(700, 2200)
            tt_ = tt(m)
            y[s:s + m] += np.sin(2 * np.pi * np.cumsum(f0 * (1 + 2 * tt_ / 0.05)) / SR) * np.exp(-tt_ / 0.012) * 0.5
        return norm(y) * 0.75
    if name == 'wave':
        n = int(2.2 * SR)
        t = tt(n)
        y = lp(r.standard_normal(n), 900) * np.sin(np.pi * t / 2.2) ** 1.5
        y += 0.3 * bp(r.standard_normal(n), 2000, 7000) * np.exp(-((t - 1.2) / 0.4) ** 2)
        return norm(y) * 0.7
    if name == 'coin':
        n1, n2 = int(0.07 * SR), int(0.35 * SR)
        y = np.concatenate([pulse(mtof(83), 0.07, 0.5), pulse(mtof(88), 0.35, 0.5, decay=0.12)])
        return y * 0.35
    if name == 'jump8':
        n = int(0.25 * SR)
        t = tt(n)
        fr = 300 + 900 * t / 0.25
        y = np.where((np.cumsum(fr) / SR) % 1 < 0.5, 1.0, -1.0) * np.exp(-t / 0.2)
        return y * 0.3
    if name == 'stomp8':
        return np.concatenate([chipnoise(0.12, period=30, decay=0.05)]) * 0.5
    if name == 'powerup8':
        parts = [pulse(mtof(m), 0.05, 0.25) for m in (72, 76, 79, 84, 76, 79, 84, 88, 79, 84, 88, 91)]
        return np.concatenate(parts) * 0.32
    if name == 'whistle':  # police/referee whistle: pea trill
        n = int(0.9 * SR)
        t = tt(n)
        fr = 2900 * (1 + 0.04 * np.sign(np.sin(2 * np.pi * 28 * t)))
        y = np.sin(2 * np.pi * np.cumsum(fr) / SR) + 0.3 * bp(r.standard_normal(n), 2500, 4000)
        env = np.clip(t / 0.02, 0, 1) * np.clip((0.9 - t) / 0.08, 0, 1)
        return y * env * 0.4
    if name == 'buzz':
        n = int(2.0 * SR)
        t = tt(n)
        fr = 210 * (1 + 0.08 * lp(r.standard_normal(n), 8) * 40)
        ph = np.cumsum(fr) / SR
        y = 2 * (ph % 1) - 1
        y = bp(y, 200, 3000) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * t))
        return y * np.sin(np.pi * t / 2.0) * 0.25
    if name == 'beep':  # Apollo Quindar tone
        n = int(0.25 * SR)
        t = tt(n)
        return np.sin(2 * np.pi * 2525 * t) * np.clip(t / 0.003, 0, 1) * np.clip((0.25 - t) / 0.003, 0, 1) * 0.3
    if name == 'static':
        n = int(0.6 * SR)
        t = tt(n)
        return bp(r.standard_normal(n), 300, 9000) * np.sin(np.pi * t / 0.6) * 0.4
    if name == 'ding':  # app notification
        n = int(1.2 * SR)
        t = tt(n)
        y = np.zeros(n)
        for d, m in ((0, 88), (0.09, 95)):
            tt_ = np.clip(t - d, 0, None)
            on = (t >= d)
            y += on * (np.sin(2 * np.pi * mtof(m) * tt_) * np.exp(-tt_ / 0.35) + 0.2 * np.sin(2 * np.pi * mtof(m) * 3 * tt_) * np.exp(-tt_ / 0.08))
        return y * 0.45
    if name == 'chime':
        n = int(2.0 * SR)
        y = np.zeros(n)
        for i, m in enumerate((84, 88, 91, 96)):
            g = glock(mtof(m), 1.8)
            s = int(i * 0.07 * SR)
            y[s:s + len(g)] += g[: n - s]
        return y * 0.3
    if name == 'sparkle':
        n = int(1.0 * SR)
        y = np.zeros(n)
        for i in range(10):
            s = int(r.uniform(0, 0.6) * SR)
            g = celesta(mtof(r.choice([96, 98, 100, 103, 105, 108])), 0.4)
            y[s:s + len(g)] += g[: n - s] * r.uniform(0.3, 0.8)
        return y * 0.3
    if name == 'gong':
        return gong(98, 4.0) * 0.6
    if name == 'pluck':
        return pluck(mtof(62), 1.2, 'lyre') * 0.5
    if name == 'arrow':
        n = int(0.7 * SR)
        t = tt(n)
        x = r.standard_normal(n)
        out = np.zeros(n)
        for i in range(16):
            a, b = int(i * n / 16), int((i + 1) * n / 16)
            fc = 2400 - 1400 * i / 16
            out[a:b] = bp(x, fc * 0.8, fc * 1.25)[a:b]
        return norm(out * np.sin(np.pi * t / 0.7)) * 0.4
    if name == 'thunk':
        n = int(0.3 * SR)
        t = tt(n)
        y = np.sin(2 * np.pi * 240 * t) * np.exp(-t / 0.05) + 0.6 * bp(r.standard_normal(n), 400, 3000) * np.exp(-t / 0.01)
        return norm(y) * 0.7
    if name == 'honk':
        n = int(0.45 * SR)
        t = tt(n)
        f = 330 * (1 - 0.15 * t)
        ph = np.cumsum(f) / SR
        y = 2 * (ph % 1) - 1
        y = peak(peak(y, 900, 2, 10), 2400, 2, 6)
        return norm(bp(y, 200, 5000)) * np.sin(np.pi * t / 0.45) * 0.45
    if name in ('ooh', 'cheer'):
        n = int(1.6 * SR)
        t = tt(n)
        y = np.zeros(n)
        for v in range(9):
            f0 = r.uniform(140, 320)
            fr = f0 * (1 + 0.12 * np.sin(np.pi * t / 1.6)) * (1 + 0.01 * np.sin(2 * np.pi * r.uniform(4, 6) * t))
            ph = np.cumsum(fr) / SR
            sw = 2 * (ph % 1) - 1
            vo = peak(peak(sw, 350, 3, 14), 800, 3, 8)
            y += lp(vo, 2500) * r.uniform(0.5, 1)
        y = norm(y) * np.sin(np.pi * t / 1.6) ** 1.2
        if name == 'cheer':
            y = y * 0.6 + norm(bp(r.standard_normal(n), 500, 4000)) * 0.4 * np.sin(np.pi * t / 1.6)
        return y * 0.45
    if name == 'flap':
        n = int(0.6 * SR)
        y = np.zeros(n)
        for i in range(4):
            s = int(i * 0.13 * SR)
            m = int(0.09 * SR)
            y[s:s + m] += lp(r.standard_normal(m), 1500) * np.sin(np.pi * np.arange(m) / m)
        return norm(y) * 0.5
    if name == 'sip':
        n = int(0.5 * SR)
        t = tt(n)
        out = np.zeros(n)
        x = r.standard_normal(n)
        for i in range(10):
            a, b = int(i * n / 10), int((i + 1) * n / 10)
            fc = 600 + 2200 * i / 10
            out[a:b] = bp(x, fc * 0.7, fc * 1.3)[a:b]
        return norm(out) * np.sin(np.pi * t / 0.5) * 0.3
    if name == 'rocket':
        n = int(3.5 * SR)
        t = tt(n)
        x = r.standard_normal(n)
        rum = lp(x, 300) * 2
        roar = np.zeros(n)
        for i in range(20):
            a, b = int(i * n / 20), int((i + 1) * n / 20)
            fc = 400 + 3000 * (i / 20) ** 1.5
            roar[a:b] = bp(x, fc * 0.5, fc * 1.8)[a:b]
        env = np.clip(t / 0.2, 0, 1) * np.clip((3.5 - t) / 1.5, 0, 1)
        return norm(rum + roar) * env * 0.8
    raise KeyError(name)
