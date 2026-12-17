#!/usr/bin/env python3
"""Three original Vowly wedding pieces. No audio files, soundfonts or network needed.

Offline only: Python 3, NumPy, SciPy, ffmpeg with libmp3lame.
Run: python3 scripts/compose-vowly-folk.py [honey silver thread] [--out DIR]
By default only the three MP3s go to public/vowly/audio. For listening tests use
--proof DIR to also save the full, uncompressed masters and 15 s decoded clips.
"""

import argparse
import json
from pathlib import Path
import subprocess

import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 44100
TAU = np.pi * 2
OUT = Path(__file__).resolve().parents[1] / "public" / "vowly" / "audio"
NAMES = "C C# D D# E F F# G G# A A# B".split()


def pitch(note):
    return 12 * (int(note[-1]) + 1) + NAMES.index(note[:-1])


def clock(seconds):
    return np.arange(round(seconds * SR)) / SR


def shaped(x, band, kind="bandpass"):
    return signal.sosfilt(signal.butter(2, band, btype=kind, fs=SR, output="sos"), x)


def breath(rng, n, band):
    air = shaped(rng.standard_normal(n), band)
    return air / (np.std(air) + 1e-10)


def pluck(rng, voice, f, hold, touch):
    """Coupled metal courses, rounded gut or a muted thumb near the bridge."""
    # Pick point, decay (s), stiffness, release (s), hammer width and course drift.
    point, decay, stiff, release, width, drift = {
        "gusli": (.123, 1.25, .000048, .17, .0019, .00139),
        "wood": (.246, .77, .000019, .13, .0044, .00033),
        "domra": (.194, .81, .000031, .105, .0018, .00132),
        "thumb": (.283, .64, .000042, .085, .006, .00024),
        "felt": (.224, 1.27, .000101, .19, .010, .00108),
    }[voice]
    point += rng.uniform(-.015, .015)
    t = clock(hold + release * 6)
    # Slightly sharp at the release of a finger, then the string settles.
    phase = TAU * f * (t + .000103 * (1 - np.exp(-t * 29)))
    dry = np.zeros_like(t)
    decay *= (235 / f)**.27
    for k in range(1, min(15, int(9800/f))):
        partial = phase * k * (1 + stiff * (k*k - 1))**.5 + rng.uniform(-.13, .13)
        amp = np.sin(np.pi * k * point) / (np.sin(np.pi * point) * k**1.53)
        amp *= (.87 + .26 * touch)**min(k-1, 4)
        amp *= 1 + .21 * np.exp(-((f*k-608)/155)**2)
        if voice == "gusli":
            amp *= 1 + .6*np.exp(-((f*k-2470)/1150)**2)
        if voice in ("wood", "felt", "thumb"):
            amp *= np.exp(-.145 * (k-1))
        vibration = np.sin(partial)
        if k <= 3:
            vibration = .71 * vibration + .29 * np.sin(partial * (1+drift) + .11)
        dry += amp * vibration * np.exp(-t * (1 + .27*(k-1)**1.37) / decay)
    # Contact and the short hollow response of the soundboard.
    point_noise = .094 if voice == "gusli" else .067 if voice == "domra" else .046
    dry += point_noise * breath(rng, len(t), (950, 4960)) * np.exp(-t * 51)
    dry += .065 * np.sin(TAU * 203.8 * t) * np.exp(-t * 39)
    if voice in ("wood", "domra", "thumb"):
        dry += .122 * np.sin(TAU*114.5*t) * np.exp(-t*38)
        dry += .092 * np.sin(TAU*308*t) * np.exp(-t*36)
    return dry * (1 - np.exp(-t/width)) * np.exp(-np.maximum(0, t-hold)/release)


