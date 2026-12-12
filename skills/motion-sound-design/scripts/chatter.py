#!/usr/bin/env python3
"""Render nonverbal character turns to PCM and a sample-aligned animation track."""
import argparse
import json
import math
import random
import sys
import wave
from array import array
from pathlib import Path

RATE = 48000
# Phase colour, 2nd/3rd partial, breath, transient, pitch excursion, projection
VOICES = {
    "puff": (.42, .39, .21, .105, .32, .47, 1.0),
    "round": (.25, .23, .07, .053, .19, .33, 1.06),
    "reed": (.59, .50, .36, .073, .47, .27, .87),
    "hush": (.26, .19, .09, .40, .10, .19, .65),
    "skip": (.36, .32, .31, .06, .40, .62, .91),
}
# Semitones at the beginning, centre and end of a thought, final time stretch
INFLECTIONS = {
    "ask": (-1, -3, 5, 1.46), "retort": (-1, 3, -4, 1.62),
    "mutter": (0, -1, -5, 1.3), "rush": (1, 4, 2, .86),
    "laugh": (5, 2, -4, 1.21), "wonder": (-2, 4, 1, 1.77),
    "echo": (2, -2, -1, 1.14),
}


def number(v, lo, hi, key):
    if type(v) not in (int, float) or not lo <= v <= hi:
        raise ValueError(f"{key} outside [{lo}, {hi}]")
    return v


def choose(line, key, options):
    val = line.get(key)
    if not isinstance(val, str) or val not in options:
        raise ValueError(f"choose {key} from {', '.join(options)}")
    return val


def ease(x):
    x = min(1., max(0., x))
    return x*x*(3-2*x)


