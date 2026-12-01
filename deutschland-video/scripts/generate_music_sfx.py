#!/usr/bin/env python3
"""
Prozedurale, lizenzfreie Musik und Sounddesign (komplett selbst synthetisiert,
keine Samples Dritter). Liest src/data/timeline.json und erzeugt:

  public/audio/music.wav        Score, dramaturgisch an die Szenen angepasst,
                                bereits unter der Stimme abgesenkt (Ducking)
  public/audio/sfx/*.wav        Einzel-Soundeffekte (Bass-Hit, Whoosh, Klick, ...)

Dramaturgie (D-Moll):
  Hook          tiefer Sub-Bass + Spannungs-Drone
  Szenen 2–7    dezenter rhythmischer Puls, dunkle Klangflaechen
  Ursachen      Puls stoppt, nur Flaechen (Nachdenklichkeit)
  Potenzial     Wendung nach B-Dur/F-Dur, helle Arpeggien (Hoffnung)
  Ende          ruhige Aufloesung auf D (sus), langer Hall
"""
import json
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import signal

ROOT = Path(__file__).resolve().parent.parent
TIMELINE = json.loads((ROOT / "src" / "data" / "timeline.json").read_text(encoding="utf-8"))
OUT = ROOT / "public" / "audio"
SR = 48000
rng = np.random.default_rng(42)


# ------------------------------------------------------------- helpers ---
def note(n):
    """MIDI-Notennummer -> Hz"""
    return 440.0 * 2 ** ((n - 69) / 12)


def env_adsr(n, a, d, s, r, sr=SR):
    a, d, r = int(a * sr), int(d * sr), int(r * sr)
    sus = max(0, n - a - d - r)
    e = np.concatenate([
        np.linspace(0, 1, max(a, 1)),
        np.linspace(1, s, max(d, 1)),
        np.full(sus, s),
        np.linspace(s, 0, max(r, 1)),
    ])
    return e[:n] if len(e) >= n else np.pad(e, (0, n - len(e)))


def lowpass(x, fc, order=2):
    b, a = signal.butter(order, min(fc, SR / 2 - 100) / (SR / 2), "low")
    return signal.lfilter(b, a, x)


def highpass(x, fc, order=2):
    b, a = signal.butter(order, fc / (SR / 2), "high")
    return signal.lfilter(b, a, x)


def bandpass(x, lo, hi, order=2):
    b, a = signal.butter(order, [lo / (SR / 2), hi / (SR / 2)], "band")
    return signal.lfilter(b, a, x)


def saw(freq, t, detune=0.0):
    ph = (freq * (1 + detune)) * t
    return 2 * (ph - np.floor(ph + 0.5))


