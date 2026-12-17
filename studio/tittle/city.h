#pragma once
#include "ranges.h"

// A 384 x 192 grid with quantized parallax. The reflected skyline is sampled before the poles.
void city(Canvas &a, double t) {
    const int W = 384, H = 192, L = 140;
    vector<unsigned> buf(W * H);
    auto rect = [&](int x, int y, int w, int h, C c) {
        for (int j = max(y, 0); j < min(y + h, H); j++)
            for (int i = max(x, 0); i < min(x + w, W); i++)
                buf[j * W + i] = c.rgb();
    };
    auto put = [&](int x, int y, C c) {
        if (x >= 0 && x < W && y >= 0 && y < H)
            buf[y * W + x] = c.rgb();
    };
    double s = t - 5.625;
    double glide = S(0, 3.75, s);
    int cx = 222 - 30 * glide, cy = 62 + 34 * glide;
    int radius = 40 + int(7 * glide);
    const C orange = col(0xff5136), gold = col(0xffde90), dusk = col(0x211833);
    for (int j = 0; j < H; j++) {
        C sky = lerp(col(0x29245a), col(0x9d5489), S(-14, 73, j));
        sky = lerp(sky, col(0xff9980), S(39, 105, j));
        sky = lerp(sky, gold, S(99, 139, j));
        for (int i = 0; i < W; i++) {
            double r = hypot(i - cx, j - cy);
            C c = lerp(sky, col(0xff7664), .52 * bump(r / 80));
            if (r <= radius && !(j > cy + 5 && (j - cy - 4) % 7 < 1 + (j - cy) / 21))
                c = lerp(orange, col(0xffbf60), .83 * S(cy + radius, cy - radius, j));
            put(i, j, c);
        }
    }
    for (int k = 0; k < 139; k++) {
        int x = int(rand01(k + 49) * 415) - int(s * 1.3);
        int y = rand01(k + 198) * 68;
        if (hypot(x - cx, y - cy) < radius + 2)
            continue;
        double f = .5 + .49 * sin(k * 18. + s * 5);
        C c = lerp(col(0x925691), cream, f);
        put(x, y, c);
        if (k % 16 == 2 && f > .8) {
            rect(x - 1, y, 3, 1, c);
            rect(x, y - 1, 1, 3, c);
        }
    }
    // Stepped banks of cirrus lit from below.
    for (int k = 0; k < 28; k++) {
        int x0 = int(565 * rand01(k + 31)) - 117 - int((4 + 2 * rand01(k)) * s);
        int y0 = 16 + rand01(k + 99) * 92;
        int n = 22 + 90 * rand01(k + 12);
        C coral = lerp(col(0xe88590), col(0xffbd88), S(20, 100, y0));
        for (int x = 0; x < n; x++) {
            int h = pow(sin(pi * x / n), 1.6) *
                    (2 + 12 * noise(x * .042 + k * 4.6) + 5 * noise(x * .128)) * rand01(k + 84);
            if (h == 0 || abs(x + x0 - cx) < radius * .85)
                continue;
            int bottom = y0 + floor(noise(x * .04 + k) * 3);
            rect(x0 + x, bottom - h, 1, h, lerp(col(0x653976), col(0xd96279), y0 / 101.));
            rect(x0 + x, bottom - 1, 1, 1, coral);
            if (h > 4)
                put(x0 + x, bottom - h, lerp(coral, cream, .26));
        }
        rect(x0 + n / 3, y0 + 4, n / 2, 1, coral);
    }
    // A single, short contrail.
    for (int i = 0; i < 46; i++)
        put(88 + 29 * s - i, 48 - 6 * s + int(.21 * i), lerp(cream, col(0x995986), i / 46.));
    for (int layer = 0; layer < 3; layer++) {
        int speed = 6 + 8 * layer;
        C base = col(array<unsigned, 3>{0xa65675, 0x602e5c, 0x2c204b}[layer]);
        int unit = 7 + 5 * layer;
        for (int k = -4; k < 95; k++) {
            int key = k + layer * 116 + 16;
            int x = k * unit - int(s * speed);
            if (x > W || x < -38)
                continue;
            int w = unit + int(6 * rand01(key)) - 4;
            int h = 9 + int((1 + 0.44 * layer) * (13 + 37 * rand01(key + 200)) *
                            (1 - .74 * bump((x - cx) / 67.)));
            int y = L - h;
            C c = lerp(base, dusk, .25 * rand01(key + 80));
            rect(x, y, w, h, c);
            rect(x + 2, y - 2, w * .64, 2, c);
            if (key % 4 == 3)
                rect(x + 4, y - 8, 1, 7, c);
            rect(x + (x < cx ? w - 1 : 0), y, 1, h, col(0xde6c75));
            for (int r = y + 2; r < L - 1; r += 3 + layer)
                for (int j = x + 1; j < x + w - 1; j += 3) {
                    double f = rand01(key * 1154 + r * 8 + j - x);
                    if (f > .28)
                        rect(j, r, 1 + layer / 2, 1,
                             f > .84 ? gold : (f > .65 ? col(0xfa6952) : base * 1.3));
                }
        }
        if (layer == 1) {
            int x = 119 - int(s * 14);
            for (int j = 0; j < 107; j++) {
                int y = 128 - j;
                int w = 1 + int(14 * pow(max(0., (85 - j) / 85.), 2.8));
                rect(x - w, y, 2 * w + 1, 1, dusk);
                if (w > 2)
                    rect(x - w + 2, y, 2 * w - 3, 1, (y % 5 == 0) ? col(0xf86a68) : base);
                if (j % 6 == 1)
                    put(x + w, y, orange);
            }
            for (int y : {56, 77}) {
                rect(x - 8, y, 17, 4, dusk);
                rect(x - 6, y + 1, 13, 1, gold);
                rect(x - 5, y - 2, 11, 2, base);
                rect(x - 6, y + 4, 13, 1, orange);
            }
            rect(x, 14, 1, 27, dusk);
            rect(x - 1, 13, 3, 2, fract(s * 1.45) < .55 ? flame : gold);
        }
    }
    rect(0, L - 3, W, 4, dusk);
    for (int x = 0; x < W; x += 7)
        put(x, L - 2, rand01(x) > .56 ? gold : orange);
    // Streaked neon reflections with coherent row offsets.
    for (int j = L + 1; j < H; j++) {
        int dy = j - L;
        for (int i = 0; i < W; i++) {
            int off =
                round(5 * sin(.076 * i + j * 5 + s * 5.5) + 7 * sin(i * .157 - j * 3.7 + s * 3));
            int x = clamp(i + off, 0, W - 1);
            int y = max(0, L - 1 - int(dy * 1.23) - int(rand01(j) * 5));
            C c = lerp(col(buf[y * W + x]), col(0x372457), .46);
            if (abs(x - cx) < radius * .6 + off + sin(5 * j) * 11)
                c = lerp(c, (dy % 3 ? orange : gold), .55 + .3 * sin(j));
            if (dy % 4 == 2)
                c = c * .76;
            if (rand01(int((i + s * 9) / 7) + j * 71) > .94)
                c = c * 1.52;
            put(i, j, c);
        }
    }
    C post = col(0x140f29);
    for (int k = 0; k < 3; k++) {
        int x = 360 + k * 417 - int(s * 174);
        for (int i = x - 417; i <= x; i++) {
            double f = (x - i) / 417.;
            for (int j = 0; j < 3; j++) {
                int y = 20 + 48 * 4 * f * (1 - f) + j * 6 + 4 * j * f;
                put(i, y, post);
            }
        }
        rect(x - 3, 7, 6, H, post);
        rect(x + 3, 9, 1, H, orange);
        rect(x - 14, 18, 29, 3, post);
        rect(x - 14, 30, 29, 3, post);
        for (int i = -10; i <= 10; i += 10)
            rect(x + i - 1, 13, 3, 5, post);
        rect(x - 6, 46, 8, 15, post);
        rect(x + 3, 49, 7, 9, post);
        for (int i = 0; i < 12; i++)
            put(x - 10 + i, 31 + i, post);
    }
    // Foreground grass, fast enough to read orbital motion behind it.
    for (int i = 0; i < W; i++) {
        int p = i + int(s * 260);
        int h = 3 + int(noise(p * .02) * 9 + rand01(p) * 8);
        rect(i, H - h, 1, h, post);
    }
    a.sync();
    for (int j = 0; j < a.h; j++)
        for (int i = 0; i < a.w; i++)
            a.pix[j * a.w + i] = buf[(j * H / a.h) * W + i * W / a.w];
    a.dirty();
}
void landscape(Canvas &a, double t) {
    if (t < 5.19) {
        paper(a, t);
        return;
    }
    if (t >= 5.96) {
        city(a, t);
        return;
    }
    Canvas b(a.h);
    paper(a, t);
    city(b, t);
    a.sync();
    b.sync();
    for (int y = 0; y < a.h; y++) {
        int edge = int(round(192 * (3.25 * (t - 5.19) / .77 - 1. + .87 * y / a.h)) * a.h / 192.);
        for (int x = 0; x < min(a.w, edge); x++)
            a.pix[y * a.w + x] = b.pix[y * a.w + x];
    }
    a.dirty();
}
