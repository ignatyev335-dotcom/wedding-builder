"""Twenty original invitation pieces. Run python scripts/compose-encore.py [slug ...].
Uses the project's VSCO 2 CE sampler and the CC0 acoustic guitar below.
"""
from functools import lru_cache
import importlib
import re
import subprocess
import sys
from urllib.request import urlopen
from urllib.parse import quote

import numpy as np
from scipy.signal import fftconvolve

bank = importlib.import_module("compose-suite")
SR = bank.SR
# 2017 Martin HD28 by Jeff Learman, CC0 as stated in the SFZ.
GUITAR = ("https://raw.githubusercontent.com/sfzinstruments/Discord-SFZ-GM-Bank/"
          "master/Discord%20GM/Melodic/026-Acoustic%20Guitar%20(steel)")


@lru_cache
def guitar():
    score = bank.BANK / "MartinHD28.sfz"
    if not score.exists():
        score.write_bytes(urlopen(GUITAR+".sfz", timeout=30).read())
    samples = {}
    for name in re.findall(r"/(MartinGM2_\d+_\w+.wav)", score.read_text()):
        path = bank.BANK / name
        if not path.exists():
            path.write_bytes(urlopen(GUITAR+"/"+quote(name), timeout=30).read())
        samples[int(name.split("_")[1])] = path
    assert len(samples) >= 12
    return samples

OUT = bank.ROOT / "public/vowly/audio/encore"
# Movable C major. Bass degree and voicing, including inversions and suspensions.
HARMONY = dict(C="1135", I="3358", H="5135", N="1359", D="22468", E="3357",
               F="4468", M="4468a", J="6614", G="5579", B="7579", S="5589",
               T="55794", A="66135", K="4246", P="1468", X="5258")
SCALE = (0, 2, 4, 5, 7, 9, 11)


def degree(key, symbol):
    octave, step = divmod(int(symbol, 16)-1, 7)
    return key + octave*12 + SCALE[step]


