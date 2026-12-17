#include "iris.h"

struct Photon {
    float r = 0, g = 0, b = 0;
    void add(C c, double f) {
        r += c.r * f;
        g += c.g * f;
        b += c.b * f;
    }
};

struct Attractor {
    Canvas stencil{960};
    vector<V> points;
    Attractor() {
        stencil.clear(C());
        logotype(stencil, -1, C(255, 255, 255));
        stencil.sync();
        for (int y = 0; y < stencil.h; y++)
            for (int x = 0; x < stencil.w; x++) {
                if ((stencil.pix[y * stencil.w + x] & 255) > 128)
                    points.push_back({(x + .5) * stencil.d, (y + .5) * stencil.d});
            }
    }
    V operator()(unsigned key) const {
        return points[size_t(rand01(341 * key + 8782) * points.size())];
    }
};

struct Loom {
    Canvas &a;
    const Attractor &target;
    vector<Photon> photons;
    Loom(Canvas &a, const Attractor &target) : a(a), target(target), photons(a.pix.size()) {}
    // Subpixel additive emission. No alpha sorting or view-dependent reassignment.
    void splat(double x, double y, C c, double lum) {
        x /= a.d;
        y /= a.d;
        if (x < 0 || x >= a.w - 1 || y < 0 || y >= a.h - 1)
            return;
        int i = int(x), j = int(y);
        double f = x - i, g = y - j;
        Photon *p = &photons[j * a.w + i];
        p->add(c, (1 - f) * (1 - g) * lum);
        p[1].add(c, f * (1 - g) * lum);
        p[a.w].add(c, (1 - f) * g * lum);
        p[a.w + 1].add(c, f * g * lum);
    }
    void trace(double t) {
        fill(photons.begin(), photons.end(), Photon());
        double u = t - 12.5;
        double fold = S(.09, 1.86, u), twist = S(2.05, 3.91, u);
        double rot = .21 * sin(u * 1.5) + .68 * fold - .91 * twist;
        double spin = .66 * u;
        double tilt = 1.02 * sin(.79 * u) * fold - .25 * twist;
        double ca = cos(tilt), sa = sin(tilt), cz = cos(rot), sz = sin(rot);
        double expand = 1 + .16 * sin(u * 1.5) + .35 * (1 - fold);
        double burst = S(3.35, 4.3, u);
        const int L = 422, N = 1770;
        double exposure = 1.22 * a.h * a.h / (960. * 960.);
        for (int l = 0; l < L; l++) {
            double seed = rand01(l + 181), v = tau * (l + .5) / L;
            double glint = pow(rand01(l + 722), 7);
            double stray = pow(rand01(l + 2257), 11);
            double width = (.75 + .25 * rand01(l + 147)) * mix(124., 164., fold) + stray * 85.;
            double density = (.18 + 2.4 * glint + .32 * seed) * (1 - .68 * stray);
            for (int i = 0; i < N; i++) {
                unsigned k = i * L + l;
                double th = tau * i / N;
                double phi = v + th * 3 + sin(2 * th - u) * 1.13 + u * .92;
                double phi2 = phi + .8 * sin(3 * th + spin) * fold;
                double rad = 338 + width * cos(phi2) +
                             fold * (64 * sin(3 * th + u) + 44 * sin(th * 2 - 1.33 * u)) +
                             13 * sin(th * 9 + 5 * v + u) + stray * 8 * cos(21 * th + u * 2);
                double z =
                    width * sin(phi2) + fold * (172 * sin(2 * th + u) + 93 * sin(3 * th - .3 * u));
                double x = rad * cos(th + spin) * (1 + fold * .47);
                double y = rad * sin(th + spin) * (1 - .13 * twist);
                double Y = y * ca - z * sa, Z = y * sa + z * ca;
                double scale = expand * 1390 / (1600 - Z);
                double X = (x * cz - Y * sz) * scale;
                Y = (x * sz + Y * cz) * scale;
                double heat = .5 + .49 * cos(th * 2 + v * .12 - u * .93 + 1.8);
                C c = lerp(C(40, 71, 220), C(45, 212, 239), S(.0, .37, heat));
                c = lerp(c, C(238, 60, 102), S(.33, .65, heat));
                c = lerp(c, C(255, 149, 46), S(.66, 1., heat));
                c = lerp(c, C(255, 60, 19), .88 * (1 - fold));
                c = lerp(c, cream, .58 * glint);
                double pulse = .45 + 1.8 * bump(sin(th + .5 * v - 2.41 * u) * 7);
                double bright = density * exposure * pulse * clamp(1 + Z / 510., .15, 2.1);
                if (u > 3.23) {
                    double r = rand01(k * 11 + 35);
                    double launch = S(3.33, 4.41, u - .25 * r);
                    V p = target(k);
                    double gather = S(3.94, 5.31, u - .34 * r - .78 * (p.x / 2000. - .5));
                    double swirl = launch * (.76 + r * .25);
                    double dx = cos(swirl) * X - sin(swirl) * Y,
                           dy = sin(swirl) * X + cos(swirl) * Y;
                    double cloud = launch * (.17 + 1.2 * rand01(k * 7 + 1));
                    X = mix(dx * (1 + cloud) + cloud * (rand01(k * 23) - .5) * 260, p.x - 1000,
                            gather);
                    Y = mix(dy * (1 + cloud) + cloud * (rand01(k * 5) - .5) * 230, p.y - 500,
                            gather);
                    double arc = sin(gather * pi);
                    Y += arc * (rand01(k * 41 + 5) - .5) * 230;
                    X += arc * 130 * cos(4 * th + v);
                    c = lerp(c, cream, S(.21, 1, gather));
                    bright = mix(bright, exposure * (r > .76 ? 1.82 : .14), burst);
                    bright *= mix(1., .51, gather);
                }
                splat(1000 + X, 500 + Y, c, bright);
            }
        }
        for (int i = 0; i < 3050; i++) {
            double phi = rand01(17 * i) * tau + spin * (.12 + .2 * rand01(i + 174));
            double r = 234 + rand01(171 * i) * 1010;
            splat(1000 + cos(phi) * r, 500 + sin(phi) * r, cream,
                  (.05 + .87 * pow(rand01(13 * i), 4)) * S(5.21, 3.95, u));
        }
        double back = S(17.77, 18.95, t);
        double x = mix(1000, dotX(), back);
        double y = mix(500, dotY(), back) - 281 * sin(back * pi);
        double rr = mix(83, 19 * unit, S(.01, 2.4, u)) *
                    (1 - .23 * bump((t - 18.94) / .059) + .15 * bump((t - 19.03) / .07));
        double settle = S(18.16, 18.85, t);
        a.sync();
#pragma omp parallel for
        for (int j = 0; j < a.h; j++)
            for (int i = 0; i < a.w; i++) {
                double X = (i + .5) * a.d, Y = (j + .5) * a.d;
                double d = hypot(X - x, Y - y);
                Photon q = photons[j * a.w + i];
                double light = (1 - back) * (42 * bump(d / 152.) + 9 * bump(d / 430.));
                auto map = [](double x) { return 255 * (1 - exp(-x / 215.)); };
                C c(map(q.r + 9 + light * 2), map(q.g + 7 + light * .45),
                    map(q.b + 22 + light * .43));
                double stamp = target.stencil.pix[int(Y / target.stencil.d) * target.stencil.w +
                                                  int(X / target.stencil.d)] &
                               255;
                C paper = lerp(plum, cream, stamp / 255.);
                c = lerp(c, paper, settle);
                double invert =
                    S(-15, 13, 2650 * S(18.93, 19.45, t) - hypot(X - dotX(), Y - dotY()) - 20);
                c = lerp(c, lerp(cream, black, stamp / 255.), invert);
                c = lerp(c, flame, S(rr + a.d, rr - a.d, d));
                a.pix[j * a.w + i] = c.rgb();
            }
        a.dirty();
    }
};

int main(int argc, char **argv) {
    if (argc < 4 || argc % 2 != 0)
        return 2;
    Canvas a(atoi(argv[1])), b(a.h);
    Attractor target;
    Loom loom(a, target);
    for (int i = 2; i < argc; i += 2) {
        for (int f = atoi(argv[i]); f < atoi(argv[i + 1]); f++) {
            double t = f / 24.;
            if (t > 19.5)
                title(a, 0);
            else {
                loom.trace(t);
                if (t < 12.86) {
                    eye(b, t);
                    a.sync();
                    b.sync();
                    double radius = 1520 * S(12.12, 12.86, t);
                    for (int j = 0; j < a.h; j++)
                        for (int x = 0; x < a.w; x++) {
                            int idx = j * a.w + x;
                            double r = hypot((x + .5) * a.d - 1000, (j + .5) * a.d - 500);
                            a.pix[idx] =
                                lerp(col(b.pix[idx]), col(a.pix[idx]), S(0, 148, radius - r)).rgb();
                        }
                    a.dirty();
                }
            }
            a.output();
        }
    }
}
