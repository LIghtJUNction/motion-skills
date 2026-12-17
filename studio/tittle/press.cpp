#include "iris.h"

int main(int argc, char **argv) {
    if (argc != 4)
        return 2;
    Canvas a(atoi(argv[1]));
    for (int f = atoi(argv[2]); f < atoi(argv[3]); ++f) {
        double t = f / 24.;
        if (t < 8.75)
            landscape(a, t);
        else
            eye(a, t);
        a.output();
    }
}