def sustained(rng, voice, f, hold, touch):
    """A single wooden pipe or a bowed low string, with a played-in attack."""
    pipe = voice == "pipe"
    tail = .125 if pipe else .24
    t = clock(hold + tail)
    fade = np.sin(np.pi/2 * np.minimum(1, t/min(.064 if pipe else .16, hold*.43)))**1.5
    fade *= np.cos(np.pi/2 * np.clip((t-hold)/tail, 0, 1))**2
    # Pressure, the natural drift of the breath, and a delayed vibrato.
    speed = rng.uniform(4.5, 5.3)
    pulse = np.sin(TAU * (speed*t + .085*t*t) + rng.uniform(0, TAU)) * (1-np.exp(-2.9*t))
    wobble = np.sin(12*t + rng.uniform(0, TAU))
    drift = (.0026 if pipe else .0045)*pulse + .0013*wobble
    drift -= (.014 if pipe else .009) * np.exp(-t*32)
    drift -= .006 * np.clip((t-hold+.03)/(tail+.03), 0, 1)
    phase = TAU * f * np.cumsum(1+drift) / SR
    if pipe:
        pressure = .97 + .045*pulse + .036*wobble + .065 * (touch-.5)
        air = breath(rng, len(t), (1050, 4850))
        reed = np.sin(phase + air*.012)
        reed += (.12 + .085*pressure) * np.sin(phase*2-.48) * pressure
        reed += .098 * np.sin(phase*3+.73) + .027*np.sin(phase*4)
        reed += air * (.019 + .143*np.exp(-t*25))
        reed += .032*breath(rng, len(t), (max(80, f-85), f+130))
        return reed * pressure * fade
    tone = np.zeros_like(t)
    for k in range(1, 18):
        # Cello belly and bridge resonances, less sawtooth at high frequencies.
        amp = (1 + .67*np.exp(-((f*k-445)/137)**2)) / k**1.14
        amp *= np.exp(-f*k/3300)
        tone += amp * np.sin(k*phase + rng.uniform(0, TAU))
    rosin = .019*breath(rng, len(t), (230, 3700))
    return (tone + rosin) * (.93 + .053*pulse + .04*wobble) * fade


def silver(rng, f, hold, touch):
    """Paired, lightly inharmonic silver and glass modes struck with soft felt."""
    t = clock(hold + 1.15)
    y = np.zeros_like(t)
    # The low hum and brief shimmering upper modes precede the sustained tone.
    for ratio, amp, decay in ((.5, .102, .73), (1, .83, 1.34), (1.0021, .19, .95),
                              (2.009, .44, .75), (3.012, .12, .55), (4.164, .224, .38),
                              (5.46, .094, .26), (6.7, .107, .195), (8.942, .061, .104)):
        y += amp * np.sin(TAU*f*ratio*t+rng.uniform(-.36, .36)) * np.exp(-t/decay)
    y += .047*breath(rng, len(t), (2100, 6000)) * np.exp(-48*t)
    return y * (1-np.exp(-t / (.0043-.001*touch))) * np.exp(-np.maximum(0,t-hold)/.21)


def knock(rng):
    # The finger resting on the hollow wood, not a drum machine.
    t = clock(.26)
    grain = breath(rng, len(t), (520, 2650))
    return (1-np.exp(-t*625)) * (np.exp(-t*23) * np.sin(TAU*154*t)
            + .42*np.exp(-t*42) * np.sin(TAU*288*t) + .25*grain*np.exp(-t*61))


