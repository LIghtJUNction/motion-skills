#pragma once

#include <cmath>
#include <stdexcept>

// Emit the first point on each entry from the positive side of a surface.
// Sample(t) returns a point with vector +, -, and scalar multiplication.
// Gap(point,t) returns signed clearance. A moving surface may use t too.
// Sink(point,t) receives each contact once, in time order for this track.
namespace motion {
template <class Sample, class Gap, class Sink>
void surfaceEntries(int steps, float dt, Sample sample, Gap gap, Sink emit) {
    if (steps <= 0 || !std::isfinite(dt) || dt <= 0 || !std::isfinite(dt * steps))
        throw std::invalid_argument("Expected a finite, positive sampling interval");

    auto previous = sample(0.f);
    float above = gap(previous, 0.f);
    if (!std::isfinite(above))
        throw std::domain_error("Invalid initial surface clearance");

    for (int index = 0; index < steps; ++index) {
        float time = (index + 1) * dt;
        auto point = sample(time);
        float current = gap(point, time);
        if (!std::isfinite(current))
            throw std::domain_error("Invalid surface clearance");
        if (above > 0.f && current <= 0.f) {
            float fraction = above / (above - current);
            emit(previous + (point - previous) * fraction, time - dt * (1.f - fraction));
        }
        previous = point;
        above = current;
    }
}
} // namespace motion
