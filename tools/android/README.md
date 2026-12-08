# Android video previews

`MotionVideoProbe` extracts metadata and small JPEG previews on an Android device. The original video stays on the device; only the preview and its JSON record need to cross the connection. The helper uses Android's installed media decoders, so the device does not need FFmpeg or an Android SDK.

## Requirements and scope

Build on a workstation with a JDK 17 or newer, a POSIX shell, and the official R8 compiler JAR. The tested build used JDK 21 and R8 9.6.0. A JDK whose `javac` executable is absent can still work if its `jdk.compiler` module is present; the build script invokes that module through `java`.

Run on a 64-bit Android device through an already authorized shell that can read the chosen source and write the preview directory. Live checks passed on a rooted Android API 36 device. Scaled timestamp retrieval requires API 27; frame-index retrieval requires API 28. The shell bootstrap also uses the internal `ActivityThread.systemMain` API, so API level alone does not guarantee compatibility with every vendor build.

The helper initializes an Android application context inside its own short-lived process. It installs no application, changes no device settings, and contains no source-deletion operation. Contact sheets use pixel composition and a small built-in label font; they do not require Android Canvas text or ImageMagick.

## Build outside the repository

Download the compiler on the workstation with the cheaper connection. Keep compiler downloads and generated binaries outside the Git checkout:

```sh
probe_build=/tmp/motion-video-probe
mkdir -p "$probe_build"
curl -fL \
  https://dl.google.com/dl/android/maven2/com/android/tools/r8/9.6.0/r8-9.6.0.jar \
  -o "$probe_build/r8.jar"
printf '%s  %s\n' \
  2d3ae300fc213fd5dd5623883a808194c9e02bf6fa72208cb331a1058a1779cf \
  "$probe_build/r8.jar" | sha256sum -c -
R8_JAR="$probe_build/r8.jar" sh tools/android/build.sh "$probe_build/output"
```

The result is `motion-video-probe.jar`, containing a DEX program rather than desktop Java bytecode. The tested source produced an 8,793-byte JAR; the compiler download was 21,414,702 bytes. Sizes may change when the source or toolchain changes. The archive timestamp is fixed by the build script.

Transfer only the generated JAR through the authorized device connector. A suitable device location is `/data/local/tmp/motion-skills-tools/motion-video-probe.jar`. Set its mode to `0444` after transfer because recent Android runtimes may reject writable dynamically loaded code. Check its SHA-256 on both ends. Keep the JAR, downloaded compiler, private source paths, thumbnails, and metadata out of Git.

## Commands

The following variables refer to private paths on the Android device. Replace them with the chosen source and a fresh preview directory before running a command:

```sh
probe_jar=/data/local/tmp/motion-skills-tools/motion-video-probe.jar
video_source=/path/to/video.mp4
preview_dir=/path/to/private-previews
```

Each successful command writes one JSON object to standard output. An unsuccessful command exits nonzero, writes an error JSON object, and sends a diagnostic stack trace to standard error. Keep stdout and stderr separate when parsing results. Use a bounded process timeout in the caller because decoder behavior depends on the device and input.

### Metadata

```sh
CLASSPATH="$probe_jar" /system/bin/app_process64 /system/bin \
  MotionVideoProbe metadata "$video_source"
```

The JSON reports duration in milliseconds, stored width and height, rotation metadata, frame count when available, capture frame-rate metadata when available, bitrate metadata, and MIME metadata. Missing values are `null`. The `derived_average_fps` field is only `frame_count_metadata × 1000 / duration_ms`; it does not establish constant frame rate or individual frame timestamps. Capture frame rate is a separate metadata field and must not be substituted for presentation timing.

### Small frames at requested times

```sh
CLASSPATH="$probe_jar" /system/bin/app_process64 /system/bin \
  MotionVideoProbe frames "$video_source" "$preview_dir/timestamps" \
  320 72 '0,0.25,0.5,0.75,1' closest
```