class Score:
    """The score is measured in eighths; tempo bends in time with each phrase."""

    def __init__(self, seed, meters, bpm, rubato, transpose=0):
        self.transpose = transpose
        self.rng = np.random.default_rng(seed)
        self.meters = meters
        self.step = np.array([60/bpm * rubato[i % len(rubato)] for i in range(len(meters))])
        self.start = np.r_[0, np.cumsum(self.step * meters)]
        self.frames = round(SR*self.start[-1])
        self.mix = np.zeros((2, self.frames))

    def put(self, bar, beat, x, volume, pan):
        onset = self.start[bar] + beat*self.step[bar] + .038 + self.rng.uniform(-.009, .009)
        i = round(onset*SR) % self.frames
        angle = TAU/8 * (1+pan+self.rng.uniform(-.035, .035))
        x *= volume * self.rng.uniform(.945,1.055)
        x[-175:] *= np.linspace(1,0,175)
        n = min(len(x),self.frames-i)
        for channel, gain in zip(self.mix,(np.cos(angle),np.sin(angle))):
            channel[i:i+n] += gain * x[:n]
            # Preserve the tail of the cadence under the pickup on every loop.
            if n < len(x):
                channel[:len(x)-n] += gain * x[n:]

    def note(self, bar, beat, voice, key, length, volume, pan=0):
        midi = pitch(key)+self.transpose
        f = 440 * 2**((midi-69+self.rng.uniform(-.012, .012))/12)
        hold = length * self.step[bar]
        if voice in ("cello","pipe"):
            x = sustained(self.rng, voice, f, hold, volume)
        elif voice == "bell":
            x = silver(self.rng, f, hold, volume)
        else:
            x = pluck(self.rng, voice, f, hold, volume)
        self.put(bar, beat, x, volume, pan)

    def line(self, bar, voice, score, level, pan):
        """Tokens are note[:eighths] or -[:eighths] for a breath."""
        offset = 0
        for token in score.split():
            note, _, value = token.partition(":")
            length = float(value or 1)
            if note != "-":
                # Instrument-specific releases let a held note breathe before its reply.
                if voice in ("pipe", "cello"):
                    hold = max(length*.55, length-(.19 if voice=="pipe" else .4))
                else:
                    hold = length + (.96 if voice=="bell" else .12)
                accent = 1.04 if offset==0 else .78 if length<=.5 else .93 if length==1 else 1
                self.note(bar, offset, voice, note, hold, level*accent, pan)
            offset += length
        assert offset == self.meters[bar], (bar, voice, score, offset)

    def finish(self, room, send, colour):
        """Ring the room across the seam; EQ with pre-roll, never per phrase."""
        t = clock(room)
        mono = self.mix.mean(axis=0)
        for side, channel in enumerate(self.mix):
            scatter = self.rng.standard_normal(len(t))
            ir = shaped(scatter, (162, colour)) * np.exp(-6.91*t/room)
            ir *= np.clip((t-.018)/.058,0,1)
            ir /= np.linalg.norm(ir)
            for delay, gain in ((.021,.30),(.036,-.235),(.061,.18),(.099,.11)):
                ir[round(SR*(delay+side*.0054))] += gain
            wet = signal.fftconvolve(mono,ir)
            wet[:len(ir)-1] += wet[self.frames:]
            channel += send*wet[:self.frames]
            lead = np.r_[channel[-4096:],channel]
            channel[:] = shaped(lead,(48,11100))[4096:]
        # Leave headroom for the encoder; one constant gain is set after EBU analysis.
        sound = self.mix / (5.25*np.mean(self.mix**2)**.5)
        sound = .92*np.tanh(sound)
        edge = np.sin(np.linspace(0,np.pi/2,220))**2
        sound[:,:len(edge)] *= edge
        sound[:,-len(edge):] *= edge[::-1]
        return sound.T.astype("<f4")


