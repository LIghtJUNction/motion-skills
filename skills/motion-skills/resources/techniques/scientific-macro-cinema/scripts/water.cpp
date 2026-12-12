// A deterministic study of moving water. World coordinates in metres, y up, z forward.
// Build and frame conventions are in ../references/water-surface.md.
#include <algorithm>
#include <charconv>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <fftw3.h>
#include <new>
#include <random>
#include <stdexcept>
#include <string_view>
#include <vector>

namespace {
using std::vector;
constexpr float pi = 3.14159265f, eta = 1.f / 1.333f;
float sq(float x) {
    return x * x;
}
float sat(float x) {
    return std::clamp(x, 0.f, 1.f);
}
float ease(float x) {
    x = sat(x);
    return x * x * (3 - 2 * x);
}
template <class T> T mix(T a, T b, float k) {
    return a + (b - a) * k;
}
struct Vec {
    float x = 0, y = 0, z = 0;
    Vec operator+(Vec b) const { return {x + b.x, y + b.y, z + b.z}; }
    Vec operator-(Vec b) const { return {x - b.x, y - b.y, z - b.z}; }
    Vec operator*(float s) const { return {x * s, y * s, z * s}; }
    Vec operator*(Vec b) const { return {x * b.x, y * b.y, z * b.z}; }
};
float dot(Vec a, Vec b) {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}
Vec unit(Vec a) {
    return a * (1.f / sqrtf(dot(a, a)));
}
Vec normal(Vec sample) {
    return unit({-sample.x, 1, -sample.z});
}
float transmittedCos(float c) {
    return sqrtf(1 - eta * eta * (1 - c * c));
}
float fresnel(float c, float ct) {
    return .5f * (sq((eta * c - ct) / (eta * c + ct)) + sq((c - eta * ct) / (c + eta * ct)));
}
Vec refract(Vec incident, Vec n, float c, float ct) {
    return incident * eta + n * (eta * c - ct);
}

// Repeat only in world space. The camera and the light share these grids.
constexpr int N = 1024, area = N * N;
int idx(int x, int z) {
    return (z & (N - 1)) * N + (x & (N - 1));
}
template <class T> T at(const vector<T> &a, float x, float z) {
    int i = int(floorf(x)), j = int(floorf(z));
    return mix(mix(a[idx(i, j)], a[idx(i + 1, j)], x - i),
               mix(a[idx(i, j + 1)], a[idx(i + 1, j + 1)], x - i), z - j);
}

enum class Shot { silver, shoal, amber };
// Units: patch width, depth and dominant wavelength in m, dimensionless
// target RMS slope and detail gain, direction in radians, model s / screen s.
struct Setup {
    float span, depth, peakLength, slope, detail, direction, speed;
    Vec sun;
};
Setup settings(Shot s) {
    if (s == Shot::shoal)
        return {3.25f, .54f, .74f, .155f, .132f, -1.07f, .42f, unit({-.248f, .83f, .54f})};
    if (s == Shot::silver)
        return {3.6f, 9.f, 1.23f, .19f, .80f, -1.19f, .33f, unit({.18f, .32f, 1})};
    return {4.2f, 12.f, 1.65f, .18f, .62f, -1.95f, .29f, unit({-.085f, .210f, 1})};
}

// Finite-depth gravity and surface tension. k is angular wavenumber in rad/m.
float frequency(float k, float depth) {
    return sqrtf((9.81f * k + .000072f * k * k * k) * tanhf(k * depth));
}
struct Mode {
    float a, b, omega, invK;
};
struct Sea {
    const Setup p;
    const float scale;
    vector<Mode> modes = vector<Mode>(area);
    vector<Vec> field = vector<Vec>(area);
    vector<float> bed = vector<float>(area), heights = vector<float>(area);
    fftwf_complex *data = fftwf_alloc_complex(area);
    fftwf_plan plan = nullptr;
    explicit Sea(Shot s) : p(settings(s)), scale(N / p.span) {
        if (!data)
            throw std::bad_alloc();
        plan = fftwf_plan_dft_2d(N, N, data, data, FFTW_BACKWARD, FFTW_ESTIMATE);
        if (!plan) {
            fftwf_free(data);
            throw std::runtime_error("FFT setup failed");
        }
        std::mt19937 rng(4839);
        std::normal_distribution<float> gauss;
        double slope2 = 0;
        for (int j = 0; j < N; ++j)
            for (int i = 0; i < N; ++i) {
                float x = (i > N / 2 ? i - N : i) * (2 * pi / p.span),
                      z = (j > N / 2 ? j - N : j) * (2 * pi / p.span);
                float k = sqrtf(x * x + z * z);
                if (k == 0 || k > scale * 1.6f)
                    continue;
                float along = (x * cosf(p.direction) + z * sinf(p.direction)) / k;
                float lobe = std::max(along, 0.f);
                float spread = .018f + .11f * along * along + sq(sq(lobe)) * lobe;
                float envelope =
                    expf(-.7f * sq(2 * pi / (k * p.peakLength)) - .5f * sq(k / (scale * 1.21f)));
                float gain =
                    envelope * sqrtf(spread) * mix(p.detail, 1.f, 1.f / (1 + sq(k / 58))) / (k * k);
                float a = gain * gauss(rng), b = gain * gauss(rng);
                slope2 += .5 * (a * a + b * b) * k * k;
                modes[idx(i, j)] = {a, b, frequency(k, p.depth), 1 / k};
            }
        float gain = p.slope / sqrt(slope2);
        for (auto &m : modes) {
            m.a *= gain;
            m.b *= gain;
        }
    }
    Sea(const Sea &) = delete;
    Sea &operator=(const Sea &) = delete;
    ~Sea() {
        fftwf_destroy_plan(plan);
        fftwf_free(data);
    }

