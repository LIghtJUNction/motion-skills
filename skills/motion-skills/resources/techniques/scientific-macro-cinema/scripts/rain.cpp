// Wet-glass filter. The launcher supplies one RGB24 plate per frame.
// Simulate in a 1920 x 1080 reference plane so changing output size preserves motion.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstring>
#include <random>
#include <stdexcept>
#include <string>
#include <vector>
struct V3 {
  float x, y, z;
  V3 operator+(V3 a) const { return {x + a.x, y + a.y, z + a.z}; }
  V3 operator-(V3 a) const { return {x - a.x, y - a.y, z - a.z}; }
  V3 operator*(float a) const { return {x * a, y * a, z * a}; }
  V3 operator*(V3 a) const { return {x * a.x, y * a.y, z * a.z}; }
  V3 &operator+=(V3 a) {
    x += a.x;
    y += a.y;
    z += a.z;
    return *this;
  }
};
inline float sq(float v) { return v * v; }
inline float sat(float v) { return std::clamp(v, 0.f, 1.f); }
inline float ss(float a, float b, float x) {
  x = sat((x - a) / (b - a));
  return x * x * (3 - 2 * x);
}
inline V3 mix(V3 a, V3 b, float u) { return a + (b - a) * u; }

#ifndef RAIN_WIDTH
#define RAIN_WIDTH 960
#endif
constexpr int W = RAIN_WIDTH, H = W * 9 / 16;
static_assert(W == 640 || W == 960 || W == 1280 || W == 1920);
constexpr float unit = W / 1920.f;
struct Params {
  int frames, fps, seed;
  float rate, wipe, rack, flash, lightX, lightY, waterline, boltX, boltY;
  int waves;
} cfg;
float nearPlane, beacon, charge;
V3 env[H][W];
float pulse(float x, float duration) { return expf(-sq(x / duration)); }
namespace Pane {
std::mt19937 gen;
float rn() { return (gen() >> 8) * (1.f / 16777216); }
constexpr float PX = -435, PY = 1875;
float blade(float t) {
  if (cfg.wipe < 0)
    return .054f;
  float u = t - cfg.wipe;
  constexpr float back = .76f;
  if (u < 0 || u > back + .72f)
    return .054f;
  return .054f + 1.46f * (.5f - .5f * cosf(3.14159265f *
                                           (u < back ? sat(u / .66f) : sat(1 - (u - back) / .72f))));
}
struct Drop {
  float x, y, r, v, age, a, b, p, wet;
  int next;
};
struct Trail {
  float x, y, u, v, r, age, life;
};
std::vector<Drop> drops;
std::vector<Trail> paths;
float mass(float r) { return r * r * r; }
Drop make(float x, float y, float r, float v = 0, float age = 0) {
  return {x, y, r, v, age, .8f + .4f * rn(), rn() - .5f, rn() * 6.283f, 0, -1};
}
float az(float x, float y) { return atan2f(PY - y, x - PX); }
bool swept(float a, float b, float x, float y) {
  if (a == b)
    return false;
  float u = az(x, y);
  return u >= std::min(a, b) - .008f && u <= std::max(a, b) + .008f;
}
void birth(int total, bool prime = false) {
  for (int i = 0; i < total; ++i) {
    float x = rn() * 2040 - 60, y = rn() * 1250 - 115;
    float r = .88f + powf(rn(), 3.35f) * (10.4f + rn() * 5);
    if (rn() < .021f)
      r += 9.3f;
    Drop d = make(x, y, r, prime ? 0 : rn() * 11, prime ? .27f + rn() * 2 : 0);
    drops.push_back(d);
    if (r > 6) {
      int n = 2 + int(9 * rn());
      for (int j = 0; j < n; j++) {
        float a = rn() * 6.28f, rr = r * (1.2f + rn() * 3.7f);
        drops.push_back(make(x + rr * cosf(a), y + rr * sinf(a) * .81f, .65f + rn() * 1.67f, 0, d.age));
      }
    }
  }
}
constexpr int NX = 51, NY = 34;
int grid[NY][NX];
void step(float t, float dt) {
  float ba = blade(t - dt), bb = blade(t);
  float gust = .5f + .5f * sinf(t * 1.22f);
  float rate = cfg.rate * (225 + 100 * sinf(1.46f * t + .15f) + 75 * sinf(4.2f * t) + 95 * gust);
  birth(int(rn() + rate * dt));
  for (auto &e : paths) {
    e.age += dt;
    if (swept(ba, bb, e.x, e.y))
      e.age = 10;
  }
  paths.erase(remove_if(paths.begin(), paths.end(), [](Trail &e) { return e.age >= e.life; }),
              paths.end());
  memset(grid, 255, sizeof(grid));
  int n = drops.size();
  for (int i = 0; i < n; i++) {
    Drop &d = drops[i];
    if (swept(ba, bb, d.x, d.y)) {
      d.r = 0;
      continue;
    }
    d.age += dt;
    if (d.r < .54f || d.y > 1135 || d.x > 1990 || d.x < -70) {
      d.r = 0;
      continue;
    }
    float x = d.x, y = d.y;
    // A varying pinning threshold keeps small beads still. Coalescence can release them.
    float threshold = 14.6f + 2.3f * d.b + 1.65f * sinf(.039f * y + d.p) + 1.45f * sinf(.017f * x + d.p);
    float drive = (d.r - threshold) + std::min(3.8f, d.v * .028f);
    float target = std::max(.0f, std::min(816.f, drive * 53 + 1.5f * std::max(0.f, d.r - 5)));
    d.v += (target - d.v) * std::min(1.f, dt * (drive > 0 ? 6.f : 11.f));
    if (d.v > .15f) {
      float k =
          sinf(y * .031f + d.p) + .51f * sinf(y * .072f + 1.2f * d.p) + .39f * sinf(.014f * y + d.p * 5);
      float dy = d.v * dt;
      d.x += dy * (.158f * k + .17f * d.b - .068f - .09f * gust);
      d.y += dy;
      if (d.v > 32) {
        float wide = (.1f + rn() * .035f) * d.r;
        float life = .48f + rn() * .44f;
        paths.push_back({x, y, d.x, d.y, wide, 0, life});
        d.wet += dy;
        if (d.wet > 13 + rn() * 29) {
          d.wet = 0;
          float r = (.07f + rn() * .143f) * d.r;
          float yy = y - d.r * 1.72f;
          Drop baby = make(x + (rn() - .5f) * 5, yy, r, 0, .25f);
          drops.push_back(baby);
        }
        drops[i].r -= dy * (.0053f + .0015f * sinf(y * .06f));
      }
    }
    Drop &a = drops[i];
    // Merge contact volumes in nearby cells, retaining the larger drop's shape.
    int X = int((a.x + 110) / 44), Y = int((a.y + 150) / 44);
    if (X < 1 || X >= NX - 1 || Y < 1 || Y >= NY - 1) {
      a.r = 0;
      continue;
    }
    for (int iy = Y - 1; iy <= Y + 1; iy++)
      for (int ix = X - 1; ix <= X + 1; ix++) {
        for (int j = grid[iy][ix]; j != -1; j = drops[j].next) {
          Drop &b = drops[j];
          if (b.r < .4f)
            continue;
          float dx = b.x - a.x, dy = b.y - a.y;
          float sum = (a.r + b.r) * .94f;
          if (dx * dx + dy * dy > sum * sum)
            continue;
          float ma = mass(a.r), mb = mass(b.r), mix = mb / (ma + mb);
          a.x += mix * dx;
          a.y += mix * dy;
          a.v = (a.v * (1 - mix) + b.v * mix) + 19 * mix * (1 - mix);
          if (mb > ma) {
            a.a = b.a;
            a.b = b.b;
            a.p = b.p;
            a.age = b.age;
          }
          if (mix > .19f && mix < .81f)
            a.age = .03f;
          a.r = std::min(33.f, cbrtf(ma + mb));
          b.r = 0;
        }
      }
    a.next = grid[Y][X];
    grid[Y][X] = i;
  }
  drops.erase(remove_if(drops.begin(), drops.end(), [](Drop &d) { return d.r == 0; }), drops.end());
}
int tick = -192;
void run(float t) {
  if (tick == -192) {
    drops.reserve(45000);
    paths.reserve(12000);
    birth(int(3200 * cfg.rate), true);
  }
  int to = roundf(t * 96);
  while (tick < to) {
    ++tick;
    step(tick / 96.f, 1.f / 96);
  }
}
// Cap height in output pixels. Preserve wet wakes separately from sliding beads.
float h[H][W];
void height() {
  constexpr float magn = unit;
  memset(h, 0, sizeof h);
  for (auto &e : paths) {
    float x = (e.x - 960) * magn + W * .5f;
    float y = (e.y - 540) * magn + H * .5f;
    float dx = (e.u - e.x) * magn, dy = (e.v - e.y) * magn;
    float decay = 1 - e.age / e.life;
    float r = e.r * magn * (.45f + .89f * decay) + .42f;
    float inv = 1.f / (dx * dx + dy * dy + .001f);
    for (int j = std::max(0, int(y - r)); j < std::min(H, int(y + dy + r + 1)); j++)
      for (int i = std::max(0, int(x + std::min(0.f, dx) - r));
           i < std::min(W, int(x + std::max(0.f, dx) + r + 1)); i++) {
        float l = sat(((i - x) * dx + (j - y) * dy) * inv);
        float q = r * r - sq(i - x - l * dx) - sq(j - y - l * dy);
        if (q > 0)
          h[j][i] = std::max(h[j][i], .29f * decay * q / r);
      }
  }
  for (auto &e : drops) {
    float x = (e.x - 960) * magn + W * .5f;
    float y = (e.y - 540) * magn + H * .5f;
    float hit = expf(-13 * e.age) * cosf(53 * e.age);
    float r = e.r * magn * (1 + .29f * hit);
    float ext = std::min(1.f, e.v * .0018f);
    float rx = r * e.a * (1 - .26f * ext), ry = r / e.a * (1.035f + .81f * ext);
    float skew = e.b * .32f - .09f * ext + .09f * ext * sinf(e.p + e.y * .031f);
    float dent = .015f + .016f * sat(r / 8) + .012f * ext, phase = .0025f * e.y + e.p;
    float dis = .16f * ext + .055f;
    float cap = .62f * r * (1 - .55f * hit) * (.94f + e.b * .24f - .13f * ext);
    int l = std::max(0, int(x - 1.4f * rx - .31f * ry)),
        m = std::min(W, int(x + 1.4f * rx + .31f * ry + 1));
    for (int j = std::max(0, int(y - 1.1f * ry)); j < std::min(H, int(y + 1.1f * ry + 1)); j++) {
      float v = (j - y) / ry;
      float center =
          x + (j - y) * skew + rx * (.054f * sinf(v * 4 + phase) + dent * sinf(v * 7 - 2 * phase));
      float ix = 1.f / (rx * (1 + dis * v + dent * 1.25f * sinf(v * 6 + phase)));
      for (int i = l; i < m; i++) {
        float u = (i - center) * ix;
        float a = v + (.041f + dent) * u * u * sinf(phase * 3) + .04f * u * u * u;
        float q = 1 - u * u - a * a;
        if (q <= 0)
          continue;
        float z = cap * (1.24f * q - .24f * q * q);
        float old = h[j][i], k = std::min(.16f * r, .4f * std::min(z, old));
        h[j][i] = std::max(z, old) + (k > 0 ? .25f * k * sq(sat(1 - fabsf(old - z) / k)) : 0);
      }
    }
  }
}
} // namespace Pane
template <int w, int h> inline V3 tap(const V3 (&img)[h][w], float a, float b) {
  a = std::clamp(a, .0f, w - 1.001f);
  b = std::clamp(b, .0f, h - 1.001f);
  int i = int(a), j = int(b);
  a -= i;
  b -= j;
  return mix(mix(img[j][i], img[j][i + 1], a), mix(img[j + 1][i], img[j + 1][i + 1], a), b);
}
constexpr int A = W / 2, B = H / 2;
V3 integral[B][A + 1], coarse[B][A], buf[H][W], behind[H][W];
unsigned char pixels[H][W][3];
// A row integral makes a circular aperture affordable in linear light.
void aperture(V3 (&img)[H][W], float radius) {
  if (radius <= .01f)
    return;
#pragma omp parallel for
  for (int y = 0; y < B; y++) {
    V3 row{};
    for (int x = 0; x < A; x++) {
      row += (img[y * 2][x * 2] + img[y * 2][x * 2 + 1] + img[y * 2 + 1][x * 2] +
              img[y * 2 + 1][x * 2 + 1]) *
             .25f;
      integral[y][x + 1] = row;
    }
  }
  float r = std::max(.45f, .5f * radius);
  int n = int(r + .5f);
  std::vector<int> br(n + 1);
  std::vector<float> edge(n + 1);
  for (int d = 0; d <= n; d++) {
    float len = sqrtf(std::max(0.f, r * r - d * d)) + .5f;
    br[d] = int(len);
    edge[d] = len - int(len);
    if (d > r)
      edge[d] *= 2 * (r + .5f - d);
  }
#pragma omp parallel for
  for (int y = 0; y < B; y++) {
    float ar[A] = {};
    for (int x = 0; x < A; x++)
      coarse[y][x] = {};
    for (int d = -n; d <= n; d++) {
      int q = std::clamp(y + d, 0, B - 1), s = br[abs(d)];
      float f = edge[abs(d)];
      const auto *line = integral[q];
      for (int x = 0; x < A; x++) {
        int a = std::max(0, x - s + 1), b = std::min(A, x + s), l = std::max(0, x - s),
            h = std::min(A, x + s + 1);
        if (s == 0) {
          coarse[y][x] += (line[x + 1] - line[x]) * f;
          ar[x] += f;
        } else {
          coarse[y][x] += mix(line[b] - line[a], line[h] - line[l], f);
          ar[x] += b - a + f * (h - b + a - l);
        }
      }
    }
    for (int x = 0; x < A; x++)
      coarse[y][x] = coarse[y][x] * (1.f / ar[x]);
  }
  float v = ss(.01f, 2.75f, radius);
#pragma omp parallel for
  for (int y = 0; y < H; y++)
    for (int x = 0; x < W; x++)
      img[y][x] = mix(img[y][x], tap(coarse, .5f * x - .25f, .5f * y - .25f), v);
}