def honey():
    # «Медовый свет». A Mixolydian wedding waltz in D, 3/4 at 78.5.
    # A descending bass under the pipe; in bars 17–20 the gusli answer alone.
    bars = [
        ("D3 A3 D4 F#4", "- A4:2 F#4 E4 F#4"),
        ("C3 G3 C4 E4", "G4:3 E4 D4 C4"),
        ("B2 G3 B3 D4", "D4:2 B3 D4 G4:2"),
        ("A2 F#3 A3 D4", "F#4:3 E4 D4:2"),
        ("E3 B3 D4 G4", "- E4 G4:1.5 A4:0.5 B4:2"),
        ("G2 D3 G3 B3", "D5:2 B4:2 A4 G4"),
        ("A2 E3 A3 D4", "F#4:2 E4:3 -"),
        ("D3 A3 D4 F#4", "D4:4 -:2"),
        ("D3 A3 F#4 A4", "- A4:1.5 B4:0.5 A4 F#4:2"),
        ("C3 G3 C4 E4", "G4:3 E4 D4 C4"),
        ("G2 D3 G3 B3", "B3 D4 G4:2 A4 B4"),
        ("D3 F#3 A3 D4", "A4:2 F#4:2 -:2"),
        ("B2 F#3 B3 D4", "B4:2 A4:1.5 G4:0.5 F#4:2"),
        ("C3 G3 E4 G4", "E4:3 G4 A4:2"),
        ("G2 D3 B3 D4", "B4:2 D5:2 B4 G4"),
        ("A2 E3 A3 D4", "A4:4 -:2"),
        ("E3 B3 E4 G4", "G4 B4 E5:2 D5 B4"),
        ("D3 A3 D4 F#4", "A4:2 F#4 A4 D5:2"),
        ("C3 G3 C4 E4", "E5:2 D5 C5 G4:2"),
        ("G2 D3 G3 B3", "B4:3 A4 G4 D4"),
        ("E3 B3 D4 G4", "E4:2 G4:1.5 A4:0.5 B4:2"),
        ("B2 F#3 B3 D4", "A4 B4 D5:2 B4:2"),
        ("G2 D3 G3 B3", "G4:2 D4 E4 G4:2"),
        ("A2 E3 A3 C#4", "E4:3 C#4:2 -"),
        ("D3 A3 D4 F#4", "- A4:2 F#4 E4 F#4"),
        ("C3 G3 C4 E4", "G4:2 E4:2 D4 C4"),
        ("G2 D3 G3 B3", "D4:2 B3 D4 G4:2"),
        ("D3 A3 D4 F#4", "F#4 E4 D4:3 -"),
    ]
    p = Score(1861,[6]*len(bars),157,[1.02,.985,.99,1.04,.985,.966,1,1.075])
    for b,(voicing, song) in enumerate(bars):
        bass, low, middle, high = voicing.split()
        reply = 16<=b<20
        dynamics = [.91,.85,.96,.78,1.02,1.04,.9,.80][b%8]
        p.note(b,0,"gusli",bass,5.25,.58*dynamics,-.18)
        p.note(b,1.02,"gusli",low,3.8,.32*dynamics,-.3)
        p.note(b,2.035,"gusli",middle,3.15,.36*dynamics,-.23)
        p.note(b,2.13 if b%3==0 else 3,"gusli",high,2.8,.31*dynamics,.32)
        if b%4!=3:
            p.note(b,4.04,"gusli",low,1.95,.25,-.32)
            p.note(b,4.13 if b%2 else 4.98,"gusli",middle,1.28,.25,.30)
        else:
            for j,n in enumerate((high,middle,low)):
                p.note(b,4+.51*j,"gusli",n,1.91-.33*j,.32-.045*j,.31-.23*j)
        p.line(b,"gusli" if reply else "pipe",song,(.76 if reply else .51)*dynamics,.14)
        if b in (4,8,12,16,24):
            # The side of a finger flicks four strings into a phrase.
            for j,n in enumerate((low, middle, high, "A4" if b!=4 else "B4")):
                p.note(b,-.455+.117*j,"gusli",n,1.3,.155+.018*j,-.39+.22*j)
        if b in (6,7,11,15,23,27):
            # A quiet, higher answering turn at the cadence, irregularly rolled.
            for j,n in enumerate(("A4","D5" if b!=23 else "C#5","A4")):
                p.note(b,4.15+j*.56,"gusli",n,1.45,.19-.026*j,.36)
    return p.finish(1.94,.37,5390)


