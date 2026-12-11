SHELL := /bin/bash
.SHELLFLAGS := -e -o pipefail -c
.DELETE_ON_ERROR:
OUT ?= ../../dist/tidal-vault
CXXFLAGS ?= -O3 -Wall -Wextra -std=c++17
EMBREE ?= -lembree4
export OMP_WAIT_POLICY ?= PASSIVE
export OMP_NUM_THREADS ?= 7
MESH := geometry.h manta.h
SCENE := $(MESH) camera.h world.h ../../skills/motion-skills/scripts/surface-events.h

.PHONY: check preview film study
check: $(OUT)/check
	"$<"

$(OUT):
	mkdir -p "$@"

$(OUT)/check: check.cpp $(SCENE) | $(OUT)
	$(CXX) $(CPPFLAGS) $(CXXFLAGS) -fopenmp $< -o "$@"

$(OUT)/render: film.cpp $(SCENE) | $(OUT)
	$(CXX) $(CPPFLAGS) $(CXXFLAGS) -march=native -ffast-math -fopenmp $< $(LDFLAGS) $(EMBREE) -o "$@"

$(OUT)/model: model.cpp $(MESH) | $(OUT)
	$(CXX) $(CPPFLAGS) $(CXXFLAGS) $< -o "$@"

$(OUT)/manta.bin: $(OUT)/model
	"$<" > "$@"

study: $(OUT)/Tidal-Vault.blend
$(OUT)/Tidal-Vault.blend: $(OUT)/manta.bin export_blend.py
	blender -b --factory-startup --python-exit-code 1 -P export_blend.py -- "$<" "$@"

preview: $(OUT)/preview.jpg
$(OUT)/preview.jpg: $(OUT)/render
	"$<" 640 360 1 0 24 1 | ffmpeg -v error -f rawvideo -pixel_format rgb24 -video_size 640x360 -framerate 1 -i pipe:0 \
		-vf 'scale=480:270,tile=4x6' -frames:v 1 -q:v 2 -y "$@"

$(OUT)/contacts.csv: $(OUT)/render
	"$<" --contacts > "$@"

$(OUT)/score.wav: score.py $(OUT)/contacts.csv | $(OUT)
	python3 "$<" "$@" "$(OUT)/contacts.csv"

film: $(OUT)/Tidal-Vault.mp4
$(OUT)/Tidal-Vault.mp4: $(OUT)/render $(OUT)/score.wav
	"$<" 1920 1080 30 0 720 2 | ffmpeg -v error -f rawvideo -pixel_format rgb24 -video_size 1920x1080 -framerate 30 \
		-i pipe:0 -i "$(OUT)/score.wav" -vf 'scale=out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p' \
		-colorspace bt709 -color_trc bt709 -color_primaries bt709 -c:v libx264 -preset fast -threads 3 -crf 15 -g 90 \
		-c:a aac -b:a 256k -movflags +faststart -metadata title='潮汐天穹 · Tidal Vault' -y "$@"