// Outside the lens field, attenuate the sampled border into a dusk sky or dark ground.
inline V3 farRay(float x, float y) {
  float outside = std::max({-x, x - W + 1, -y, y - H + 1, 0.f});
  V3 edge = tap(env, x, y);
  V3 air = mix(V3{.074f, .105f, .154f}, V3{.003f, .006f, .009f}, ss(.54f, .93f, y / H)) * (1 + charge);
  return mix(edge, air, ss(0, .16f * W, outside));
}
// Trace the exit through a curved water-air boundary. The surrounding plate
// stays sharp here even when the camera is focused on the glass.
inline V3 drop(int i, int j, float u, float v, V3 scene) {
  auto &z = Pane::h;
  float height = z[j][i];
  if (height <= 0)
    return {};
  float p = .5f * (z[j][i + 1] - z[j][i - 1]), q = .5f * (z[j + 1][i] - z[j - 1][i]);
  constexpr float focal = W * 1.21f;
  float rx = (u - W * .5f) / focal, ry = (v - H * .5f) / focal;
  float nf = 1 / sqrtf(1 + p * p + q * q);
  float ax = rx * .75019f, ay = ry * .75019f;
  float az = 1 / sqrtf(1 + ax * ax + ay * ay);
  ax *= az;
  ay *= az;
  float nd = (az - ax * p - ay * q) * nf;
  float st = 1.333f * 1.333f * (1.f - nd * nd);
  float co = sqrtf(std::max(.0f, 1 - st));
  float sc = (1.333f * nd - co) * nf;
  float scale = focal / (std::max(.2f, az * 1.333f - sc));
  float X = W * .5f + scale * (ax * 1.333f + p * sc), Y = H * .5f + scale * (ay * 1.333f + q * sc);
  V3 ray = farRay(X, Y);
  float total = sat((st - .91f) * 9.6f);
  float g = sq(sq(1 - co)) * (1 - co);
  float k = std::min(1.f, g + total);
  float reflection = ss(0, .78f, q) * (.055f + .28f * charge);
  V3 shade = V3{.0014f, .0023f, .0041f} + V3{.72f, .85f, 1} * reflection;
  float skyLight = .96f * expf(-sq((q - .67f) * 7) - sq((p + .14f) * 4.3f));
  float flashLight = charge * 1.94f * expf(-sq((q - .46f) * 6) - sq((p - .11f) * 4.3f));
  float spot = sq((p + .42f + .22f * rx) * 8.3f) + sq((q - .59f) * 10.1f);
  float dot = (.29f + .7f * beacon) * expf(-spot);
  float rim = ss(.74f, 1.27f, st);
  V3 wet = mix(ray * (.86f + .16f * nf), shade, k);
  wet =
      wet * (.97f - .48f * rim) + V3{.73f, .84f, 1} * (skyLight + flashLight) + V3{1, .66f, .36f} * dot;
  float hot = std::max(wet.x, std::max(wet.y, wet.z));
  if (hot > 1)
    wet = wet * (1.f / (.57f + .43f * hot));
  // Limit the subtracted radiance before spreading the foreground.
  // Otherwise an occluded point light leaves a black disc around its image.
  float peak = std::max(scene.x, std::max(scene.y, scene.z));
  V3 transmitted = scene * (1.f / (1 + sq(1 - nearPlane) * peak * 2.8f));
  wet += transmitted * (.038f + .055f * beacon);
  return (wet - transmitted) * ss(0, .64f, height);
}
unsigned hash32(unsigned x) {
  x ^= x >> 16;
  x *= 0x7feb352dU;
  x ^= x >> 15;
  x *= 0x846ca68bU;
  return x ^ (x >> 16);
}
float rnd(unsigned x) { return (hash32(x) >> 8) * 5.96046448e-8f; }
float colorLut[65536];
void tone() {
  for (int i = 0; i < 65536; i++) {
    float s = i / 8192.f;
    float t = s > .60f ? .60f + .40f * (1 - expf(-2.5f * (s - .60f))) : s;
    colorLut[i] = 255 * powf(std::max(.0f, t), 1 / 2.2f);
  }
}
inline unsigned char encode(float v, float n) {
  float c = colorLut[std::clamp(int(v * 8192.f + .5f), 0, 65535)] + n;
  return (unsigned char)std::clamp(int(c + .5f), 0, 255);
}
inline float cover(float d, float r, float motion) {
  return sat((d + r + motion) * (.5f / motion)) - sat((d - r + motion) * (.5f / motion));
}
float spark[H][W];
std::mt19937 arcGen;
float jitter() { return (arcGen() >> 8) * (1.f / 16777216); }
void arc(float x, float y, float a, float b, float power, float r, int depth, int order = 0) {
  if (depth > 0) {
    float len = hypotf(a - x, b - y);
    float ang = (jitter() - .5f) * .45f;
    float mx = .5f * (x + a) + (b - y) * ang,
          my = .5f * (y + b) - (a - x) * ang + (jitter() - .5f) * .12f * len;
    arc(x, y, mx, my, power, r, depth - 1, order);
    arc(mx, my, a, b, power * (order ? .955f : 1.f), r * (order ? .986f : 1.f), depth - 1, order);
    if (order < 2 && jitter() < .27f && len > 14 * unit && len < 210 * unit) {
      float d = std::min(200.f * unit, len * (.65f + jitter() * 1.9f)), dir = jitter() > .5f ? 1 : -1;
      arc(mx, my, mx + dir * d * (.4f + jitter() * .64f),
          std::min(cfg.boltY * H, my + d * (.18f + jitter() * .6f)), power * (.07f + .34f * jitter()),
          r * .67f, depth, order + 1);
    }
    return;
  }
  float dx = a - x, dy = b - y, inv = 1.f / (dx * dx + dy * dy + .0001f);
  for (int j = std::max(0, int(std::min(y, b) - 32 * unit));
       j < std::min(H, int(std::max(y, b) + 32 * unit + 1)); j++)
    for (int i = std::max(0, int(std::min(x, a) - 32 * unit));
         i < std::min(W, int(std::max(x, a) + 32 * unit + 1)); i++) {
      float u = sat(((i - x) * dx + (j - y) * dy) * inv), s = sq(i - x - u * dx) + sq(j - y - u * dy);
      s /= unit * unit;
      float val = power * (3.6f * expf(-s / (r * r)) + .72f / (1 + s * .08f) + .16f * expf(-s * .003f));
      spark[j][i] = std::max(spark[j][i], val);
    }
}
float linear[256];
const V3 amber{1, .66f, .30f}, cool{.55f, .72f, 1};
float glint(int x, int y, float t, float source) {
  // Perspective shortens distant ripples. Their phases travel continuously.
  float depth = (float(y) / H - cfg.waterline) / std::max(.01f, 1 - cfg.waterline);
  float u = (float(x) / W - source), z = 1.f / (.18f + depth);
  float slope = .48f * sinf(43 * z + 69 * u * z - 7 * t) + .29f * sinf(137 * z - 29 * u * z - 12 * t) +
                .18f * sinf(221 * z + 105 * u * z + 19 * t) + .15f * sinf(72 * z + 373 * u * z - 14 * t);
  float width = .014f + .047f * depth;
  return ss(0, .08f, depth) * pulse(u - .032f * slope, width) * sq(ss(.11f, .78f, slope));
}

