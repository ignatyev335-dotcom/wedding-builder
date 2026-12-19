"""Original scores for the romance edition. python scripts/compose-romance.py [key ...]
Same dependencies and cached CC0 samples as compose-suite.py (no backing tracks).
https://github.com/sgossner/VSCO-2-CE/blob/440300901dfe9275fd84e0b7763af1f8443ae62e/LICENSE
"""
import importlib
import subprocess
import sys
from functools import lru_cache

import numpy as np
from scipy.signal import fftconvolve

bank = importlib.import_module("compose-suite")
SR = bank.SR
BOW = bank.BOWS
WIND = bank.AIR
OUT = bank.ROOT / "public/vowly/audio/romance"

# Tonic, eighths/min, accompaniment, soloists by section, then two eight-bar
# themes and a written ending. 1..9,a..d ascend diatonically, 0 is the leading
# tone below tonic. Dot holds; dash breathes. Slash indicates a bass inversion.
SCORES = {
    "journal-promise": ("Всё начинается с нас", 61, 128, "tide", "pf vc pf",
        "1 5/7 6 3 4 1/3 2 5",
        "3..2.1.5 2.....-3 1..2.356 5....-32 4..3.2.1 3....-15 6..5.432 2.....-1",
        "4 5 3 6 2 1/3 4 5",
        "6...5.43 5..2..-5 7..6.5.3 8....-98 6..5.4.2 3..5..-3 4.6.8..9 7.....--",
        "4 1/3 2 5 1",
        "8..7.658 5..3..-1 4..3.2.1 2...0..2 1......."),
    "journal-waltz": ("Вальс у озера", 65, 109, "waltz", "pf solo pf",
        "1 5/7 6 1/5 4 1/3 2 5",
        "5.3..1 2...35 6.8..7 5...-3 4.6.85 3..2.1 2.4..3 2..-34",
        "6 3 4 1 2 6 4m 5",
        "8..7.6 5.3..5 6..5.4 3...-1 2.4.6. 8..7.6 4...-2 5.....",
        "4 1/3 2 5 1",
        "6.8.9. a..985 4..3.2 0..2.. 1....."),
    "suite-dew": ("Капли на стекле", 62, 96, "drops", "hp fl hp",
        "4 1 5 6 4 3 2 5",
        "-38.65 3..2.1 -25.72 1...-3 4.8.65 7..53. 6.4..3 2....-",
        "2 6 1 5 4 1/3 2 5",
        "4...23 1.3.6. 5...-3 2...-5 8..6.4 5..3.1 2.4.6. 5....-",
        "4 1 2 5 1",
        "-48.9a 8..53. 6.42.1 2..-50 1....."),
    "suite-canal": ("Двое на набережной", 60, 148, "sway", "cl pf cl",
        "1 6 2 5 3 6 2 5",
        "-35..6.5 3...-21. 4..6.8.6 7.5..-23 5...-753 6..3.1.. 2.4..3.2 5....---",
        "4 4m 1/3 6 2 5 1 5",
        "-68..a.9 8..4.-21 3.5..8.. 6..3.1.. -24..6.8 7..2.5.4 3....-12 0.2.5..-",
        "4 4m 1/3 5 1",
        "8..a.98. 4...-421 3..5.3.1 2...-0.2 1......."),
    "suite-valley": ("Навстречу рассвету", 63, 135, "rise", "pf va vn",
        "6 4 1 5 6 4 1/3 5",
        "3....1.2 4...3.21 5....3.1 2.....-5 6...5.68 9..8..64 3..5..8. 7.....--",
        "2 4 6 5 2 4 1 5",
        "4..3..21 6......5 8..7..65 7...5..- 6...4.21 4..6..8. 9..8..53 5.......",
        "4 5 6 5/7 1",
        "8...6.48 9...7.59 a...9.86 7..5..79 8......."),
    "suite-ribbon": ("Шёлковая лента", 64, 124, "lace", "pz cl pf",
        "1 3 4 1 6 2 5 5",
        "3-58.3 2.7.5- 6-84.6 5.3.1- 3-61.3 4.6.8- 7.52.3 2...--",
        "4 5 3 6 4 1/3 2 5",
        "8.6.4. 5..7.9 7...-5 8.6.3. 4.8.6. 5..3.1 2.6.4. 5...--",
        "4 2 1/5 5 1",
        "6-8a.6 4.6.2- 3.58.9 7.52.0 1....."),
    "suite-june": ("Июнь в саду", 59, 158, "garden", "pf hp pf",
        "1 4 1/3 5 6 2 4 5",
        "1.3-5..3 6..5.43. 5.3-1..3 2...-0.2 3.6-8..7 6..4.21. 4.6-5..4 2....---",
        "6 3 4 1 6 3 2 5",
        "8.6..3.6 7...-5.3 4.8..6.4 5...-3.5 6..8.9.a 7..5.3.5 4.6..8.9 7.....--",
        "6 4 1/3 5 1",
        "3.6-8..9 a..8.65. 3.5-1..3 2..0.2.5 1......."),
    "suite-hush": ("Пока спит город", 60, 107, "night", "pf cl pf",
        "6 3 4 1 2 6 4m 5",
        "8....653 7...-53. 6..4.3.1 5....-32 4..2.1.0 1....-13 4..2.1.2 0.....--",
        "4 5 3 6 2 1/3 4 3M",
        "4....-36 5..2..35 7..5.3.. 6...-3.1 2...4..6 5...3.2. 1..4.6.8 7.....-3",
        "2 6 4m 5 1",
        "6..4.2.4 3..1..-3 4....2.1 0..2..-0 1......."),
    "suite-lanterns": ("Огни на воде", 62, 103, "boat", "solo hp solo",
        "6 2 5 1 4 2 3M 6",
        "6..8.7 6.4..2 5..7.6 5...-3 8..6.4 2..4.6 7.3..7 6....-",
        "1 5/7 6 3 4 1/3 2 3M",
        "a.9853 9.7525 8.6531 7...35 6.8a98 5.3.1. 2.46.8 7.....",
        "4 2 6 3M 6",
        "8..a.9 8..6.4 3..6.8 7..3.7 6....."),
    "suite-horizon": ("Край неба", 61, 110, "broad", "vc va vn",
        "1 5 6 4 1/3 2 4 5",
        "5....-32 2...0..2 3.....56 4....-12 3..5..8. 6...4.2. 1..4..6. 5.....--",
        "6 5/7 1 4 6 5 2 5",
        "3..1..36 7....-52 8....-75 6...4..3 1..3..6. 2..5..7. 9...8.6. 7.......",
        "6 5 4 5 1",
        "8....6.8 9...7.5. a..9..86 7..5..79 8......."),
    "suite-pears": ("Грушевый цвет", 65, 115, "bloom", "mb fl pf",
        "4 1 2 5 3 6 4 5",
        "6.54-1 3.21-3 4.32-4 5..-25 7.53-2 1.36-8 6.54-3 2...--",
        "1 3 4 2 5 1 2 5",
        "3..1.3 5..7.5 8..6.4 2..-46 5.2.0. 1.3.5. 6..4.6 7....-",
        "1 6 4 5 1",
        "8.53-5 6.31-3 4.68-6 5.20.2 1....."),
    "suite-keepsake": ("Маленькая тайна", 63, 89, "box", "pf hp pf",
        "1 6 4 5 1 6 2 5",
        "8.-5.3 6..31. 4.-6.8 7...-5 3.-5.8 6..31. 2.-4.6 5....-",
        "3 6 2 5 4 1/3 2 5",
        "7.53.5 8..6.3 4.62.4 5...-2 1.46.8 5..3.1 2.46.8 9...--",
        "4 1/3 2 5 1",
        "a.-8.6 5..31. 4.-2.1 0..52. 1....."),
    "suite-terrace": ("Ужин на террасе", 58, 127, "jazz", "pf cl pf",
        "2 5 1 6 2 5 3 6",
        "-4..32.1 0.2..57. 8...-753 6..-3.1. -2..46.8 7.5..42. 3..-2.0. 1.....--",
        "4 4m 1 6 2 5 1 1",
        "6.8..6.5 4....2.1 5...-3.5 8..6.3.. 4.6..4.3 2....0.2 3..5..8. 9.....--",
        "2 5 1 5 1",
        "4.6..8.9 7..-5.2. 3..5.3.1 2...0..2 1......."),
    "suite-waves": ("У самого моря", 64, 100, "sea", "pf fl pf",
        "1 5 4 1 6 3 4 5",
        "1..58. 7..52. 6.54.3 3...-5 8..36. 7..35. 4.68.9 7....-",
        "2 6 5 1 4 1/3 2 5",
        "6..4.2 3..1.3 2.5.7. 8...-5 6.8.a. 9..8.5 6.4.2. 5.....",
        "6 5 4 5 1",
        "8..69. 7..52. 6.84.3 2.50.2 1....."),
    "suite-candle": ("В свете свечей", 65, 99, "hearth", "vc pf vc",
        "6 3 4 1 2 6 3M 6",
        "3.1..3 5...32 1.4..6 5...-3 2..4.6 3..1.3 7..3.7 6....-",
        "4 1 5 6 4 1/3 2 3M",
        "6..8.9 a.9853 2..57. 8...-5 6..48. 5.31.3 4..26. 7....-",
        "2 6 2 3M 6",
        "2.4..6 8..6.3 4..2.4 3..7.. 6....."),
    "suite-stairs": ("Босиком по лестнице", 60, 166, "steps", "pf pz pf",
        "1 5 6 4 3 6 2 5",
        "3-5-8..3 2.57.5-2 1-3-6..8 6.54.3-1 0-3-5..7 6.31.3-1 2-4-6..4 5...--12",
        "4 1 2 5 4 1 6 5",
        "4-68-6.4 3-58-5.3 2-46-4.2 0.25.7-- 8-64-6.8 9-85-3.5 6-31-3.6 5...--12",
        "2 1/3 4 5 1",
        "4-6-9..8 5.31.3-5 6-8-a..6 5.20.2.5 1......."),
    "suite-air": ("Лёгкое дыхание", 62, 117, "breeze", "fl pf fl",
        "4 1 6 5 4 1 2 5",
        "-4...6.8 5..3..-2 -3...5.6 2.....-- -1...4.6 8..5..-3 4.3.2..1 2....---",
        "6 4 1 5 3 6 4 5",
        "3..6.8.9 a..8.6.4 5...-3.1 2..5.7.. 5..7.9.7 8..6.3.1 4.6.8..6 5....---",
        "4 1 2 5 1",
        "6..8..-6 5..3..-1 2.4.6..4 5..2..-0 1......."),
    "suite-skyline": ("С высоты", 60, 152, "flight", "pf vn pf",
        "1 4 6 5 1/3 4 2 5",
        "5.3.1..5 6...-4.1 8.6.3..8 9....7.5 3.5.8..9 a...-8.6 4.6.9..8 7.....--",
        "6 5 4 1 2 6 4 5",
        "8..6.3.. 5...2..5 6..4.1.. 3....-12 4..2.4.. 6...3..6 8..6.8.. 9.......",
        "6 4 1 5 1",
        "a.8.6..a b...-a.8 9.8.5..3 2..5..79 8......."),
    "suite-honey": ("Тёплый ветер", 63, 129, "sun", "hp pf hp",
        "1 2 3 4 6 5 4 5",
        "5..31- 6..42- 7..53- 8...64 3.61.3 2.50.2 4.68.6 5....-",
        "4 1 6 3 2 6 4 5",
        "8..46. 5.31.5 6..38. 7.53.5 4..26. 8.63.1 4..68. 9....-",
        "2 1/3 4 5 1",
        "9..64- 8..53- 6.48.6 5.20.2 1....."),
    "suite-snow": ("Белое кружево", 59, 103, "snow", "pf solo hp",
        "4 1 2 6 4 3 2 5",
        "a...98 5...-3 6...42 3...-1 4..6.8 7..5.3 2..4.6 5....-",
        "6 5 1 4 3 6 2 5",
        "3..5.6 7...-5 8.5.3. 4...-6 7..5.3 6..3.1 2.4.6. 7....-",
        "4 1 2 5 1",
        "8...64 5..3.1 2..4.6 7..5.9 8....."),
}

