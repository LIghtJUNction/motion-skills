#pragma once
#include "city.h"

const C plum = col(0x1c132a), cherry = col(0xfe462b);
void eye(Canvas &a, double t) {
    double k = S(8.75, 9.68, t);
    if (k < 1)
        city(a, t);
    double blink = S(10.91, 11.055, t) * (1 - S(11.075, 11.32, t));
    double zoom = 1 + 2.15 * pow(S(11.32, 12.5, t), 2.);
    double open = (1 - .986 * blink) * (1 + .036 * sin(5 * t));
    double gaze = 153 * S(9.89, 10.12, t) - 268 * S(10.39, 10.61, t) + 115 * S(10.86, 11.16, t);
    double twist = (t - 9) * .64 + 1.25 * S(11.28, 12.5, t);
    a.sync();
#pragma omp parallel for
    for (int j = 0; j < a.h; j++) {
        for (int i = 0; i < a.w; i++) {
            double X = (i + .5) * a.d - 1000, Y = (j + .5) * a.d - 500;
            double x = X / zoom, y = Y / zoom;
            double ang = atan2(y, x);
            double r = hypot(x, y);
            double d = hypot(x - gaze, y);
            double theta = atan2(y, x - gaze);
            double aa = a.d / zoom;
            double base = 1 - sq(x / 704.);
            double aperture = base * (y < 0 ? 334 : 307) * open;
            double edge = abs(y) - aperture;
            double net = 16.;
            double sx = fract((X + Y) / net) - .5, sy = fract((X - Y) / net) - .5;
            double lattice = hypot(sx, sy);
            double coverage = .34 - .19 * cos(r * .012 - 1.7 * t + 2 * sin(ang * 2));
            double shade = S(coverage + .055, coverage - .055, lattice);
            double val = sin(25 * ang - .004 * r + twist * 2. + 1.35 * sin(3 * ang + twist));
            double stripes = S(-.08, .08, val + .42);
            C c = lerp(col(0xff7943), cherry, stripes);
            c = lerp(c, plum, shade * mix(.27, .92, 1 - stripes));
            double dark = S(0, 3, edge - 37);
            if (edge < 42) {
                C interior = lerp(cream, col(0xf8ba93), S(0, 1, abs(y) / 337.) * .75);
                interior = lerp(interior, plum, .49 * S(.05, .97, -y / 340) * shade);
                // A rim surrounding the red sun, with coarse linocut rays.
                if (d < 299) {
                    double fan = fract(theta / tau * 46 + twist + .85 * pow(d / 325, 2.));
                    double band = S(292, 284, d) * S(171, 178, d);
                    double cut =
                        S(.01, .067, fan) * S(.34 + .5 * sq(d / 300), .29 + .5 * sq(d / 300), fan);
                    C ring = lerp(plum, col(0x9981ec), cut * band);
                    ring = lerp(ring, cream, S(272, 275, d) * S(280, 277, d));
                    double radius = 171 + 6 * cos(3 * t);
                    ring = lerp(ring, cherry, S(radius + 1, radius - 1, d));
                    double dot = 90 + 16 * sin(t * 3.6);
                    ring = lerp(ring, plum, S(dot + aa, dot - aa, d) * S(9.39, 9.83, t));
                    double dx = x - gaze + 89, dy = y + 93;
                    double flare = pow(abs(dx / 60.), .55) + pow(abs(dy / 72.), .55);
                    ring = lerp(ring, cream, S(1.03, .97, flare) * S(9.35, 9.9, t));
                    ring = lerp(ring, cream,
                                S(10, 8, hypot(x - gaze - 101, y - 70)) * S(9.35, 9.9, t));
                    interior = lerp(interior, ring, S(299, 295, d));
                }
                c = lerp(lerp(interior, plum, S(-28, -25, edge)), c, dark);
            }
            // The eyelids reveal the last few rows of the pixel skyline.
            if (k < 1) {
                C old = col(a.pix[j * a.w + i]);
                double wipe = S(-6, 6, edge + 29 - 1020 * sq(1 - k));
                double sun = S(250, 241, d);
                c = lerp(
                    old, c,
                    max(wipe, S(.42, .96, k) * (.4 + .6 * sun) + .6 * (1 - sun) * S(.65, 1, k)));
            }
            a.pix[j * a.w + i] = c.rgb();
        }
    }
    a.dirty();
}