The arguments after the output directory are maximum image side in pixels, JPEG quality from 1 to 100, comma-separated decimal seconds, and selection mode. The tool writes `frame-000.jpg`, `frame-001.jpg`, and so on in argument order. `closest` requests `OPTION_CLOSEST`; `sync` requests `OPTION_CLOSEST_SYNC` and may repeat a keyframe across several requested times. The images preserve their aspect ratio within the size bound.

### A timestamp contact sheet

```sh
CLASSPATH="$probe_jar" /system/bin/app_process64 /system/bin \
  MotionVideoProbe contact "$video_source" "$preview_dir/overview.jpg" \
  256 320 4 72 '0,0.5,1,1.5,2,2.5,3,3.5' closest
```

The arguments after the output JPEG are tile width, tile height, column count, JPEG quality, requested seconds, and selection mode. Tiles run left to right, then top to bottom. Each tile has a 28-pixel label strip; `req` means the displayed time was requested, not verified as the returned frame's timestamp. Choose samples that cover the complete known duration, and add denser samples around a visible transition.

### Consecutive frame indices

```sh
CLASSPATH="$probe_jar" /system/bin/app_process64 /system/bin \
  MotionVideoProbe indices "$video_source" "$preview_dir/indices" \
  320 76 '40,41,42,43,44'

CLASSPATH="$probe_jar" /system/bin/app_process64 /system/bin \
  MotionVideoProbe contact-indices "$video_source" "$preview_dir/cut.jpg" \
  256 320 4 76 '40,41,42,43,44,45,46,47'
```

Index modes call `getFramesAtIndex(index, 1)` for each zero-based index. A sheet labels frame 40 as `f040`. The helper does not silently replace an unavailable index with a timestamp request. Android returns full-size frames for this API; the helper scales and recycles one frame at a time before proceeding to the next, which limits peak memory compared with requesting a long full-resolution run at once.

## Timing and evidence limits

Timestamp modes record `requested_time_us` and the selection option. Android may return a nearby frame, and this API does not expose the returned frame's presentation timestamp. Every image record therefore has `actual_time_us: null`. Do not report a requested time as an observed frame timestamp.

Index modes record `requested_frame_index` and their API selection method. They support inspection of consecutive frames, including whether two panels change on the same frame. Dividing an index by an average frame rate produces an estimate, not recovered presentation timing. If exact temporal measurements are needed, inspect the container's per-frame timestamps with an appropriate parser or decoder.

A sparse contact sheet establishes whole-timeline coverage at the sampled positions. It cannot prove the absence of a brief flash, identify every intermediate frame, or justify frame-accurate easing parameters. Use consecutive index runs around suspected cuts before describing them as hard cuts or synchronized changes. Preserve the sampling JSON with the image so a reviewer can distinguish requested times, exact requested indices, and unavailable timestamps.

## Output handling

The helper creates missing output directories, refuses to overwrite an existing JPEG or partial output, and publishes a JPEG only after compression and a file sync succeed. An interrupted write may leave a `.part` file for inspection. Retry to a fresh path instead of treating the presence of a partial file as successful extraction.

Caller code should verify the zero exit status, parse `ok: true`, check every expected image, and save an integrity hash before marking a preview complete. This helper does not update a queue ledger, publish a skill, approve a source for deletion, or delete anything. Those decisions belong to the pipeline after independent review and durable publication.

For connectors that carry binary data as base64, bound each chunk to the connector's actual response limit. A 65,536-byte raw chunk becomes 87,384 base64 characters. Reassemble bytes in order and compare the final SHA-256 with the device's hash. A successful transfer of a small preview does not imply that the source file was transferred.

## Sources

- [Android `MediaMetadataRetriever` API](https://developer.android.com/reference/android/media/MediaMetadataRetriever): scaled frame retrieval, selection semantics, metadata keys, and frame-index methods.
- [Android `ActivityThread` source](https://android.googlesource.com/platform/frameworks/base/+/master/core/java/android/app/ActivityThread.java): process-local system context initialization used by this shell helper.
- [R8 and D8 official repository](https://r8.googlesource.com/r8): official prebuilt locations and the D8 Java-bytecode-to-DEX workflow.