# Close voicings over an independent bass; inner notes are picked in register.
CHORDS = {
    "1": "1359", "2": "2468", "3": "3579", "4": "468a", "5": "5724",
    "6": "6135", "4m": "4689", "3M": "3579",
}
PATTERNS = {
    # b bass, f fifth, 0..3 inner voices, + rolled chord
    "tide": ("pf", "bf012-10", "b-f0+--2"),
    "waltz": ("pf", "b-+-2-", "bf0-+-"),
    "drops": ("pf", "b-1-02", "b0-21-"),
    "sway": ("pf", "b--+-f-+", "b-+--+-2"),
    "rise": ("pf", "bf012102", "bf021321"),
    "lace": ("hp", "b-0-21", "b12-0-"),
    "garden": ("hp", "b01-2-10", "b-0+--2-"),
    "night": ("pf", "b-f--+--", "b--0-21-"),
    "boat": ("hp", "bf0121", "bf0-21"),
    "broad": ("pf", "b--f-+--", "b---012-"),
    "bloom": ("pf", "b-+--2", "b0-2-1"),
    "box": ("pf", "b-02-1", "b--+-0"),
    "jazz": ("pf", "b--+f--1", "b-+--1-+"),
    "sea": ("pf", "bf0-12", "bf0210"),
    "hearth": ("pf", "b--+--", "b-0-21"),
    "steps": ("pf", "b-+-f-+1", "b-+-f1-+"),
    "breeze": ("hp", "bf-0--21", "b--1-02-"),
    "flight": ("pf", "b0123102", "bf01+121"),
    "sun": ("hp", "b0-21-", "b-+0-2"),
    "snow": ("hp", "b-1-2-", "bf02-1"),
}