    // Store height and horizontal displacement potential in the real and
    // imaginary components of a single inverse transform.
    void evolve(float t) {
#pragma omp parallel for
        for (int i = 0; i < area; ++i) {
            auto m = modes[i];
            float c = cosf(m.omega * t), s = sinf(m.omega * t);
            data[i][0] = m.a * c + m.b * s;
            data[i][1] = m.b * c - m.a * s;
        }
#pragma omp parallel for
        for (int j = 0; j <= N / 2; ++j)
            for (int i = 0; i < N; ++i) {
                int a = idx(i, j), b = idx(-i, -j);
                if (a > b)
                    continue;
                float r = .5f * (data[a][0] + data[b][0]), im = .5f * (data[a][1] - data[b][1]);
                float d = modes[a].invK;
                data[a][0] = r - im * d;
                data[a][1] = im + r * d;
                data[b][0] = r + im * d;
                data[b][1] = -im + r * d;
            }
        fftwf_execute(plan);
#pragma omp parallel for
        for (int j = 0; j < N; ++j)
            for (int i = 0; i < N; ++i) {
                // Inverse horizontal displacement, first order. One scale
                // converts differences to slopes, the next to grid cells.
                float strength = .5f * scale * scale * .69f;
                float x = i - strength * (data[idx(i + 1, j)][1] - data[idx(i - 1, j)][1]);
                float z = j - strength * (data[idx(i, j + 1)][1] - data[idx(i, j - 1)][1]);
                int u = int(floorf(x)), v = int(floorf(z));
                auto row = [&](int y) {
                    return mix(data[idx(u, y)][0], data[idx(u + 1, y)][0], x - u);
                };
                heights[idx(i, j)] = mix(row(v), row(v + 1), z - v);
            }
#pragma omp parallel for
        for (int j = 0; j < N; ++j)
            for (int i = 0; i < N; ++i) {
                float dx = heights[idx(i + 1, j)] - heights[idx(i - 1, j)];
                float dz = heights[idx(i, j + 1)] - heights[idx(i, j - 1)];
                field[idx(i, j)] = {dx * .5f * scale, heights[idx(i, j)], dz * .5f * scale};
            }
    }

