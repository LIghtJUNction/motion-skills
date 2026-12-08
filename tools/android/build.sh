#!/bin/sh
set -eu

: "${R8_JAR:?Set R8_JAR to an existing official com.android.tools:r8 JAR}"
if [ "$#" -ne 1 ]; then
    echo 'Usage: R8_JAR=/path/to/r8.jar sh build.sh /absolute/output/directory' >&2
    exit 2
fi
source_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
output_dir=$1
case "$output_dir" in
    /*) ;;
    *) echo 'Output directory must be absolute' >&2; exit 2 ;;
esac
mkdir -p "$output_dir/classes" "$output_dir/dex"
java com.sun.tools.javac.Main -source 8 -target 8 -Xlint:-options -d "$output_dir/classes" "$source_dir/MotionVideoProbe.java"
java -cp "$R8_JAR" com.android.tools.r8.D8 --min-api 27 --output "$output_dir/dex" "$output_dir/classes/MotionVideoProbe.class"
java sun.tools.jar.Main --create --date=2020-01-01T00:00:00Z --file "$output_dir/motion-video-probe.jar" -C "$output_dir/dex" classes.dex
printf 'Built %s\n' "$output_dir/motion-video-probe.jar"
wc -c "$output_dir/motion-video-probe.jar"