@lru_cache(160)
def voice(inst, pitch):
    if inst == "gt":
        files = guitar()
        base = min(files, key=lambda x: abs(x-pitch))
        raw, sr = bank.sf.read(files[base], always_2d=True)
        wave = raw.mean(axis=1)
        wave = wave[max(0, np.argmax(abs(wave) > .015*max(abs(wave)))-250):]
        wave = np.interp(np.arange(0, len(wave)-1, sr/SR*2**((pitch-base)/12)), np.arange(len(wave)), wave)
        wave = bank.band(wave, 60, 7800)
        size = SR//15
        rms = np.sqrt(np.mean(wave[:len(wave)//size*size].reshape(-1, size)**2, axis=1))
        return (wave*.12/max(rms)).astype("f")
    return bank.voice(inst, pitch)/bank.LEVEL.get(inst, .8)


def perform(slug, part):
    key, room, form, *phrases = part
    lines = []
    for letter in form:
        lead, style, bpm, music = phrases[ord(letter.lower())-97].split(maxsplit=3)
        bars = music.split()
        for i, bar in enumerate(bars):
            lines.append((lead, style, int(bpm), bar, i, len(bars), letter.isupper()))
    rng = np.random.default_rng(sum((j+1)*ord(c) for j, c in enumerate(slug)))
    mix = np.zeros((125*SR, 2), dtype="f")
    time = .13
    for index, (lead, style, bpm, bar, i, count, reprise) in enumerate(lines):
        last = index == len(lines)-1
        end = i == count-1
        notes = bar[1:]
        n = len(notes)
        chord = HARMONY[bar[0]]
        bass = degree(key, chord[0])-24
        if bass < 36:
            bass += 12
        tones = sorted(51+(degree(key, c)-51)%12 for c in chord[1:])
        swing = {"club": .31, "walk": .27, "skip": .18, "brush": .13}.get(style, 0)
        pulse = np.arange(n+1)
        stretch = (.44 if last else .17 if end else .025)*(pulse[:-1]/n)**3
        clock = time + np.r_[0, np.cumsum(30/bpm*(1+stretch+.034*np.cos(index*1.41+pulse[:-1]/n*2)))]
        clock[1:n:2] += swing*30/bpm
        energy = (.78+.22*np.sin(np.pi*(i+.35)/count))*(1.09 if reprise else 1)
        if last:
            energy *= .84

        def play(inst, pitch, at, length, gain, delay=0, pan=0):
            if at >= n:
                return
            bowed = inst in bank.BOWS
            air = inst in bank.AIR
            duration = clock[min(n, at+length)]-clock[at]
            advance = .104 if bowed else .045 if air else 0
            start = round(SR*max(0, clock[at]+delay-advance+rng.normal(0, .009)))
            tail = .36 if bowed else .14 if air else .65 if inst == "pf" else .28
            wave = voice(inst, pitch)
            size = min(len(wave), int((duration+tail)*SR))
            x = wave[:size].copy()
            if bowed or air:
                x *= .61+.45*np.sin(np.linspace(0, np.pi, size))
            attack = min(size//3, round(SR*(.17 if bowed else .046 if air else .002)))
            release = min(size//2, round(tail*SR))
            x[:attack] *= np.linspace(0, 1, attack)
            x[-release:] *= np.cos(np.linspace(0, np.pi/2, release))**2
            x *= energy*gain*rng.uniform(.91, 1.07)
            side = bank.PAN.get(inst, .19 if inst == "gt" else 0)+pan
            mix[start:start+size, 0] += x*np.sqrt(1-side)
            mix[start:start+size, 1] += x*np.sqrt(1+side)

        def roll(inst, at, gain, spread=.026, length=n, reverse=False):
            for j, p in enumerate(tones[::-1] if reverse else tones):
                play(inst, p, at, length, gain*(1-.055*j), j*spread, -.12)

        if style in ("room", "pedal", "swell", "choir", "wide", "silk"):
            if style != "silk":
                play("pf" if style != "choir" else "vc", bass, 0, n, .43)
            if style in ("room", "pedal", "wide"):
                roll("pf", 1 if i%3 == 1 and not end else 0, .26, .054 if style == "room" else .019)
            if style in ("swell", "choir", "wide", "silk"):
                play("vc", bass+12 if style != "silk" else bass, 0, n, .31)
                play("va", tones[1], 0, n, .26, .09)
                if style in ("choir", "wide"):
                    play("vn", tones[-1]+12, 0, n, .2, .15)
            if style in ("swell", "pedal") and not last:
                for j, p in enumerate(tones):
                    play("pf", p, 1+j*2, 5, .32-.045*j)
        elif style in ("waltz", "turn", "skip", "rock"):
            inst = "gt" if style == "rock" else "pf"
            play("bass" if style in ("skip", "turn") else inst, bass, 0, n, .48)
            if style == "turn":
                play("vc", bass+12, 0, n, .26)
            for j in range(2, n, 2):
                if not end or j == 2:
                    roll("pz" if style == "skip" else inst, j, .23 if j == 2 else .16, .014, 1)
        elif style in ("pick", "tide", "lace", "river", "folk"):
            inst = {"tide": "pf", "lace": "hp", "river": "hp"}.get(style, "gt")
            play(inst, bass, 0, n, .47)
            patterns = {"pick": ("-0-21-02", "--201-1-"), "tide": ("--012-1-", "-02-1--2"),
                        "lace": ("-021-0", "-1-20-"), "river": ("-0121021", "-0-120-1"),
                        "folk": ("-1-2-0", "-02--1")}
            for j, d in enumerate(patterns[style][i%2][:n]):
                if d != "-" and not last and not (end and j >= n-2):
                    play(inst, tones[int(d)], j, 4, .29-.012*j, pan=-.16)
            if style in ("river", "folk"):
                play("vc", bass+12, 0, n, .29)
        elif style in ("club", "brush", "walk", "coast", "soul", "band", "sun"):
            inst = "gt" if style in ("coast", "sun") else "ep" if style in ("soul", "brush") else "pf"
            play("bass", bass, 0, n, .55)
            if not last:
                play("bass", bass+7, n//2, n//2, .32)
            offsets = {"club": [1, 5], "brush": [0, 3], "walk": [2, 6], "coast": [0, 3, 6],
                       "soul": [0, 5], "band": [0, 3, 7], "sun": [0, 2, 5, 6]}[style]
            for j in offsets:
                if not j or not end:
                    roll(inst, j, .24 if not j else .19, .013, 3 if not last else n, bool(j%2))
            if not end:
                for j in range(n):
                    if j%2:
                        play("kit", 2, j, 1, .045, pan=.31)
                    if j in (2, 6) and style not in ("coast", "brush"):
                        play("kit", 3, j, 1, .056)
                    if j in (0, 4) and style in ("band", "soul", "sun"):
                        play("kit", 1, j, 1, .16)
        elif style == "duo":
            play("gt", bass, 0, n, .38)
            roll("gt", 0, .29, .039)
        elif style == "keys":
            roll("ep", 0, .34, .018)
        else:
            assert style == "solo"
        for j, d in enumerate(notes):
            if d in ".-":
                continue
            length = 1
            while j+length < n and notes[j+length] == ".":
                length += 1
            p = degree(key, d)
            for k, inst in enumerate(lead.split("+")):
                gain = .69 if inst in bank.BOWS | bank.AIR else .83
                play(inst, p-(12 if inst in ("vc", "va") else 0), j, length,
                     gain*(.51 if k else 1)*(.73 if length == 1 else 1), .018+.031*k, .09)
            if reprise and length >= 3 and not last:
                play("gt" if "pf" in lead else "pf", tones[-1], j, length, .22, .11)
        time = clock[-1]
    assert 42 < time < 102, (slug, time)
    mix = mix[:int((time+1.6)*SR)]
    mono = mix.mean(axis=1)
    for side in range(2):
        ir = bank.band(rng.normal(size=2*SR), 170, 6600)*np.exp(-np.arange(2*SR)*room/SR)
        ir[:int(SR*(.019+.013*side))] = 0
        mix[:, side] += fftconvolve(mono, ir*.23/np.linalg.norm(ir))[:len(mono)]
    mix[-SR:] *= np.linspace(1, 0, SR)[:, None]**2
    mix *= .082/np.sqrt(np.mean(mix**2))
    OUT.mkdir(exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR),
                    "-ac", "2", "-i", "pipe:0", "-af", "highpass=f=42,alimiter=limit=0.73:level=0",
                    "-c:a", "libmp3lame", "-b:a", "112k", "-metadata", "title="+titles[slug],
                    "-metadata", "artist=Vowly Studio", str(OUT/(slug+".mp3"))], input=mix.tobytes(), check=True)
    print(slug, round(time+1.6, 2), flush=True)


# Each phrase specifies the soloists, texture, tempo and independently timed bars.
# One eighth per symbol. Dots sustain, dashes rest, uppercase reprises add a response.
titles = {k: v[0] for k, v in importlib.import_module("compose-romance").SCORES.items()}
SCORES = {
    "journal-promise": (62, 3.2, "abcBd",
        "pf solo 75 C-3.5.. N9...8.5. C3..-12",
        "pf room 82 I3...-5.3 F4..6.8.. C5.....-3 D2.4.6..8 S5...-2 G7..5--",
        "vc pedal 85 F6...8..a I5..3.... D4.6..2.. G5...-7.9 N8..... M6.8..a.8 G9...7..5",
        "pf+va swell 76 F4...68.. C5..38... P6..5.4 G2...7. C8........."),
    "journal-waltz": (65, 3.9, "abcaBd",
        "solo silk 100 G-57 C8..3.5 F6...48 C5..-35 G9..7.5",
        "pf waltz 111 C3.1..3 I5.8..5 F6..8a. D9...-6 G7.2.5. C3...-5",
        "solo turn 115 M8..6.a E7..53. D4.6.98 G7...25 C8..5.3 F4..6.8 T9..75.",
        "pf+solo room 91 F6.8.a. H5...8 G7.9.. C8......."),
    "suite-dew": (61, 4.7, "abCbd",
        "gt duo 74 N-5..35.. M6..-4.3 I3.2..1.. S2...--",
        "fl pick 79 F-4.6.5.4 C3..-58.. D6....-42 G5..2-5 C8...35..",
        "gt keys 83 A3..6.8.. F8..65.4. N9.8...5. G7..5-2.5",
        "gt solo 71 F4.6..8 C5..3-2 C1......."),
    "suite-canal": (60, 5.2, "abcDbe",
        "cl solo 106 C-35.65 F4..-46 G7.5.2- C3...-",
        "pf walk 114 N-3.6..5. A-8.3.1.. D-2.46..8 G7..5-2.5 C3...-1.3",
        "cl club 110 F6.4.-8.6 I5..3-1 D4..6.9.. T7...5.42 C3..5-3.5",
        "pf brush 104 M8..6a..8 E7.5.3... D6.4.2..4 G5..7.9.. N8.....-5",
        "cl+pf walk 108 F4.68.6 T7..2.5 C3.5.8---"),
    "suite-valley": (64, 2.7, "abcdCe",
        "vn choir 92 C5....... P6....8.. C5..3.1.3",
        "pf swell 97 F4..6.8.. I5...-35. D6..8.9.. S5...2... G7..9",
        "pf+vn wide 102 N8...9.a. M8..6..48 I5...8..a S9.....-5 A8..a.c.. F8....6.8 G9.......",
        "va silk 83 I3..5.8 F6..... D4..6.9 G7...-",
        "pf room 78 F8..6.4.. C5.3..1.. N8........"),
    "suite-ribbon": (63, 4.2, "abbcAde",
        "cl skip 103 C3-5.8- G7-2.5- C3..-15 F6....-",
        "pf turn 99 D-24.6. G-57.9. I8.5-3. F4..68. S5...-",
        "cl solo 106 C-1358 G97.5 C3...-",
        "cl+pf waltz 109 M6.8.a. Cc..85. F4.6.8. T7..52. C3..5.8",
        "pf skip 94 F6.4-6. G5.72.. C1....."),
    "suite-june": (59, 5.6, "abCdbE",
        "gt pick 99 C3..-15.. F6..5-48. C5...-3.1 G2..57..2",
        "pf sun 108 N-5.3.5.8 J6..4-6.8 I5..3-13. D4.2..46. G5....-57",
        "gt+pf coast 105 C8...-3.5 F6.8..6.4 A3..5.6.. G7.9..7.5 M8..6.48. G9...5..-",
        "gt solo 91 C-58.5 F64..- G5.2..5",
        "pf duo 101 F6..48. G7-2.5. C3..5.8...."),
    "suite-hush": (58, 4.4, "abcdB",
        "ep keys 71 N-3...5.6 M8...-645 I3.....-1 G2...5...",
        "cl brush 79 M-6.8.... N5...-3.5 D4..2.6.4 T5...7... C8.........",
        "ep solo 77 C3.2.1-- A1.3.6. F8..65..4 G5....-",
        "pf keys 73 D2...4..6 G7..5.2.. E3...5.7. A8...6..3 F4.6..8.. G9...-75."),
    "suite-lanterns": (62, 3.3, "abcDacE",
        "solo silk 83 F6..4.8 C5...31 G2..5.7 C8....-",
        "hp lace 92 I3..5.8 F6.4..6 D9..86. T7..5.2 N3....-",
        "solo folk 96 C5.35.8 B7.25.9 A8..6.a F8..46. G5...-2",
        "hp solo 87 F468a86 C58a853 D246898 G7.5.2.",
        "solo+hp silk 77 F6...8. G9..75. C8........"),
    "suite-horizon": (60, 2.5, "abcdebF",
        "vc silk 78 C1.....5. F6...4... I3..5.8... G7...2...",
        "pf wide 92 M8....6.8 N9..8.5.. D4.6.9... S5....-57",
        "vn choir 94 A8..a.c.. F8...6.4. H5..8.a.. G9.....75 C8.......",
        "pf solo 71 C3...58 F6..8a. G9...-5",
        "vc+pf swell 89 F4.6..8.. C5..3.5.. J6...8..a G9...7.5.",
        "vn wide 81 F8..6.4.8 C5.....3. N8........."),
    "suite-pears": (65, 4.8, "abCdaEb",
        "fl solo 101 C-3531 D246.4 C35..-",
        "gt skip 110 F6.8-4. C5.3-1. G2.5-72 C3..-15 C8...--",
        "fl coast 114 F-4.6.86. I-3.5.83. D-2.4.64. G7.52..-",
        "cl duo 102 N5..3.2 F4.68.. C5..38. G7..5--",
        "fl+cl skip 111 F8a8.6. G979.5. C8....5 F6.48.. G7.52.."),
    "suite-keepsake": (64, 3.8, "abcaD",
        "pf solo 70 C3..2.13.5 I8.....5. M6..5.46. N5.....-",
        "pf room 76 F4...68.6 I5...-13. D4....2.4 S5.8..9.. G7....-",
        "hp pedal 82 C-35.8... G-25.7... A-36.8..a F8...6.4. C5...3.1. G2..57...",
        "pf solo 67 M8.6...48 C5..3..2. C1.........."),
    "suite-terrace": (58, 5.9, "abCdeBf",
        "ep solo 116 N-35.6-5. D4..-24 G7..5-",
        "cl club 119 N3..5-8.5 A6...-3.1 D2.4.-6.4 T5..2-5.7 C8...-5.3",
        "pf walk 122 M-68.a.86 E-57.9.75 D-46.8.64 G5..-257. N9...8.5.",
        "ep brush 113 A6....31. D4.6.9..8 G7...5..2 C3..5.... F6.4..6.8 G7..9--5.",
        "cl solo 111 D-246.8 T975.42 C3..-15",
        "pf+cl club 105 F6.48.6 G7-5-2. N3.5..8----"),
    "suite-waves": (61, 4.1, "abcDce",
        "gt tide 86 N5..-3.5..8 M6..-4.6..8 N9..85... G2....-",
        "fl river 95 M-6.4.8.6.4 C-5.3.8.5.3 D4..6.9..86 G7...9.5.",
        "pf tide 91 F4...6..8.. I5...8..a.. S9...8.5.2. G5...-27.",
        "gt solo 85 A8..63. F4..68. C5..31. G2...",
        "fl+gt duo 80 F6...8.6. C5..3.2.1 N8........"),
    "suite-candle": (63, 3.6, "abcdef",
        "vc solo 77 C3....1.2 F4..6.... I5...3..1 G2....",
        "pf silk 84 C5..3.5.8 J6..4.6.8 I5...3..5 D6...9..8 G7...5...",
        "vc room 81 F4.6..8.. C5..3.1.. D2..4.6.. T5..7.9..",
        "pf solo 74 M8.6.4... N5...3.5. A8...6..3 G2...5.",
        "pf+vc pedal 88 C3.1.35.. F4.6.48.. C5.3.58.. S9.8.5... G7...",
        "vc silk 72 F6....4.8 C5..3...1 C1......."),
    "suite-stairs": (60, 5.3, "abAcdbE",
        "pf solo 124 C135-3 G257-2 I358-5 F468.6 G57.9-",
        "pf skip 126 C8-5.31 D2-4.68 G7-5.29 C8..-35 F6.4-68 G7..5--",
        "gt walk 118 N3..5-3.1 D4..6-4.2 G5..7-5.2 C3..-158. F6..4-6.8 G9.7-5..",
        "pf band 122 C-3.5..8. F-4.6..8. I-5.8..a. G9..75... A8-6-3.6. T7-5-2.5.",
        "pf solo 108 F468-a G579-b Cc..85. C3-1----"),
    "suite-air": (65, 3.1, "abcdAe",
        "fl silk 73 C5......3 F4..6..8.. C5...-13.",
        "hp solo 83 M468a..86 I358a..53 D2468..64 S2589....",
        "fl lace 85 I3..5.. F6..8.. G7..5.. C8....- J6.48.. G975..-",
        "hp silk 78 C8..53.1. F6..48.6. G7..52.5. M8..64.8. G9...-",
        "fl+hp silk 68 F4..6.8.. N9.8..5.. C8......."),
    "suite-skyline": (62, 3.4, "abCdbef",
        "ep keys 97 N3..-3.5. F6...8..6 C5..3-5.8 G9.....",
        "pf soul 102 I5.8..5.3 J6.8..6.4 D4.9..6.4 S5...-2.5",
        "vn band 107 C8.....a. F8..6.4.. A6..3.5.. G7..5.9.. N8.......",
        "ep solo 91 N9.8.5..3 F6..4.8 G7....",
        "pf+vn wide 104 N8.9.a... M8.a.c... H5.8.a..8 G9..75.9. C8...3.5.",
        "ep keys 86 J6..4.8.6 C5..3-1.. N3........"),
    "suite-honey": (59, 5.1, "abcaDbE",
        "gt folk 98 C1.35.3 F4.68.4 G5..2.7 C8...-",
        "gt rock 104 M6..4.6 C5..3.1 D2..4.6 G7..5.2 C3..1.5 C8....-",
        "cl duo 99 F4.6..8.6 I3.5..8.5 D2.4..6.8 G7...5.2.",
        "gt+cl sun 109 C3..5-8.5 F4..6-8.6 G5..7-9.7 A8...6..3 D4..6.8.. G9.....",
        "gt solo 89 F6..48. C5.3.1...."),
    "suite-snow": (61, 2.8, "abcdeAf",
        "hp river 85 C8...-35. P6...-48. C5..38...",
        "solo choir 81 I3...5..8 F6....4.6 S5..8..9. G7...",
        "hp solo 97 N3589a.8. M468a8.6. D24689.8. T25797.5.",
        "solo+hp swell 93 F6.8.a... I5.8.c... D4.6.9..8 G7...5..2 C3.5.8...",
        "vn silk 87 M8..6.4.. N5..3.5.. D6....8.. G9..7.5..",
        "hp room 71 F4..6..8. C5..3.1.. N8........"),
}

if __name__ == "__main__":
    for key in sys.argv[1:] or SCORES:
        perform(key, SCORES[key])