// Open water only. March each viewing column near to far. A crest overwrites
// neither the foreground nor any part of the shoreline above the waterline.
void waves(float t) {
  struct Mode {
    float kx, kz, phase, slope, amplitude;
  };
  std::mt19937 rng(cfg.seed ^ 0x48213u);
  auto random = [&]() { return (rng() >> 8) * (1.f / 16777216); };
  Mode modes[18];
  int index = 0;
  for (auto &wave : modes) {
    float wavelength = 14 * powf(.813f, index++) * (.9f + .2f * random());
    float k = 6.283185f / wavelength, theta = 2.6f * (random() - .42f);
    float slope = .040f + .024f * random();
    wave = {k * sinf(theta), k * cosf(theta), 6.283185f * random() - sqrtf(9.81f * k) * t, slope,
            slope / k};
  }
  int top = int(H * cfg.waterline);
  constexpr float camera = 11, focal = W * 1.12f;
#pragma omp parallel for
  for (int x = 0; x < W; x++) {
    int cursor = H - 1;
    float dx = (float(x) - W * .5f) / focal;
    for (int row = H + int(H * .1f); row > top && cursor > top; --row) {
      float angle = float(row - top) / focal;
      float z = camera / angle, xWorld = dx * z;
      float h = 0, nx = 0, nz = 0;
      for (const auto &w : modes) {
        float phase = w.kx * xWorld + w.kz * z + w.phase;
        float footprint = z * z / (camera * focal);
        float weight = std::min(1.f, 3.5f * w.amplitude / (w.slope * footprint));
        float a = w.amplitude * weight;
        h += a * sinf(phase);
        float slope = a * cosf(phase);
        nx += slope * w.kx;
        nz += slope * w.kz;
      }
      int target = std::max(top + 1, int(row - h * focal / z + .5f));
      if (target > cursor)
        continue;
      float slope = nz + dx * nx;
      float facing = sat(angle + slope);
      float fresnel = .0204f + .9796f * sq(sq(1 - facing)) * (1 - facing);
      float value = .005f + .118f * fresnel * ss(-.05f, .16f, angle + 2 * slope);
      V3 c = V3{.17f, .47f, 1} * (value * std::max(.1f, 1 + 2.2f * h) * (1 + charge * 1.3f));
      auto spec = [&](float sourceX, float sourceY) {
        float diff = (float(x) / W - sourceX) + 1.9f * std::max(.02f, facing) * (nx - dx * nz);
        float halfAngle = angle + 2 * slope - (cfg.waterline - sourceY) * H / focal;
        return pulse(diff, .021f) * pulse(halfAngle, .075f) * (.2f + .8f * fresnel);
      };
      if (cfg.lightX >= 0)
        c += amber * ((.46f + 2.28f * beacon) * spec(cfg.lightX, cfg.lightY));
      if (charge > .001f)
        c += cool * (charge * spec(cfg.boltX < 0 ? .5f : cfg.boltX, cfg.waterline));
      while (cursor >= target) {
        float blend = ss(0, .058f, float(cursor - top) / H);
        env[cursor][x] = behind[cursor][x] = mix(env[cursor][x], c, blend);
        --cursor;
      }
    }
  }
}

