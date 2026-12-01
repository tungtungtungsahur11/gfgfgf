#!/usr/bin/env python3
"""
Cinematic score v2: investigative documentary meets economic thriller and trailer.
Fully synthesized (no third-party samples), so licensing is clean.

Reads src/data/timeline.json (voice timing, bpm grid) and writes:
  public/audio/music.wav    score, ducked under the voice automatically
  src/data/music.json       hit and accent times for picture-synchronous animation
  public/audio/sfx/*.wav    individual sound effects

Dramaturgy (follows the actual scene boundaries):
  Hook          mysterious: sub drone, clock tick, impact; silence before "zerfällt" -> braam
  Past          build: pulse bass, kick, sustained strings, ticking
  Industry      tightening: 16th ostinato, spiccato strings, hi-hats, toms
  Wallet        accents on "Wohnen / Lebensmittel / Energie" (orchestral hits)
  Deeper/Causes climax: taiko pattern, braams every bar, string tremolo, arpeggio, risers
  Turn          sudden break: piano + soft pad, no drums
  Question      heartbeat pulse -> silence -> final hit + sustained chord
"""
import json
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import signal

ROOT = Path(__file__).resolve().parent.parent
TL = json.loads((ROOT / "src" / "data" / "timeline.json").read_text(encoding="utf-8"))
OUT = ROOT / "public" / "audio"
SR = 48000
rng = np.random.default_rng(11)

BPM = TL.get("bpm", 92)
BEAT = 60 / BPM
E8 = BEAT / 2
E16 = BEAT / 4
BAR = BEAT * 4
DUR = TL["durationInSeconds"] + 0.3
N = int(DUR * SR)
T = np.arange(N) / SR
SC = {s["id"]: s for s in TL["scenes"]}
WORDS = TL["words"]


def word_t(scene, prefix, occ=0, end=False):
    ws = [w for w in WORDS if w["scene"] == scene and w["display"].lower().strip(".,?!:").startswith(prefix.lower())]
    return ws[occ]["end" if end else "start"]


# ------------------------------------------------------------- helpers ---
def sec(x):
    return int(round(x * SR))


