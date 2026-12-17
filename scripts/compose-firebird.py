"""Original wedding round dance in A Dorian. Run with the folk renderer dependencies."""
from importlib import import_module

folk = import_module("compose-vowly-folk")


def dawn():
    # A quiet gusli call, a pipe reply, then the joined melody in a swaying 6/8.
    strains = [
        ("A2 E3 A3 C4", "E4:2 A4 C5:2 B4"),
        ("G2 D3 G3 B3", "A4 G4 E4 G4:2 -"),
        ("D3 A3 D4 F#4", "F#4:2 A4 B4 A4 F#4"),
        ("A2 E3 A3 C4", "E4:3 - E4 G4"),
        ("C3 G3 C4 E4", "A4 G4 A4 C5:2 E5"),
        ("G2 D3 G3 B3", "D5:2 B4 A4 G4 B4"),
        ("D3 A3 D4 F#4", "A4:2 F#4 E4 D4 E4"),
        ("A2 E3 A3 C4", "A4:4 -:2"),
        ("C3 G3 C4 E4", "E5:2 D5 C5:2 B4"),
        ("G2 D3 B3 D4", "D5 C5 B4 G4:2 -"),
        ("A2 E3 A3 C4", "A4:2 B4 C5:2 E5"),
        ("D3 A3 D4 F#4", "F#5:2 E5 D5:2 -"),
        ("C3 G3 C4 E4", "E5 D5 C5 G4:2 A4"),
        ("G2 D3 G3 B3", "B4:2 D5 A4 G4 E4"),
        ("D3 A3 D4 F#4", "F#4 A4 B4 D5:2 C5"),
        ("A2 E3 A3 C4", "B4 A4 G4 A4:3"),
    ]
    score = folk.Score(620, [6]*32, 162, [1.01, .985, .96, 1.055, 1, .963, .995, 1.09])
    for bar, (chord, melody) in enumerate(strains + strains[8:] + strains[:8]):
        bass, fifth, third, upper = chord.split()
        swell = [.66, .8, .83, .91, 1, 1.05, .86, .65][bar//4]
        score.note(bar, 0, "wood", bass, 5.85, .58*swell, -.18)
        for t, key in enumerate([fifth, third, upper, fifth, upper, third]):
            if bar == 31 and t > 2:
                break
            score.note(bar, t+.03, "gusli", key, 3.1, (.28 if t%3==0 else .19)*swell, -.32)
        if bar < 4 or 16 <= bar < 20 or bar >= 30:
            score.line(bar, "domra", melody, .66*swell, .22)
        else:
            score.line(bar, "pipe", melody, .4*swell, .12)
        if 8 <= bar < 31:
            score.note(bar, 0, "cello", fifth, 5.89, .178*swell, -.12)
        if 16 <= bar < 28:
            for j, key in enumerate([fifth, third, upper]):
                score.note(bar, 3+.115*j, "domra", key, 2.45, .21, .45)
        if bar in (0, 7, 12, 16, 20, 24, 31):
            score.note(bar, 0, "bell", melody.split()[0].split(":")[0][:-1]+"6", 4, .078, .38)
    return score.finish(2.9, .365, 4720)


if __name__ == "__main__":
    folk.render("dawn", folk.OUT.parent / "firebird", None,
                {"dawn": (dawn, "Зорька над рекой")}, prefix="firebird")
