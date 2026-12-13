#!/usr/bin/env python3
"""Render Vowly's three original, seamless instrumental miniatures.

Offline asset tool only: Python 3, NumPy, SciPy, ffmpeg with libmp3lame, ffprobe.
Run from anywhere: python3 scripts/generate-vowly-audio.py [letter film garden]
No soundfonts, samples, downloads or API keys. The website only needs the MP3s.
"""
from pathlib import Path
import json
import subprocess
import sys

import numpy as np
from scipy import signal

RATE = 44100
TAU = np.pi * 2
OUT = Path(__file__).resolve().parents[1] / "public" / "vowly" / "audio"


def times(seconds):
    return np.arange(round(seconds * RATE), dtype=np.float64) / RATE


def filtered(x, freq, kind="lowpass", order=2):
    return signal.sosfilt(signal.butter(order, freq, fs=RATE, btype=kind, output="sos"), x)


def struck(rng, mode, f, hold, touch):
    """Inharmonic strings with a soft hammer, pluck or electric-piano tine."""
    # The upper partials die away first. The attack and the lingering soundboard
    # have different slopes, so even repeated notes change colour as they ring.
    specs = {
        "felt":  (0.008, 0.19, 1.65, 0.000115, [1, .59, .29, .21, .08, .10, .054, .035, .02]),
        "harp":  (0.003, 0.23, 1.22, 0.000036, [1, .56, .39, .16, .08, .029, .07, .05, .033, .018]),
        "tine":  (0.009, 0.13, 1.70, 0.000018, [1, .22, .09, .022]),
        "bass":  (0.011, 0.06, 0.80, 0.000026, [1, .73, .37, .16, .11, .047, .052, .023]),
    }
    attack, release, decay, stiff, spectrum = specs[mode]
    t = times(hold + release * 6)
    decay *= (240 / f)**.28
    partial = np.zeros_like(t)
    pitch = TAU * f * (t + .00008 * (1 - np.exp(-t * 26)))
    if mode == "tine":
        # Rounded Rhodes body, with an initially brighter metallic tine.
        pitch += (.21 + touch * .41) * np.exp(-t * 3.3) * np.sin(2.003 * pitch)
    for k, strength in enumerate(spectrum, 1):
        phi = pitch * k * (1 + stiff * (k*k - 1))**.5
        amp = strength * rng.uniform(.96, 1.04) * (.58 + touch * .5 if k > 2 else 1)
        if mode == "harp":
            amp *= .62 + .47 * abs(np.sin(k * .77))
        tone = np.sin(phi + rng.uniform(-.20, .20))
        if mode in ("felt", "harp") and k <= 3:
            # Imperfect unison strings and beating inside a single note.
            tone = .64 * tone + .36 * np.sin(phi * 1.00145 + .22)
        partial += amp * tone * np.exp(-t * (1 + (k-1)**1.39 * .39) / decay)
    if mode == "tine":
        partial += .12 * np.sin(pitch * 6.91) * np.exp(-t * 13)
        partial = np.tanh(partial * 1.15)
    noise = filtered(rng.standard_normal(len(t)), 3100 if mode == "harp" else 1400)
    partial += noise * (.31 if mode == "felt" else .19) * np.exp(-t * 36)
    attack_env = 1 - np.exp(-t / attack)
    damp = np.exp(-np.maximum(t - hold, 0) / release)
    return partial * attack_env * damp


def bowed(rng, f, seconds, solo):
    """Layered bowed partials with asynchronous vibrato, bow and rosin noise."""
    t = times(seconds + .53)
    x = np.zeros_like(t)
    for cents in ((-1.6, 1.9) if solo else (-4.2, -.8, 3.9)):
        body = TAU * f * 2 ** (cents / 1200)
        vibrato = rng.uniform(4.5, 5.5) * TAU
        phi = body * t + rng.uniform(0, TAU)
        phi += body * (.0028 if solo else .0019) / vibrato * (
            1 - np.exp(-3.9*t)) * np.sin(t * vibrato + rng.uniform(0, TAU))
        phi += .18 * np.sin(t * 3.07 + rng.uniform(0, TAU))
        for k, weight in enumerate([1, .60, .30, .21, .125, .094, .066, .035], 1):
            x += weight * np.sin(phi * k + rng.uniform(-.16, .16))
    x /= 1.6 if solo else 2.2
    x += .04 * filtered(rng.standard_normal(len(t)), (380, 4100), "bandpass")
    onset = .23 if solo else .52
    a = np.minimum(t / onset, 1)
    b = np.clip((t-seconds+.06) / .58, 0, 1)
    swell = .84 - .15*np.cos(TAU * t / (seconds+.6))
    return x * swell * np.sin(a * TAU/4)**2 * np.cos(b * TAU/4)**2