def note(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def lowpass(x, fc, order=2):
    b, a = signal.butter(order, min(max(fc, 20), SR / 2 - 200) / (SR / 2), "low")
    return signal.lfilter(b, a, x)


def highpass(x, fc, order=2):
    b, a = signal.butter(order, fc / (SR / 2), "high")
    return signal.lfilter(b, a, x)


def bandpass(x, lo, hi, order=2):
    b, a = signal.butter(order, [lo / (SR / 2), min(hi, SR / 2 - 200) / (SR / 2)], "band")
    return signal.lfilter(b, a, x)


def sweep_lowpass(x, f0, f1, curve=1.0):
    """zeitvariabler Tiefpass (blockweise)"""
    out = np.zeros_like(x)
    blocks = max(1, len(x) // 1024)
    zi = None
    b0, a0 = signal.butter(2, 0.1, "low")
    zi = signal.lfilter_zi(b0, a0) * 0
    for i in range(blocks + 1):
        a_, b_ = i * 1024, min(len(x), (i + 1) * 1024)
        if a_ >= b_:
            break
        p = (i / max(1, blocks)) ** curve
        fc = f0 * (f1 / f0) ** p
        b, a = signal.butter(2, min(fc, SR / 2 - 200) / (SR / 2), "low")
        out[a_:b_], zi = signal.lfilter(b, a, x[a_:b_], zi=zi)
    return out


def saw(f, t, phase=0.0):
    ph = f * t + phase
    return 2 * (ph - np.floor(ph + 0.5))


def adsr(n, a, d, s, r):
    a, d, r = sec(a), sec(d), sec(r)
    sus = max(0, n - a - d - r)
    e = np.concatenate([np.linspace(0, 1, max(a, 1)), np.linspace(1, s, max(d, 1)), np.full(sus, s), np.linspace(s, 0, max(r, 1))])
    return e[:n] if len(e) >= n else np.pad(e, (0, n - len(e)))


def make_ir(seconds, decay, bright=6000, seed=1):
    r = np.random.default_rng(seed)
    n = sec(seconds)
    t = np.arange(n) / SR
    irs = []
    for _ in range(2):
        ir = r.standard_normal(n) * np.exp(-decay * t)
        ir = lowpass(ir, bright)
        ir[: sec(0.01)] *= np.linspace(0, 1, sec(0.01))
        irs.append(ir / np.sqrt(np.sum(ir ** 2)) * 0.6)
    return irs


HALL = make_ir(4.5, 1.6, 5000, 2)
ROOM = make_ir(1.2, 5.0, 7000, 3)


def verb(x, wet=0.3, ir=HALL):
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    l = signal.fftconvolve(x[:, 0], ir[0])[: len(x)]
    r = signal.fftconvolve(x[:, 1], ir[1])[: len(x)]
    return x * (1 - wet) + np.stack([l, r], 1) * wet * 2.2


def st(x, pan=0.0):
    return np.stack([x * (1 - pan) * 0.5 * 2 ** 0.5, x * (1 + pan) * 0.5 * 2 ** 0.5], 1)


def norm(x, peak=0.9):
    m = np.max(np.abs(x)) or 1
    return x / m * peak


def write(path, x):
    path.parent.mkdir(parents=True, exist_ok=True)
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    sf.write(path, x.astype(np.float32), SR, subtype="PCM_16")


def add(bus, t0, x):
    a = sec(t0)
    if a >= len(bus) or a + len(x) <= 0:
        return
    if x.ndim == 1:
        x = st(x)
    if a < 0:
        x = x[-a:]
        a = 0
    b = min(len(bus), a + len(x))
    bus[a:b] += x[: b - a]


def curve(points):
    ts, vs = zip(*points)
    return np.interp(T, ts, vs)


def grid(t0, t1, step):
    first = np.ceil(t0 / step - 1e-9) * step
    return np.arange(first, t1 - 1e-6, step)


# ---------------------------------------------------------- instruments ---
def strings(notes, dur, attack=0.6, release=1.2, bright=2400, trem=0.0, amp=0.1):
    n = sec(dur)
    t = np.arange(n) / SR
    L = np.zeros(n)
    R = np.zeros(n)
    for m in notes:
        f = note(m)
        for v in range(6):
            det = (v - 2.5) * 0.0035
            vib = 1 + 0.0035 * np.sin(2 * np.pi * (5.2 + v * 0.15) * t + v)
            ph = np.cumsum(f * (1 + det) * vib) / SR
            s_ = 2 * (ph - np.floor(ph + 0.5))
            (L if v % 2 else R)[:] += s_
    L = bandpass(lowpass(L, bright, 2), 90, 9000)
    R = bandpass(lowpass(R, bright, 2), 90, 9000)
    e = adsr(n, attack, 0.3, 0.9, min(release, dur * 0.5))
    if trem:
        e = e * (0.65 + 0.35 * np.sign(np.sin(2 * np.pi * trem * t)) * 0.5 + 0.175)
    return np.stack([L * e, R * e], 1) * amp / (len(notes) * 3)


def spiccato(m, amp=0.08, bright=3500):
    n = sec(0.32)
    t = np.arange(n) / SR
    f = note(m)
    x = sum(saw(f * (1 + d), t) for d in (-0.004, 0.0, 0.005)) / 3
    x = lowpass(x, bright) + bandpass(rng.standard_normal(n), 2000, 6000) * 0.08 * np.exp(-t * 60)
    e = (1 - np.exp(-t * 400)) * np.exp(-t * 14)
    return x * e * amp


def braam(root=26, dur=3.6, amp=0.5, open_t=0.25):
    n = sec(dur)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for m, a in [(root, 1.0), (root + 12, 0.8), (root + 19, 0.5), (root + 24, 0.35)]:
        for d in (-0.006, 0.0, 0.007):
            x += saw(note(m) * (1 + d), t) * a
    x += np.sign(np.sin(2 * np.pi * note(root) * t)) * 0.4
    x = sweep_lowpass(x, 120, 2600, curve=0.35)
    x = lowpass(x, 3000)
    env = (1 - np.exp(-t / open_t * 6)) * np.exp(-t * 0.9)
    x = np.tanh(x * env * 1.6)
    sub = np.sin(2 * np.pi * note(root - 12) * t) * np.exp(-t * 0.8) * 0.8
    return verb(norm(x + sub, 1.0) * amp, 0.28)


def taiko(amp=0.6, f0=62):
    n = sec(1.2)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * np.cumsum(f0 + 50 * np.exp(-t * 35)) / SR) * np.exp(-t * 5.5)
    skin = lowpass(rng.standard_normal(n), 1400) * np.exp(-t * 40) * 0.5
    return np.tanh((body + skin) * 1.6) * amp


def kick(amp=0.5):
    n = sec(0.45)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * np.cumsum(46 + 90 * np.exp(-t * 40)) / SR) * np.exp(-t * 9)
    return np.tanh(x * 2) * amp


