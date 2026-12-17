// Drawing units run from (0,0) to (2000,1000) in every scene.
#pragma once
#include <cairo/cairo.h>
#include <cmath>
#include <algorithm>
#include <array>
#include <vector>
#include <cstdlib>
#include <cstdio>
#include <cstdint>
#include <random>
using namespace std;
constexpr double pi = M_PI, tau = 2 * pi;
double sat(double x) { return clamp(x, 0., 1.); }
double S(double a, double b, double v) {
    double u = sat((v - a) / (b - a));
    return u * u * (3 - 2 * u);
}
double mix(double a, double b, double f) { return a + (b - a) * f; }
double sq(double a) { return a * a; }
double bump(double u) { return exp(-u * u); }
double fract(double v) { return v - floor(v); }
double rand01(unsigned i) {
    i ^= i >> 16;
    i *= 0x7feb352du;
    i ^= i >> 15;
    i *= 0x846ca68bu;
    i ^= i >> 16;
    return (i >> 8) / 16777216.;
}
double noise(double x) {
    int i = floor(x);
    return mix(rand01(i), rand01(i + 1), S(0, 1, x - i));
}
struct V {
    double x, y;
    V operator+(V o) const { return {x + o.x, y + o.y}; }
    V operator-(V o) const { return {x - o.x, y - o.y}; }
    V operator*(double f) const { return {x * f, y * f}; }
};
struct C {
    double r, g, b;
    C(double r = 0, double g = 0, double b = 0) : r(r), g(g), b(b) {}
    C operator+(C q) const { return {r + q.r, g + q.g, b + q.b}; }
    C operator*(double s) const { return {r * s, g * s, b * s}; }
    unsigned rgb() const {
        auto u = [](double v) { return (unsigned)clamp(v + .5, 0., 255.); };
        return (u(r) << 16) | (u(g) << 8) | u(b);
    }
};
C col(unsigned c) { return {double(c >> 16 & 255), double(c >> 8 & 255), double(c & 255)}; }
C lerp(C a, C b, double f) { return a * (1 - f) + b * f; }
const C cream = col(0xfff3db), black = col(0x1b1621), flame = col(0xff4024);
struct Canvas {
    int w, h;
    double d;
    vector<unsigned> pix;
    cairo_surface_t *surface;
    cairo_t *p;
    Canvas(int h) : w(h * 2), h(h), d(1000. / h), pix(w * h) {
        surface = cairo_image_surface_create_for_data((unsigned char *)pix.data(),
                                                      CAIRO_FORMAT_RGB24, w, h, w * 4);
        p = cairo_create(surface);
        cairo_scale(p, 1 / d, 1 / d);
    }
    ~Canvas() {
        cairo_destroy(p);
        cairo_surface_destroy(surface);
    }
    Canvas(const Canvas &) = delete;
    void sync() { cairo_surface_flush(surface); }
    void dirty() { cairo_surface_mark_dirty(surface); }
    void ink(C c, double a = 1) { cairo_set_source_rgba(p, c.r / 255., c.g / 255., c.b / 255., a); }
    void clear(C c) {
        ink(c);
        cairo_paint(p);
    }
    void rect(double x, double y, double w, double h, C c, double a = 1) {
        ink(c, a);
        cairo_rectangle(p, x, y, w, h);
        cairo_fill(p);
    }
    void dot(double x, double y, double r, C c, double a = 1) {
        ink(c, a);
        cairo_arc(p, x, y, r, 0, tau);
        cairo_fill(p);
    }
    void poly(initializer_list<V> pts, C c, double a = 1) {
        ink(c, a);
        for (V v : pts)
            cairo_line_to(p, v.x, v.y);
        cairo_close_path(p);
        cairo_fill(p);
    }
    void stroke(V a, V b, double width, C c, double alpha = 1) {
        ink(c, alpha);
        cairo_move_to(p, a.x, a.y);
        cairo_line_to(p, b.x, b.y);
        cairo_set_line_width(p, width);
        cairo_stroke(p);
    }
    void output() {
        sync();
        vector<unsigned char> data(w * h * 3);
        size_t n = 0;
        for (auto c : pix) {
            data[n++] = c >> 16;
            data[n++] = c >> 8;
            data[n++] = c;
        }
        if (fwrite(data.data(), 1, data.size(), stdout) != data.size())
            exit(1);
    }
};