    void caustics() {
        // Send one sunlight sample per surface cell to a diffuse receiver.
        // A short filter models finite source size and smooths the splats.
        std::fill(bed.begin(), bed.end(), 0.f);
        for (int j = 0; j < N; ++j)
            for (int i = 0; i < N; ++i) {
                Vec h = field[idx(i, j)], n = normal(h);
                float c = dot(n, p.sun);
                if (c <= 0)
                    continue;
                float ct = transmittedCos(c);
                Vec d = refract(p.sun * (-1), n, c, ct);
                float dist = -(p.depth + h.y) / d.y;
                float x = i + dist * d.x * scale, z = j + dist * d.z * scale;
                float energy = c * (1 - fresnel(c, ct)) / (p.sun.y * n.y);
                int u = int(floorf(x)), v = int(floorf(z));
                float a = x - u, b = z - v;
                bed[idx(u, v)] += energy * (1 - a) * (1 - b);
                bed[idx(u + 1, v)] += energy * a * (1 - b);
                bed[idx(u, v + 1)] += energy * (1 - a) * b;
                bed[idx(u + 1, v + 1)] += energy * a * b;
            }
        for (int axis = 0; axis < 2; ++axis) {
#pragma omp parallel for
            for (int j = 0; j < N; ++j)
                for (int i = 0; i < N; ++i) {
                    auto sample = [&](int k) {
                        return bed[idx(i + (axis ? 0 : k), j + (axis ? k : 0))];
                    };
                    heights[idx(i, j)] =
                        (sample(-2) + 4 * sample(-1) + 6 * sample(0) + 4 * sample(1) + sample(2)) *
                        .0625f;
                }
            bed.swap(heights);
        }
    }
};

float hash(int x, int y) {
    unsigned h = unsigned(x) * 0x8da6b343U ^ unsigned(y) * 0xd8163841U;
    h = (h ^ (h >> 16)) * 0x7feb352dU;
    h = (h ^ (h >> 15)) * 0x846ca68bU;
    return float(h ^ (h >> 16)) * (1.f / 4294967296.f);
}
float noise(float x, float y) {
    int i = int(floorf(x)), j = int(floorf(y));
    float a = ease(x - i), b = ease(y - j);
    return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b);
}
// Angular radiance of the surrounding sky, precomputed independently of the lens.
struct Sky {
    static constexpr int W = 1600, H = 800;
    vector<Vec> sky = vector<Vec>(W * H);
    Vec sun, light;
    Shot shot;
    explicit Sky(Shot shape) : sun(settings(shape).sun), shot(shape) {
        light = shot == Shot::amber ? Vec{1, .58f, .245f} : Vec{1, .94f, .83f};
#pragma omp parallel for
        for (int j = 0; j < H; ++j)
            for (int i = 0; i < W; ++i) {
                float x = 2.f * i / (W - 1) - 1, y = float(j) / (H - 1);
                float clouds = 0, f = 3, g = .5f;
                for (int k = 0; k < 7; ++k) {
                    clouds += g * noise(x * f + 351, y * f * 1.85f + 5);
                    f *= 2.11f;
                    g *= .53f;
                }
                float mask = ease((clouds - .29f) * 2.8f);
                Vec color;
                if (shot == Shot::amber) {
                    color = mix(Vec{2.3f, 1.22f, .57f}, Vec{.10f, .23f, .46f}, 1 - expf(-3.8f * y));
                    color = mix(color, Vec{.23f, .138f, .107f} + light * (.6f * y), mask * .8f);
                } else {
                    color = mix(Vec{2.2f, 2.55f, 3.03f}, Vec{.065f, .21f, .46f}, 1 - expf(-4.3f * y));
                    color = mix(color, Vec{.19f, .27f, .36f} * (.31f + clouds), mask * .86f);
                }
                sky[j * W + i] = color;
            }
    }
    Vec sample(Vec r) const {
        float x = sat(.5f + .5f * r.x) * (W - 1.01f), y = sat(r.y) * (H - 1.01f);
        int i = int(x), j = int(y), k = j * W + i;
        Vec skyColor =
            mix(mix(sky[k], sky[k + 1], x - i), mix(sky[k + W], sky[k + W + 1], x - i), y - j);
        float d2 = dot(r - sun, r - sun);
        float core = 1.f / (1 + d2 * 10200);
        float glow = 1.f / (1 + d2 * 81);
        float power = shot == Shot::amber ? 860.f : 295.f;
        Vec beam = light * (power * sq(core) + 2.5f * sq(glow) + .38f * glow);
        Vec horizon = shot == Shot::amber ? Vec{.096f, .071f, .068f} : Vec{.14f, .20f, .27f};
        return mix(horizon, skyColor + beam, ease((r.y + .09f) * 7));
    }
};

