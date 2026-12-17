#pragma once
#include "letter.h"

// Cut edges in a common camera space. Each layer gets its own lateral speed.
double crest(double x, int l, double t) {
    x += l * l * (t - 3.25) * 6;
    double z = 17.31 * l;
    double u = x * .001;
    double valley = 200 * bump((x - 1090) / 500.);
    return 220 + 93 * l + valley + 85 * sin(u * 6.5 + z) + 93 * (noise(u * 5 + z) - .5) +
           65 * (noise(u * 12 + z) - .5) + 31 * (noise(u * 25 + z) - .5) +
           13 * (noise(u * 67 + z) - .5) + 7 * (noise(u * 172 + z) - .5) +
           3 * (noise(u * 378 + z) - .5);
}
void mountains(Canvas &a, double t) {
    auto p = a.p;
    double enter = S(1.99, 2.7, t);
    if (enter == 0)
        return;

    // Fine strips of mist cross the sun.
    for (int j = 0; j < 25; j++) {
        double x = rand01(j + 211) * 2450 - 380 - (t - 3) * mix(37, 65, rand01(j + 31));
        double y = 115 + rand01(37 + j) * 440;
        double w = 70 + 420 * rand01(j * 37);
        double h = 1.5 + 7 * rand01(j + 90);
        a.poly({{x, y}, {x + w * .72, y - h}, {x + w, y}, {x + .27 * w, y + 3}}, cream,
               enter * .76);
    }
    const unsigned shades[] = {0xe7c6a5, 0xd89e81, 0xaa776c, 0x6c5362,
                               0x3b3a4e, 0x1d2637, 0x111827};
    for (int l = 0; l < 7; l++) {
        double lift = (1 - S(2.04 + .062 * l, 2.82 + .056 * l, t)) * (960 - l * 60);
        if (lift > 915 - l * 50)
            continue;
        vector<double> yy(2001);
        for (int j = 0; j <= 2000; j++)
            yy[j] = crest(j, l, t) + lift;
        auto path = [&]() {
            cairo_move_to(p, 0, 1040);
            for (int j = 0; j <= 2000; j += 2)
                cairo_line_to(p, j, yy[j]);
            cairo_line_to(p, 2000, 1040);
            cairo_close_path(p);
        };
        C c = col(shades[l]);
        cairo_save(p);
        path();
        cairo_clip(p);
        auto g = cairo_pattern_create_linear(0, 180 + l * 93 + lift, 0, 610 + l * 89 + lift);
        auto stop = [&](double r, C v) {
            cairo_pattern_add_color_stop_rgb(g, r, v.r / 255., v.g / 255., v.b / 255.);
        };
        stop(0, c * .86);
        stop(.25, c);
        stop(1, lerp(c, cream, .44 - .052 * l));
        cairo_set_source(p, g);
        cairo_paint(p);
        cairo_pattern_destroy(g);
        // Copperplate hatching grows from the shaded faces.
        for (int k = 0; k < 530; k++) {
            double x =
                4.15 * k + 47 * rand01(k + 71 * l) - fmod(l * l * (t - 3.25) * 6 + 2200, 2200);
            if (x < 0)
                x += 2200;
            if (x >= 1990 || x < 10)
                continue;
            double y = yy[(int)x], slope = yy[(int)x + 9] - yy[(int)x - 9];
            if (slope > -2)
                continue;
            double len = (22 + 134 * rand01(k * 87 + 4)) * min(-slope / 17, 1.);
            a.stroke({x, y - 2}, {x - len * .51, y + len}, .75 + rand01(k), c * .43, .29);
        }
        cairo_restore(p);
        path();
        cairo_set_line_width(p, 1.5);
        a.ink(cream, .32);
        cairo_stroke(p);
        if (l < 3)
            continue;
        // Pines are fixed to the translating ground, including their spacing and shape.
        for (int k = 0; k < 440; k++) {
            unsigned key = k + 137 * l;
            double x = k * 6. + 7 * rand01(key) - 230 - l * l * (t - 3.25) * 6;
            if (x < 0 || x > 2000)
                continue;
            double y = yy[(int)x] + 2;
            double h = (7 + 75 * pow(rand01(key + 7), 3)) * (l - 1) * .28 * (.24 + noise(k * .023));
            if (y - h > 1000)
                continue;
            double w = h * .153;
            C pine = c * (.78 + .18 * rand01(key + 44));
            a.stroke({x, y}, {x, y - h}, max(.7, w * .17), pine);
            for (int i = 1; i < 6; i++) {
                double f = i / 6.;
                double r = w * (.25 + .86 * f);
                double v = y - h * (1.2 - f);
                a.poly({{x, v - .27 * h}, {x - r, v + .08 * h}, {x, v}, {x + r * .86, v + .07 * h}},
                       pine);
            }
        }
    }
    // Birds far beyond the folded crane.
    for (int j = 0; j < 15; j++) {
        double x = 339 + 74 * (t - 3) + j * 46 + rand01(j + 18) * 40;
        double y = 269 - 75 * sin(j * .26) + 40 * rand01(j + 5) - 34 * (t - 3);
        double w = (5 + rand01(j + 419) * 14) * S(2.8, 3.6, t);
        double h = sin(t * 7 + 3 * j) * w * .58;
        a.poly({{x - w, y - h}, {x, y - 2}, {x + w, y - h * .85}, {x, y + 3}}, black, enter);
    }
}