def degree(root, d):
    octaves, index = divmod(int(d, 16)-1, 7)
    return root + 12*octaves + [0, 2, 4, 5, 7, 9, 11][index]


def harmony(root, symbol):
    name, _, inversion = symbol.partition("/")
    bass = degree(root, inversion or name[0])
    bass = 36 + (bass-36) % 12
    tones = [degree(root, n) for n in CHORDS[name]]
    if name == "4m":
        tones[1] -= 1
    if name == "3M":
        tones[1] += 1
    fifth = bass + 7 if not inversion else bass + (tones[0]-bass) % 12
    return bass, fifth, sorted(52 + (p-52) % 12 for p in tones)


@lru_cache(180)
def sample(inst, pitch):
    # Use only acoustic recordings. Match the first 75 ms RMS peaks across desks.
    if inst not in bank.SAMPLES:
        raise ValueError(inst)
    wave = bank.voice(inst, pitch) / bank.LEVEL[inst]
    return bank.band(wave, 40, 3500 if inst in BOW else 6000).astype("f")


def perform(key):
    title, root, tempo, style, leads, a, melody, b, bridge, c, ending = SCORES[key]
    keys, first, second = PATTERNS[style]
    count = len(first)
    chords = (a+" "+b+" "+" ".join(a.split()[:4])+" "+c).split()
    lines = (melody+" "+bridge+" "+" ".join(melody.split()[:4])+" "+ending).split()
    assert len(lines) == len(chords) == 25 and len(second) == count
    rng = np.random.default_rng(sum(map(ord, key)))
    # A shared tempo curve keeps the players together through breaths and ritardandi.
    clock = [.095]
    for i, line in enumerate(lines):
        assert len(line) == count, (key, line)
        for j in range(count):
            drag = (.16 if i in (7, 15) else .08 if i % 4 == 3 else 0)*(j/count)**2
            if i >= 22:
                drag += .09*(i-22+j/count)**2
            swing = {"jazz": .26, "sway": .15, "steps": .095}.get(style, 0)
            clock.append(clock[-1] + 60/tempo * (1 + drag + swing*(-1)**j + .026*np.cos((i+j/count)*1.57)))
    mix = np.zeros((int((clock[-1]+1.8)*SR), 2), dtype="f")

    def note(inst, pitch, at, length, volume, delay=0, pan=0):
        bowed = inst in BOW
        sustain = bowed or inst in WIND
        advance = .095 if bowed else .045 if sustain else 0
        start = max(0, round(SR*(clock[at]+delay+rng.normal(0, .011)-advance)))
        span = clock[min(at+length, len(clock)-1)]-clock[at]
        tail = .32 if bowed else .15 if sustain else .48
        wave = sample(inst, pitch)
        size = min(len(wave), len(mix)-start, int((span+tail)*SR))
        x = wave[:size].copy()
        if sustain:
            phase = np.linspace(0, 1, size, dtype="f")
            x *= .67 + .4*np.sin(np.pi*phase)
        attack = min(size//3, round(SR*(.19 if bowed else .045 if sustain else .002)))
        x[:attack] *= np.linspace(0, 1, attack)
        release = min(size//2, round(SR*tail))
        x[-release:] *= np.cos(np.linspace(0, np.pi/2, release))**2
        x *= volume*rng.uniform(.92, 1.06)
        side = bank.PAN.get(inst, 0) + pan
        mix[start:start+size, 0] += x*np.sqrt(1-side)
        mix[start:start+size, 1] += x*np.sqrt(1+side)

    for i, (symbol, line) in enumerate(zip(chords, lines)):
        t = i*count
        bass, fifth, tones = harmony(root, symbol)
        lead = leads.split()[min(2, i//8)]
        energy = np.interp(i, [0, 3, 6, 7, 10, 12, 15, 17, 20, 22, 24],
                           [.7, .8, .91, .69, .94, 1, .77, 1, 1.12, .81, .55])
        pattern = first if i % 4 in (0, 2) else second
        if i in (7, 15, 23):
            pattern = pattern[:-2] + "--"
        trio = style in ("sway", "jazz", "steps")
        orchestra = style in ("rise", "flight", "broad", "snow")
        if i == 24:
            pattern = "bf+" + "-"*(count-3)
            # Resolve the added ninth and seventh for the final cadence.
            tones = sorted(52 + (degree(root, d)-52) % 12 for d in CHORDS[symbol][:3])
        for j, p in enumerate(pattern):
            if p == "-":
                continue
            if p == "+":
                for k, pitch in enumerate(tones[:3]):
                    note(keys, pitch, t+j, min(2, count-j) if trio else count-j,
                         .31*energy, k*.026)
            elif p == "b":
                note("bass" if trio else keys, bass, t+j, count-j, .58*energy, pan=-.14)
            elif p == "f":
                note(keys, fifth, t+j, count-j, .32*energy)
            else:
                note(keys, tones[int(p)], t+j, min(count-j, 4), (.38-.013*j)*energy, pan=.12)
        # A low answer under the second phrase; open the register on the return.
        if trio and i < 24:
            note("bass", fifth, t+4, 3, .42*energy)
        if style in ("lace", "sun", "garden", "bloom") and 4 <= i < 24:
            for j in (1, count-2):
                note("pz", tones[j % 3]+12, t+j, 1, .23*energy)
            note("bass", bass, t, 3, .44*energy)
        if style in ("box", "snow") and i % 2 == 0:
            note("gl", degree(root, line[0])+12, t, count, .115*energy, .035)
        if style in ("sea", "drops", "breeze") and i % 2 and i < 23:
            for j, p in enumerate(reversed(tones)):
                note("hp", p+12, t+count-4+j, 3, .18*energy)
        if orchestra and 3 <= i < 23:
            note("va" if lead != "va" else "vc", tones[0], t, count, .26*energy)
            if lead != "vn":
                note("vn", tones[2]+12, t+1, count-1, .23*energy)
        if style in ("hearth", "night", "boat", "waltz") and 8 <= i < 16:
            note("vc", bass+12, t, count, .27*energy)
        for j, d in enumerate(line):
            if d in ".-":
                continue
            hold = 1
            while j+hold < count and line[j+hold] == ".":
                hold += 1
            pitch = degree(root, d)
            strength = energy*(.76+.05*min(hold, 4))
            if lead in BOW | WIND:
                strength *= .72 if lead in ("solo", "vn", "fl") else .82
            note(lead, pitch - (12 if lead in ("vc", "va") else 0), t+j,
                 hold if lead in BOW | WIND else max(hold, min(2, count-j)),
                 strength, .015, .12)
            if style == "flight" and i >= 16 and hold >= 3:
                note("vn", pitch, t+j, hold, .38*energy, .025)
        if i >= 16 and not trio and style not in ("box", "night", "bloom", "sun"):
            note("vc", bass, t, count, .32*energy)
            note("va", tones[1], t, count, .17*energy, .085)
        if i in (6, 14, 19, 21) and (orchestra or style in ("tide", "boat", "waltz")):
            for j, pitch in enumerate(tones[1:]):
                note("hp", pitch+12, t+count-3+j, 3, .19*energy)
    # Short early reflections followed by a diffuse stereo hall return.
    mono = mix.mean(axis=1)
    times = np.arange(3*SR)/SR
    for side in range(2):
        impulse = bank.band(rng.normal(size=len(times)), 160, 5600)*np.exp(-times*2.85)
        impulse[:int(SR*(.028+.015*side))] = 0
        impulse *= .32/np.linalg.norm(impulse)
        mix[:, side] += fftconvolve(mono, impulse)[:len(mono)]
    mix[-2*SR:] *= np.linspace(1, 0, 2*SR)[:, None]**2
    mix *= .094/np.sqrt(np.mean(mix**2))
    OUT.mkdir(exist_ok=True)
    path = OUT / (key+".mp3")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR),
                    "-ac", "2", "-i", "pipe:0", "-af", "alimiter=limit=0.78:level=0",
                    "-c:a", "libmp3lame", "-b:a", "96k", "-metadata", "title="+title,
                    "-metadata", "artist=Vowly Studio", str(path)], input=mix.tobytes(), check=True)
    print(key, round(len(mix)/SR, 2), path.stat().st_size, flush=True)


if __name__ == "__main__":
    for slug in sys.argv[1:] or SCORES:
        perform(slug)
