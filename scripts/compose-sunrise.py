"""Sunrise scores. Run python scripts/compose-sunrise.py [slug ...].
Uses the project's VSCO 2 CE (CC0) sampler and the existing catalogue titles.
"""
import importlib
import subprocess
import sys
import numpy as np
from scipy.signal import fftconvolve

romance = importlib.import_module("compose-romance")
b = romance.bank
SR = b.SR
OUT = romance.OUT.parent / "sunrise"

# Key, quarter BPM, lead/answer/accompaniment, picking pattern, harmony,
# verse and contrasting response. One character per eighth, dots sustain.
SCORES = {
    "journal-promise": (62, 88, "pf hp pf", "bf1-2-10", "14154145",
        "3.5..68. 6...5.4. 3.5..89. 7...-5.2 4.68..6. 5...3.5. 6.8.9.a. 9...75..",
        "8.9.a..5 6..58... a..98.5. 9...-57. 8..6a.8. 5.3..5.8 6..48.6. 7...9..."),
    "journal-waltz": (65, 84, "pf solo pf", "b-+-21", "11451545",
        "3..158 5.3..5 6.8.a. 9...75 8.53.1 2.5.7. 8..a.6 5..-72",
        "8.a.c. a..985 6..8a8 7.59.. 3.58.. 9.7.5. 4.68.a 9...-5"),
    "suite-dew": (62, 76, "hp fl hp", "b01-21", "14511455",
        "-358.. 6.4.68 7..52. 3...-5 -58a.. 8.6.4. 5.72.5 9...-2",
        "a..8.5 8.64.6 9..7.5 8...35 a.5.8. 6..8a8 7.9.b. 9...75"),
    "suite-canal": (60, 105, "cl pf pf", "b--+f-+-", "14251145",
        "-35.6.5. 8..6-48. 6.4.2..4 5...-235 -58.a.8. 5..3-5.3 4.68..6. 7..9-75.",
        "a.8.-53. 6..48.6. 9.8.6.4. 5...-579 8.35..8. a..5-3.5 6.a.8..6 9...7.5."),
    "suite-valley": (63, 96, "pf vn pf", "bf0121+2", "14154115",
        "1..35..8 8...6.4. 5..38..a 9...-7.5 6..48..a 8...5.3. 5.8.a.c. b...9...",
        "5...8.a. 8..6a..8 a...c.a. 9.7.5... 4..68..a c...a.8. 3.5.8..a 9....-75"),
    "suite-ribbon": (64, 94, "pz cl hp", "b-02+1", "15144125",
        "35-58- 75-29- 83-35- 6..-48 6-84-6 5-38-5 4-68-9 7..-52",
        "5.3.18 9.7.25 a..85. 6...-4 8.6.48 a.8.53 6..89. 5...-7"),
    "suite-june": (59, 108, "hp pf hp", "b0-+21-0", "11451415",
        "5-35.6.8 a..85..3 4-68.a.8 7...-2.3 5-58.a.c a..86..4 3.58..35 7...5..-",
        "3.1..358 5..3-1.3 6.4..468 9...7..5 8.a.c..a 8.6.a..8 5-38.5.3 2..57..9"),
    "suite-hush": (60, 80, "pf cl pf", "b-1-f2-1", "14115425",
        "3...-1.5 6..58... 5...-3.8 a..98... 7..5-2.5 6..48... 9.8.6..4 5.....-2",
        "8..5a... 8..6-4.6 5..38... 3...-1.3 2.5.7..9 8..6a... 6.4.2..4 5...7..."),
    "suite-lanterns": (62, 82, "hp solo hp", "bf0-12", "14514155",
        "1.35.. 4.68.. 5.79.. 8...53 4.6a.. 5.8c.. b.9.7. 5...-2",
        "a..5.8 6..4.6 7..5.9 8..-35 6.8.a. c..a.8 9.7.25 5....-"),
    "suite-horizon": (61, 85, "pf hp pf", "b-f+0-21", "15144115",
        "5...3.58 9..7-5.2 3...5.8a 8..6-4.6 8.6.a.8. 5...3..5 8..9a..c 9....7..",
        "8.5.3... 2.5.7... 8.a.c... a.8.6... 4..68..a 8..5a..8 5.8.3.5. 7..59..."),
    "suite-pears": (65, 98, "mb fl hp", "b-+10-", "14152415",
        "3-58-5 6-48-6 5-38-a 9..-75 4-26-8 6-48-a 8-53-5 7..-29",
        "5..358 a.86.. 8..53. 2...-5 6.48.. a.6.8. 5..3.1 2..579"),
    "suite-keepsake": (63, 73, "pf hp pf", "b-12-0", "11454145",
        "3.1..5 8..5.3 6.4..8 9..7.5 6.8..a 8..5.3 4.6..8 7...-5",
        "8..35. a..58. 6.8.a. b..97. a..86. 5.3.58 6.48.. 9...75"),
    "suite-terrace": (58, 99, "pf cl pf", "b--+-1-+", "16251425",
        "-3.5-68. 8..65.3. -4.6-89. 7..52..- -6.a-86. 5..38.5. 4.2.-46. 5...-2.7",
        "a..8-5.3 6.3.1..3 4..6-8.6 7.5.2..5 8..6-4.6 5.8.a..5 9..8-6.4 5..79..-"),
    "suite-waves": (64, 84, "pf fl pf", "b01210", "15411455",
        "3.58.5 2.57.5 4.68.6 3...-1 5.8a.8 6.8a.6 5.79.7 2...-5",
        "8..a.8 7..9.5 6..8.a 5..3.5 a..c.a 8..6.4 2.57.9 b...97"),
    "suite-candle": (65, 78, "pf hp pf", "b-+-f-", "14152145",
        "1..3.5 4..6.8 5..8.a 7...52 4..6.9 8..5.3 6..4.8 5...-7",
        "3.5.8. a..68. 8.5.3. 2..57. 9.8.6. 5..38. 4.6.a. 9...-5"),
    "suite-stairs": (60, 112, "pf pz pf", "b-+1f-+2", "15141425",
        "135-8..5 257-9..7 358-a..8 468-a..6 5-3-1.35 6-4-1.46 8-6-4.68 9..75..-",
        "8-53..15 7-52..25 a-85..38 a-86..46 8..3-58. 6..4-68. 9.8.6.4. 5..2-57."),
    "suite-air": (62, 86, "fl hp hp", "b0-21-f0", "14511425",
        "-1.35... -4.68... -5.79... 8..5-3.1 -3.58... -6.8a... 9..86.4. 5....-72",
        "5..3.58. 6..4.68. 7..5.79. a...8.5. 3..58..a 8..6a..8 6..49..6 7...5..."),
    "suite-skyline": (60, 103, "pf vn pf", "b012+210", "11451545",
        "3.5.8..3 5.8.a..5 6.8.a..8 9...7.5. 8.5.3..5 7.5.2..5 6.4.8..a b...9..-",
        "8...5.38 a...8.5a 8...6.48 9...5.79 a..8c..a b..79..5 4.6.8.a. 9.....75"),
    "suite-honey": (63, 92, "hp pf hp", "b1-+02", "14154515",
        "-538.5 -648.6 -85a.8 7..-25 -86a.6 -759.7 5.38.5 2..-57",
        "3.5..8 6.8..a 8.5..3 2.5..7 8.4..6 9.5..7 a.8.53 5...-2"),
    "suite-snow": (59, 80, "hp solo hp", "b-0212", "15144125",
        "5..18. 7..25. 8..3a. 8..46. 6.8.a. c..a.8 9.6.4. 5...-7",
        "8.35.. 9.57.. a.58.. 6.48.. a.8.6. 5..3.5 6.89.. 7...59"),
}


