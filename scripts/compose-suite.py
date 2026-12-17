"""Rebuild Vowly's chamber miniatures: python scripts/compose-suite.py [slug ...].
Requires numpy, scipy, soundfile, ffmpeg. Notes: VSCO 2 CE (CC0), cached outside
the project; the score, synthesized instruments and ambience are original.
"""
import re
import subprocess
import sys
import tempfile
from functools import lru_cache
from pathlib import Path
from urllib.parse import quote
from urllib.request import urlopen

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, lfilter

ROOT = Path(__file__).resolve().parents[1]
BANK = Path(tempfile.gettempdir()) / "vowly-chamber"
BANK.mkdir(exist_ok=True)
URL = "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/440300901dfe9275fd84e0b7763af1f8443ae62e/"
SAMPLES = {
    "pf": ("Keys/Upright Nr1", 0, [
        "UR1_C2_pp_RR1.wav",
        "UR1_G2_pp_RR1.wav",
        "UR1_C3_pp_RR1.wav",
        "UR1_G3_pp_RR1.wav",
        "UR1_C4_pp_RR1.wav",
        "UR1_G4_pp_RR1.wav",
        "UR1_C5_pp_RR1.wav",
        "UR1_G5_pp_RR1.wav"]),
    "hp": ("Strings/Harp", 0, [
        "KSHarp_G1_mp.wav",
        "KSHarp_D2_mf.wav",
        "KSHarp_A2_mf.wav",
        "KSHarp_E3_mf.wav",
        "KSHarp_B3_mf.wav",
        "KSHarp_F4_mf.wav",
        "KSHarp_C5_mf.wav",
        "KSHarp_G5_mf.wav"]),
    "vc": ("Strings/Cello Section/susvib", 12, [
        "susvib_C1_v1_1.wav",
        "susvib_G1_v1_1.wav",
        "susvib_D2_v1_1.wav",
        "susvib_A2_v1_1.wav",
        "susvib_E3_v1_1.wav",
        "susvib_B3_v1_1.wav"]),
    "va": ("Strings/Viola Section/susvib", 12, [
        "ViolaEns_susvib_C2_v1_1.wav",
        "ViolaEns_susvib_G2_v1_1.wav",
        "ViolaEns_susvib_D3_v1_1.wav",
        "ViolaEns_susvib_A3_v1_1.wav",
        "ViolaEns_susvib_E4_v1_1.wav"]),
    "vn": ("Strings/Violin Section/susVib", 12, [
        "VlnEns_susVib_G2_v1.wav",
        "VlnEns_susVib_D3_v1.wav",
        "VlnEns_susVib_A3_v1.wav",
        "VlnEns_susVib_E4_v1.wav",
        "VlnEns_susVib_B4_v1.wav"]),
    "solo": ("Strings/Solo Violin/Arco Vib", 0, [
        "LLVln_ArcoVib_G3_p.wav",
        "LLVln_ArcoVib_C4_p.wav",
        "LLVln_ArcoVib_E4_p.wav",
        "LLVln_ArcoVib_A4_p.wav",
        "LLVln_ArcoVib_C5_p.wav",
        "LLVln_ArcoVib_E5_p.wav",
        "LLVln_ArcoVib_G5_p.wav"]),
    "bass": ("Strings/Solo Contrabass/Pizz", 12, [
        "BKCtbss_Pizz_G0_v1_rr1.wav",
        "BKCtbss_Pizz_D1_v1_rr1.wav",
        "BKCtbss_Pizz_A1_v1_rr1.wav",
        "BKCtbss_Pizz_E2_v1_rr1.wav"]),
    "pz": ("Strings/Violin Section/Pizz", 12, [
        "VlnEns_Pizz_G2_v1_rr1.wav",
        "VlnEns_Pizz_D3_v1_rr1.wav",
        "VlnEns_Pizz_A3_v1_rr1.wav",
        "VlnEns_Pizz_E4_v1_rr1.wav",
        "VlnEns_Pizz_B4_v1_rr1.wav"]),
    "gl": ("Percussion/Glock", 12, [
        "glock_medium_C5.wav",
        "glock_medium_G5.wav",
        "glock_medium_C6.wav"]),
    "mb": ("Percussion/Marimba", 12, [
        "Marimba_hit_Outrigger_C2_loud_01.wav",
        "Marimba_hit_Outrigger_G2_loud_01.wav",
        "Marimba_hit_Outrigger_F3_loud_01.wav",
        "Marimba_hit_Outrigger_C4_loud_01.wav",
        "Marimba_hit_Outrigger_G4_loud_01.wav"]),
    "cl": ("Woodwinds/Clarinet/susLong", 12, [
        "DCClar_susLong_F2_v1_rr1_sum.wav",
        "DCClar_susLong_D3_v1_rr1_sum.wav",
        "DCClar_susLong_F3_v1_rr1_sum.wav",
        "DCClar_susLong_A#3_v1_rr1_sum.wav",
        "DCClar_susLong_D4_v1_rr1_sum.wav",
        "DCClar_susLong_F4_v1_rr1_sum.wav"]),
    "fl": ("Woodwinds/Flute/susvib", 12, [
        "LDFlute_susvib_C3_v1_1.wav",
        "LDFlute_susvib_E3_v1_1.wav",
        "LDFlute_susvib_A3_v1_1.wav",
        "LDFlute_susvib_C4_v1_1.wav",
        "LDFlute_susvib_E4_v1_1.wav",
        "LDFlute_susvib_A4_v1_1.wav"]),
    "ob": ("Woodwinds/Oboe/Vib", 12, [
        "Oboe_Vib_D3_v1_Main.wav",
        "Oboe_Vib_F3_v1_Main.wav",
        "Oboe_Vib_A#3_v1_Main.wav",
        "Oboe_Vib_D4_v1_Main.wav",
        "Oboe_Vib_F4_v1_Main.wav"]),
}
SR = 32000
TAU = np.pi * 2
BOWS = {"vc", "va", "vn", "solo"}
AIR = {"cl", "fl", "ob"}
LEVEL = {"gl": .27, "vc": .54, "vn": .36, "va": .39, "solo": .38,
         "cl": .52, "ob": .32, "fl": .51, "hp": .88, "pf": .76, "mb": .68,
         "pz": .83, "bass": 1.18, "pad": .32, "kit": .65}