def tom(f=110, amp=0.35):
    n = sec(0.5)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * np.cumsum(f + 40 * np.exp(-t * 30)) / SR) * np.exp(-t * 9) + lowpass(rng.standard_normal(n), 2000) * np.exp(-t * 50) * 0.3) * amp


def hat(amp=0.06, open_=False):
    n = sec(0.25 if open_ else 0.06)
    t = np.arange(n) / SR
    return highpass(rng.standard_normal(n), 7500) * np.exp(-t * (18 if open_ else 90)) * amp


def tick(amp=0.12, f=3200):
    n = sec(0.05)
    t = np.arange(n) / SR
    x = bandpass(rng.standard_normal(n), f * 0.7, f * 1.4) * np.exp(-t * 180) + np.sin(2 * np.pi * 1600 * t) * np.exp(-t * 220) * 0.6
    return x * amp


def pulse_bass(m, length, amp=0.16, cutoff=500):
    n = sec(length)
    t = np.arange(n) / SR
    f = note(m)
    x = saw(f, t) * 0.7 + saw(f * 1.005, t) * 0.5 + np.sin(2 * np.pi * f / 2 * t) * 0.8
    env = np.exp(-t * 7)
    x = lowpass(x, cutoff * (0.4 + 1.2 * env.mean()))
    return np.tanh(x * env * 1.5) * amp


def riser(dur=3.0, amp=0.25):
    n = sec(dur)
    t = np.arange(n) / SR
    p = t / dur
    noise = highpass(rng.standard_normal(n), 1200) * p ** 2.5
    tone = np.sin(2 * np.pi * np.cumsum(110 * 2 ** (p * 3)) / SR) * p ** 2 * 0.5
    x = noise * 0.6 + tone
    return verb(x * amp, 0.35)


def swell(dur=1.6, amp=0.25):
    """Reverse-Becken-artiges Ansaugen vor einem Hit"""
    n = sec(dur)
    t = np.arange(n) / SR
    x = highpass(rng.standard_normal(n), 3000) * (t / dur) ** 3
    return verb(x * amp, 0.3)


def piano(m, amp=0.12, dur=3.0):
    n = sec(dur)
    t = np.arange(n) / SR
    f = note(m)
    x = sum(a * np.sin(2 * np.pi * f * k * (1 + 0.0004 * k * k) * t) * np.exp(-t * (1.2 + k * 0.7)) for k, a in [(1, 1), (2, 0.45), (3, 0.22), (4, 0.12), (5, 0.06)])
    x *= 1 - np.exp(-t * 600)
    return x * amp


def arp_pluck(m, amp=0.07):
    n = sec(0.28)
    t = np.arange(n) / SR
    f = note(m)
    x = (saw(f, t) + np.sign(np.sin(2 * np.pi * f * t)) * 0.4)
    x = sweep_lowpass(x, 4600, 700, curve=0.5)
    return x * np.exp(-t * 9) * amp


def impact(amp=0.8):
    """Trailer-Hit: Taiko + Braam-Kurzimpuls + Becken"""
    t_ = taiko(1.0, 55)
    b = braam(26, 2.8, 0.7, 0.05)
    n = max(len(t_), len(b))
    out = np.zeros((n, 2))
    out[: len(t_)] += st(t_)
    out[: len(b)] += b
    cym = highpass(rng.standard_normal(sec(2.5)), 4000) * np.exp(-np.arange(sec(2.5)) / SR * 2.2) * 0.25
    out[: len(cym)] += verb(cym, 0.4)
    return out * amp

# ================================================================ SCORE ===
def strings_trem(notes, dur, amp, rate=11.0, bright=4200):
    x = strings(notes, dur, attack=0.25, release=0.8, bright=bright, amp=amp)
    t = np.arange(len(x)) / SR
    return x * (0.72 + 0.28 * np.sin(2 * np.pi * rate * t))[:, None]


