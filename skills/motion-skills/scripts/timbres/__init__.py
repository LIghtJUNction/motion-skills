"""Motion Skills · dry, reproducible voices. No external samples or effects."""
import io
from math import isfinite
import wave
from typing import NamedTuple

import numpy as np

from . import acoustic, electric, imaginary


SR = 48000


class Voice(NamedTuple):
    name: str
    model: object
    register: tuple
    sound: str


# Order defines listening numbers. Append new voices without renumbering a review.
BANK = {
    "cedar": Voice("雪松尼龙弦", acoustic, (40, 79), "拨弦先擦过指腹，木箱的低音跟着浮出来。"),
    "moth": Voice("蝶骨琴", imaginary, (48, 79), "两片带细齿的翼刮过琴桥，密集的摩擦渐渐舒展开。"),
    "reed": Voice("低音单簧管", acoustic, (34, 72), "起音带一点簧片声，长音空心，重吹时变厚。"),
    "orbit": Voice("引力膜", imaginary, (35, 69), "两层膜一升一降滑向同音，下面还拖着低八度。"),
    "tine": Voice("簧片电钢", electric, (33, 84), "重按时先冒出一点硬边，留下轻微摇摆的长音。"),
    "bamboo": Voice("气声竹笛", acoustic, (60, 88), "气流先过吹孔，音高从略低处贴上来。"),
    "fold": Voice("折光轮", imaginary, (43, 75), "转轮依次遮住不同泛音，松键时轮子短暂倒转。"),
    "velvet": Voice("无品贝斯", electric, (28, 55), "指尖压弦后才站稳音高，低音里有一层轻微的鼻音。"),
    "cloud": Voice("雾籽笙", imaginary, (48, 84), "一口气分给许多微小的管子，松键后音高慢慢散开。"),
    "rosewood": Voice("玫瑰木马林巴", acoustic, (45, 84), "槌头触木的短响先退去，低沉的管腔声多留一会儿。"),
    "cello": Voice("近弓大提琴", acoustic, (36, 72), "弓毛先咬住弦，长音站稳后才开始揉弦。"),
    "vesper": Voice("鲸喉风箱", imaginary, (33, 69), "两个喉腔一张一合，持续按住一个音也会变换口型。"),
    "mute": Voice("闷音电吉他", electric, (40, 76), "掌根压着弦，拨片一过，音就迅速收住。"),
    "felt": Voice("毡槌钢琴", acoustic, (36, 88), "软槌落下，多根琴弦在衰减中带出轻微拍频。"),
    "undertow": Voice("逆潮弦", imaginary, (43, 81), "两束弦在松键的瞬间合拢，声音在句尾最强。"),
    "bronze": Voice("手碟", electric, (50, 81), "指腹落在钢面上，音区两侧振动的速度略有差异。"),
}


def note(voice, midi, seconds, velocity=.75, sr=48000, seed=0):
    """Return one mono float array including the natural tail. MIDI may be fractional."""
    if voice not in BANK:
        raise ValueError(f"Unknown instrument {voice!r}. Choose one from list.")
    for label, value, low, high in (("midi", midi, 24, 96), ("seconds", seconds, .04, 12),
                                    ("velocity", velocity, 0, 1), ("sr", sr, 24000, 96000)):
        if type(value) not in (int, float) or not isfinite(value) or not low <= value <= high:
            raise ValueError(f"{label} must be in [{low}, {high}]")
    if type(sr) is not int or type(seed) is not int or seed < 0:
        raise ValueError("Sample rate and seed must be nonnegative integers")
    hz = 440 * 2 ** ((midi - 69) / 12)
    return BANK[voice].model.render(voice, hz, seconds, velocity, sr, np.random.default_rng(seed))


def pcm(y):
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as w:
        w.setparams((1, 2, SR, 0, 'NONE', ''))
        w.writeframes(np.rint(np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
    return buf.getvalue()