def winter():
    # «Серебро на снегу». E Dorian, two slow compound beats per bar.
    # The bells pause for the cello's low variation, then return in a higher arch.
    bars = [
        ("E3 B3 G4 E4", "B4:2 G4 E5:2 -"),
        ("D3 A3 F#4 D4", "D5:2 A4 F#4:2 -"),
        ("C#3 A3 E4 C#4", "E4 B4 A4:2 E4:2"),
        ("B2 F#3 D4 A3", "F#4:3 - D4 F#4"),
        ("G2 D3 B3 G3", "G4:2 B4 D5:3"),
        ("A2 E3 C#4 A3", "C#5:2 B4 A4:2 E4"),
        ("D3 A3 F#4 D4", "F#4:2 A4 D5:2 A4"),
        ("E3 B3 G4 E4", "B4:3 G4:2 -"),
        ("E3 B3 E4 G4", "E3:3 G3:2 B3"),
        ("G2 D3 G3 B3", "D4:3 B3 A3 G3"),
        ("A2 E3 C#4 A3", "A3:2 B3 C#4:3"),
        ("D3 A3 D4 F#4", "D4:4 -:2"),
        ("C#3 A3 E4 C#4", "C#4:2 B3 A3 E3:2"),
        ("B2 F#3 B3 D4", "D3:2 F#3 B3:3"),
        ("A2 E3 A3 C#4", "C#4 B3 A3 F#3:2 E3"),
        ("E3 B3 G4 E4", "G3:2 B3 E4:2 -"),
        ("G2 D3 B3 D4", "- B4 D5 G5:2 D5"),
        ("D3 A3 F#4 D4", "F#5:2 E5 D5:2 A4"),
        ("A2 E3 A3 C#4", "C#5:3 E5:2 B4"),
        ("E3 B3 G4 E4", "G4:2 B4 E5:2 -"),
        ("C#3 A3 E4 B3", "E5:2 C#5 B4 A4:2"),
        ("G2 D3 G3 B3", "B4:3 G4:2 D4"),
        ("D3 A3 D4 F#4", "A4:2 F#4 E4:2 D4"),
        ("E3 B3 E4 G4", "E4:4 -:2"),
    ]
    p = Score(1927,[6]*len(bars),134,[1.02,.99,.974,1.035,.96,.97,1.01,1.07])
    answers = {1:"A3", 3:"B3", 5:"E3", 6:"A3", 7:"G3", 17:"F#3", 18:"A3",
               19:"B3", 20:"A3", 21:"G3", 22:"F#3", 23:"E3"}
    for b,(voicing, song) in enumerate(bars):
        bass, fifth, colour, middle = voicing.split()
        solo = 8<=b<16
        swell = [.94,.91,.86,.81,.94,1.03,.86,.82][b%8]
        p.note(b,0,"felt",bass,5.8,.61*swell,-.12)
        p.note(b,1.04,"felt",fifth,4.7,.35,-.32)
        p.note(b,2.02 if b%2 else 3.03,"felt",middle,3.2,.30,.15)
        p.note(b,3.08 if b%2 else 4.03,"felt",colour,2.65,.32,.38)
        if b%4 in (0,1):
            p.note(b,5.02,"felt",fifth,1.92,.26,-.32)
        p.line(b,"cello" if solo else "bell",song,(.41 if solo else .49)*swell,.1)
        if b in answers:
            p.note(b,.11,"cello",answers[b],4.7,.153,-.26)
        if solo and b%2==1:
            key = {9:"B4",11:"A4",13:"F#5",15:"B4"}[b]
            p.note(b,3.1,"bell",key,3,.27,-.32)
        if b in (2,6,9,13,16,20,22):
            # A second, much smaller bell in the other side of the room.
            high = {2:"A5",6:"D6",9:"G5",13:"B5",16:"G5",20:"E6",22:"A5"}[b]
            p.note(b,4.52,"bell",high,2.4,.093,-.57)
        if b in (0,4,7,12,16,19,23):
            p.note(b,5.1,"bell","E5" if b not in (4,16) else "D5",1.94,.14,.53)
    return p.finish(3.2,.49,4790)