def reverb_ir(seconds=3.0, decay=3.5):
    n = int(seconds * SR)
    t = np.arange(n) / SR
    ir_l = rng.standard_normal(n) * np.exp(-decay * t)
    ir_r = rng.standard_normal(n) * np.exp(-decay * t)
    ir_l = lowpass(ir_l, 6000)
    ir_r = lowpass(ir_r, 6000)
    ir_l[: int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
    ir_r[: int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
    return ir_l / np.abs(ir_l).sum() * 25, ir_r / np.abs(ir_r).sum() * 25


IR = reverb_ir()


def reverb(mono_or_stereo, wet=0.35):
    x = mono_or_stereo
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    l = signal.fftconvolve(x[:, 0], IR[0])[: len(x)]
    r = signal.fftconvolve(x[:, 1], IR[1])[: len(x)]
    return x * (1 - wet) + np.stack([l, r], 1) * wet


def norm(x, peak=0.9):
    m = np.max(np.abs(x)) or 1
    return x / m * peak


def write(path, x):
    path.parent.mkdir(parents=True, exist_ok=True)
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    sf.write(path, x.astype(np.float32), SR, subtype="PCM_16")


# ---------------------------------------------------------------- score ---
scenes = {s["id"]: s for s in TIMELINE["scenes"]}
DUR = TIMELINE["durationInSeconds"] + 0.5
N = int(DUR * SR)
t_all = np.arange(N) / SR
mix = np.zeros((N, 2))


def sec(i):
    return int(i * SR)


def add(buf, start_s, stereo):
    a = sec(start_s)
    if a >= N:
        return
    b = min(N, a + len(stereo))
    if stereo.ndim == 1:
        stereo = np.stack([stereo, stereo], 1)
    buf[a:b] += stereo[: b - a]


def section_curve(points):
    """stueckweise lineare Kurve [(zeit, wert), ...] ueber die ganze Laenge"""
    ts, vs = zip(*points)
    return np.interp(t_all, ts, vs)


S = lambda k: scenes[k]["start"]  # noqa: E731
E = lambda k: scenes[k]["end"]  # noqa: E731

# 1) Sub-Drone (D1/D2) – Fundament; leicht atmend
drone_gain = section_curve([
    (0, 0.0), (0.05, 1.0), (S("stagnation"), 0.75), (S("ursachen"), 0.85), (S("potenzial"), 0.55),
    (S("ende"), 0.7), (DUR - 2.5, 0.5), (DUR, 0.0),
])
lfo = 0.85 + 0.15 * np.sin(2 * np.pi * 0.07 * t_all)
drone = (np.sin(2 * np.pi * note(26) * t_all) * 0.6 + np.sin(2 * np.pi * note(38) * t_all) * 0.25
         + lowpass(saw(note(38), t_all, 0.002), 220) * 0.18)
drone = drone * lfo * drone_gain * 0.32
mix += np.stack([drone, drone], 1)

# 2) Klangflaechen (Pads) – Akkordfolgen je Abschnitt
#   Krise: Dm – Bb – Gm – A(sus)   Hoffnung: Bb – F – C – Dm   Ende: Bb – Dsus2
CRISIS = [[50, 53, 57, 62], [46, 50, 53, 58], [43, 50, 55, 58], [45, 50, 52, 57]]
HOPE = [[46, 53, 58, 62], [41, 53, 57, 60], [48, 55, 60, 64], [50, 57, 62, 65]]
ENDING = [[46, 53, 58, 62, 65], [50, 57, 62, 64, 69]]


def pad_chord(notes, dur, bright=900, amp=0.08, attack=1.2):
    n = sec(dur)
    t = np.arange(n) / SR
    left = np.zeros(n)
    right = np.zeros(n)
    for k, m in enumerate(notes):
        f = note(m)
        left += saw(f, t, -0.004 + 0.001 * k) + 0.5 * saw(f, t, 0.006)
        right += saw(f, t, 0.004 - 0.001 * k) + 0.5 * saw(f, t, -0.006)
    cutoff_lfo = bright
    left = lowpass(left, cutoff_lfo, 2)
    right = lowpass(right, cutoff_lfo, 2)
    e = env_adsr(n, attack, 0.5, 0.85, min(1.5, dur * 0.4))
    st = np.stack([left * e, right * e], 1) * amp / len(notes)
    return st


pads = np.zeros((N, 2))
# Hook: einzelner, sich oeffnender Akkord
add(pads, 0.0, pad_chord(CRISIS[0], S("stagnation") + 0.6, bright=500, amp=0.09, attack=2.0))
# Krise (Szenen 2–8)
t0 = S("stagnation")
crisis_end = S("potenzial")
chord_len = 4.0
i = 0
while t0 < crisis_end - 0.5:
    d = min(chord_len + 0.6, crisis_end - t0 + 0.6)
    dark = 650 if scenes["ursachen"]["start"] <= t0 else 800
    add(pads, t0, pad_chord(CRISIS[i % 4], d, bright=dark, amp=0.075))
    t0 += chord_len
    i += 1
# Hoffnung
t0 = S("potenzial")
i = 0
while t0 < S("ende") - 0.5:
    d = min(3.4 + 0.6, S("ende") - t0 + 0.8)
    add(pads, t0, pad_chord(HOPE[i % 4], d, bright=1800, amp=0.08, attack=0.8))
    t0 += 3.25
    i += 1
# Ende
end_span = DUR - S("ende")
add(pads, S("ende"), pad_chord(ENDING[0], end_span * 0.5 + 0.8, bright=1200, amp=0.08, attack=1.0))
add(pads, S("ende") + end_span * 0.5, pad_chord(ENDING[1], end_span * 0.5, bright=1400, amp=0.085, attack=1.5))
mix += reverb(pads, 0.45)

# 3) Rhythmischer Puls (Hauptteil) – gefilterter Achtel-Bass + leise Hi-Hat-Ticks
BPM = 84
beat = 60 / BPM
pulse = np.zeros((N, 2))
pulse_start, pulse_end = S("stagnation"), S("ursachen")
bass_line = [38, 38, 38, 41, 34, 34, 36, 37]  # D D D F | Bb Bb C C#
k = 0
tt = pulse_start
while tt < pulse_end - 0.2:
    progress = (tt - pulse_start) / (pulse_end - pulse_start)
    n = sec(beat / 2 * 0.9)
    t = np.arange(n) / SR
    f = note(bass_line[(k // 4) % len(bass_line)])
    tone = lowpass(saw(f, t) + 0.5 * np.sin(2 * np.pi * f / 2 * t), 300 + 500 * progress)
    e = np.exp(-t * 9)
    accent = 1.0 if k % 2 == 0 else 0.6
    add(pulse, tt, np.stack([tone * e, tone * e], 1) * 0.11 * accent)
    # Hi-Hat-artiger Tick auf Offbeats ab Szene 3
    if k % 2 == 1 and tt > S("industrie"):
        nh = sec(0.05)
        hh = highpass(rng.standard_normal(nh), 7000) * np.exp(-np.arange(nh) / SR * 80)
        pan = 0.3 * np.sin(k)
        add(pulse, tt, np.stack([hh * (0.5 - pan), hh * (0.5 + pan)], 1) * 0.05)
    # leiser Kick auf jedem Viertel ab Kaufkraft
    if k % 2 == 0 and tt > S("kaufkraft"):
        nk = sec(0.3)
        tk = np.arange(nk) / SR
        kick = np.sin(2 * np.pi * (45 + 60 * np.exp(-tk * 30)) * tk) * np.exp(-tk * 12)
        add(pulse, tt, kick * 0.12)
    tt += beat / 2
    k += 1
pulse_gain = section_curve([(0, 0), (pulse_start, 0), (pulse_start + 2, 1), (pulse_end - 1.5, 1), (pulse_end, 0), (DUR, 0)])
mix += reverb(pulse, 0.15) * pulse_gain[:, None]

# 4) Hoffnungs-Arpeggio (Piano-artig, Sinus + Obertoene)
arp = np.zeros((N, 2))
t0 = S("potenzial") + 0.4
arp_notes = [[62, 65, 70, 74], [60, 65, 69, 72], [60, 64, 67, 72], [62, 65, 69, 74]]
i = 0
while t0 < S("ende") - 0.3:
    chord = arp_notes[(i // 8) % 4]
    m = chord[i % 4] + (12 if (i // 4) % 2 else 0)
    n = sec(1.6)
    t = np.arange(n) / SR
    f = note(m)
    tone = (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) + 0.12 * np.sin(2 * np.pi * 3 * f * t))
    tone *= np.exp(-t * 3.2) * (1 - np.exp(-t * 400))
    pan = 0.25 * np.sin(i * 1.3)
    add(arp, t0, np.stack([tone * (0.5 - pan), tone * (0.5 + pan)], 1) * 0.07)
    t0 += beat / 2 * 0.81
    i += 1
mix += reverb(arp, 0.5)

# Schluss-Glocke (Ende) – ein einzelner, warmer Ton
n = sec(5)
t = np.arange(n) / SR
bell = sum(a * np.sin(2 * np.pi * note(62) * r * t) for a, r in [(1, 1), (0.4, 2.0), (0.2, 3.01), (0.1, 4.2)])
bell *= np.exp(-t * 0.9) * (1 - np.exp(-t * 300))
add(mix, scenes["ende"]["voiceEnd"] - 0.2, reverb(bell * 0.05, 0.6))

# --------------------------------------------------- Ducking unter Stimme ---
vo_mask = np.zeros(N)
for s_ in TIMELINE["sentences"]:
    vo_mask[sec(s_["start"] - 0.08): sec(s_["end"] + 0.15)] = 1.0
# Glaetten (Attack ~80 ms, Release ~350 ms)
win = signal.windows.hann(sec(0.35))
vo_mask = np.clip(signal.fftconvolve(vo_mask, win / win.sum(), "same"), 0, 1)
duck_db = -7.5
gain = 10 ** ((duck_db * vo_mask) / 20)
mix *= gain[:, None]

# Master: sanfter Limiter + Fade
fade = section_curve([(0, 1), (DUR - 2.0, 1), (DUR, 0)])
mix *= fade[:, None]
mix = np.tanh(mix * 1.4) / 1.4
mix = norm(mix, 0.7)
write(OUT / "music.wav", mix)
print(f"music.wav: {DUR:.1f} s")

# ------------------------------------------------------------------ SFX ---
sfx = OUT / "sfx"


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