CHORDS = {
    "Dm": [50, 53, 57, 62],
    "Bb": [46, 50, 53, 58],
    "Gm": [43, 50, 55, 58],
    "A": [45, 49, 52, 57],
    "F": [41, 48, 53, 57],
    "C": [48, 52, 55, 60],
}
BASS_ROOT = {"Dm": 38, "Bb": 34, "Gm": 31, "A": 33, "F": 29, "C": 36}
PROG = ["Dm", "Bb", "Gm", "A"]
PROG_CLIMAX = ["Dm", "Bb", "F", "A"]


def chord_at(t, climax=False):
    p = PROG_CLIMAX if climax else PROG
    return p[int(t // BAR) % 4]


s_vg, s_ind, s_all = SC["vergangenheit"]["start"], SC["industrie"]["start"], SC["alltag"]["start"]
s_tief, s_urs, s_wen, s_fra = SC["tiefer"]["start"], SC["ursachen"]["start"], SC["wendung"]["start"], SC["frage"]["start"]
tZ = word_t("hook", "zerfällt")
tWanken = word_t("vergangenheit", "Wanken")
tWandels = word_t("ursachen", "Wandels")
tAnschlussEnd = word_t("frage", "Anschluss", end=True)
tFinal = np.ceil((tAnschlussEnd + 0.3) / E8) * E8
alltag_hits = [word_t("alltag", w) for w in ("Wohnen", "Lebensmittel", "Energie")]
tief_hits = [word_t("tiefer", w) for w in ("Marode", "Langsame", "Bürokratische")] + [word_t("tiefer", "älter")]

drums = np.zeros((N, 2))
bass = np.zeros((N, 2))
strs = np.zeros((N, 2))
hits = np.zeros((N, 2))
fx = np.zeros((N, 2))
keys = np.zeros((N, 2))
drone = np.zeros((N, 2))
events = []  # fuer Bild-Synchronisation


def hit_event(t, kind, strength):
    events.append({"t": round(float(t), 3), "kind": kind, "strength": strength})


# --- Drone (Fundament, ganze Laenge) -----------------------------------
dr = np.sin(2 * np.pi * note(26) * T) * 0.7 + np.sin(2 * np.pi * note(38) * T) * 0.3 + lowpass(saw(note(38), T), 180) * 0.25
dr *= 0.85 + 0.15 * np.sin(2 * np.pi * 0.11 * T)
drone += st(dr) * curve([(0, 0), (0.1, 0.9), (tZ - 0.5, 0.9), (tZ, 0.2), (tZ + 0.05, 1.0), (s_wen - 0.2, 1.0), (s_wen, 0.35), (s_fra, 0.5), (DUR, 0.5)])[:, None] * 0.22

# --- Hook ---------------------------------------------------------------
add(hits, 0.0, impact(0.55)); hit_event(0.0, "impact", 0.8)
for tt in grid(0.9, tZ - 0.5, BEAT):
    add(fx, tt, st(tick(0.1), 0.2))
add(fx, tZ - 1.6, swell(1.55, 0.3))
add(hits, tZ - 0.04, braam(26, 5.0, 0.95, 0.12)); hit_event(tZ, "braam", 1.0)
add(hits, tZ - 0.04, st(taiko(0.9, 50)))
add(strs, 1.2, strings([38, 45, 50], tZ - 1.0, attack=2.0, release=0.4, bright=900, amp=0.5))

# --- Vergangenheit: Aufbau (Puls + Streicher + Ticken) -------------------
for tt in grid(s_vg, s_ind, E8):
    c = chord_at(tt)
    add(bass, tt, st(pulse_bass(BASS_ROOT[c], E8 * 0.95, 0.15, 380)))
for tt in grid(s_vg, s_ind, BEAT):
    add(fx, tt, st(tick(0.09), -0.2))
for tt in grid(s_vg + BAR * 0, s_ind, BAR):
    add(drums, tt, st(kick(0.5)))
    add(strs, tt, strings(CHORDS[chord_at(tt)], BAR + 0.5, attack=0.9, release=0.8, bright=1800, amp=0.55))
add(hits, tWanken - 0.03, braam(31, 2.8, 0.6, 0.05)); hit_event(tWanken, "braam", 0.7)
add(fx, s_ind - 2.4, riser(2.4, 0.22))

# --- Industrie + Alltag: Verdichtung ------------------------------------
dense_end = s_tief
for tt in grid(s_ind, dense_end, E16):
    c = chord_at(tt)
    acc = 1.0 if abs((tt / E8) - round(tt / E8)) < 1e-6 else 0.6
    add(bass, tt, st(pulse_bass(BASS_ROOT[c], E16 * 0.9, 0.14 * acc, 520)))
for i, tt in enumerate(grid(s_ind, dense_end, E8)):
    c = CHORDS[chord_at(tt)]
    m = c[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]] + 12
    add(strs, tt, st(spiccato(m, 0.07), 0.3 * np.sin(i)))
for tt in grid(s_ind, dense_end, BEAT):
    k = int(round(tt / BEAT))
    if k % 2 == 0:
        add(drums, tt, st(kick(0.55)))
    add(drums, tt + E8, st(hat(0.05), 0.3))
    add(fx, tt, st(tick(0.08), -0.25))
for tt in grid(s_ind, dense_end, BAR):
    add(strs, tt, strings(CHORDS[chord_at(tt)], BAR + 0.4, attack=0.5, release=0.6, bright=2400, amp=0.6))
    add(drums, tt + BAR - E8 * 2, st(tom(130, 0.3), 0.3))
    add(drums, tt + BAR - E8, st(tom(95, 0.35), -0.3))
add(hits, s_ind - 0.02, impact(0.55)); hit_event(s_ind, "impact", 0.7)
for i, th in enumerate(alltag_hits):
    add(hits, th - 0.02, impact(0.5 + 0.1 * i)); hit_event(th, "impact", 0.75 + 0.1 * i)
# kurze Stille vor der Aufzaehlung
add(fx, s_tief - 2.6, riser(2.6, 0.26))

# --- Tiefer + Ursachen: Hoehepunkt ---------------------------------------
cl_end = tWandels
for tt in grid(s_tief, cl_end, E16):
    c = chord_at(tt, True)
    add(bass, tt, st(pulse_bass(BASS_ROOT[c], E16 * 0.9, 0.16, 700)))
for tt in grid(s_tief, cl_end, BEAT):
    k = int(round(tt / BEAT)) % 4
    add(drums, tt, st(kick(0.6)))
    add(drums, tt, st(taiko(0.42 if k in (0, 2) else 0.28, 66 if k % 2 else 58)))
    add(drums, tt + E8, st(hat(0.06, k == 3), 0.25))
    if k == 3:
        add(drums, tt + E8, st(taiko(0.3, 80), 0.4))
for tt in grid(s_tief, cl_end, BAR):
    ch = CHORDS[chord_at(tt, True)]
    add(strs, tt, strings(ch, BAR + 0.4, attack=0.3, release=0.5, bright=3000, amp=0.75))
    add(strs, tt, strings_trem([m + 24 for m in ch[1:]], BAR + 0.2, 0.32))
for th in tief_hits:
    add(hits, th - 0.02, braam(26, 2.2, 0.6, 0.04)); hit_event(th, "braam", 0.8)
add(hits, s_urs - 0.02, impact(0.75)); hit_event(s_urs, "impact", 0.9)
# aufsteigende Synth-Arpeggios in den Ursachen
for i, tt in enumerate(grid(s_urs, cl_end, E16)):
    ch = CHORDS[chord_at(tt, True)]
    octave = 12 * (1 + int((tt - s_urs) / (cl_end - s_urs) * 2.5))
    m = ch[i % 4] + octave
    add(keys, tt, st(arp_pluck(m, 0.06), 0.5 * np.sin(i * 0.7)))
for tt in grid(s_urs, cl_end, BAR):
    add(hits, tt + BAR / 2, braam(26 if chord_at(tt, True) == "Dm" else 22, 2.0, 0.42, 0.06))
add(fx, cl_end - 3.2, riser(3.2, 0.3))
add(hits, tWandels - 0.02, impact(1.0)); hit_event(tWandels, "climax", 1.0)

# --- Wendung: ploetzliche Ruhe ------------------------------------------
pad_w = strings([50, 57, 62, 65], DUR - s_wen, attack=1.5, release=1.5, bright=1100, amp=0.35)
add(keys, s_wen, pad_w)
for i, (dt, m) in enumerate([(0.0, 62), (BEAT * 2, 57), (BEAT * 4, 65), (BEAT * 6, 64), (BEAT * 8, 62)]):
    if s_wen + dt < s_fra:
        add(keys, s_wen + 0.35 + dt, st(piano(m, 0.16, 3.2), 0.2 * (i % 2 * 2 - 1)))
hit_event(s_wen, "drop", 0.5)

# --- Frage: Herzschlag -> Stille -> finaler Hit ---------------------------
for tt in grid(s_fra, tAnschlussEnd - 0.2, BEAT * 2):
    add(drums, tt, st(kick(0.38)))
    add(drums, tt + 0.2, st(kick(0.25)))
for tt in grid(s_fra, tAnschlussEnd, BEAT):
    add(fx, tt, st(tick(0.07), 0.15))
add(strs, s_fra, strings([38, 45, 50, 53], tAnschlussEnd - s_fra + 0.2, attack=1.2, release=0.3, bright=1300, amp=0.4))
add(fx, tFinal - 1.3, swell(1.28, 0.35))
add(hits, tFinal - 0.02, impact(1.0)); hit_event(tFinal, "final", 1.0)
add(strs, tFinal, strings([38, 45, 50, 57, 62, 64], DUR - tFinal + 0.5, attack=0.08, release=2.2, bright=2600, amp=0.9))
add(hits, tFinal, braam(26, DUR - tFinal + 0.3, 0.55, 0.08))

# --- Ducking unter der Stimme -------------------------------------------
vo = np.zeros(N)
for s_ in TL["sentences"]:
    vo[sec(s_["start"] - 0.06): sec(s_["end"] + 0.12)] = 1.0
win = signal.windows.hann(sec(0.3))
vo = np.clip(signal.fftconvolve(vo, win / win.sum(), "same"), 0, 1)
duck_music = 10 ** ((-9.0 * vo) / 20)
duck_hits = 10 ** ((-4.0 * vo) / 20)

# --- Stille-Momente (gezielte Luecken) -----------------------------------
gate = curve([
    (0, 1), (tZ - 0.55, 1), (tZ - 0.45, 0.05), (tZ - 0.06, 0.05), (tZ - 0.04, 1),
    (tWandels + 1.4, 1), (s_wen - 0.05, 0.12), (s_wen + 0.4, 0.6),
    (tAnschlussEnd - 0.05, 0.6), (tAnschlussEnd + 0.05, 0.03), (tFinal - 1.35, 0.03), (tFinal - 1.3, 1), (DUR, 1),
])
intensity = curve([(0, 0.85), (s_vg, 0.8), (s_ind, 0.9), (s_tief, 1.0), (tWandels, 1.1), (s_wen, 0.75), (DUR, 0.9)])

music = (drums * 0.9 + bass * 0.85 + verb(strs, 0.32) + verb(keys, 0.4) + drone + verb(fx, 0.25)) * (duck_music * intensity)[:, None]
music += hits * duck_hits[:, None]
music *= gate[:, None]
music *= curve([(0, 1), (DUR - 1.2, 1), (DUR, 0)])[:, None]
# Master: sanfte Saettigung + Normalisierung
music = np.tanh(music * 1.25) / 1.25
music = norm(music, 0.89)
write(OUT / "music.wav", music)
(ROOT / "src" / "data" / "music.json").write_text(
    json.dumps({"bpm": BPM, "beat": BEAT, "events": sorted(events, key=lambda e: e["t"]), "final": round(float(tFinal), 3)}, indent=1),
    encoding="utf-8",
)
print(f"music.wav: {DUR:.1f} s, {len(events)} Hits, final hit {tFinal:.2f} s")
# ------------------------------------------------------------------ SFX ---
sfx = OUT / "sfx"
reverb = verb



def sfx_bass_hit():
    n = sec(2.6)
    t = np.arange(n) / SR
    f = 32 + 70 * np.exp(-t * 18)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6)
    click = lowpass(rng.standard_normal(n), 1800) * np.exp(-t * 60) * 0.6
    x = np.tanh((body + click) * 1.8)
    return reverb(norm(x, 0.95), 0.25)