def thread():
    # «Льняная нить». A circling dance that settles into a lullaby.
    # A long step and two short ones. G fingering, strings down a tone to F.
    bars = [
        (7,"G3 B3 D4", "G4 B4:2 A4 G4 D4:2"),
        (7,"D3 A3 F#4", "- A4 D5:2 B4 A4:2"),
        (5,"E3 G3 B3", "G4:2 E4 D4 E4"),
        (7,"C3 G3 E4", "C4 E4 G4:2 E4:2 -"),
        (6,"G2 D3 B3", "B3 D4 G4 A4 B4:2"),
        (5,"A2 E3 C4", "C5 B4 A4:2 E4"),
        (7,"D3 A3 F#4", "F#4:2 A4 D5 C5 A4:2"),
        (6,"G2 G3 B3", "B4 A4 G4:3 -"),
        (7,"G3 B3 D4", "G4 B4:1.5 C5:0.5 B4 A4 G4:2"),
        (7,"D3 A3 F#4", "A4 D5:2 F#5:2 D5 A4"),
        (5,"E3 B3 G4", "B4:2 G4 E4 D4"),
        (7,"C3 G3 E4", "E4:3 G4 A4 C5:2"),
        (6,"G2 D3 B3", "B4 A4 G4 D4:2 -"),
        (5,"A2 E3 C4", "E4 G4 A4:2 C5"),
        (7,"D3 F#3 A3", "D5:2 A4 F#4:2 E4 F#4"),
        (6,"G2 G3 D4", "G4:3 B3 D4 G4"),
        (5,"B2 F#3 B3", "D4 B3:2 D4 F#4"),
        (7,"C3 G3 C4", "E4:3 D4 E4 G4:2"),
        (5,"A2 E3 C4", "A4 G4 E4:2 C4"),
        (7,"D3 A3 F#4", "D4:3 - A3 D4 F#4"),
        (7,"G3 B3 D4", "G4 B4:2 A4 G4 D4:2"),
        (7,"D3 A3 F#4", "- A4 D5:2 E5 D5 A4"),
        (5,"E3 B3 G4", "B4 G4 E4:2 D4"),
        (7,"C3 G3 E4", "E4 G4:2 C5:2 B4 G4"),
        (6,"G2 D3 B3", "B4 G4 D4:2 B3 D4"),
        (5,"A2 E3 C4", "C4:2 E4 G4 A4"),
        (7,"D3 F#3 A3", "A4:2 F#4 E4:2 D4 F#4"),
        (6,"G2 D3 B3", "G4:3 D4:2 -"),
    ]
    p = Score(1746,[b[0] for b in bars],163,[.99,1,.97,1.04,.982,.99,1.02,1.045],transpose=-2)
    for b,(meter,voicing,song) in enumerate(bars):
        bass,low,high = voicing.split()
        hushed = 16<=b<20 or b>=24
        dynamic = [.97,.89,.93,.8,1,.94,.92,.78][b%8] * (.84 if hushed else 1)
        p.note(b,0,"thumb",bass,2.7,.67*dynamic,-.17)
        p.note(b,1.03,"wood",low,1.79,.31,-.34)
        p.note(b,2.04,"wood",high,1.72,.24,.31)
        # One downward brush on the three; a smaller upstroke on the last pair.
        for j,n in enumerate((bass,low,high)):
            p.note(b,3.015+j*.046,"wood",n,1.3,.28*dynamic,.22)
        if meter==7:
            p.note(b,5.015,"wood",high,1.64,.24,.27)
            p.note(b,5.085,"wood",low,1.03,.22,-.18)
        if not hushed and b%4!=3:
            p.put(b,2.93,knock(p.rng),.209,-.31)
            if meter==7:
                p.put(b,5.02,knock(p.rng),.14,.35)
        p.line(b,"wood" if hushed else "domra",song,.81*dynamic,.09)
        if b in (3,7,11,15,19,23,27):
            # Two fingers on adjacent courses, quiet double-stops between phrases.
            p.note(b,meter-1.42,"domra",low,1.7,.21,-.37)
            p.note(b,meter-.85,"domra",high,1.33,.25,.32)
        if b in (9,12,17,20,23):
            key = {9:"F#5",12:"D4",17:"E4",20:"B4",23:"C5"}[b]
            beat = {9:3,12:3,17:0,20:1,23:3}[b]
            for j in range(1,5):
                p.note(b,beat+.37*j,"domra",key,.36,.19+.035*(j%2),-.32)
    return p.finish(1.59,.334,5760)


