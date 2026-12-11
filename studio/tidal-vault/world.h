#pragma once
#include "../../skills/motion-skills/scripts/surface-events.h"
#include "manta.h"
constexpr V sunColor{1.f, .49f, .17f};
const V sun = unit({.06f, .273f, 1.f});
constexpr V spaceBlue{.007f, .017f, .05f};
struct Texture {
    int w, h;
    vector<V> buf;
    explicit Texture(int a, int b) : w(a), h(b), buf(a * b) {}
    V sample(float x, float y) const {
        int i = int(floorf(x)), j = int(floorf(y));
        x -= i;
        y -= j;
        i &= (w - 1);
        j &= (h - 1);
        int k = (i + 1) & (w - 1), l = (j + 1) & (h - 1);
        return mix(mix(buf[j * w + i], buf[j * w + k], x), mix(buf[l * w + i], buf[l * w + k], x),
                   y);
    }
};
inline V skyColor(V d, float az, float alt) {
    float r = len(d - sun), h = max(.001f, d.y), edge = r - .145f;
    V dawn = mix(V{.52f, .275f, .205f}, V{.93f, .407f, .155f}, bell(r * 1.8f));
    V c = mix(dawn, V{.032f, .083f, .16f}, smooth(-.12f, .37f, h));
    c = mix(c, spaceBlue, smooth(.21f, .62f, h));
    float x = d.x * 3.4f, z = d.z * 3.4f;
    float mist = fbm(x * 1.6f + 6, h * 7 + z, 6);
    float wisps = fbm(x + mist * 2, z + h * 2, 6);
    c += V{.07f, .19f, .27f} * (smooth(.46f, .8f, wisps) * smooth(.2f, .7f, h));
    // Oblique, filamentary star belt.
    float belt = bell((d.x * .36f + h - .54f + .15f * (mist - .5f)) * 7);
    c += V{.22f, .21f, .35f} * (belt * sq(smooth(.25f, .8f, mist)));
    float star = hash2(int((az + pi) * 873), int((alt + pi) * 873));
    if (star > .997f)
        c += mix(V{.55f, .74f, 1}, V{1, .59f, .26f}, fract(star * 834)) *
             (smooth(.12f, .44f, h) * .86f * (1 + belt * 3) * powf((star - .997f) / .003f, 8));
    // Backlit cirrus and broken cloud banks, in a single environment for all views.
    float scale = 1.f / (h + .095f), cx = x * .74f * scale, cz = z * .74f * scale;
    float ridge = fbm(cx * .44f, cz * .44f, 5);
    float cloud = fbm(cx + 2.7f * ridge, cz + ridge, 7);
    float value = cloud + .34f * (ridge - .55f) + .06f * mist;
    float mask = smooth(.425f, .63f, value) * smooth(.65f, .16f, h);
    float depth = smooth(.54f, .77f, value);
    V silver = mix(V{.44f, .284f, .255f}, V{1.55f, .645f, .24f}, bell(r * 2.1f));
    c = mix(c, mix(silver, V{.047f, .052f, .105f}, .28f + .72f * depth) * (.36f + 1.52f * cloud),
            mask);
    float theta = atan2f(d.x - sun.x, d.y - sun.y);
    float corona = fbm(4 * sinf(theta), 4 * cosf(theta) + r * 1.4f, 6);
    c += sunColor * (.48f * bell(r * 2.95f) + .6f * bell(edge * 13.f) * (.32f + corona));
    if (edge < 0) {
        float craters = fbm(d.x * 36, d.y * 36);
        c = mix(V{.015f, .013f, .032f}, V{.24f, .075f, .038f}, sq(sat((.29f - d.y) * 6)) * .8f);
        c = c * (.7f + craters * .52f) + V{.034f, .077f, .104f} * (craters * .15f);
    }
    c += V{1, .73f, .37f} *
         ((1 + corona * 2) * (.38f * bell(edge * 80) + 3.4f * bell(edge * 480)));
    c += V{1, .75f, .45f} * (22 * bell(len(d - unit(sun + V{.108f, -.102f, 0})) * 94));
    // Distant ridges fade toward the waterline.
    for (int i = 0; i < 3; i++) {
        float freq = 6 + i * 3.f;
        float m = fbm(d.x * freq + i * 11, d.z * freq - i * 7, 7);
        float ridgeH =
            (.16f - .042f * i) * (.08f + 1.9f * sq(m)) * (.18f + .82f * smooth(.06f, .6f, r));
        if (h < ridgeH)
            c = mix(V{.058f, .065f, .118f}, dawn, (.56f - .19f * i) + .12f * (1 - h / ridgeH));
    }
    return mix(c, dawn, .39f * bell(h * 45)) * V{.84f, .84f, .97f};
}
struct Atlas {
    Texture sky{4096, 1024}, paint{2048, 1024}, waves{512, 512};
    Atlas() {
#pragma omp parallel for schedule(dynamic)
        for (int j = 0; j < sky.h; j++) {
            float h = (pi * .5f) * j / sky.h;
            for (int i = 0; i < sky.w; i++) {
                float a = (i / float(sky.w) - .5f) * tau;
                sky.buf[j * sky.w + i] =
                    skyColor({sinf(a) * cosf(h), sinf(h), cosf(a) * cosf(h)}, a, h);
            }
        }
#pragma omp parallel for
        for (int j = 0; j < paint.h; j++)
            for (int i = 0; i < paint.w; i++) {
                float z = 10.f * (j % 512) / 512 - 5;
                float x = 20.f * i / 2048 - 10, a = fabsf(x) / 9;
                float front = 2.92f - .22f * bell(a * 11) - 4.68f * powf(a, 1.48f);
                float rear = -1.84f - 2.25f * expf(-a * 5.1f) + .95f * sinf(pi * a) - .08f * a;
                float top = sqrtf(
                    max(.00001f, 1 - sq(2 * sat((z - rear) / max(.01f, front - rear)) - 1)));
                paint.buf[j * paint.w + i] = pigment(x, z, j >= 512 ? top : -top);
            }
        // Periodic height derivatives keep the reflection field continuous over tile edges.
        auto height = [](float u, float v) {
            float h = 0;
            for (int j = 0; j < 6; j++) {
                float k = 1 << j;
                float x = u * k, y = v * k;
                h += mix(mix(noise(x, y), noise(x - k, y), u),
                         mix(noise(x, y - k), noise(x - k, y - k), u), v) *
                     powf(.54f, j);
            }
            return h;
        };
#pragma omp parallel for
        for (int j = 0; j < 512; j++)
            for (int i = 0; i < 512; i++) {
                float x = i / 512.f, y = j / 512.f;
                waves.buf[j * 512 + i] = {height(x + .001f, y) - height(x - .001f, y),
                                          height(x, y + .001f) - height(x, y - .001f), 0};
            }
    }
    V env(V d) const {
        float a = atan2f(d.x, d.z);
        return sky.sample((a / tau + .5f) * sky.w, min(1022.f, asinf(sat(d.y)) * 651.9f));
    }
    V normal(float x, float z, float t, float dist) const {
        V q = waves.sample(x * 34 + t * 9, z * 78 + t * 16);
        V r = waves.sample(z * 218 - t * 19, x * 127 + t * 12);
        V s = waves.sample(x * 463 - z * 84 + t * 21, z * 701 + t * 34);
        float fall = 1.f / (1.f + dist * .024f);
        return unit({(q.x * 5 + r.y * 1.9f + s.x * fall) * fall, 1,
                     (q.y * 9 + r.x * 3.3f + s.y * fall * 2) * fall});
    }
};
inline V flight(float t) {
    return {1.6f * sinf(t * .41f),
            6.1f + 1.3f * sinf(t * .58f) + .37f * sinf(t * 1.57f) + 3.9f * smooth(17, 24, t) -
                .29f * bell((t - 7.4f) * 2.2f) + 1.31f * bell((t - 11.2f) * 1.55f) -
                .635f * bell((t - 15.6f) * 2.1f) - .17f * bell((t - 19.4f) * 2.5f),
            t * 4.4f};
}
inline float roll(float t) {
    return .23f * sinf(t * .85f) - .46f * bell((t - 10.8f) * .68f) +
           .19f * bell((t - 16.4f) * .77f);
}
inline V placement(V point, float t) {
    return flight(t) +
           rotY(rotZ(rotX(point, -.11f * cosf(t * .58f)), roll(t)), .145f * cosf(.41f * t));
}
inline V wingTip(float t, float sign) {
    return placement(Stroke(t).surface(sign * .999f, pi), t);
}
struct Touch {
    V pos;
    float time;
};
// Sample downward crossings once, so seeking to a new frame preserves the previous wakes.
inline vector<Touch> waterEntries(int rate = 100) {
    vector<Touch> entries;
    for (float side : {-1.f, 1.f}) {
        motion::surfaceEntries(
            24 * rate, 1.f / rate, [&](float t) { return wingTip(t, side); },
            [](V p, float) { return p.y; }, [&](V p, float t) { entries.push_back({p, t}); });
    }
    return entries;
}
inline Mesh swimmers(float t) {
    Mesh all;
    auto body = manta(t);
    all.append(body, flight(t), 1, .145f * cosf(.41f * t), roll(t), -.11f * cosf(t * .58f));
    for (int i = 0; i < 15; i++) {
        float sign = i % 2 ? -1 : 1;
        float off = rnd(98 + i);
        float z = 16 + rnd(65 + i) * 29;
        V c{sign * (4.f + 6.3f * off + 2.4f * sinf(t * .4f + i) + smooth(17, 24, t) * 10 * off),
            4.5f + 5 * rnd(i * 717) + sinf(t * .92f + i) + 9 * smooth(14, 23.5f, t),
            z + t * 4.12f + smooth(12, 17, t) * 3};
        all.append(manta(t * (1.3f + off * .32f) + i * 1.27f, false), c,
                   .132f + .176f * rnd(i + 718), -.26f * sign, .46f * cosf(i + t * .64f), -.13f);
    }
    return all;
}
inline Mesh architecture() {
    Mesh mesh;
    // Chamfered voussoirs, recessed bands and a fine brass rail.
    auto hoop = [&](V c, float radius, float tilt, float yaw, int count, float start, float end,
                    bool broken) {
        auto coord = [&](float a, float r, float z) {
            return c + rotY(rotX(V{cosf(a) * r, sinf(a) * r, z}, tilt), yaw);
        };
        float w = radius * .073f;
        for (int j = 0; j < count; j++) {
            float seed = rnd(710 * j + count);
            if (broken && seed < .15f)
                continue;
            float a = mix(start, end, (j + .006f) / count),
                  b = mix(start, end, (j + .994f) / count);
            float r = radius + (seed - .45f) * w * (broken ? .8f : .09f);
            auto segment = [&](float off, float rw, float depth, unsigned m) {
                std::array<V, 8> section = {V{1, .84f, 0}, {.84f, 1, 0},   {-.84f, 1, 0},
                                            {-1, .84f, 0}, {-1, -.84f, 0}, {-.84f, -1, 0},
                                            {.84f, -1, 0}, {1, -.84f, 0}};
                mesh.grid(
                    4, 8, m,
                    [&](V &st) {
                        V q = section[int(st.y * 8)];
                        return coord(mix(a, b, st.x), r + off + q.x * rw, q.y * depth);
                    },
                    true);
                for (float angle : {a, b})
                    mesh.grid(
                        1, 8, m,
                        [&](V &st) {
                            V q = section[int(st.y * 8)];
                            return coord(angle, r + off + q.x * rw * st.x, q.y * depth * st.x);
                        },
                        true);
            };
            segment(0, w, w * 1.22f, Stone);
            segment(-.81f * w, w * .067f, w * 1.25f, Bronze);
            if (j % 4 == 1)
                segment(.48f * w, w * .21f, w * 1.26f, Bronze);
            if (j % 3 == 0)
                mesh.ball(coord(a, r - w * 1.15f, 0), white * (w * .095f), Lamp, 8);
        }
        for (int j = 0; j < 3; j++)
            mesh.tube(
                170, 8, j == 1 ? Lamp : Bronze,
                [&](float t) {
                    return coord(mix(start, end, t), radius + w * (j == 0 ? 1.33f : -1.28f),
                                 w * (j == 1 ? -.7f : .78f));
                },
                [&](float) { return w * (j == 1 ? .025f : .065f); });
    };
    hoop({0, 1, -12}, 16, .21f, .12f, 44, -.23f, 3.41f, false);
    hoop({0, 1, 22}, 19.6f, -.28f, -.17f, 57, -.24f, 3.31f, false);
    hoop({-3, 2, 69}, 18, .04f, .15f, 62, -.3f, 3.4f, false);
    hoop({2, 1, 89}, 20.8f, -.38f, -.33f, 47, -.24f, 3.32f, true);
    for (int i = 0; i < 14; i++) {
        float s = i % 2 ? -1 : 1, r = 6 + rnd(i + 121) * 15;
        hoop({s * (r + 17 + 17 * rnd(i + 92)), rnd(i + 24) * 6 - 3, -28 + i * 14.f}, r,
             (rnd(i + 69) - .5f) * 1.45f, s * (rnd(i + 55) * .78f + .25f), 29 + i, -.46f, 3.56f,
             true);
    }
    return mesh;
}