class Piece:
    def __init__(self, seed, bars, beats, bpm):
        self.rng = np.random.default_rng(seed)
        self.step = 60 / bpm
        self.beats = beats
        self.frames = round(RATE * bars * beats * self.step)
        self.bus = np.zeros((2, self.frames), dtype=np.float64)

    def mix(self, bar, beat, x, level, pan):
        start = round(((bar * self.beats + beat) * self.step
                       + self.rng.uniform(-.010, .010) + .038) * RATE) % self.frames
        # The tail of the last phrase is already decaying underneath the first.
        x[-120:] *= np.linspace(1, 0, 120)
        end = min(self.frames-start, len(x))
        angle = TAU * (1 + np.clip(pan, -.93, .93)) / 8
        level *= self.rng.uniform(.94, 1.06)
        for channel, gain in zip(self.bus, (np.cos(angle), np.sin(angle))):
            channel[start:start+end] += level * gain * x[:end]
            if end < len(x):
                channel[:len(x)-end] += level * gain * x[end:]

    def note(self, instrument, bar, beat, midi, duration, level, pan=0):
        frequency = 440 * 2 ** ((midi-69 + self.rng.uniform(-.011, .011)) / 12)
        length = self.step * duration
        if instrument in ("strings", "viola"):
            x = bowed(self.rng, frequency, length, instrument == "viola")
        else:
            x = struck(self.rng, instrument, frequency, length, min(level, 1))
        self.mix(bar, beat, x, level, pan + self.rng.uniform(-.037, .037))

    def melody(self, instrument, bar, phrase, duration, level, pan):
        for i, (beat, pitch) in enumerate(phrase):
            until = phrase[i+1][0] if i+1 < len(phrase) else self.beats
            accent = 1.06 if i == 0 else .92 if i == len(phrase)-1 else 1
            self.note(instrument, bar, beat, pitch, min(until-beat+.03, duration),
                      level * accent, pan)

    def brush(self, bar, beat, sound, level, pan):
        t = times(.42)
        if sound == "kick":
            x = np.sin(TAU*(54*t + 1.25*(1-np.exp(-42*t)))) * np.exp(-10*t)
        else:
            freq = (3500, 9400) if sound == "tip" else (730, 5700)
            x = filtered(self.rng.standard_normal(len(t)), freq, "bandpass")
            x *= np.exp(-t * (30 if sound == "tip" else 13))
            if sound == "sweep":
                x += .12 * np.sin(TAU*176*t) * np.exp(-25*t)
        self.mix(bar, beat, x * (1-np.exp(-t*290)), level, pan)

    def master(self, room_time, send, chorus=False):
        dry = self.bus
        # Derive a stereo micro-chorus before the room, not independent notes.
        if chorus:
            t = np.arange(self.frames)
            for i, channel in enumerate(dry):
                delay = RATE * (.015 + .0013*np.sin(TAU*11*t/self.frames + i*2.7))
                channel += .23 * np.interp(t-delay, t, channel, period=self.frames)
        mono = dry.mean(axis=0)
        for i, channel in enumerate(dry):
            t = times(room_time)
            ir = self.rng.standard_normal(len(t)) * np.exp(-6.9*t / room_time)
            ir *= np.clip((t-.023)/.043, 0, 1)
            ir = filtered(filtered(ir, 5100), 155, "highpass")
            ir /= np.linalg.norm(ir)
            for d, g in ((.019, .19), (.033, -.15), (.059, .1), (.081, .085)):
                ir[round((d+i*.0057)*RATE)] += g
            wet = signal.fftconvolve(mono, ir)
            wet[:len(ir)-1] += wet[self.frames:]
            channel += send * wet[:self.frames]
            # Filter with a period of pre-roll to preserve the loop boundary.
            pad = np.r_[channel[-4096:], channel]
            channel[:] = filtered(filtered(pad, 38, "highpass"), 10500)[4096:]
        dry /= np.sqrt(np.mean(dry**2)) * 5.6
        pcm = np.tanh(dry)*.91
        # A tiny safety taper also covers players which ignore the gapless tag.
        edge = np.sin(np.linspace(0, TAU/4, 560))**2
        pcm[:, :len(edge)] *= edge
        pcm[:, -len(edge):] *= edge[::-1]
        return pcm.T.astype("<f4").tobytes()


