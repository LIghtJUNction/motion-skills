#pragma once
#include "geometry.h"
// Paint in undeformed skin coordinates. The same UV stays on the wing for the whole stroke.
inline V pigment(float x, float z, float top) {
    float a = fabsf(x), u = a * .111111f, v = .5f - z * .125f;
    float f = fbm(1.9f * a, 1.9f * z), swirl = fbm(1.4f * a + f, 1.1f * z - f, 4);
    float vein = a * 1.27f + z * .47f + swirl * 1.23f + .15f * sinf(4 * a - 2 * z);
    float ripple = sq(sinf(vein * 16)), gold = bell((fract(vein) - .5f) * 42);
    float neb = smooth(.33f, .79f, f * .5f + swirl * .5f + .09f * sinf(vein * 4.3f));
    V c = mix(V{.008f, .021f, .046f}, V{.035f, .46f, .6f}, neb * neb);
    c += V{.14f, .055f, .22f} * (smooth(.3f, .8f, swirl) * (1 - neb));
    c = c * (.8f + .2f * ripple);
    float edge = 1 - fabsf(top);
    float bulk = smooth(2.7f, .6f, a);
    c += V{.1f, .58f, .6f} * (sq(edge) * .57f);
    c += V{1.65f, .73f, .2f} * (gold * (.12f + neb * .48f) * smooth(.4f, 1.6f, a));
    // Paired clasper markings and fanlike strings of pearls.
    float sweep = v + .11f * sinf(3.5f * u + 1) - .22f * u;
    float s = (sweep - .46f) * 7.5f + .25f * sinf(5 * u + 1.5f);
    float q = fract(s) - .5f;
    float chain = fract(a * 5.5f + floorf(s) * .5f) - .5f;
    float dotField = bell(q * 12) * bell(chain * 5);
    float mantle = bell((a - 1.21f + .42f * cosf(4 * v) - .23f * sinf(7 * v)) * 8);
    float border = smooth(.82f, .998f, edge);
    float mark =
        dotField * smooth(.95f, 2.3f, a) + mantle * smooth(.05f, .32f, v) * smooth(.8f, .53f, v);
    V pearl = {.34f, 1.65f, 2.3f};
    c += pearl * (mark * 1.5f + .1f * bell(q * 19) + border * .8f);
    for (int i = 0; i < 3; i++) {
        float p = a * (4 << i), r = z * (4 << i), seed = hash2(int(p), int(floorf(r)));
        float spark = sq(fract(p) - .25f - .5f * fract(seed * 17)) +
                      sq(fract(r) - .25f - .5f * fract(seed * 29));
        c += mix(pearl, V{5.2f, 2.8f, .8f}, smooth(.87f, .96f, seed)) *
             (smooth(.67f, .99f, seed) * expf(-spark * (55 + 18 * i)));
    }
    if (top < 0) {
        float gill = bell((fract(z * 2.75f - .46f * a * a) - .48f) * 6) * smooth(-.32f, .1f, z) *
                     smooth(2.f, 1.55f, z) * smooth(.47f, .71f, a) * smooth(1.7f, 1.37f, a);
        c += V{.26f, .49f, .52f} * (bulk * (.68f + .3f * f) * (1 - gill));
    }
    return c;
}
struct Stroke {
    static constexpr int N = 160;
    V span[N + 1];
    float phase;
    explicit Stroke(float seconds) : phase(seconds * pi * .5f + .55f) {
        // Integrate tangent angles along arc length to keep the outer tips from stretching.
        for (int i = 0; i < N; i++) {
            float a = (i + .5f) / N;
            float slope =
                1.19f * smooth(.06f, .76f, a) * sinf(phase - 2.35f * a + .33f) + .12f * a;
            span[i + 1] = span[i] + V{cosf(slope), sinf(slope), 0} * (9.f / N);
        }
    }
    V surface(float u, float angle, V *uv = nullptr) const {
        float a = fabsf(u), h = cosf(angle), v = sinf(angle), side = u < 0 ? -1.f : 1.f;
        float nose = 2.92f - .22f * bell(a * 11) - 4.68f * powf(a, 1.48f);
        float back = -1.84f - 2.25f * expf(-a * 5.1f) + .95f * sinf(pi * a) - .08f * a;
        float z = mix(back, nose, .5f + .5f * h);
        float thick = (.745f * bell(a * 4.25f) + .23f * (1 - a) + .015f) * v * (1 + .25f * h);
        int i = min(N - 1, int(a * N));
        V p = mix(span[i], span[i + 1], a * N - i);
        float twist = (1 - h) * (.26f * sinf(phase - 2.7f * a - 1.3f) + .08f) *
                      smooth(.08f, .6f, a) * smooth(1.02f, .84f, a);
        float y = p.y + thick + .17f * bell(a * 4) * sinf(phase + z * .68f) + twist;
        if (uv)
            *uv = {u * 9, z, v};
        return {side * p.x, y, z};
    }
};
inline Mesh manta(float seconds, bool hero = true) {
    Mesh mesh;
    Stroke stroke(seconds);
    float phase = stroke.phase;
    mesh.grid(
        hero ? 240 : 42, hero ? 96 : 16, Skin,
        [&](V &st) { return stroke.surface(2 * st.x - 1, tau * st.y, &st); }, true);
    for (float sign : {-1.f, 1.f}) {
        // Rolled cephalic fins flank a recessed mouth.
        auto lobe = [&](float t) {
            return V{sign * (1.25f + .27f * sinf(pi * t) - .14f * t),
                     .08f - .38f * t + .16f * sinf(phase + 2 + t), 1.82f + 2.21f * t};
        };
        mesh.grid(
            hero ? 34 : 10, hero ? 24 : 8, Onyx,
            [&](V &st) {
                float t = st.x, b = st.y * tau, r = .46f * sqrtf(1.001f - t);
                return lobe(t) + rotZ(V{r * cosf(b), r * .69f * sinf(b), 0}, sign * t * 1.9f);
            },
            true);
        if (hero) {
            mesh.tube(
                36, 8, Gold,
                [&](float t) {
                    return lobe(t) + rotZ(V{0, .326f * sqrtf(1.001f - t), 0}, sign * t * 1.9f);
                },
                [](float t) { return .033f * (1.01f - t); });
            V eye = {1.59f * sign, .11f + .16f * sinf(phase + 2), 2.32f};
            mesh.ball(eye, {.31f, .24f, .34f}, Onyx, 24);
            mesh.ball(eye + V{.18f * sign, .025f, .13f}, {.146f, .147f, .154f}, Gold, 20);
            mesh.ball(eye + V{.222f * sign, .036f, .16f}, {.118f, .117f, .126f}, Eye, 20);
            mesh.ball(eye + V{.32f * sign, .098f, .176f}, {.037f, .037f, .037f}, Lumen);
        }
        for (int j = 0; j < (hero ? 3 : 1); j++) {
            float angle = j == 0 ? 0.f : j == 1 ? pi : .31f;
            mesh.tube(
                hero ? 108 : 24, hero ? 8 : 4, j == 1 ? Lumen : Gold,
                [&](float t) { return stroke.surface(sign * (.15f + .849f * t), angle); },
                [&](float t) { return (j == 2 ? .014f : .035f) * (.35f + sinf(t * 2.78f)); });
        }
    }
    if (hero)
        mesh.tube(
            32, 10, Onyx,
            [&](float t) { return stroke.surface((t - .5f) * .27f, -.08f) + Z * .018f; },
            [](float t) { return .064f + .04f * sinf(t * pi); });
    auto tail = [&](float t) {
        return V{1.26f * t * sinf(phase - t * 4),
                 -.23f + .68f * t * sinf(phase - 2.9f - t * 5) + .14f * sinf(phase - 2.1f),
                 -3.12f - t * 10.3f};
    };
    mesh.tube(hero ? 124 : 18, hero ? 12 : 5, Onyx, tail,
              [](float t) { return .22f * expf(-8 * t) + .084f - .063f * t; });
    if (hero) {
        for (int i = 1; i < 36; i++) {
            float t = i / 36.f, r = .22f * expf(-8 * t) + .105f - .063f * t;
            mesh.ball(tail(t), {r, r, r * .83f}, i % 4 ? Gold : Lumen, 10);
        }
        mesh.ball(tail(1), {.086f, .086f, .18f}, Lumen);
        // The small dorsal fin sweeps back into the flexible tail root.
        mesh.grid(
            22, 16, Onyx,
            [&](V &st) {
                float t = st.x, a = st.y * tau;
                return V{.18f * (1 - t) * sinf(a), .4f + 1.07f * t + .16f * sinf(phase - 1.55f),
                         -2.38f - t * 1.6f + .96f * sq(1 - t) * cosf(a)};
            },
            true);
    }
    return mesh;
}
