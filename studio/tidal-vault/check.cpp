#include "camera.h"
#include <limits>

void check(bool result, const char *message) {
    if (!result)
        throw std::runtime_error(message);
}
void testCrossings() {
    vector<Touch> hits;
    auto save = [&](V p, float t) { hits.push_back({p, t}); };
    // Starts inside, rests exactly on the surface, and enters between samples.
    float track[] = {-1, 1, 0, 0, -1, 1, -3};
    motion::surfaceEntries(
        6, 1, [&](float t) { return V{t, track[int(t)] + t, 0}; },
        [](V p, float t) { return p.y - t; }, save);
    check(hits.size() == 2 && hits[0].time == 2 && hits[1].time == 5.25f &&
              hits[1].pos.y == 5.25f,
          "Moving-plane entry mismatch");
    bool threw = false;
    try {
        motion::surfaceEntries(
            4, 0, [](float) { return V{}; }, [](V p, float) { return p.y; }, save);
    } catch (const std::invalid_argument &) {
        threw = true;
    }
    check(threw, "Accepted zero timestep");
    threw = false;
    try {
        motion::surfaceEntries(
            4, 1, [](float) { return V{}; },
            [](V, float t) { return t == 0 ? 1.f : std::numeric_limits<float>::quiet_NaN(); },
            save);
    } catch (const std::domain_error &) {
        threw = true;
    }
    check(threw, "Accepted invalid clearance");
    auto events = waterEntries(), fine = waterEntries(200);
    check(events.size() == 4 && events.size() == fine.size(), "Entry count changed");
    for (size_t i = 0; i < events.size(); ++i) {
        auto a = events[i], b = fine[i];
        check(fabsf(a.time - b.time) < .001f && fabsf(a.pos.y) < .0001f &&
                  len(a.pos - b.pos) < .01f,
              "Unstable contact");
        printf("entry %.4f s  (%.3f, %.3f, %.3f)\n", a.time, a.pos.x, a.pos.y, a.pos.z);
    }
}

void testCycle() {
    auto base = manta(0);
    for (auto tri : base.faces)
        check(max(tri.a, max(tri.b, tri.c)) < base.pos.size(), "Bad index");
    for (int i = 1; i <= 32; i++) {
        Mesh m = manta(i * .125f);
        check(m.pos.size() == base.pos.size() && m.mat == base.mat &&
                  m.faces.size() == base.faces.size(),
              "Topology mismatch");
        for (size_t k = 0; k < m.faces.size(); k++) {
            Tri a = m.faces[k], b = base.faces[k];
            check(a.a == b.a && a.b == b.b && a.c == b.c, "Indices changed");
        }
        for (size_t k = 0; k < m.pos.size(); k++) {
            check(std::isfinite(len(m.pos[k])) && std::isfinite(len(m.norm[k])),
                  "Invalid geometry");
            if (i == 32)
                check(len(m.pos[k] - base.pos[k]) < .0001f, "Loop seam");
        }
    }
}
void testViews() {
    const auto ruins = architecture();
    float clearance = 100, skin = 100, lowest = 100, spin = 0;
    Camera last(0);
    for (int f = 0; f < 720; f++) {
        float t = f / 30.f;
        Camera cam(t);
        check(cam.p.y > .1f && fabsf(len(cam.right) - 1) < .0001f &&
                  fabsf(dot(cam.up, cam.right)) < .0001f,
              "Camera frame");
        if (f != 300 && f != 450)
            spin = max(spin, len(cam.right - last.right));
        last = cam;
        for (V p : ruins.pos)
            clearance = min(clearance, len(p - cam.p));
        Stroke stroke(t);
        for (int i = -32; i <= 32; ++i)
            for (int j = 0; j < 16; ++j) {
                V point = placement(stroke.surface(i / 32.f, tau * j / 16), t);
                skin = min(skin, len(cam.p - point));
                lowest = min(lowest, point.y);
            }
    }
    printf("Sampled camera distances to stone %.3f, to skin %.3f. Lowest skin %.3f. Max "
           "right-axis step %.4f\n",
           clearance, skin, lowest, spin);
    check(lowest > -.2f && clearance > 1 && skin > 1 && spin < .16f,
          "Review shot clearance or camera speed");
}
int main() {
    testCrossings();
    testCycle();
    testViews();
}
