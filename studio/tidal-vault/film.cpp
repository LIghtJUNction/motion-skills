#include "camera.h"
#include <charconv>
#include <chrono>
#include <cstring>
#include <embree4/rtcore.h>
#include <system_error>
struct Scene {
    RTCDevice dev = nullptr;
    RTCScene scene = nullptr;
    Mesh ruins = architecture(), actors;
    vector<Touch> entries = waterEntries(), active;
    Scene() {
        dev = rtcNewDevice("threads=3");
        if (!dev)
            throw std::runtime_error("Unable to create Embree device");
        scene = rtcNewScene(dev);
        if (!scene) {
            rtcReleaseDevice(dev);
            throw std::runtime_error("Unable to create Embree scene");
        }
        rtcSetSceneFlags(scene, RTC_SCENE_FLAG_DYNAMIC);
        attach(ruins, 0);
        rtcCommitScene(scene);
    }
    Scene(const Scene &) = delete;
    Scene &operator=(const Scene &) = delete;
    ~Scene() {
        rtcReleaseScene(scene);
        rtcReleaseDevice(dev);
    }
    void attach(Mesh &m, unsigned id) {
        RTCGeometry g = rtcNewGeometry(dev, RTC_GEOMETRY_TYPE_TRIANGLE);
        if (!g)
            throw std::runtime_error("Unable to create triangle geometry");
        // Embree can issue a 16-byte load at the last 12-byte FLOAT3.
        const size_t vertices = m.pos.size();
        m.pos.emplace_back();
        rtcSetSharedGeometryBuffer(g, RTC_BUFFER_TYPE_VERTEX, 0, RTC_FORMAT_FLOAT3, m.pos.data(),
                                   0, sizeof(V), vertices);
        rtcSetSharedGeometryBuffer(g, RTC_BUFFER_TYPE_INDEX, 0, RTC_FORMAT_UINT3, m.faces.data(),
                                   0, sizeof(Tri), m.faces.size());
        if (id)
            rtcSetGeometryBuildQuality(g, RTC_BUILD_QUALITY_LOW);
        rtcCommitGeometry(g);
        rtcAttachGeometryByID(scene, g, id);
        rtcReleaseGeometry(g);
    }
    void update(float t) {
        if (!actors.pos.empty())
            rtcDetachGeometry(scene, 1);
        active.clear();
        for (auto e : entries)
            if (t > e.time && t < e.time + 2.1f)
                active.push_back(e);
        actors = swimmers(t);
        attach(actors, 1);
        rtcCommitScene(scene);
        if (rtcGetDeviceError(dev) != RTC_ERROR_NONE)
            throw std::runtime_error("Embree scene error");
    }
    bool shadow(V p, V d) const {
        RTCRay r{p.x, p.y, p.z, .004f, d.x, d.y, d.z, 0, 250, ~0u, 0, 0};
        rtcOccluded1(scene, &r);
        return r.tfar < 0;
    }
    V trace(const Atlas &maps, V p, V d, float t, float &depth, bool reflected = false) const {
        float limit = d.y < -.0001f ? -p.y / d.y : 1e5f;
        RTCRayHit h{};
        h.ray = {p.x, p.y, p.z, .006f, d.x, d.y, d.z, 0, min(650.f, limit), ~0u, 0, 0};
        h.hit.geomID = RTC_INVALID_GEOMETRY_ID;
        rtcIntersect1(scene, &h);
        depth = h.ray.tfar;
        if (h.hit.geomID == RTC_INVALID_GEOMETRY_ID) {
            if (d.y >= 0 || reflected)
                return maps.env(d);
            V q = p + d * limit;
            V n = maps.normal(q.x, q.z, t, limit);
            float foam = 0;
            for (auto e : active) {
                float age = t - e.time;
                V delta = q - e.pos;
                if (fabsf(delta.x) > 8 || fabsf(delta.z) > 8)
                    continue;
                float r = len(delta);
                float phase = r - age * 3.8f;
                float wave = bell(phase * 1.36f) * smooth(2.1f, 0, age) * smooth(0, .14f, age);
                n = unit(n + delta * (wave * .17f * sinf(phase * 13) / (r + .001f)));
                foam += wave * sq(cosf(phase * 6.5f));
            }
            V r = d - n * (2 * dot(n, d));
            r.y = fabsf(r.y);
            float unused;
            V env = trace(maps, q, r, t, unused, true);
            float fresnel = .18f + .69f * powf(1 - sat(-dot(n, d)), 4);
            V water = mix(V{.011f, .047f, .069f}, V{.072f, .165f, .192f},
                          sat(.38f + n.z * 5 + n.x * 2));
            float light = sq(sat(1 - 7 * len(r - sun)));
            return mix(water, env * V{.79f, .93f, 1.04f}, fresnel) + sunColor * (light * .28f) +
                   V{.1f, .97f, 1.46f} * foam;
        }
        auto &m = h.hit.geomID ? actors : ruins;
        Tri k = m.faces[h.hit.primID];
        unsigned mat = m.mat[h.hit.primID];
        float u = h.hit.u, v = h.hit.v, w = 1 - u - v;
        auto interpolate = [&](const vector<V> &a) {
            return a[k.a] * w + a[k.b] * u + a[k.c] * v;
        };
        V n = unit(interpolate(m.norm)), q = p + d * depth;
        if (dot(n, d) > 0)
            n = -n;
        V st = interpolate(m.uv);
        float ndv = sat(-dot(n, d)), ndl = sat(dot(n, sun));
        V ref = d + n * (2 * ndv);
        float lit = ndl > 0 && !shadow(q + n * .002f, sun) ? 1 : 0;
        float rim = sq(1 - ndv);
        float sp = sat(dot(ref, sun));
        V spec = V{1, .7f, .34f} * (lit * (5.f * powf(sp, 66) + .65f * powf(sp, 8)));
        V key = V{.95f, .52f, .29f} * (lit * ndl);
        V c;
        if (mat == Skin) {
            V tex = maps.paint.sample((st.x + 10) * 102.4f,
                                      (st.y + 5) * 51.2f + (st.z > 0 ? 512 : 0));
            float pulse = .65f + .35f * sinf(t * 2.7f + st.y * .97f - .5f * fabsf(st.x));
            V fill = V{.23f, .35f, .5f} * (.72f + .23f * n.y);
            c = tex * V{.73f, .68f, .94f} * (fill + key * .52f + white * (.17f + pulse * .35f));
            c += V{.013f, .061f, .094f} * sq(sat(dot(n, unit(V{-1, .66f, -.8f}))));
            c += spec * .23f + maps.env(ref) * (.018f + .21f * rim) + V{.04f, .26f, .44f} * rim;
        } else if (mat == Gold || mat == Bronze) {
            c = (maps.env(ref) * 1.23f + spec * 1.83f + key * .55f + white * .094f) *
                V{1, .62f, .22f} * (mat == Gold ? 1.6f : .88f);
        } else if (mat == Lumen)
            c = {.5f, 4.5f, 6.5f};
        else if (mat == Lamp)
            c = V{3.6f, 1.48f, .33f};
        else if (mat == Eye || mat == Onyx)
            c = V{.009f, .04f, .064f} + maps.env(ref) * (.085f + rim * .6f) + spec * .32f +
                key * .14f;
        else {
            float grain = fbm(q.x * 1.71f + q.z * 2.14f, q.y * 1.39f + q.z * .5f, 4);
            float cracks = bell((grain - .49f) * 59);
            V albedo = mix(V{.048f, .048f, .065f}, V{.315f, .32f, .325f}, sq(grain));
            c = albedo * (V{.28f, .44f, .59f} * (.7f + .32f * n.y) + key * 1.61f) + spec * .14f +
                maps.env(ref) * (.1f * rim + .018f);
            c += V{.25f, .115f, .052f} * (cracks * grain);
        }
        if (reflected && mat == Skin)
            c = c * 1.82f;
        float fog = 1 - expf(-depth * (mat >= Stone ? .010f : .0038f));
        V haze = mix(V{.092f, .147f, .205f}, V{.75f, .314f, .15f},
                     sq(sat(dot(d, sun))) * smooth(.6f, .05f, d.y));
        return mix(c, haze, fog);
    }
};
struct Film {
    int W, H;
    vector<V> image, bloom, blur;
    vector<float> depth;
    vector<unsigned char> pixels;
    Film(int w, int h)
        : W(w), H(h), image(w * h), bloom(w * h / 16), blur(w * h / 16), depth(w * h),
          pixels(w * h * 3) {}
    void glow(int r) {
        int w = W / 4, h = H / 4;
#pragma omp parallel for
        for (int j = 0; j < h; j++) {
            V sum = bloom[j * w] * r;
            for (int i = 0; i < r; i++)
                sum += bloom[j * w + i];
            for (int i = 0; i < w; i++) {
                sum += bloom[j * w + min(i + r, w - 1)];
                blur[j * w + i] = sum / (2 * r + 1.f);
                sum += -bloom[j * w + max(0, i - r)];
            }
        }
#pragma omp parallel for
        for (int i = 0; i < w; i++) {
            V sum = blur[i] * r;
            for (int j = 0; j < r; j++)
                sum += blur[j * w + i];
            for (int j = 0; j < h; j++) {
                sum += blur[min(j + r, h - 1) * w + i];
                bloom[j * w + i] = sum / (2 * r + 1.f);
                sum += -blur[max(0, j - r) * w + i];
            }
        }
    }
    void post(float t) {
        int w = W / 4;
#pragma omp parallel for
        for (int y = 0; y < H; y += 4)
            for (int x = 0; x < W; x += 4) {
                V c{};
                for (int j = 0; j < 4; j++)
                    for (int i = 0; i < 4; i++) {
                        V a = image[(y + j) * W + x + i];
                        c += a * sat((max(a.x, max(a.y, a.z)) - .45f) * 1.1f);
                    }
                bloom[(y / 4) * w + x / 4] = c / 16;
            }
        for (int k : {1, 2, 6, 13}) {
            glow(min(H / 4 - 1, max(1, k * W / 1280)));
#pragma omp parallel for
            for (int y = 0; y < H; y++)
                for (int x = 0; x < W; x++) {
                    int i = y / 4 * w + x / 4, j = (y / 4 + 1 < H / 4) ? i + w : i;
                    int d = x / 4 == w - 1 ? 0 : 1;
                    V v = mix(mix(bloom[i], bloom[i + d], (x % 4) * .25f),
                              mix(bloom[j], bloom[j + d], (x % 4) * .25f), (y % 4) * .25f);
                    image[y * W + x] += v * (k == 1 ? .087f : .067f);
                }
        }
#pragma omp parallel for
        for (int y = 0; y < H; y++)
            for (int x = 0; x < W; x++) {
                int i = y * W + x;
                float vig = 1 - .85f * (sq(x / float(W) - .5f) + sq(y / float(H) - .5f));
                V color = image[i] * (vig * .79f);
                float grain = (rnd(i + int(t * 65535) * 9181u) - .5f) * 2.75f;
                auto grade = [&](float v) {
                    float z = sat((v * (2.51f * v + .03f)) / (v * (2.43f * v + .59f) + .14f));
                    return (unsigned char)std::clamp(255 * sqrtf(z) + grain, 0.f, 255.f);
                };
                pixels[3 * i] = grade(color.x);
                pixels[3 * i + 1] = grade(color.y);
                pixels[3 * i + 2] = grade(color.z);
            }
    }
    void render(const Scene &scene, const Atlas &atlas, float t, int samples) {
        Camera cam(t);
        float focal = .5f * W / tanf(cam.fov * pi / 360);
#pragma omp parallel for schedule(dynamic, 4)
        for (int j = 0; j < H; j++)
            for (int i = 0; i < W; i++) {
                V acc{};
                float dist = 0;
                for (int s = 0; s < samples; s++) {
                    float ox = (s + .5f) / samples,
                          oy = fract(.5f + (s - .5f * (samples - 1)) * .618034f);
                    V d = unit(cam.front * focal + cam.right * (i + ox - W * .5f) +
                               cam.up * (H * .5f - j - oy));
                    acc += scene.trace(atlas, cam.p, d, t, dist);
                }
                image[j * W + i] = acc / float(samples);
                depth[j * W + i] = dist;
            }
        // Airborne glints move in world space and disappear behind the real silhouettes.
        vector<V> trail;
        for (float side : {-1.f, 1.f})
            for (int j = 0; j < 151; j++) {
                float then = t - .012f * j;
                trail.push_back(wingTip(then, side));
            }
        for (int i = 0; i < 17900 + int(scene.active.size()) * 930; i++) {
            float seed = rnd(i + 88);
            V p = {rnd(i + 779) * 64 - 32, 16 * rnd(i + 500) + .35f * sinf(t + i),
                   -25 + rnd(i + 314) * 172};
            p.x += 1.9f * sinf(t * .45f + i);
            p.z -= t * .48f;
            float decay = 1;
            if (i >= 17900) {
                auto e = scene.active[(i - 17900) / 930];
                float age = t - e.time - .22f * rnd(i + 292);
                if (age < 0 || age > 1.42f)
                    continue;
                float a = seed * tau;
                float speed = 1 + 3 * rnd(i + 71);
                p = e.pos +
                    V{speed * cosf(a), 2 + 4.74f * rnd(i + 94), 1.24f + speed * sinf(a)} * age -
                    Y * (4.905f * age * age);
                if (p.y < 0)
                    continue;
                decay = 3.6f * smooth(1.42f, .1f, age);
            } else if (i >= 14000) {
                float age = fract(rnd(i + 8327) + t / 1.8f);
                int j = int(150 * age) + (i % 2) * 151;
                float spread = .04f + age * .96f;
                p = mix(trail[j], trail[j + 1], fract(150 * age)) +
                    V{rnd(i + 57) - .5f, rnd(i + 99) - .5f, rnd(i + 3) - .5f} * spread -
                    Y * (age * age * 1.3f);
                decay = sq(1 - age) * 4;
            }
            if (p.y < 0)
                continue;
            V dp = p - cam.p;
            float z = dot(dp, cam.front);
            if (z < .22f || z > 52)
                continue;
            float x = W * .5f + focal * dot(dp, cam.right) / z,
                  y = H * .5f - focal * dot(dp, cam.up) / z;
            float size = min(.009f * W, .33f + (.0009f + .005f * seed) * focal / z);
            if (x < -4 || x > W + 4 || y < -4 || y > H + 4)
                continue;
            V light = mix(V{1, .5f, .1f}, V{.25f, .88f, 1.22f}, smooth(.65f, .91f, seed)) *
                      (.88f * sq(sinf(seed * 500 + t * 1.53f)) * smooth(52, 16, z) *
                       smooth(.23f, 2, z));
            if (i >= 14000)
                light = (seed > .2f ? V{.05f, .83f, 1.63f} : V{1.55f, .64f, .13f}) *
                        (decay * (.25f + sq(sinf(seed * 1121 + t * 6))));
            int r = int(size * 2) + 1;
            for (int b = max(0, int(y) - r); b <= min(H - 1, int(y) + r); b++)
                for (int a = max(0, int(x) - r); a <= min(W - 1, int(x) + r); a++)
                    if (depth[b * W + a] > len(dp))
                        image[b * W + a] += light * expf(-(sq(a - x) + sq(b - y)) / sq(size));
        }
        post(t);
        if (fwrite(pixels.data(), 1, pixels.size(), stdout) != pixels.size())
            throw std::runtime_error("frame write failed");
    }
};
int main(int argc, char **argv) {
    if (argc == 2 && std::strcmp(argv[1], "--contacts") == 0) {
        // Match each water sound to the projected side of its wing at the actual impact.
        auto entries = waterEntries();
        std::sort(entries.begin(), entries.end(),
                  [](Touch a, Touch b) { return a.time < b.time; });
        for (const auto &entry : entries) {
            Camera cam(entry.time);
            V delta = entry.pos - cam.p;
            float half = dot(delta, cam.front) * tanf(cam.fov * pi / 360);
            float pan = dot(delta, cam.right) / max(.001f, half);
            printf("%.6f,%.6f\n", entry.time, std::clamp(pan, -.85f, .85f));
        }
        return fflush(stdout) == 0 ? 0 : 1;
    }
    if (argc != 7) {
        fprintf(stderr, "usage: render WIDTH HEIGHT FPS START COUNT SAMPLES > rgb24.raw\n       "
                        "render --contacts\n");
        return 2;
    }
    int args[6]{};
    for (int i = 0; i < 6; ++i) {
        const char *str = argv[i + 1], *end = str + std::strlen(str);
        auto parsed = std::from_chars(str, end, args[i]);
        if (parsed.ec != std::errc{} || parsed.ptr != end)
            return 2;
    }
    auto [w, h, fps, start, n, s] = args;
    if (w < 160 || h < 96 || w % 4 || h % 4 || w > 8192 || h > 8192 || fps < 1 || fps > 240 ||
        start < 0 || start >= fps * 24 || n < 1 || n > fps * 24 - start || s < 1 || s > 32)
        return 2;
    Atlas maps;
    Scene scene;
    Film film(w, h);
    auto clock = std::chrono::steady_clock::now();
    for (int i = 0; i < n; i++) {
        float t = float(i + start) / fps;
        scene.update(t);
        film.render(scene, maps, t, s);
        if (i % 24 == 0 || i + 1 == n)
            fprintf(
                stderr, "%d/%d frames, %.3f s/frame\n", i + 1, n,
                std::chrono::duration<double>(std::chrono::steady_clock::now() - clock).count() /
                    (i + 1));
    }
    return fflush(stdout) == 0 ? 0 : 1;
}