def plan(data):
    """Expand unequal syllables. Contacts use half-open sample intervals."""
    if not isinstance(data, dict) or not isinstance(data.get("lines"), list) or not data["lines"]:
        raise ValueError("supply nonempty lines")
    length = round(RATE*number(data.get("seconds"), .05, 300, "seconds"))
    notes, ids, ends = [], set(), {}
    for line in data["lines"]:
        if not isinstance(line, dict):
            raise ValueError("each line must be an object")
        uid, who = line.get("id"), line.get("actor")
        if any(not isinstance(s, str) or not s.strip() for s in (uid, who)) or uid in ids:
            raise ValueError("give each line a unique id and a named actor")
        ids.add(uid)
        rng = random.Random(uid)
        voice = choose(line, "voice", VOICES)
        intent = choose(line, "intent", INFLECTIONS)
        start = number(line.get("at"), 0, 300, "at")
        span = number(line.get("span"), .065, 15, "span")
        if round((start + span) * RATE) > length:
            raise ValueError(f"{uid}: line extends beyond timeline")
        base = number(line.get("hz"), 125, 730, "hz")
        count = line.get("beats")
        if type(count) is not int or not 1 <= count <= 40:
            raise ValueError("beats must be an integer in [1, 40]")
        gain = number(line.get("gain", 1), .05, 1.6, "gain")
        pan = number(line.get("pan", 0), -.85, .85, "pan")
        lead, turn, end, stretch = INFLECTIONS[intent]
        widths = [rng.uniform(.76, 1.15) for _ in range(count)]
        widths[-1] *= stretch
        gaps = [rng.uniform(.12, .37) for _ in range(count-1)] + [0]
        if count > 4:
            gaps[count//2-1] += .51
        scale = span / (sum(widths) + sum(gaps))
        offset = 0.
        for i, (width, gap) in enumerate(zip(widths, gaps)):
            u = i / max(1, count-1)
            semitones = lead*(1-u)+end*u + (turn-(lead+end)/2)*4*u*(1-u)
            pitch = base * 2**((semitones + rng.uniform(-1, 1))/12)
            last = i == count-1
            bend = (.44 if intent == "ask" else -.21 if intent == "mutter" else -.10) if last else rng.uniform(-.16, .12)
            a = start + offset*scale
            b = start + span if last else a + width*scale
            if "notes" in line:
                manual = line["notes"]
                if not isinstance(manual, list) or len(manual) != count:
                    raise ValueError("notes must match beats")
                n = manual[i]
                if not isinstance(n, list) or len(n) != 4:
                    raise ValueError("use [offset, duration, hz, bend] for each note")
                a = start + number(n[0], 0, span, "offset")
                b = a + number(n[1], .048, 1.25, "duration")
                pitch = number(n[2], 95, 1100, "pitch")
                bend = number(n[3], -.48, .75, "bend")
            s, e = round(a*RATE), round(b*RATE)
            if e > length or e > round((start+span)*RATE) or s < ends.get(who, 0):
                raise ValueError(f"{uid}: out of range, out of order or same-actor overlap")
            if not .048*RATE <= e-s <= 1.25*RATE:
                raise ValueError(f"{uid}: adjust span or beats, need 48–1250 ms per sound")
            ends[who] = e
            notes.append(dict(id=uid, actor=who, index=i, voice=voice, intent=intent,
                              start=s, stop=e, hz=round(pitch, 3), bend=round(bend, 4),
                              pan=pan, gain=gain*(1 if last else rng.uniform(.76, .98)),
                              roundness=round(rng.uniform(.05, .96), 3)))
            offset += width+gap
    return length, notes


def sound(n):
    """A breath, a curved pitch and a consonant-like edge share one gesture."""
    colour, two, three, breath, edge, arc, projection = VOICES[n["voice"]]
    rng = random.Random(f"{n['id']}:{n['index']}")
    count = n["stop"] - n["start"]
    duration = count/RATE
    crest = min(.060, duration*.37)
    attack = min(.019, duration*.20)
    width = min(.050, duration*.31)
    phase = lo = mid = hi = 0.
    values = array("f")
    for i in range(count):
        t, u = i/RATE, i/(count-1)
        f = .77 + arc*math.exp(-((t-crest)/width)**2)
        f += .042*math.sin(63*t) + n["bend"]*ease((u-.21)/.77)
        phase += math.tau*n["hz"]*f/RATE
        v = math.sin(phase + colour*math.sin(phase))
        v += two*math.sin(2*phase) + three*math.sin(3*phase)
        x = rng.uniform(-1, 1)
        lo += .055*(x-lo)
        mid += .21*(x-mid)
        hi += .60*(x-hi)
        v += breath*6.2*(mid-lo)
        v *= ease(t/attack)*ease((1-u)/.47)
        v += edge*(hi-lo)*math.exp(-t/.010)*ease(t/.0007)*ease((1-u)/.1)
        values.append(v*projection*n["gain"])
    # Locate the strongest short energy window, independent of the random noise peak.
    step = RATE//200
    anchor = max(range(0, count, step),
                 key=lambda a: sum(v*v for v in values[a:a+step]))
    n["anchor"] = n["start"] + min(count-1, anchor+step//2)
    n["attack"] = round(attack*RATE)
    return values


def collide(left, right):
    a, b = Path(left), Path(right)
    return a.resolve() == b.resolve() or (a.exists() and b.exists() and a.samefile(b))


def render(data, output, cues):
    if collide(output, cues):
        raise ValueError("choose two different outputs")
    length, notes = plan(data)
    buf = array("f", [0.])*(length*2)
    for n in notes:
        angle = (1+n["pan"])*math.pi/4
        l, r = math.cos(angle), math.sin(angle)
        for j, x in enumerate(sound(n), n["start"]):
            buf[2*j] += l*x
            buf[2*j+1] += r*x
    factor = min(.45, .88/max(1.e-9, max(map(abs, buf))))
    pcm = array("h", (round(32767*factor*x) for x in buf))
    if sys.byteorder != "little":
        pcm.byteswap()
    with wave.open(str(output), "wb") as wav:
        wav.setparams((2, 2, RATE, length, "NONE", "not compressed"))
        wav.writeframes(pcm.tobytes())
    info = {"rate": RATE, "frames": length, "scale": factor, "notes": notes}
    Path(cues).write_text(json.dumps(info, indent=2, ensure_ascii=False)+"\n", encoding="utf-8")
    return info


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("plan", type=Path)
    cli.add_argument("wav", type=Path)
    cli.add_argument("cues", type=Path)
    args = cli.parse_args()
    try:
        if collide(args.plan, args.wav) or collide(args.plan, args.cues):
            raise ValueError("choose distinct input and output paths")
        render(json.loads(args.plan.read_text(encoding="utf-8")), args.wav, args.cues)
    except (OSError, ValueError) as exc:
        cli.error(str(exc))


if __name__ == "__main__":
    main()
