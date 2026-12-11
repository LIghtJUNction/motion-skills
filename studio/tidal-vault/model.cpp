#include "manta.h"
template <class T> void dump(const vector<T> &a) {
    if (fwrite(a.data(), sizeof(T), a.size(), stdout) != a.size())
        throw std::runtime_error("cannot write mesh");
}
int main() {
    static_assert(sizeof(V) == 12 && sizeof(Tri) == 12 && sizeof(unsigned) == 4);
    unsigned short one = 1;
    if (*reinterpret_cast<unsigned char *>(&one) != 1)
        throw std::runtime_error("Requires little-endian output");
    Mesh base = manta(0);
    const unsigned frames = 32;
    dump(vector<unsigned>{unsigned(base.pos.size()), unsigned(base.mat.size()), frames});
    vector<V> paint;
    for (V p : base.uv)
        paint.push_back(pigment(p.x, p.y, p.z));
    dump(paint);
    dump(base.faces);
    dump(base.mat);
    for (unsigned i = 0; i < frames; i++) {
        Mesh m = manta(i * .125f);
        if (m.pos.size() != base.pos.size() || m.mat != base.mat)
            throw std::runtime_error("topology changed");
        dump(m.pos);
    }
    return fflush(stdout) == 0 ? 0 : 1;
}