def render(key):
    b.root, bpm, parts, pattern, changes, verse, answer = SCORES[key]
    lead, reply, keys = parts.split()
    n = len(pattern)
    assert len(verse.split()) == len(answer.split()) == len(changes) == 8
    b.step = 30 / bpm
    b.rng = np.random.default_rng(sum(map(ord, key)))
    b.bus = np.zeros((round((33*n*b.step + 1.65)*SR), 2), dtype="f")
    style = romance.SCORES[key][3]
    dance = style in {"jazz", "sway", "steps", "garden", "sun", "bloom", "lace"}
    strings = style in {"rise", "flight", "snow", "broad", "boat", "waltz", "hearth", "tide"}
    swing = {"jazz": .29, "sway": .16, "steps": .12, "garden": .08}.get(style, 0)
    # A, answering duet, high chorus and return with a new cadence.
    lines = verse.split() + answer.split() + verse.split()[:4] + answer.split()[4:]
    lines += verse.split()[:6] + (["6.8.a.6.", "9..75.7."] if n == 8 else ["6.8.a.", "9.7.5."])
    lines.append("8" + "."*(n-1))
    for i, line in enumerate(lines):
        assert len(line) == n, (key, i, line)
        section, bar = divmod(i, 8)
        symbol = (changes*3 + changes[:6] + "451")[i]
        bass, *tones = b.chord(symbol)
        t = i*n
        level = [.82, .9, 1, .87, .72][section] * [1, .94, 1.04, .91, 1, .96, 1.07, .89][bar]

        def play(inst, pitch, j, length, gain, pan=0):
            at = t + j + (swing if int(j) % 2 else 0)
            b.play(inst, pitch, at, length, gain*level, pan)

        bass_voice = "bass" if dance else keys
        play(bass_voice, bass, 0, n, .49)
        if dance and i < 32:
            play("bass", bass+7, n//2, 2, .32)
        for j, p in enumerate(pattern if i < 32 else "b+"):
            if p in "b-" or (bar == 7 and j >= n-2):
                continue
            if p == "+":
                for k, pitch in enumerate(tones):
                    play(keys, pitch, j+k*.075, n-j if not dance else 1.5, .25)
            else:
                pitch = bass+7 if p == "f" else tones[int(p)]
                play(keys, pitch, j, min(4, n-j), .34, -.12)
        if strings and 3 <= i <= 31:
            play("vc", bass+12, 0, n, .36)
            if section in (1, 2):
                play("va", tones[1], 0, n, .26)
                if style in {"rise", "flight", "snow", "broad"}:
                    play("vn", tones[2]+12, 1, n-1, .28)
        if dance and 4 <= i < 31:
            for j in (1, n-1):
                play("pz", tones[(i+j)%3]+12, j, 1, .19)
            if style in {"jazz", "sway", "steps"}:
                for j in range(1, n, 2):
                    play("kit", 2, j, .5, .08)
        if section in (1, 2) and bar in (1, 3, 5):
            for j, pitch in enumerate(tones):
                play("hp" if keys != "hp" else "pf", pitch+12, n-3+j, 2, .19, .13)
        for j, d in enumerate(line):
            if d in ".-":
                continue
            pitch = romance.degree(b.root, d)
            hold = 1
            while j+hold < n and line[j+hold] == ".":
                hold += 1
            inst = reply if section == 1 or (section == 2 and bar >= 4) else lead
            gain = .94 if inst in b.AIR | b.BOWS else .8
            play(inst, pitch, j, hold*.94, gain*(.79 if hold == 1 else 1))
            if section == 2 and hold >= 2:
                play(lead if inst == reply else reply, pitch, j+.045, hold, .35, -.15)
            if style in {"box", "snow"} and not j and not i%2:
                play("gl", pitch+12, .06, n, .32)
    mix = b.bus
    dry = mix.mean(axis=1)
    for side in range(2):
        ir = b.band(b.rng.normal(size=2*SR), 200, 6200)*np.exp(-np.arange(2*SR)*3.65/SR)
        ir[:int(SR*(.024+.012*side))] = 0
        mix[:, side] += fftconvolve(dry, ir*.24/np.linalg.norm(ir))[:len(dry)]
    mix[-2*SR:] *= np.linspace(1, 0, 2*SR)[:, None]**2
    mix *= .087/np.sqrt(np.mean(mix**2))
    OUT.mkdir(exist_ok=True)
    path = OUT / (key+".mp3")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR),
                    "-ac", "2", "-i", "pipe:0", "-af", "highpass=f=40,alimiter=limit=0.76:level=0",
                    "-c:a", "libmp3lame", "-b:a", "112k", "-metadata", "title="+romance.SCORES[key][0],
                    "-metadata", "artist=Vowly Studio", str(path)], input=mix.tobytes(), check=True)
    print(key, round(len(mix)/SR, 2), path.stat().st_size, flush=True)


if __name__ == "__main__":
    for slug in sys.argv[1:] or SCORES:
        render(slug)