PAN = {"vc": -.27, "va": .23, "vn": -.18, "hp": .29, "pz": -.27, "pf": -.07,
       "cl": .16, "solo": .1, "mb": -.18, "fl": -.12, "gl": .24}


def band(x, low, high):
    return sosfilt(butter(2, [low, high], btype="bandpass", fs=SR, output="sos"), x)


@lru_cache(None)
def sources(v):
    folder, octave, names = SAMPLES[v]
    bank = {}
    for name in names:
        key, sharp, number = re.search(r"_([A-G])(#?)([0-9])", name).groups()
        pitch = "C D EF G A B".index(key) + bool(sharp) + (int(number)+1)*12 + octave
        file = BANK / name
        if not file.exists():
            with urlopen(URL + quote(folder + "/" + name), timeout=40) as data:
                file.write_bytes(data.read())
        bank[pitch] = file
    return bank


@lru_cache(140)
def voice(v, pitch):
    if v in SAMPLES:
        bank = sources(v)
        key = min(bank, key=lambda x: abs(x-pitch))
        data, sr = sf.read(bank[key], always_2d=True)
        wave = np.mean(data, axis=1)
        start = np.argmax(abs(wave) > np.max(abs(wave)) * .025)
        wave = wave[max(0, start-int(.017*sr)):][:sr*7]
        speed = sr/SR * 2**((pitch-key)/12)
        x = np.interp(np.arange(0, len(wave)-1, speed), np.arange(len(wave)), wave)
        x = band(x, 32, 4900 if v in BOWS | AIR else 7300)
    else:
        rng = np.random.default_rng(pitch + 468)
        f = 440 * 2 ** ((pitch-69)/12)
        t = np.arange(6*SR)/SR
        p = TAU*f*t
        if v == "ny":
            x = sum(np.sin(p*h*(1+.000018*h*h))*np.sin(.71*h)*np.exp(-t*(.86+.41*h))/h
                    for h in range(1, 11))
            x += .04*band(rng.standard_normal(len(t)), 1500, 6200)*np.exp(-t*75)
            x *= 1-np.exp(-140*t)
        elif v == "ep":
            x = np.sin(p+.54*np.exp(-3.2*t)*np.sin(p*2.002))*np.exp(-.84*t)
            x *= (1+.075*np.sin(29*t))*(1-np.exp(-t*142))
        elif v == "pad":
            x = sum(np.sin(k*p + i + .13*np.sin(2*t+i)) for i,k in enumerate([1,1.003,.998]))
            x += .45*np.sin(p*1.999)
            x *= 1-np.exp(-t*2.6)
        elif v == "kit":
            if pitch == 1:
                x = np.cos(TAU*62*t-6*np.exp(-t*42))*np.exp(-13*t)
            else:
                x = band(rng.standard_normal(len(t)), 5800 if pitch==2 else 680, 11200 if pitch==2 else 5100)
                x *= np.exp(-t*(32 if pitch==2 else 22))*(1-np.exp(-t*240))
                if pitch == 4:
                    x = x + np.roll(x, 360) + np.roll(x, 686)*.64
        else:
            x = (np.sin(p)+.31*np.sin(p*3.995)*np.exp(-3*t)+.18*np.sin(p*6.92)*np.exp(-6*t))
            x *= np.exp(-1.18*t)*(1-np.exp(-220*t))*(1+.09*np.sin(30*t))
    x = x.astype("f")
    size = int(SR*.075)
    peak = np.sqrt(np.max(np.mean(x[:len(x)//size*size].reshape(-1,size)**2,axis=1)))
    return x * (.12 * LEVEL.get(v,.8)/peak)


def play(v, pitch, beat, hold, gain, pan=0):
    start = max(0, int((.09 + beat * step + rng.normal(0,.009))*SR))
    if v in AIR | BOWS:
        start = max(0, start - int(.065*SR))
    release = .43 if v in BOWS | {"pad"} else .18 if v in AIR else .32
    x = voice(v,pitch)
    n = min(len(x), len(bus)-start, int((hold*step + release)*SR))
    if n < 128:
        return
    out = x[:n].copy()
    tail = min(n//2, int(release*SR))
    out[-tail:] *= np.cos(np.linspace(0,np.pi/2,tail))**2
    fade = min(n//4, int(SR*(.13 if v in BOWS else .035 if v in AIR else .002)))
    out[:fade] *= np.linspace(0,1,fade)
    out *= gain * rng.uniform(.92,1.06)
    side = PAN.get(v,0) + pan
    bus[start:start+n,0] += out*(1-side)**.5
    bus[start:start+n,1] += out*(1+side)**.5


# Chords use scale degrees. A lower-case suffix changes colour or bass.
def scale(d):
    return root + [0,2,4,5,7,9,11][(d-1)%7] + 12*((d-1)//7)


def chord(name):
    i = int(name[0])
    low = scale(int(name[-1]) if name[-1].isdigit() else i)-24
    if low < 36: low += 12
    if low > 46: low -= 12
    upper = [scale(i+k)-12 for k in (0,2,4)]
    if "s" in name: upper[1] = scale(i+3)-12
    if "m" in name: upper[1] -= 1
    if "a" in name: upper[1] += 1
    if "j" in name: upper.append(scale(i+6)-12)
    if "n" in name: upper.append(scale(i+8)-12)
    return [low]+sorted(p+12 if p < 51 else p for p in upper)


def keys(v, notes, t, length, strength, spread=.04):
    for k,p in enumerate(notes):
        play(v,p,t+k*spread,length,strength/len(notes)**.38,(k-1)*.07)


def ripple(v, notes, pattern, t, span, gain, gate=1.9):
    for j,c in enumerate(pattern):
        if c == "-": continue
        idx = int(c)
        p = notes[idx] if idx < len(notes) else notes[1]+12
        play(v,p,t+j*span/len(pattern),gate,gain*(1.15 if not j else .82),.12*np.sin(j))


def rhythm(t, count, hits, power):
    for i, hit in enumerate(hits):
        if hit != "-":
            play("kit",int(hit),t+count*i/len(hits),.65,power*(1 if hit=="1" else .32),.15 if i%2 else -.15)


def bed(t, length, notes, power):
    play("vc",notes[0]+12,t,length-.07,power*.94)
    play("va",notes[1],t+.05,length-.08,power*.68)
    play("vn",notes[2]+12,t+.09,length-.13,power*.56)


def room(bus, wet):
    mono = np.mean(bus,axis=1)
    for channel in (0,1):
        times = np.arange(int(SR*(1.7+wet)))/SR
        response = band(rng.normal(size=len(times)),180,5100)*np.exp(-times*(4.4-wet))
        response[:int(SR*(.025+channel*.008))] = 0
        response *= wet/np.linalg.norm(response)
        bus[:,channel] += fftconvolve(mono,response)[:len(bus)]
    return bus


def master(slug, title, wet, directory):
    out = room(bus,wet)
    out[-SR*2:] *= np.linspace(1,0,SR*2)[:,None]**1.5
    out[:240] *= np.linspace(0,1,240)[:,None]
    out = np.tanh(out*(.119/np.sqrt(np.mean(out**2))))
    path = directory / ("suite-"+slug+".mp3")
    subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(SR),"-ac","2","-i","pipe:0",
                    "-af","highpass=f=32,lowpass=f=10800,alimiter=limit=0.89:level=0",
                    "-c:a","libmp3lame","-b:a","128k","-metadata","title="+title,
                    "-metadata","artist=Vowly Studio",str(path)],input=out.astype("<f").tobytes(),check=True)
    print(slug, round(len(out)/SR,2), path.stat().st_size, flush=True)


# Meter (in eighths), tempo, length, tonic (MIDI), solo voice, room, harmony
# and tune. In a melody, a dot holds a note, a dash breathes, 8 is the octave.
PIECES = {
    "dew": ("Капли на стекле", 6, 114, 24, 62, "fl", 0.36,
        "1n 5.7 6 4j 13 2j 5s 5 4 1 2 5",
        "--358. 7..65. 3.2.1. 6...5. -35.98 4..3.2 1..32. 2...-- 68.9.8 5..321 2.46.. 5.2.--"),
    "canal": ("Двое на набережной", 8, 184, 28, 60, "cl", 0.2,
        "1j 6j 2j 5 3 6 2 5 4j 3 2 5",
        "-3.5..32 1...-123 4.6..2.1 2..-7..5 3..275.. 6.8...6. 4.2..346 5....--- 8..6..45 7..5..32 46..8..9 7..5.2.."),
    "valley": ("Навстречу рассвету", 8, 129, 24, 65, "pf", 0.48,
        "4j 1 5 6 4 13 2 5 6 4 1 5",
        "--8.9.a. 5....-32 2..5.7.9 8....6.5 46.8..a. 9.8...35 6.4..2.3 2.....-- a...8.6. b...a.8. 9.a..85. 7.....5."),
    "ribbon": ("Шёлковая лента", 6, 174, 32, 60, "ob", 0.17,
        "1 3 4 5s 1.3 4 5 1 2 6 4 5",
        "35.8.. 75.3.. 46.8.9 5..4.2 -1.353 4..68. 79.752 3...-- 6.4.2. 18..6. 4.6.8. 7.59.."),
    "june": ("Июнь в саду", 8, 189, 32, 62, "ny", 0.14,
        "1j 4j 13 2j 3 6j 2 5 4j 4m 1 5",
        "--35.3.2 1..-6.5. 3.5.7.5. 4..2.-12 3.7.5..3 6..8.6.1 2..46.84 7..2.5.. -68.6.4. 54..2.1. 3..5.8.3 2...--5."),
    "hush": ("Пока спит город", 8, 132, 20, 61, "vib", 0.42,
        "6j 4j 1n 5s 2j 3 4j 5 6 1.3 4 5s",
        "-3...5.6 8..6.... -5.3..2. 1....--- 24..6... 5..3.275 4...3.1. 2.....-- 6....5.3 7..5.... 8..6.4.. 5....2.."),
    "lanterns": ("Огни на воде", 6, 124, 24, 60, "solo", 0.31,
        "6 2 5 1j 4 2j 3a 6 4 5 6 3a",
        "6...78 9.8.6. 7..5.2 3....5 6..48. 9.6..2 3..7.. 6...-- 8.a.8. 79..75 6..38. 7...3."),
    "horizon": ("Край неба", 8, 118, 20, 63, "vn", 0.53,
        "1n 4j 6 5 1.3 4 2 5s 6 5 4 5",
        "3.....2. 1...4..6 8....6.. 7....5.. 3.5..8.. a..8.6.. 4...6..8 9.....-- a...9..8 7...5..9 8...6..4 5......."),
    "pears": ("Грушевый цвет", 6, 162, 28, 65, "fl", 0.23,
        "4 1.3 2 5 3 6 2 5 1 3 4 5",
        "6.8.6. 532.3. -24.68 7...5. 375..3 68.6.3 4.26.8 9...-- 8.53.1 2.375. 64.8.6 57.9.."),
    "keepsake": ("Маленькая тайна", 6, 118, 20, 60, "gl", 0.45,
        "1 5.7 6 3 4 1 2 5 4 5 1 1",
        "-3.5.8 7..5.. 6.8.3. 5...-- 4.68.4 3..2.1 2.4.6. 5..... 6.8.a. 9.7.5. 8.5.3. 1...--"),
    "terrace": ("Ужин на террасе", 8, 166, 24, 65, "pf", 0.23,
        "2j 5 1j 6j 4j 3 2j 5 3 6 2 5",
        "-46.8..6 7..-5.2. 3...7.53 6..-8.6. -4.6..81 35..7..3 6.4.-264 5....2.- -75..32. 1.36.8.. 9..68..4 7...-5.."),
    "waves": ("У самого моря", 8, 110, 18, 60, "pf", 0.57,
        "1n 3 4j 4m 1n 6 2 5s 6 5.7 4 5",
        "-2.3...5 7....--- -6..48.. 5.4.1... 3..2.-1. 6...3... 4..6..42 1......- 8...6.3. 7.5..... 4.6..8.. 9...5..."),
    "candle": ("В свете свечей", 6, 106, 20, 57, "vc", 0.26,
        "1 4j 2 3 6 4 2 5 4 3 2 5",
        "3.21.. 6....4 2.4.6. 7..53. 6...31 4.6.8. 9..6.4 2....- 68.a.8 7..53. 4.26.. 5...2."),
    "stairs": ("Босиком по лестнице", 8, 196, 32, 63, "pf", 0.18,
        "1 2 3 4 5s 6 4 5 6 2 3 5",
        "1.235.-3 4.-2..61 3.57..5. 68..6.4. -5..4.21 3.68..35 6.-4.8.9 7..5..-- a.8.6..3 42.6..8. 75..3.2. 5...-759"),
    "air": ("Лёгкое дыхание", 8, 98, 16, 62, "fl", 0.61,
        "4j 1 5s 6 4j 1.3 2 5 6 3 4j 5s",
        "--6...8. 5....--- 2..4..5. 3.....-- -4.6...8 7.....5. 6..42... 5....--- 8....6.. 7...3... 4...1.6. 5.....--"),
    "skyline": ("С высоты", 8, 156, 28, 62, "solo", 0.35,
        "6 5 4 1 2 6 5 3 4 6 1 5",
        "-38.6.3. 5..2...7 8...6..4 5...3... 2.46..8. 6.8.a..8 9...7..5 3.....-- 4.8..a.. d..a..86 5...89a. 9.....5."),
    "honey": ("Тёплый ветер", 8, 178, 28, 60, "ny", 0.26,
        "1 5 6 4 2j 1.3 4 5 4 5 6 5",
        "-5.3.1.3 2.5...7. 6.38..65 4..61... 2.4..6.4 35..3..1 4.8..6.4 5..2..-- 68..6..8 75..2..5 3.6.8.3. 2..7..5."),
    "snow": ("Белое кружево", 6, 136, 28, 65, "vib", 0.47,
        "1 4 5 1 6 2 5 1 4 3 2 5",
        "8..53. 4.6..8 7.5.2. 3....- 6.8.a. 9..64. 5.79.7 8...-- a.8.6. 75.3.. 4.6.9. 7..5.."),
}


def arrange(slug, i, t, b, notes, strength):
    low, *u = notes
    if slug == "dew":
        ripple("hp", notes, "012321" if i%2 else "012-32", t, b, .49, 3.8)
        if i >= 8: play("va",u[0],t,b,.22)
    elif slug == "canal":
        play("bass",low,t,3,.63)
        play("bass",low+7 if i%4!=3 else low+12,t+4,2,.48)
        keys("pf",u,t+1.55,1.1,.38)
        keys("pf",u,t+5.55,1.3,.28)
        if i>=4: rhythm(t,b,"--3---3-",.29)
    elif slug == "valley":
        ripple("pf",notes,"01233212" if i%2 else "01234321",t,b,.41,4)
        if i>=3: bed(t,b,notes,strength*.52)
    elif slug == "ribbon":
        play("bass",low,t,2,.57)
        for j in (2,4): keys("pz",u,t+j,.8,.55 if j==2 else .36)
        if i%2: play("pz",u[2]+12,t+5,1,.29)
    elif slug == "june":
        for j in (0,4): play("ny",low+12,t+j,2,.56,-.1)
        for j in (0,3,5.5):
            keys("ny",u,t+j,1.45,.42,.072)
        rhythm(t,b,"22222222" if i%2 else "2-222-22",.24)
        if i>3: rhythm(t,b,"1-3-1-3-",.21)
    elif slug == "hush":
        play("ep",low,t,6,.45)
        for j in (0,4.5):
            keys("ep",u,t+j,3,.42,.11)
        if i>=6: play("pad",u[1],t,b,.38)
    elif slug == "lanterns":
        ripple("hp",notes,"012-32" if i%2 else "0-1321",t,b,.52,3.8)
        play("vc",low+12,t,b,.25)
    elif slug == "horizon":
        play("vc",low+12,t,b,.58)
        play("va",u[0],t+.22,b,.34)
        for j,k in enumerate([1,2]):
            play("vn",u[k],t+j*4,4,.32,.28)
        if i>=4: play("solo",u[2]+12,t+2,5,.31)
        if i>=8: play("vc",low,t+.15,b,.4)
    elif slug == "pears":
        ripple("mb",notes,"012132" if i%2 else "0-2321",t,b,.52)
        if i%4==2: keys("pz",u,t+3,1,.3)
        if i>=8: rhythm(t,b,"2--22-",.26)
    elif slug == "keepsake":
        ripple("vib",notes,"-1-23-" if i%2 else "0-2-1-",t,b,.28,3.5)
        if 4<=i<=15: play("pad",u[0],t,b,.36)
    elif slug == "terrace":
        play("bass",low,t,3.4,.65)
        play("bass",u[0]-12,t+4,2.4,.48)
        for j in [1.32,4,6.6]: keys("ep",u,t+j,1.3,.31)
        for j in [0,2.04,3.36,4,6.04,7.36]:
            play("kit",2,t+j,.52,.056 if j%2==0 else .094)
        rhythm(t,b,"--3---3-",.2)
    elif slug == "waves":
        ripple("pf",notes,"0--1-23-" if i%2 else "01-2--3-",t,b,.38,5)
        if i>5: keys("pad",u,t,b,.41,.38)
    elif slug == "candle":
        ripple("ny",notes,"021312" if i%2 else "012-32",t,b,.39,3)
        if i%4==1: keys("ny",[x+12 for x in u],t+4,2,.28,.13)
    elif slug == "stairs":
        for j in (0,3,4,7):
            play("pf",low+(12 if j in (3,7) else 0),t+j,1.4,.47)
        for j in (1,4,6): keys("pf",u,t+j,1.3,.29)
        if i>=4: rhythm(t,b,"--4---4-",.35)
        if i>=12: play("pz",u[2]+12,t+4,1,.38)
    elif slug == "air":
        keys("pad",u,t,b,.55,.13)
        play("pad",low+12,t,b,.62)
        if i%2: play("vib",u[-1]+12,t+6,3,.17,.31)
    elif slug == "skyline":
        bed(t,b,notes,strength*.59)
        if i>=4: ripple("pz",notes,"012-32-1",t,b,.4)
        if i>=8:
            rhythm(t,b,"1---1-1-" if i%4!=3 else "1----1-1",.43)
            play("vc",low,t,b,.5)
    elif slug == "honey":
        ripple("ny",notes,"0123-213" if i%2 else "012-3123",t,b,.45,2.2)
        keys("ny",u,t+4,2,.36,.065)
        if i%2: play("gl",u[1]+24,t+6,2,.31)
        if i>7: play("bass",low,t,3,.34)
    elif slug == "snow":
        keys("vn",[u[1],u[2]],t,b,.4,.24)
        play("vc",low+12,t,b,.38)
        if i>=4: ripple("hp",notes,"01-23-",t,b,.31,3)


def render(slug, destination):
    global root, step, rng, bus
    title, b, tempo, bars, root, lead, wet, chords, tune = PIECES[slug]
    step = 60/tempo
    rng = np.random.default_rng(837+list(PIECES).index(slug))
    bus = np.zeros((int((bars*b*step+2)*SR),2), dtype="f")
    if slug == "waves":
        sec = np.arange(len(bus))/SR
        for side in (0,1):
            wind = band(rng.normal(size=len(bus)), 110, 1200)
            bus[:,side] += .017*wind*(.72+.48*np.cos(sec*.91+side*.31)+.17*np.sin(sec*2.7))
    chords, tune = chords.split(), tune.split()
    assert len(chords)==len(tune) and all(len(m)==b for m in tune)
    for i in range(bars):
        k = i if i<12 else (i-12)%8
        t = i*b
        if i==bars-1:
            keys("hp" if lead in {"gl","fl","solo","vn","ob"} else "ny" if slug in {"june","candle","honey"} else "pf",
                 chord("1n"),t,b,.43,.115)
            play(lead,scale(1 if lead in {"cl","vc","pf","ny"} else 8),t,b*.72,.37)
            break
        if i==bars-2: k=7
        notes = chord(chords[k])
        strength = .72+.34*np.sin(np.pi*i/bars)
        if i==bars-2:
            notes = chord("5")
        arrange(slug,i,t,b,notes,strength)
        part = lead
        if 8<=i<12:
            part = {"canal":"pf", "valley":"vn", "ribbon":"cl", "pears":"mb",
                    "june":"fl", "stairs":"cl", "terrace":"vib", "honey":"gl",
                    "skyline":"pf","lanterns":"pf","hush":"ep"}.get(slug,lead)
        shift = -12 if part=="vc" else 12 if part=="gl" else 0
        if i>=12 and k<4 and part=="pf" and slug in {"valley","waves","stairs"}: shift+=12
        if i==bars-2:
            phrase = "5.72.." if b==6 else "5..7.2.."
        else:
            phrase = tune[k]
        for j,c in enumerate(phrase):
            if c in ".-": continue
            d = int(c,16)
            length = 1
            while j+length<b and phrase[j+length]==".": length+=1
            swing = .29 if j%2 and slug in {"canal","terrace"} else 0
            key = scale(d)+shift
            if part=="fl" and key<65: key+=12
            if part=="gl" and key>89: key-=12
            level = (.62 if part in {"ny","pf","vib","mb","ep"} else .76)*strength
            play(part,key,t+j+swing,length*.93,level)
            if 12<=i<bars-2 and length>=2 and slug in {"skyline","valley","snow","horizon"}:
                play("hp",key-12,t+j+.06,2,.29)
            if i>=12 and length>=2 and part in {"cl","ob","fl","solo"} and k%2:
                play("pf",key-12,t+j+.16,2,.2,-.22)
    master(slug,title,wet,destination)


if __name__ == "__main__":
    for key in sys.argv[1:] or PIECES:
        render(key, ROOT/"public"/"vowly"/"audio")