// Focal length and horizon shift use image widths. Other distances use metres.
struct Camera {
    float height, focal, horizon, focus, aperture, x, z;
};
Camera camera(Shot s, float time) {
    if (s == Shot::shoal)
        return {1.68f, 1.28f, 0, 2, 0, .04f * time, .05f * time};
    if (s == Shot::silver)
        return {.26f,    1.48f,        -.25f,       .785f + .12f * cosf(.82f * time),
                .00104f, -.05f * time, .056f * time};
    return {.36f, 1.13f, -.185f, .98f + .18f * sinf(.85f * time), .0033f, .03f * time, .052f * time};
}
struct Pixel {
    Vec rgb;
    float coc = 0; // circle of confusion radius in pixels
};
struct Frame {
    const int w, h;
    const Shot shot;
    Sky sky;
    Sea water;
    vector<Pixel> raw;
    Frame(int width, int height, Shot s) : w(width), h(height), shot(s), sky(s), water(s), raw(w * h) {}
    Vec shade(Vec point, Vec surface, Vec ray) const {
        Vec n = normal(surface);
        float c = sat(-dot(ray, n)), ct = transmittedCos(c);
        Vec reflected = ray + n * (2 * c);
        Vec reflection = sky.sample(reflected);
        // Unresolved interreflection from distant wave faces close to grazing.
        float ridge = ease((.06f - reflected.y) * 8);
        if (ridge > 0)
            reflection =
                mix(reflection,
                    sky.sample({reflected.x, .39f - reflected.y * .24f, reflected.z}) * .26f, ridge);
        Vec transmitted;
        if (shot == Shot::shoal) {
            Vec d = refract(ray, n, c, ct);
            float len = -(water.p.depth + point.y) / d.y;
            float x = point.x + d.x * len, z = point.z + d.z * len;
            float flux = at(water.bed, x * water.scale, z * water.scale);
            float sand = (.49f + .23f * noise(x * 4, z * 4) + .14f * noise(x * 53, z * 53) +
                          .21f * noise(x * 367, z * 367)) *
                         (.49f + .72f * noise(x * 1.8f, z * 1.8f));
            Vec filter = {expf(-3.42f * len), expf(-1.36f * len), expf(-1.35f * len)};
            Vec floor = Vec{.70f, .91f, .85f} * (sand * (.14f + .65f * flux));
            transmitted = floor * filter + Vec{.004f, .081f, .105f} * (Vec{1, 1, 1} - filter);
        } else {
            float illum =
                .34f + 1.15f * sat(dot(n, sky.sun) + .035f) + .27f * sat(.45f + surface.y * 15);
            transmitted =
                (shot == Shot::silver ? Vec{.002f, .060f, .068f} : Vec{.003f, .023f, .038f}) * illum;
        }
        return mix(transmitted, reflection, fresnel(c, ct));
    }

