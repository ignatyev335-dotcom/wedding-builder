"""Original Photo Studio miniatures. Render with Python, NumPy, SciPy and ffmpeg."""
from importlib import import_module
import numpy as np

audio = import_module("compose-vowly-folk")


class Ensemble(audio.Score):
    def note(self, bar, beat, voice, key, length, volume, pan=0):
        if voice != "piano":
            return super().note(bar, beat, voice, key, length, volume, pan)
        midi = audio.pitch(key) + self.transpose
        f = 440 * 2**((midi-69)/12)
        hold = length * self.step[bar]
        t = audio.clock(hold + 1.7)
        # Two nearly unison strings, a soft hammer and a damped soundboard.
        phase = audio.TAU*f*t
        tone = np.zeros_like(t)
        for n, weight in enumerate([1, .53, .24, .12, .077, .035, .023, .009], 1):
            wave = n * phase * (1 + .000072 * (n*n - 1))
            vibration = .62*np.sin(wave) + .38*np.sin(wave*1.0012 + .12)
            rate = (.53 + .24*(n-1))*(f/280)**.35
            tone += weight * vibration * (.68*np.exp(-rate*t) + .32*np.exp(-rate*t*6))
        tone += .044*audio.breath(self.rng, len(t), (260, 3100))*np.exp(-46*t)
        tone *= (1-np.exp(-t*205))*np.exp(-np.maximum(t-hold,0)*5.5)
        self.put(bar, beat, tone, volume, pan + np.clip((midi-60)/110, -.16, .16))


def promise():
    # Four phrases in D. The high answer arrives only on the return.
    chords = [
        "D2 A2 F#3 A3", "A2 E3 C#4 E4", "B2 F#3 D4 F#4", "G2 D3 B3 D4",
        "D2 A2 F#3 A3", "E2 B2 G3 B3", "G2 D3 B3 D4", "A2 E3 C#4 E4",
        "B2 F#3 D4 F#4", "F#2 C#3 A3 C#4", "G2 D3 B3 D4", "D2 A2 F#3 A3",
        "E2 B2 G3 B3", "A2 E3 C#4 E4", "D2 A2 F#3 A3", "D2 A2 E3 F#3",
    ]
    melody = [
        "-:2 A4 D5 F#5:3 E5", "C#5:4 B4:2 A4:2", "F#4:2 A4 B4 D5:3 C#5", "B4:5 A4 G4:2",
        "A4:2 D5 E5 F#5:2 A5:2", "G5:3 F#5 E5:2 B4:2", "D5:3 B4 A4:2 G4:2", "A4:6 -:2",
        "D5:2 F#5 A5 B5:2 A5:2", "F#5:4 E5:2 C#5:2", "B4:2 D5 E5 G5:3 F#5", "E5:2 D5:4 A4:2",
        "G4 B4 D5:2 E5:3 D5", "C#5:3 A4 B4:2 C#5:2", "D5:3 A4 F#4:2 E4:2", "D4:6 -:2",
    ]
    score = Ensemble(43, [8]*16, 110, [1.01, .98, .97, 1.055])
    for i, (chord, line) in enumerate(zip(chords, melody)):
        notes = chord.split()
        swell = [.84, 1, 1.12, .85][i//4]
        for beat, idx in enumerate([0,1,2,3,2,1,2,1][:4 if i==15 else 8]):
            score.note(i, beat, "piano", notes[idx], 7.7-beat, (.32 if not beat else .176)*swell, -.18)
        score.line(i, "piano", line, .48*swell, .09)
        if 4 <= i < 15:
            score.note(i, 0, "cello", notes[0][:-1]+"3", 7.6, .104*swell, -.28)
        if i in (0, 4, 8, 14):
            score.note(i, 2, "bell", {0:"A5", 4:"D6", 8:"F#6", 14:"D6"}[i], 4, .041, .42)
    return score.finish(3.35, .39, 4600)


def waltz():
    # A lilting 3/4 in G. The melody belongs to the cello, then the piano.
    score = Ensemble(87, [6]*32, 164, [1, .975, .98, 1.055])
    harmony = [
        "G2 D3 B3 G4", "D2 A2 F#3 D4", "E2 B2 G3 E4", "C3 E3 G3 C4",
        "G2 D3 B3 D4", "A2 E3 C4 E4", "D2 A2 G3 D4", "D2 A2 F#3 D4",
        "E2 B2 G3 E4", "B2 F#3 D4 F#4", "C3 E3 G3 E4", "G2 D3 B3 D4",
        "C3 E3 G3 E4", "D2 A2 F#3 D4", "G2 D3 B3 G4", "G2 D3 A3 B3",
    ]
    tune = [
        "B3:3 A3 G3:2", "A3:4 D3:2", "E3 G3 B3:2 D4:2", "C4:4 G3:2",
        "B3:2 A3 G3 D4:2", "E4:4 C4:2", "D4:3 C4 B3:2", "A3:4 -:2",
        "B3:2 E4 F#4 G4:2", "F#4:3 D4 B3:2", "E4:3 D4 C4:2", "B3:4 G3:2",
        "G3 A3 B3:2 C4:2", "D4:2 B3:2 A3:2", "G3:6", "-:4 D3:2",
    ]
    for bar in range(32):
        i = bar % 16
        low, fifth, third, upper = harmony[i].split()
        score.note(bar, 0, "wood", low, 4, .47, -.16)
        for beat in (2,4):
            score.note(bar, beat, "piano", third, 2, .14, -.18)
            score.note(bar, beat+.055, "piano", upper, 2, .14, .21)
        if bar < 16:
            score.line(bar, "cello", tune[i], .295, .12)
            if i%4 == 3:
                score.note(bar, 4, "piano", upper[:-1]+"5", 3, .19, .23)
        else:
            score.transpose = 12
            score.line(bar, "piano", tune[i], .41, .15)
            score.transpose = 0
            score.note(bar, 0, "cello", fifth, 5.85, .164, -.24)
            score.note(bar, 1, "wood", fifth, 3, .18, .28)
    return score.finish(2.6, .32, 4100)


if __name__ == "__main__":
    pieces = {"promise": (promise, "Всё начинается с нас"), "waltz": (waltz, "Вальс у озера")}
    for name in pieces:
        audio.render(name, audio.OUT, None, pieces, prefix="journal")
