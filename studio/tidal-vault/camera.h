#pragma once
#include "world.h"
struct Camera {
    V p, look, front, right, up;
    float fov, bank;
    Camera(float t) {
        V a = flight(t);
        if (t < 10) {
            float lift = smooth(.25f, 5.6f, t), u = smooth(5, 11, t);
            p = a + V{-4.7f + 8 * lift + 6.8f * u, 2.5f - a.y + lift * (a.y + 3.5f) + 6.6f * u,
                      -15.f - 5 * lift + 17 * u};
            look = a + V{1.2f - 2.3f * u, -2 * a.y * (1 - lift) - .23f * lift, -.45f};
            bank = .065f - .13f * lift + .25f * u;
            fov = 67 - 10 * lift + 6 * u;
        } else if (t < 15) {
            float u = (t - 10) * .2f;
            p = a + V{6.7f - 6 * u, -2.95f - .29f * sinf(u * pi), 13.4f - 22 * u};
            look = a + V{-.55f + 2 * sinf(u * pi), -.36f, 2.75f - 5.3f * u * u};
            bank = -.16f + .3f * u;
            fov = 68 + 21 * sinf(u * pi);
        } else {
            float u = (t - 15) / 9;
            float rise = smooth(15, 20.2f, t), fall = smooth(19.5f, 24, t);
            p = a + V{-8.2f + 8.8f * rise, .88f - a.y + rise * (a.y + 5.6f) - fall * 10.8f,
                      -14.f + 2.6f * rise - 20.5f * fall};
            look = a + V{2.7f - 3.5f * rise, -.8f - 1.15f * rise + 3.92f * fall,
                         2.3f - 4 * rise + 6 * fall};
            bank = .135f * (1 - u) - .18f * sinf(u * pi);
            fov = 72 - 16 * fall;
        }
        front = unit(look - p);
        V side = unit(cross(Y, front));
        right = side * cosf(bank) + cross(front, side) * sinf(bank);
        up = cross(front, right);
    }
};
