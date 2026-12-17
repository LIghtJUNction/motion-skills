#pragma once
#include "draw.h"

// Original, font-free lowercase forms. The first tittle has a separate trajectory.
const char word[] = "motion skills";
const int widths[] = {150, 102, 73, 36, 102, 99, 45, 92, 99, 36, 36, 36, 92};
const double unit = 1.72;
double start(int i) {
    double x = 0;
    for (int j = 0; j < i; j++)
        x += widths[j] + 6;
    return x;
}
double origin() { return 1000 - unit * (start(13) - 6) / 2; }
double dotX() { return origin() + (start(3) + 18 + 10) * unit; }
double dotY() { return 502 - 71 * unit; }
void glyph(cairo_t *p, char ch, bool dotted) {
    auto m = [&](double x, double y) { cairo_move_to(p, x, y); };
    auto l = [&](double x, double y) { cairo_line_to(p, x, y); };
    auto b = [&](double x, double y, double v, double w, double a, double c) {
        cairo_curve_to(p, x, y, v, w, a, c);
    };
    auto r = [&](double x, double y, double w, double h) { cairo_rectangle(p, x, y, w, h); };
    switch (ch) {
    case 'm':
    case 'n':
        m(0, 100);
        l(0, 0);
        l(35, 0);
        l(35, 12);
        b(47, -6, 73, -8, 85, 9);
        if (ch == 'm') {
            b(102, -11, 150, -10, 150, 35);
            l(150, 100);
            l(114, 100);
            l(114, 41);
            b(114, 22, 93, 22, 93, 43);
            l(93, 100);
            l(57, 100);
            l(57, 41);
            b(57, 22, 36, 22, 36, 43);
        } else {
            b(95, 15, 99, 26, 99, 42);
            l(99, 100);
            l(63, 100);
            l(63, 44);
            b(63, 22, 36, 22, 36, 44);
        }
        l(36, 100);
        break;
    case 'o':
        cairo_arc(p, 51, 50, 52, 0, tau);
        cairo_new_sub_path(p);
        cairo_arc_negative(p, 51, 50, 18, tau, 0);
        break;
    case 't':
        m(13, -26);
        l(49, -36);
        l(49, 0);
        l(72, 0);
        l(72, 28);
        l(49, 28);
        l(49, 61);
        b(49, 72, 57, 72, 73, 69);
        l(73, 97);
        b(40, 107, 13, 97, 13, 68);
        l(13, 28);
        l(0, 28);
        l(0, 0);
        l(13, 0);
        break;
    case 'i':
        r(0, 0, 36, 100);
        if (dotted) {
            cairo_new_sub_path(p);
            cairo_arc(p, 18, -26, 19, 0, tau);
        }
        break;
    case 'l':
        r(0, -45, 36, 145);
        break;
    case 'k':
        m(0, -45);
        l(36, -45);
        l(36, 31);
        l(57, 0);
        l(99, 0);
        l(64, 45);
        l(100, 100);
        l(57, 100);
        l(36, 65);
        l(36, 100);
        l(0, 100);
        break;
    case 's':
        m(89, 25);
        l(59, 32);
        b(55, 17, 34, 19, 34, 28);
        b(34, 40, 92, 31, 92, 68);
        b(92, 110, 11, 115, 0, 74);
        l(32, 67);
        b(35, 84, 58, 81, 58, 73);
        b(58, 60, 2, 70, 2, 31);
        b(2, -9, 77, -15, 89, 25);
        break;
    }
    cairo_close_path(p);
    cairo_fill(p);
}
void logotype(Canvas &a, double t, C ink, double trail = 0, double travel = 0) {
    auto p = a.p;
    for (int i = 0; i < 13; i++) {
        if (word[i] == ' ')
            continue;
        double u = (t - .25 - .067 * i) / .217;
        double amp = (bump(u) - .32 * bump((u - 1.42) * 1.2)) * S(0, .12, t);
        double lead = S(1.53, 2.43, t - .042 * abs(i - 3));
        double scale = 1 + amp * 1.05 + lead * (1 - lead) * 3.8;
        double x = origin() + unit * (start(i) + widths[i] * .5);
        double y = 502 - 73 * amp + lead * 760 + travel;
        cairo_save(p);
        cairo_translate(p, x + trail * amp * 32, y + trail * amp * 70);
        cairo_scale(p, unit, unit);
        cairo_matrix_t tr{1., 0., -.14 - .21 * amp + .18 * sin(lead * pi), scale, 0, 0};
        cairo_transform(p, &tr);
        cairo_translate(p, -widths[i] * .5, -45);
        a.ink(ink);
        glyph(p, word[i], i != 3);
        cairo_restore(p);
    }
}
struct Dot {
    double x, y, r;
};
Dot sun(double t) {
    double w = bump((t - .451) / .217) - .32 * bump(((t - .451) / .217 - 1.42) * 1.2);
    w *= S(0, .12, t);
    double u = S(1.48, 2.87, t);
    double x = mix(dotX(), 1070, u) + w * 26 + 85 * sin(u * pi);
    double y = mix(dotY(), 356, u) - 193 * w - 210 * sin(pi * u);
    return {x, y, unit * 19 * (1 + .13 * w) + 154 * S(1.74, 2.82, t)};
}
void title(Canvas &a, double t) {
    a.clear(cream);
    logotype(a, t, flame, 1);
    logotype(a, t, black);
    auto d = sun(t);
    a.dot(d.x, d.y, d.r, flame);
}