    void render(float seconds, float offsetX, float offsetY) {
        Camera cam = camera(shot, seconds);
        water.evolve(1.8f + seconds * water.p.speed);
        float scale = water.scale;
        if (shot == Shot::shoal) {
            water.caustics();
#pragma omp parallel for
            for (int j = 0; j < h; ++j)
                for (int i = 0; i < w; ++i) {
                    float u = (i + offsetX - w * .5f) / w, v = (h * .5f - j - offsetY) / w;
                    Vec eye{cam.x, cam.height, cam.z};
                    Vec ray = unit({u, -cam.focal * .845f + v * .535f, cam.focal * .535f + v * .845f});
                    float t = -cam.height / ray.y;
                    Vec point, surface;
                    // Refine the steep viewing ray against the moving height field.
                    for (int k = 0; k < 4; ++k) {
                        point = eye + ray * t;
                        surface = at(water.field, point.x * scale, point.z * scale);
                        float derivative = ray.y - surface.x * ray.x - surface.z * ray.z;
                        t -= (point.y - surface.y) / std::min(-.2f, derivative);
                    }
                    raw[j * w + i] = {shade(point, surface, ray), 0};
                }
            return;
        }
        // Project near-to-far along each column of a shifted pinhole camera.
        // A closer wave hides later samples until they clear its silhouette.
        float f = w * cam.focal, line = cam.horizon * w;
        bool failed = false;
#pragma omp parallel for schedule(static, 32) reduction(|| : failed)
        for (int i = 0; i < w; ++i) {
            float slope = (i + offsetX - .5f * w) / f;
            constexpr int taps = 3;
            int sub = h * taps - 1;
            Pixel acc{};
            float step = .51f / scale, z = .06f;
            auto sample = [&](float z) {
                return at(water.field, (cam.x + slope * z) * scale, (cam.z + z) * scale);
            };
            Vec last = sample(z);
            float previous = line + f * (cam.height - last.y) / z;
            for (; sub >= 0 && z < 16;) {
                z += step;
                Vec cur = sample(z);
                float screen = line + f * (cam.height - cur.y) / z;
                while (sub >= 0 && (sub + offsetY) / taps >= screen) {
                    float row = (sub + offsetY) / taps;
                    float a = sat((previous - row) / std::max(.00001f, previous - screen));
                    float distance = z - step + a * step;
                    Vec surface = mix(last, cur, a);
                    Vec ray = unit({slope, (line - row) / f, 1});
                    float coc = cam.aperture * f * fabsf(1 / distance - 1 / cam.focus);
                    acc.rgb = acc.rgb + shade({}, surface, ray);
                    acc.coc += coc;
                    if (sub % taps == 0) {
                        raw[(sub / taps) * w + i] = {acc.rgb * (1.f / taps), acc.coc / taps};
                        acc = {};
                    }
                    --sub;
                }
                last = cur;
                previous = screen;
            }
            if (sub >= 0)
                failed = true;
        }
        if (failed)
            throw std::runtime_error("Water does not cover frame");
    }
};

