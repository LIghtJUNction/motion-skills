#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <stdexcept>
#include <vector>
using std::max;
using std::min;
using std::vector;
constexpr float pi = 3.14159265f, tau = pi * 2;
struct V {
    float x = 0, y = 0, z = 0;
    V operator+(V b) const { return {x + b.x, y + b.y, z + b.z}; }
    V operator-(V b) const { return {x - b.x, y - b.y, z - b.z}; }
    V operator-() const { return {-x, -y, -z}; }
    V operator*(float a) const { return {x * a, y * a, z * a}; }
    V operator*(V b) const { return {x * b.x, y * b.y, z * b.z}; }
    V operator/(float a) const { return (*this) * (1 / a); }
    V &operator+=(V b) { return *this = *this + b; }
};
constexpr V X{1, 0, 0}, Y{0, 1, 0}, Z{0, 0, 1}, white{1, 1, 1};
inline float dot(V a, V b) {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}
inline V cross(V a, V b) {
    return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x};
}
inline float len(V a) {
    return sqrtf(dot(a, a));
}
inline V unit(V a) {
    return a / max(1.e-15f, len(a));
}
inline float sat(float a) {
    return min(1.f, max(0.f, a));
}
inline float sq(float a) {
    return a * a;
}
inline float smooth(float a, float b, float x) {
    x = sat((x - a) / (b - a));
    return x * x * (3 - 2 * x);
}
inline float bell(float x) {
    return expf(-x * x);
}
inline float fract(float x) {
    return x - floorf(x);
}
template <class T> inline T mix(T a, T b, float t) {
    return a + (b - a) * t;
}
inline V rotX(V p, float a) {
    return {p.x, p.y * cosf(a) - p.z * sinf(a), p.y * sinf(a) + p.z * cosf(a)};
}
inline V rotY(V p, float a) {
    return {p.x * cosf(a) + p.z * sinf(a), p.y, p.z * cosf(a) - p.x * sinf(a)};
}
inline V rotZ(V p, float a) {
    return {p.x * cosf(a) - p.y * sinf(a), p.y * cosf(a) + p.x * sinf(a), p.z};
}
inline float rnd(uint32_t x) {
    x ^= x >> 16;
    x *= 0x7feb352dU;
    x ^= x >> 15;
    x *= 0x846ca68bU;
    x ^= x >> 16;
    return (x >> 8) * (1.f / 16777216);
}
inline float hash2(int x, int y) {
    return rnd(x * 38989u + y * 317213u);
}
inline float noise(float x, float y) {
    int i = int(floorf(x)), j = int(floorf(y));
    x -= i;
    y -= j;
    x = x * x * (3 - 2 * x);
    y = y * y * (3 - 2 * y);
    return mix(mix(hash2(i, j), hash2(i + 1, j), x), mix(hash2(i, j + 1), hash2(i + 1, j + 1), x),
               y);
}
inline float fbm(float x, float y, int n = 5) {
    float r = 0, w = .5f;
    for (int i = 0; i < n; i++) {
        r += noise(x, y) * w;
        float a = x * 1.69f + y * 1.19f;
        x = y * 1.69f - x * 1.19f + 9.1f;
        y = a + 17.8f;
        w *= .51f;
    }
    return r;
}
enum Material : unsigned { Skin, Gold, Lumen, Onyx, Eye, Stone, Bronze, Lamp };
struct Tri {
    uint32_t a, b, c;
};
struct Mesh {
    vector<V> pos, norm, uv;
    vector<Tri> faces;
    vector<unsigned> mat;
    void face(unsigned a, unsigned b, unsigned c, unsigned m) {
        faces.push_back({a, b, c});
        mat.push_back(m);
        V n = cross(pos[b] - pos[a], pos[c] - pos[a]);
        norm[a] += n;
        norm[b] += n;
        norm[c] += n;
    }
    template <class F>
    void grid(int u, int v, unsigned m, F sample, bool wrapV = false, bool hard = false) {
        unsigned base = pos.size();
        int w = v + !wrapV;
        for (int i = 0; i <= u; i++)
            for (int j = 0; j < w; j++) {
                V st{float(i) / u, float(j) / v, 0};
                pos.push_back(sample(st));
                uv.push_back(st);
                norm.push_back({});
            }
        for (int i = 0; i < u; i++)
            for (int j = 0; j < v; j++) {
                unsigned a = base + i * w + j, b = base + i * w + (j + 1) % w;
                face(a, a + w, b, m);
                face(b, a + w, b + w, m);
            }
        if (!hard)
            for (size_t k = base; k < pos.size(); k++)
                norm[k] = unit(norm[k]);
    }
    template <class F, class G> void tube(int u, int v, unsigned m, F path, G radius) {
        V d = unit(path(.001f) - path(0));
        V side = unit(cross(d, fabsf(d.y) > .9f ? Z : Y)), up;
        grid(
            u, v, m,
            [&](V &st) {
                float t = st.x, a = tau * st.y;
                if (st.y == 0) {
                    d = unit(path(min(1.f, t + .001f)) - path(max(0.f, t - .001f)));
                    up = unit(cross(d, side));
                    side = cross(up, d);
                }
                return path(t) + (side * cosf(a) + up * sinf(a)) * radius(t);
            },
            true);
    }
    void ball(V c, V r, unsigned m, int n = 16) {
        grid(
            n / 2, n, m,
            [&](V &st) {
                float a = pi * (st.x - .5f), b = tau * st.y;
                return c + r * V{cosf(a) * cosf(b), sinf(a), cosf(a) * sinf(b)};
            },
            true);
    }
    void append(const Mesh &a, V c, float scale, float yaw, float bank, float pitch) {
        unsigned base = pos.size();
        auto rot = [&](V p) { return rotY(rotZ(rotX(p, pitch), bank), yaw); };
        for (V p : a.pos)
            pos.push_back(c + rot(p) * scale);
        for (V p : a.norm)
            norm.push_back(rot(p));
        uv.insert(uv.end(), a.uv.begin(), a.uv.end());
        mat.insert(mat.end(), a.mat.begin(), a.mat.end());
        for (auto t : a.faces)
            faces.push_back({t.a + base, t.b + base, t.c + base});
    }
};