def sfx_whoosh(dur=0.9, up=True):
    n = sec(dur)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    out = np.zeros(n)
    # zeitvariabler Bandpass in Bloecken
    blocks = 40
    for b in range(blocks):
        a_, b_ = b * n // blocks, (b + 1) * n // blocks
        p = b / blocks
        fc = 300 + (3500 if up else 3500 * (1 - p)) * (p if up else 1)
        seg = bandpass(noise[max(0, a_ - 2000): b_], fc * 0.6, min(fc * 1.6, 20000))
        out[a_:b_] = seg[-(b_ - a_):]
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    x = out * e
    pan = np.linspace(-0.6, 0.6, n)
    st = np.stack([x * (0.5 - pan / 2), x * (0.5 + pan / 2)], 1)
    return norm(reverb(st, 0.3), 0.6)


def sfx_click():
    n = sec(0.06)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 140) + highpass(rng.standard_normal(n), 4000) * np.exp(-t * 300) * 0.4
    return norm(x, 0.5)


def sfx_tick():
    n = sec(0.03)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * 1600 * t) * np.exp(-t * 260)
    return norm(x, 0.3)


def sfx_impact():
    n = sec(1.8)
    t = np.arange(n) / SR
    low = np.sin(2 * np.pi * (48 + 40 * np.exp(-t * 25)) * t) * np.exp(-t * 3)
    metal = sum(np.sin(2 * np.pi * f * t + rng.random() * 6) * np.exp(-t * d) for f, d in [(180, 6), (412, 9), (733, 12), (1210, 16)]) * 0.25
    noise = lowpass(rng.standard_normal(n), 2500) * np.exp(-t * 25) * 0.5
    return norm(reverb(np.tanh((low + metal + noise) * 1.5), 0.35), 0.85)