def letter():
    # «Чернила» — a small D-major waltz, scored as a letter and its reply.
    p = Piece(211, 16, 3, 70)
    # Bass, inner voices and a right-hand phrase (offset within the bar, MIDI).
    score = [
        (38, 50,57, [(0,69),(1.5,66),(2,64)]),
        (37, 52,57, [(0,64),(1.5,61)]),
        (35, 50,54, [(.5,59),(1,62),(2,66)]),
        (43, 50,59, [(0,64),(1,62)]),
        (42, 50,57, [(0,69),(2,66)]),
        (40, 50,55, [(0,67),(1,71),(2.5,69)]),
        (43, 50,59, [(0,66),(1.5,64),(2,62)]),
        (45, 52,57, [(.5,62),(1.5,61),(2.5,64)]),
        (38, 50,57, [(0,69),(.5,71),(1,73),(2,74)]),
        (42, 49,57, [(0,73),(1.5,69),(2.5,66)]),
        (43, 50,59, [(0,67),(1,69),(2,71)]),
        (35, 50,54, [(0,69),(1.5,66)]),
        (40, 50,55, [(.5,64),(1.5,66),(2,67)]),
        (42, 50,57, [(0,69),(1,66),(2,62)]),
        (43, 50,59, [(0,64),(1.5,62),(2.5,59)]),
        (45, 52,57, [(0,62),(1.5,61)]),
    ]
    for b, (low, mid, high, line) in enumerate(score):
        loud = [1, .80, .91, .78, .97, .94, .88, .75,
                1.08, .91, 1, .89, .93, .93, .84, .74][b]
        p.note("felt", b, .01, low, 2.67, .57*loud, -.18)
        p.note("felt", b, .51, mid, 2.23, .36*loud, -.26)
        p.note("felt", b, 1.04, high, 1.74, .37*loud, .075)
        if b % 4 in (1, 2):
            p.note("felt", b, 2.03, mid, .82, .22*loud, -.2)
        p.melody("felt", b, line, 2.3, .92*loud, .19)
        if 2 <= b < 15:
            p.note("strings", b, -.06, low+12, 2.94, .137, -.34)
        if 5 <= b <= 14:
            p.note("strings", b, .08, high, 2.85, .105, .40)
    return p.master(2.6, .39)


def film():
    # «Тёплый свет» — F major with a borrowed iv, loose brushed 4/4.
    p = Piece(808, 12, 4, 79)
    # Bass note and right hand. A second voicing marks a half-bar change.
    changes = [
        [(41,[57,60,64,67])],
        [(40,[55,58,62,64]),(45,[55,58,61,65])],
        [(38,[53,57,60,64])],
        [(36,[51,55,58,62]),(41,[51,57,62,67])],
        [(34,[50,53,57,60])],
        [(34,[49,53,55,60])],
        [(33,[52,55,59,60])],
        [(38,[48,52,55,57]),(38,[48,52,54,57])],
        [(31,[50,53,58,62])],
        [(36,[52,57,58,62])],
        [(41,[52,57,60,67])],
        [(31,[50,53,58,62]),(36,[52,57,58,62])],
    ]
    tune = [
        [(.59,72),(1.58,69),(2,67),(3.58,65)],
        [(0,67),(1.58,70),(2.58,69)],
        [(.08,65),(1.58,64),(2.59,60),(3.55,64)],
        [(.57,67),(1.55,63),(2.56,62)],
        [(0,65),(.58,69),(1.58,72),(3.02,69)],
        [(.07,67),(1.59,65),(2,61),(3.58,60)],
        [(.54,64),(1.59,67),(2.54,71),(3.58,72)],
        [(.01,69),(1.58,67),(2.06,66)],
        [(.60,70),(1.57,69),(2,65),(3.58,62)],
        [(.03,64),(.58,67),(1.57,69),(3,70)],
        [(0,72),(1.57,69),(2,67),(3.01,64)],
        [(.54,62),(1.56,65),(2.59,64)],
    ]
    for b, chord_bar in enumerate(changes):
        for j, (root, chord) in enumerate(chord_bar):
            length = 4/len(chord_bar)
            start = j*length
            p.note("bass", b, start, root, length*.73, .54, -.06)
            if length == 4:
                p.note("bass", b, 2.59, root+7, .74, .27, -.06)
            for k, note in enumerate(chord):
                p.note("tine", b, start+.017*k, note, length*.65, .32, -.33+k*.12)
                if length == 4:
                    p.note("tine", b, 2.58+.014*k, note, .64, .19, -.22+k*.13)
        p.melody("tine", b, tune[b], 1.34, .82, .22)
        p.brush(b, 0, "kick", .31, 0)
        if b not in (0, 5, 11):
            p.brush(b, 2.54, "kick", .20, 0)
        for k in (1,3):
            p.brush(b, k+.045, "sweep", .22 if k == 1 else .27, -.16)
        for k in range(4):
            p.brush(b, k+.015, "tip", .060, .35)
            if k in (1,3) or b in (3,7):
                p.brush(b, k+.59, "tip", .044, .44)
    return p.master(1.34, .24, chorus=True)