// Each wing rotates around the same root crease. Project width and height, then ink the folds.
void crane(Canvas &a, double t) {
    if (t < 3.15 || t > 6.02)
        return;
    double u = (t - 3.15) / 2.87;
    double scale = .12 + .87 * sq(u) + 1.02 * pow(u, 5);
    double x = -197 + 2100 * u + 920 * pow(u, 9);
    double y = 568 - 211 * sin(3.7 * u) + 46 * sin(u * 11) - 186 * pow(u, 7);
    auto p = a.p;
    cairo_save(p);
    cairo_translate(p, x, y);
    cairo_rotate(p, -.091 + .16 * cos(9 * u + .4));
    cairo_scale(p, scale, scale);
    auto wing = [&](int side) {
        double angle = .28 + 1.12 * sin(5 * pi * u + .32);
        double lift = -430 * sin(angle);
        double z = side * cos(angle);
        V A{-130, 30}, B{91, -16}, T{-205 + 128 * z, lift + 145 * z};
        V mid = (A + B) * .5, fold = T * .81 + A * .19;
        double light = (side == 1 ? 1. : .87) - .18 * max(0., -angle);
        a.poly({A, B, T}, cream * light);
        a.poly({A, mid, T}, col(0xe49870) * light);
        a.poly({A, fold, T + V{-85., 54.}}, col(0xedb58f) * light);
        a.poly({A, T + V{-85., 54.}, T}, col(0xffdfa9) * light, .55);
        a.poly({mid, B, T}, col(0xfff8e6) * light);
        a.stroke(T, mid, 1.5, cream);
    };
    wing(-1);
    // Beak, head, neck, body and split tail.
    a.poly({{-128, 61}, {-442, -100}, {-105, 6}, {47, 4}}, cream);
    a.poly({{-128, 61}, {-442, -100}, {-131, 31}}, col(0xe97047));
    a.poly({{40, 55}, {210, -128}, {228, -95}, {125, 46}}, col(0xffebc7));
    a.poly({{77, 43}, {210, -128}, {40, 55}}, flame);
    a.poly({{210, -128}, {290, -92}, {222, -96}}, black);
    a.poly({{-168, 28}, {14, -55}, {139, 14}, {-60, 104}}, cream);
    a.poly({{-168, 28}, {139, 14}, {-60, 104}}, col(0xf6542c));
    a.poly({{-60, 104}, {-27, 21}, {139, 14}}, col(0xfa9d6b));
    wing(1);
    cairo_restore(p);
}
void paper(Canvas &a, double t) {
    title(a, t);
    auto d = sun(t);
    if (t > 2.87) {
        a.clear(cream);
        d.x += 85 * S(2.87, 5.65, t);
        d.y -= 31 * S(2.87, 5.65, t);
        d.r += 21 * S(2.87, 5.65, t);
        a.dot(d.x, d.y, d.r, flame);
    }
    mountains(a, t);
    crane(a, t);
}