def sfx_gate():
    """Schliessendes Fabriktor: Rollgeraeusch + metallischer Schlag"""
    roll_n = sec(1.0)
    tr = np.arange(roll_n) / SR
    roll = bandpass(rng.standard_normal(roll_n), 150, 1400) * (0.3 + 0.7 * (np.sin(2 * np.pi * 22 * tr) > 0)) * np.linspace(0.1, 0.7, roll_n)
    slam = sfx_impact()[:, 0]
    x = np.concatenate([roll * 0.4, np.zeros(1)])
    out = np.zeros(roll_n + len(slam))
    out[: len(x)] += x
    out[roll_n - sec(0.02): roll_n - sec(0.02) + len(slam)] += slam
    return norm(reverb(out, 0.3), 0.8)


def sfx_riser(dur=2.0):
    n = sec(dur)
    t = np.arange(n) / SR
    f = 120 * 2 ** (t / dur * 3)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.3
    noise = highpass(rng.standard_normal(n), 2000) * 0.4
    e = (t / dur) ** 2
    return norm(reverb((tone + noise) * e, 0.4), 0.55)


def sfx_glitch():
    n = sec(0.25)
    x = rng.standard_normal(n)
    x = np.round(x * 3) / 3
    x *= (np.arange(n) // 600 % 2)
    return norm(bandpass(x, 400, 5000), 0.35)


def sfx_soft_hit():
    n = sec(1.4)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * (60 + 30 * np.exp(-t * 20)) * t) * np.exp(-t * 4)
    return norm(reverb(x, 0.3), 0.6)


def sfx_paper():
    n = sec(0.18)
    t = np.arange(n) / SR
    x = bandpass(rng.standard_normal(n), 1500, 7000) * np.exp(-t * 25) * (1 + 0.5 * np.sin(2 * np.pi * 60 * t))
    return norm(x, 0.35)


for name, fn in [
    ("bass_hit", sfx_bass_hit),
    ("whoosh", lambda: sfx_whoosh(0.9, True)),
    ("whoosh_down", lambda: sfx_whoosh(0.8, False)),
    ("click", sfx_click),
    ("tick", sfx_tick),
    ("impact", sfx_impact),
    ("gate", sfx_gate),
    ("riser", sfx_riser),
    ("glitch", sfx_glitch),
    ("soft_hit", sfx_soft_hit),
    ("paper", sfx_paper),
]:
    write(sfx / f"{name}.wav", fn())
print("SFX geschrieben:", ", ".join(sorted(p.stem for p in sfx.glob("*.wav"))))