void illuminate(float t) {
  const float dt = t - cfg.flash;
  charge = cfg.flash < 0 ? 0 : pulse(dt, .071f) + .25f * pulse(dt - .08f, .19f);
  const float phase = t * .82f - 1.9f;
  float yaw = sinf(phase), facing = cosf(phase);
  beacon = cfg.lightX < 0 ? 0 : expf(-104 * (1 - facing));
  float dx = -yaw, dy = -.095f * facing, length = hypotf(dx, dy);
  dx /= length;
  dy /= length;
#pragma omp parallel for
  for (int y = 0; y < H; y++)
    for (int x = 0; x < W; x++) {
      const auto *px = pixels[y][x];
      V3 c{linear[px[0]], linear[px[1]], linear[px[2]]};
      // Restore headroom to small bright practical lights before defocus.
      float peak = std::max({c.x, c.y, c.z});
      c = c * (1 + .58f * sq(ss(.76f, 1, peak)));
      bool water = cfg.waterline >= 0 && y > cfg.waterline * H;
      if (cfg.lightX >= 0) {
        float u = (x - W * cfg.lightX) / unit, v = (y - H * cfg.lightY) / unit;
        float d2 = u * u + v * v;
        float along = u * dx + v * dy, across = u * dy - v * dx;
        float radiance = (10 + 54 * beacon) * expf(-d2 / 47) + .46f / (1 + d2 * .005f) +
                         beacon * (3.6f / (1 + d2 * .0015f) + .18f / (1 + d2 * .00004f) +
                                   .21f / (1 + sq(v / 3) + sq(u / 220)));
        if (along > 0 && !water) {
          float width = 6 + along * (.052f + .034f * facing) / (.18f + fabsf(yaw));
          radiance += (.043f + .027f * facing + .092f * beacon) * ss(2, 38, along) *
                      pulse(across, width) / (1 + .0016f * along);
        }
        if (water)
          radiance += glint(x, y, t, cfg.lightX) * (.22f + 1.4f * beacon);
        c += amber * radiance;
      }
      if (charge > .00001f) {
        float source = cfg.boltX < 0 ? .5f : cfg.boltX;
        float spread = pulse(float(x) / W - source, .31f);
        c = c * (1 + charge * (.83f + 1.76f * spread));
        float glow = (1 - ss(.24f, .92f, float(y) / H)) * .13f * spread;
        if (water)
          glow += glint(x, y, t, source);
        c += cool * (charge * (.014f + glow) + spark[y][x] * pulse(dt, .065f));
      }
      env[y][x] = c;
      behind[y][x] = c;
    }
}