PIECES = {
    "honey": (honey, "Медовый свет"),
    "silver": (winter, "Серебро на снегу"),
    "thread": (thread, "Льняная нить"),
}
FFMPEG = ["ffmpeg", "-hide_banner", "-nostats", "-y"]


def measure(source, data=None):
    cmd = FFMPEG + source + ["-af", "loudnorm=I=-17:LRA=12:TP=-1.5:print_format=json", "-f", "null", "-"]
    log = subprocess.run(cmd, input=data, capture_output=True, check=True).stderr.decode()
    stats = json.loads(log[log.rfind("{"):log.rfind("}")+1])
    return float(stats["input_i"]), float(stats["input_tp"])


def render(key, out, proof, pieces=PIECES, prefix="folk"):
    compose, title = pieces[key]
    print(f"Scoring {title}...", flush=True)
    master = compose()
    raw = ["-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "pipe:0"]
    lufs, peak = measure(raw, master.tobytes())
    gain = min(-16.75-lufs, -1.65-peak)
    master *= 10**(gain/20)
    out.mkdir(parents=True, exist_ok=True)
    path = out / f"{prefix}-{key}.mp3"
    cmd = FFMPEG + ["-v","error"] + raw + [
        "-c:a", "libmp3lame", "-b:a", "96k", "-compression_level", "0", "-write_xing", "1",
        "-metadata", f"title={title}", "-metadata", "artist=Vowly", "-id3v2_version", "3", str(path),
    ]
    subprocess.run(cmd, input=master.tobytes(), check=True)
    decoded = subprocess.check_output(FFMPEG+["-v","error","-i",str(path),"-f","f32le","pipe:1"])
    audio = np.frombuffer(decoded,"<f4").reshape(-1,2)
    lufs, peak = measure(["-i", str(path)])
    edge = np.max(np.abs(audio[[0,-1]]))
    duration = len(audio)/SR
    print(f"{path.name}: {duration:.3f}s · {path.stat().st_size} B · {lufs:.2f} LUFS · "
          f"{peak:.2f} dBTP · seam {edge:.6f}",flush=True)
    assert audio.shape == master.shape, "Missing gapless trimming"
    assert np.isfinite(audio).all() and np.max(np.abs(audio)) < .97
    assert edge < .015 and np.max(np.abs(audio[-1]-audio[0])) < .018
    assert -18 <= lufs <= -16 and peak <= -1.0
    assert 60 <= duration <= 78
    assert abs(path.stat().st_size - duration*96000/8) < 4096  # CBR plus tags and padding
    if proof:
        proof.mkdir(parents=True,exist_ok=True)
        wavfile.write(proof/(path.stem+".wav"), SR, master)
        excerpt = audio[:15*SR].copy()
        excerpt[-SR//2:] *= np.linspace(1,0,SR//2)[:,None]
        wavfile.write(proof/(path.stem+"-15s.wav"), SR, (32767*excerpt).astype("<i2"))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pieces", nargs="*", help="honey, silver or thread; default all")
    parser.add_argument("--out", type=Path, default=OUT)
    parser.add_argument("--proof", type=Path)
    args = parser.parse_args()
    for piece in args.pieces or PIECES:
        if piece not in PIECES:
            parser.error("Choose honey, silver or thread")
        render(piece,args.out,args.proof)