// Integrate horizontal chords of a disk, using row sums for large defocus radii.
void expose(const Frame &frame, vector<Vec> &image, float weight) {
    int w = frame.w, h = frame.h;
    const auto &raw = frame.raw;
    if (frame.shot == Shot::shoal) {
#pragma omp parallel for
        for (int i = 0; i < w * h; ++i)
            image[i] = image[i] + raw[i].rgb * weight;
        return;
    }
    vector<Vec> sum((w + 1) * h);
#pragma omp parallel for
    for (int j = 0; j < h; ++j) {
        Vec *line = sum.data() + j * (w + 1);
        for (int i = 0; i < w; ++i)
            line[i + 1] = line[i] + raw[j * w + i].rgb;
    }
    struct Disk {
        int half[33];
    };
    Disk disk[33];
    for (int r = 0; r <= 32; ++r)
        for (int j = 0; j <= r; ++j)
            disk[r].half[j] = int(sqrtf(sq(r + .42f) - j * j));
#pragma omp parallel for
    for (int j = 0; j < h; ++j)
        for (int i = 0; i < w; ++i) {
            int id = j * w + i;
            float radius = std::min(raw[id].coc, 31.99f);
            int r = int(radius);
            auto blur = [&](int r) {
                if (r == 0)
                    return raw[id].rgb;
                Vec value{};
                int total = 0;
                for (int y = std::max(0, j - r); y <= std::min(h - 1, j + r); ++y) {
                    int span = disk[r].half[abs(y - j)];
                    int a = std::max(0, i - span), b = std::min(w, i + span + 1);
                    const Vec *line = sum.data() + y * (w + 1);
                    total += b - a;
                    value = value + (line[b] - line[a]);
                }
                return value * (1.f / total);
            };
            image[id] = image[id] + mix(blur(r), blur(r + 1), radius - r) * weight;
        }
}
// A weak, wide point spread function on linear highlights.
void diffusion(vector<Vec> &image, int w, int h) {
    int r = std::max(2, w / 95);
    vector<Vec> a(w * h), b(w * h);
#pragma omp parallel for
    for (int i = 0; i < w * h; i++) {
        Vec c = image[i];
        a[i] = c * sat((c.y - .52f) * 1.3f);
    }
    for (int pass = 0; pass < 2; pass++) {
#pragma omp parallel for
        for (int j = 0; j < h; ++j) {
            Vec total{};
            for (int i = -r; i < w; ++i) {
                if (i + r < w)
                    total = total + a[j * w + i + r];
                if (i - r > 0)
                    total = total - a[j * w + i - r - 1];
                if (i >= 0)
                    b[j * w + i] = total * (1.f / (std::min(w - 1, i + r) - std::max(0, i - r) + 1));
            }
        }
#pragma omp parallel for schedule(static, 64)
        for (int i = 0; i < w; ++i) {
            Vec total{};
            for (int j = -r; j < h; ++j) {
                if (j + r < h)
                    total = total + b[(j + r) * w + i];
                if (j - r > 0)
                    total = total - b[(j - r - 1) * w + i];
                if (j >= 0)
                    a[j * w + i] = total * (1.f / (std::min(h - 1, j + r) - std::max(0, j - r) + 1));
            }
        }
    }
#pragma omp parallel for
    for (int i = 0; i < w * h; i++)
        image[i] = image[i] * .984f + a[i] * .016f;
}
float tone(float x) {
    x = std::max(0.f, x);
    return sqrtf(sat((x * (2.51f * x + .03f)) / (x * (2.43f * x + .59f) + .14f)));
}
void write(const vector<Vec> &image, int w, int h, int frame) {
    vector<unsigned char> bytes(w * h * 3);
#pragma omp parallel for
    for (int j = 0; j < h; ++j)
        for (int i = 0; i < w; ++i) {
            int id = j * w + i;
            float edge = sq(float(i) / w - .5f) + sq(float(j) / h - .5f);
            Vec col = image[id] * (1.03f - .88f * edge);
            float grain = (hash(i + frame * 11, j + 93 * frame) + hash(j, i + frame * 233) - 1) * 1.65f;
            auto encode = [&](float x) {
                return (unsigned char)std::clamp(tone(x) * 255 + .5f + grain, 0.f, 255.f);
            };
            bytes[3 * id] = encode(col.x);
            bytes[3 * id + 1] = encode(col.y);
            bytes[3 * id + 2] = encode(col.z);
        }
    printf("P6\n%d %d\n255\n", w, h);
    if (fwrite(bytes.data(), 1, bytes.size(), stdout) != bytes.size() || fflush(stdout))
        throw std::runtime_error("Output failed");
}
// Exercise the optical path before a long render, without writing media.
void checkModel() {
    auto require = [](bool ok, const char *reason) {
        if (!ok)
            throw std::runtime_error(reason);
    };
    require(fabsf(fresnel(1, 1) - .02037f) < .0001f, "Normal reflectance");
    require(fabsf(fresnel(0, transmittedCos(0)) - 1) < .00001f, "Grazing reflectance");
    Vec d = refract({.6f, -.8f, 0}, {0, 1, 0}, .8f, transmittedCos(.8f));
    require(fabsf(dot(d, d) - 1) < 1.e-5f && fabsf(d.x - .6f * eta) < 1.e-5f && d.y < 0, "Refraction");
    require(frequency(1, .2f) < frequency(1, 10) && frequency(500, 2) > sqrtf(9.81f * 500),
            "Wave dispersion");
    Sea sea(Shot::shoal);
    // The default field is perfectly flat. Its footprint should be uniform,
    // including at periodic seams where the light wraps to the opposite side.
    sea.caustics();
    float c = sea.p.sun.y;
    float expected = 1 - fresnel(c, transmittedCos(c));
    for (float e : sea.bed)
        require(fabsf(e - expected) < .001f, "Flat receiver");
    sea.evolve(1.25f);
    sea.caustics();
    vector<float> first = sea.bed;
    double energy = 0, variance = 0;
    for (float e : first) {
        require(e >= 0 && std::isfinite(e), "Invalid ray deposit");
        energy += e;
        variance += sq(e - expected);
    }
    require(fabs(energy / area - expected) < .01 && variance / area > .01,
            "Concentration or flux loss");
    sea.evolve(1.3f);
    sea.caustics();
    require(sea.bed != first, "Static caustics");
    sea.evolve(1.25f);
    sea.caustics();
    require(sea.bed == first, "Seek changed the light map");
    fprintf(stderr, "Water optics, dispersion, light concentration and seek checks passed.\n");
}
int number(std::string_view arg, int low, int high) {
    int n = 0;
    auto result = std::from_chars(arg.begin(), arg.end(), n);
    if (result.ec != std::errc{} || result.ptr != arg.end() || n < low || n > high)
        throw std::invalid_argument("Invalid numeric argument");
    return n;
}
} // namespace
int main(int argc, char **argv) try {
    if (argc == 2 && std::string_view(argv[1]) == "--check") {
        checkModel();
        return 0;
    }
    if (argc != 8)
        throw std::invalid_argument(
            "Usage: water silver|shoal|amber WIDTH HEIGHT FPS FIRST COUNT SAMPLES");
    std::string_view mode = argv[1];
    Shot s = mode == "silver"  ? Shot::silver
             : mode == "shoal" ? Shot::shoal
             : mode == "amber" ? Shot::amber
                               : throw std::invalid_argument("Unknown water study");
    int w = number(argv[2], 64, 4096), h = number(argv[3], 32, w);
    int fps = number(argv[4], 1, 240), first = number(argv[5], 0, 999999),
        count = number(argv[6], 1, 999999);
    int samples = number(argv[7], 1, 16);
    Frame scene(w, h, s);
    // Each timestamp is independent, including subframe samples across the
    // central half of the frame interval (180 degree shutter).
    for (int i = first; i < first + count; ++i) {
        vector<Vec> image(w * h);
        for (int k = 0; k < samples; ++k) {
            float a = (k + .5f) / samples;
            float t = (i + .5f + (a - .5f) * .5f) / fps;
            scene.render(t, a, fmodf(.5f + (k - (samples - 1) * .5f) * .618034f + 16, 1));
            expose(scene, image, 1.f / samples);
        }
        diffusion(image, w, h);
        write(image, w, h, i);
    }
} catch (const std::exception &e) {
    fprintf(stderr, "%s\n", e.what());
    return 1;
}