def garden():
    # «Под липами» — a compound-time harp figure; viola answers in long arcs.
    p = Piece(153, 16, 6, 168)
    # Six harp courses, then a short viola phrase. Eb major.
    score = [
        ([39,46,55,62,65,67],[(0,58),(3,62)]),
        ([44,51,60,63,70,67],[(0,63)]),
        ([43,51,58,63,67,65],[(0,62),(3,58)]),
        ([46,53,58,62,65,60],[(0,55),(3,53)]),
        ([36,43,51,58,62,67],[(0,55),(3,58)]),
        ([38,46,53,58,65,62],[(0,62)]),
        ([44,51,55,60,67,63],[(0,60),(3,58)]),
        ([46,53,58,60,65,62],[(0,53)]),
        ([39,46,55,62,67,70],[(0,58),(2,62),(3,63)]),
        ([43,50,53,58,65,70],[(0,65),(3,62)]),
        ([36,43,51,58,63,67],[(0,63),(3,60)]),
        ([41,48,56,60,63,68],[(0,56)]),
        ([44,51,55,60,67,70],[(0,60),(3,63)]),
        ([43,51,58,62,67,63],[(0,62),(3,58)]),
        ([41,48,56,60,63,67],[(0,56),(3,55)]),
        ([46,53,56,62,65,58],[(0,53),(3,50)]),
    ]
    for b, (plucks, line) in enumerate(score):
        for k, note in enumerate(plucks):
            if k == 5 and b in (3,7,10,15):
                continue
            beat = [0, .98, 1.97, 3.04, 4.03, 5.02][k]
            if b in (1,6,9,13) and k in (3,4):
                beat = 3.02 + (k-3)*.51
            amp = [.65, .44, .54, .71, .59, .41][k]
            p.note("harp", b, beat, note, 6-k, amp, -.34+.09*k)
        if b in (2,4,8,11,14):
            p.note("harp", b, 4.53, plucks[3]+12, 1.49, .27, .42)
        p.melody("viola", b, line, 5.8, .26 if b < 8 else .30, .30)
        if b not in (0,1,7,15):
            p.note("strings", b, -.13, plucks[0]+12, 5.94, .15, -.4)
    return p.master(2.28, .40)


CUES = {"letter": (letter, "Чернила"), "film": (film, "Тёплый свет"),
        "garden": (garden, "Под липами")}


def render(name):
    compose, title = CUES[name]
    print(f"Rendering {title}...", flush=True)
    data = compose()
    raw = ["ffmpeg", "-hide_banner", "-f", "f32le", "-ar", str(RATE),
           "-ac", "2", "-i", "pipe:0"]
    # One constant gain keeps the dynamics, including across the loop point.
    result = subprocess.run(raw + ["-af", "loudnorm=I=-19:LRA=11:TP=-2:print_format=json",
                                  "-f", "null", "-"], input=data, capture_output=True, check=True)
    info = result.stderr.decode("utf8")
    measured = json.loads(info[info.rfind("{"):info.rfind("}")+1])
    gain = min(-19 - float(measured["input_i"]), -2 - float(measured["input_tp"]))
    path = OUT / (name + ".mp3")
    subprocess.run(raw + ["-v", "error", "-af", f"volume={gain:.2f}dB",
                          "-c:a", "libmp3lame", "-b:a", "112k", "-write_xing", "1",
                          "-metadata", f"title={title}", "-metadata", "artist=Vowly",
                          "-id3v2_version", "3", "-y", str(path)], input=data, check=True)
    meta = subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "a:0",
                                    "-show_entries", "stream=codec_name,channels,sample_rate",
                                    "-of", "json", str(path)])
    stream = json.loads(meta)["streams"][0]
    assert stream == {"codec_name": "mp3", "sample_rate": str(RATE), "channels": 2}
    pcm = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(path),
                                   "-f", "f32le", "pipe:1"])
    audio = np.frombuffer(pcm, dtype="<f4").reshape((-1, 2))
    peak = np.max(np.abs(audio))
    assert len(pcm) == len(data), "Lost gapless duration"
    assert np.isfinite(peak) and 0.1 < peak < .98
    assert np.max(np.abs(audio[[0,-1]])) < .015, "Nonzero loop boundary"
    print(f"{path.name}: {len(audio)/RATE:.2f}s, {path.stat().st_size/1024:.1f} KiB, "
          f"peak {20*np.log10(peak):.1f} dBFS", flush=True)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for cue in sys.argv[1:] or CUES:
        if cue not in CUES:
            raise SystemExit("Specify letter, film or garden")
        render(cue)