// Integrate the blade edge across a half-frame shutter and leave a brief,
// radially fixed trace behind the rubber. This uses the same sweep as deletion.
V3 wipeGlass(V3 c, int i, int j, float dt, float sa, float ca, float travel) {
  if (dt < 0 || dt > 6)
    return c;
  float u = i / unit - Pane::PX, v = Pane::PY - j / unit;
  float rad = hypotf(u, v), d = v * ca - u * sa, dist = v * sa + u * ca;
  float stain = ss(0, 70, dt < .76f ? -d : dt < 1.48f ? d : 900);
  float ring =
      .003f + .0015f * sinf(rad * .62f) + .0013f * sinf(rad * 2.1f) + .012f * pulse(rad - 1812, 14);
  c += V3{.75f, .82f, 1} * (ring * stain * expf(-std::max(0.f, dt - .8f)));
  if (dt > 1.48f)
    return c;
  float blur = std::max(2.f, rad * travel) + 11 * (1 - nearPlane);
  float wide = 38 + 17 * ss(630, 1550, dist) * (1 - ss(1820, 2850, dist));
  float blade = cover(d, wide, blur), bevel = cover(d - wide + 6, 3, blur),
        ridge = cover(d + wide + 5, 5, blur);
  return mix(c, V3{.0014f, .0022f, .0032f}, blade * .995f) +
         V3{.1f, .139f, .19f} * (bevel * .21f + ridge * .26f);
}
void frame(int f) {
  float t = float(f) / cfg.fps;
  nearPlane = cfg.rack < 0 ? 1 : 1 - ss(cfg.rack, cfg.rack + 1.42f, t);
  Pane::run(t);
  Pane::height();
  illuminate(t);
  if (cfg.waves && cfg.waterline > 0 && cfg.waterline < 1)
    waves(t);
  aperture(behind, unit * 42 * nearPlane);
#pragma omp parallel for
  for (int j = 0; j < H; j++)
    for (int i = 0; i < W; i++) {
      buf[j][i] = (i > 0 && j > 0 && i + 1 < W && j + 1 < H) ? drop(i, j, i, j, behind[j][i]) : V3{};
    }
  aperture(buf, 18.5f * unit * (1 - nearPlane));
  float a = Pane::blade(t), sa = sinf(a), ca = cosf(a), shutter = .25f / cfg.fps;
  float travel = .5f * fabsf(Pane::blade(t + shutter) - Pane::blade(t - shutter));
#pragma omp parallel for
  for (int j = 0; j < H; j++)
    for (int i = 0; i < W; i++) {
      V3 c = behind[j][i] + buf[j][i];
      if (cfg.wipe >= 0)
        c = wipeGlass(c, i, j, t - cfg.wipe, sa, ca, travel);
      unsigned s = unsigned(f) * 24838139u + unsigned(j * W + i) + cfg.seed;
      float grain = (rnd(s) + rnd(s ^ 0xbeefac71u) - 1) * 2.7f;
      auto &pix = pixels[j][i];
      pix[0] = encode(c.x, grain);
      pix[1] = encode(c.y, grain);
      pix[2] = encode(c.z, grain);
    }
}
int main(int argc, char **argv) {
  if (argc != 14) {
    fprintf(stderr, "Use render-rain.py to set the shot and convert media.\n");
    return 2;
  }
  try {
    cfg = {std::stoi(argv[1]), std::stoi(argv[2]),  std::stoi(argv[3]),  std::stof(argv[4]),
           std::stof(argv[5]), std::stof(argv[6]),  std::stof(argv[7]),  std::stof(argv[8]),
           std::stof(argv[9]), std::stof(argv[10]), std::stof(argv[11]), std::stof(argv[12]),
           std::stoi(argv[13])};
  } catch (const std::exception &) {
    return 2;
  }
  if (cfg.fps < 12 || cfg.fps > 60 || cfg.frames < 1 || cfg.frames > 60 * cfg.fps || cfg.seed < 0 ||
      !(cfg.rate >= 0 && cfg.rate <= 2))
    return 2;
  for (float x : {cfg.lightX, cfg.lightY, cfg.waterline, cfg.boltX, cfg.boltY})
    if (!(x == -1 || (x >= 0 && x <= 1)))
      return 2;
  for (float t : {cfg.wipe, cfg.rack, cfg.flash})
    if (!(t == -1 || (t >= 0 && t <= 60)))
      return 2;
  tone();
  Pane::gen.seed(cfg.seed);
  arcGen.seed(cfg.seed ^ 0x7d8321);
  if (cfg.boltX >= 0 && cfg.boltY >= 0)
    arc((cfg.boltX + .053f) * W, -3, cfg.boltX * W, cfg.boltY * H, 1, 1.36f, 8);
  for (int i = 0; i < 256; i++)
    linear[i] = powf(i / 255.f, 2.2f);
  for (int f = 0; f < cfg.frames; f++) {
    if (fread(pixels, 1, sizeof pixels, stdin) != sizeof pixels) {
      fprintf(stderr, "Missing plate frame %d\n", f);
      return 1;
    }
    frame(f);
    if (fwrite(pixels, 1, sizeof pixels, stdout) != sizeof pixels)
      return 1;
  }
  return fflush(stdout) ? 1 : 0;
}
