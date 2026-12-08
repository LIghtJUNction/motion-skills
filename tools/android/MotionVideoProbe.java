import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** Extracts small previews using Android's own codecs; no Android SDK is needed to build. */
public final class MotionVideoProbe {
    private static Class<?> retrieverClass;
    private static Class<?> bitmapClass;
    private static Object retriever;

    public static void main(String[] args) {
        try {
            run(args);
        } catch (Throwable error) {
            while (error instanceof InvocationTargetException && error.getCause() != null) {
                error = error.getCause();
            }
            Map<String, Object> result = object();
            result.put("ok", false);
            result.put("error_type", error.getClass().getName());
            result.put("error", error.getMessage());
            System.out.println(json(result));
            error.printStackTrace(System.err);
            System.exit(1);
        }
    }

    private static void run(String[] args) throws Exception {
        if (args.length < 2) throw new IllegalArgumentException(usage());
        String mode = args[0];
        if (!mode.equals("metadata") && !mode.equals("frames")
                && !mode.equals("contact") && !mode.equals("indices") && !mode.equals("contact-indices")) {
            throw new IllegalArgumentException(usage());
        }
        File source = new File(args[1]);
        if (!source.isFile() || !source.canRead()) {
            throw new IllegalArgumentException("Input must be a readable regular file");
        }
        initializeAndroidContext();
        retrieverClass = Class.forName("android.media.MediaMetadataRetriever");
        bitmapClass = Class.forName("android.graphics.Bitmap");
        retriever = retrieverClass.getConstructor().newInstance();
        try {
            call(retriever, "setDataSource", new Class<?>[] {String.class}, source.getAbsolutePath());
            Map<String, Object> result = object();
            result.put("ok", true);
            result.put("schema_version", 1);
            result.put("backend", "android.media.MediaMetadataRetriever");
            result.put("source_size_bytes", source.length());
            result.put("metadata", metadata());
            if (mode.equals("metadata")) {
                if (args.length != 2) throw new IllegalArgumentException(usage());
            } else if (mode.equals("frames") || mode.equals("indices")) {
                if (args.length < 6 || args.length > (mode.equals("frames") ? 7 : 6)) {
                    throw new IllegalArgumentException(usage());
                }
                File output = directory(args[2]);
                int side = positive(args[3], "max side", 4096);
                int quality = quality(args[4]);
                String[] values = args[5].split(",", -1);
                if (values.length > 240) throw new IllegalArgumentException("At most 240 samples per call");
                int option = selection(args.length == 7 ? args[6] : "closest");
                List<Object> frames = new ArrayList<Object>();
                for (int i = 0; i < values.length; i++) {
                    Map<String, Object> record = object();
                    Object bitmap;
                    if (mode.equals("indices")) {
                        int index = Integer.parseInt(values[i]);
                        if (index < 0) throw new IllegalArgumentException("Frame index must be nonnegative");
                        bitmap = frameAtIndex(index, side, side);
                        record.put("requested_frame_index", index);
                        record.put("selection", "getFramesAtIndex(index, 1)");
                    } else {
                        long timeUs = timeUs(values[i]);
                        bitmap = frameAtTime(timeUs, side, side, option);
                        record.put("requested_time_us", timeUs);
                        record.put("selection", optionName(option));
                    }
                    record.put("actual_time_us", null);
                    File image = new File(output, String.format(Locale.ROOT, "frame-%03d.jpg", i));
                    try {
                        record.putAll(writeJpeg(bitmap, image, quality));
                    } finally {
                        recycle(bitmap);
                    }
                    frames.add(record);
                }
                result.put("frames", frames);
            } else {
                boolean byIndex = mode.equals("contact-indices");
                if (args.length < 8 || args.length > (byIndex ? 8 : 9)) throw new IllegalArgumentException(usage());
                File output = new File(args[2]);
                int tileWidth = positive(args[3], "tile width", 2048);
                int tileHeight = positive(args[4], "tile height", 2048);
                int columns = positive(args[5], "columns", 16);
                int quality = quality(args[6]);
                String[] values = args[7].split(",", -1);
                if (values.length > 120) throw new IllegalArgumentException("At most 120 contact samples");
                int option = selection(args.length == 9 ? args[8] : "closest");
                result.putAll(contact(output, tileWidth, tileHeight, columns, quality, values, option, byIndex));
            }
            System.out.println(json(result));
        } finally {
            call(retriever, "release", new Class<?>[0]);
        }
    }

    private static void initializeAndroidContext() throws Exception {
        // app_process has a runtime but no Application. Some device media codecs need one.
        Class<?> looperClass = Class.forName("android.os.Looper");
        if (looperClass.getMethod("getMainLooper").invoke(null) == null) {
            looperClass.getMethod("prepareMainLooper").invoke(null);
        }
        Class<?> activityThread = Class.forName("android.app.ActivityThread");
        if (activityThread.getMethod("currentApplication").invoke(null) == null) {
            activityThread.getMethod("systemMain").invoke(null);
        }
    }

    private static Map<String, Object> metadata() throws Exception {
        Map<String, Object> result = object();
        Long duration = integerMetadata("METADATA_KEY_DURATION");
        Long count = integerMetadata("METADATA_KEY_VIDEO_FRAME_COUNT");
        result.put("duration_ms", duration);
        result.put("width", integerMetadata("METADATA_KEY_VIDEO_WIDTH"));
        result.put("height", integerMetadata("METADATA_KEY_VIDEO_HEIGHT"));
        result.put("rotation_degrees", integerMetadata("METADATA_KEY_VIDEO_ROTATION"));
        result.put("frame_count_metadata", count);
        result.put("capture_fps_metadata", decimalMetadata("METADATA_KEY_CAPTURE_FRAMERATE"));
        result.put("derived_average_fps", duration != null && duration > 0 && count != null
                ? count.doubleValue() * 1000.0 / duration.doubleValue() : null);
        result.put("derived_average_fps_basis", "frame_count_metadata / duration_ms; not frame timestamps");
        result.put("bitrate_bps_metadata", integerMetadata("METADATA_KEY_BITRATE"));
        result.put("mime_metadata", rawMetadata("METADATA_KEY_MIMETYPE"));
        return result;
    }

    private static String rawMetadata(String key) throws Exception {
        try {
            int code = retrieverClass.getField(key).getInt(null);
            return (String) call(retriever, "extractMetadata", new Class<?>[] {int.class}, code);
        } catch (NoSuchFieldException absent) {
            return null;
        }
    }

    private static Long integerMetadata(String key) throws Exception {
        String value = rawMetadata(key);
        try { return value == null ? null : Long.valueOf(value); }
        catch (NumberFormatException invalid) { return null; }
    }

    private static Double decimalMetadata(String key) throws Exception {
        String value = rawMetadata(key);
        try {
            Double parsed = value == null ? null : Double.valueOf(value);
            return parsed != null && (parsed.isNaN() || parsed.isInfinite()) ? null : parsed;
        } catch (NumberFormatException invalid) { return null; }
    }

    private static Object frameAtTime(long timeUs, int width, int height, int option) throws Exception {
        Object bitmap = call(retriever, "getScaledFrameAtTime",
                new Class<?>[] {long.class, int.class, int.class, int.class}, timeUs, option, width, height);
        if (bitmap == null) throw new IllegalStateException("No decodable frame at requested timestamp");
        return bitmap;
    }

    private static Object frameAtIndex(int index, int maxWidth, int maxHeight) throws Exception {
        if (index < 0) throw new IllegalArgumentException("Frame index must be nonnegative");
        List<?> bitmaps = (List<?>) call(retriever, "getFramesAtIndex",
                new Class<?>[] {int.class, int.class}, index, 1);
        if (bitmaps == null || bitmaps.size() != 1 || bitmaps.get(0) == null) {
            throw new IllegalStateException("No decodable frame at requested index; no timestamp fallback used");
        }
        Object original = bitmaps.get(0);
        int width = dimension(original, "getWidth");
        int height = dimension(original, "getHeight");
        double factor = Math.min(1.0, Math.min((double) maxWidth / width, (double) maxHeight / height));
        if (factor == 1.0) return original;
        Object resized = bitmapClass.getMethod("createScaledBitmap", bitmapClass, int.class, int.class, boolean.class)
                .invoke(null, original, Math.max(1, (int) Math.round(width * factor)),
                        Math.max(1, (int) Math.round(height * factor)), true);
        if (resized != original) recycle(original);
        return resized;
    }

    private static Map<String, Object> contact(File output, int tileWidth, int tileHeight,
            int columns, int quality, String[] values, int option, boolean byIndex) throws Exception {
        int labelHeight = 28;
        int rows = (values.length + columns - 1) / columns;
        long pixels = (long) columns * tileWidth * rows * (tileHeight + labelHeight);
        if (pixels > 24000000) throw new IllegalArgumentException("Contact sheet exceeds 24 megapixels");
        int sheetWidth = columns * tileWidth;
        int sheetHeight = rows * (tileHeight + labelHeight);
        int[] sheetPixels = new int[(int) pixels];
        Arrays.fill(sheetPixels, 0xff16181b);
        List<Object> samples = new ArrayList<Object>();
        for (int i = 0; i < values.length; i++) {
            long requestedUs = byIndex ? 0 : timeUs(values[i]);
            int requestedIndex = byIndex ? Integer.parseInt(values[i]) : 0;
            Object bitmap = byIndex ? frameAtIndex(requestedIndex, tileWidth, tileHeight)
                    : frameAtTime(requestedUs, tileWidth, tileHeight, option);
            try {
                int x = (i % columns) * tileWidth;
                int y = (i / columns) * (tileHeight + labelHeight);
                int width = dimension(bitmap, "getWidth");
                int height = dimension(bitmap, "getHeight");
                int left = x + (tileWidth - width) / 2;
                int top = y + (tileHeight - height) / 2;
                int[] framePixels = new int[width * height];
                call(bitmap, "getPixels", new Class<?>[] {int[].class, int.class, int.class,
                        int.class, int.class, int.class, int.class}, framePixels, 0, width, 0, 0, width, height);
                for (int row = 0; row < height; row++) {
                    System.arraycopy(framePixels, row * width, sheetPixels,
                            (top + row) * sheetWidth + left, width);
                }
                String label = byIndex ? String.format(Locale.ROOT, "f%03d", requestedIndex)
                        : String.format(Locale.ROOT, "%02d req %.3fs", i, requestedUs / 1000000.0);
                pixelLabel(sheetPixels, sheetWidth, sheetHeight, x + 7, y + tileHeight + 6, label);
                Map<String, Object> sample = object();
                sample.put("tile", i);
                if (byIndex) sample.put("requested_frame_index", requestedIndex);
                else sample.put("requested_time_us", requestedUs);
                sample.put("actual_time_us", null);
                sample.put("selection", byIndex ? "getFramesAtIndex(index, 1)" : optionName(option));
                samples.add(sample);
            } finally { recycle(bitmap); }
        }
        Class<?> configClass = Class.forName("android.graphics.Bitmap$Config");
        Object config = configClass.getField("ARGB_8888").get(null);
        Object sheet = bitmapClass.getMethod("createBitmap", int[].class, int.class, int.class, configClass)
                .invoke(null, sheetPixels, sheetWidth, sheetHeight, config);
        try {
            Map<String, Object> result = object();
            result.put("contact", writeJpeg(sheet, output, quality));
            result.put("samples", samples);
            return result;
        } finally { recycle(sheet); }
    }

    private static void pixelLabel(int[] pixels, int width, int height, int x, int y, String text) {
        // Avoid Canvas/Paint: some vendor app_process runtimes abort during Typeface setup.
        String alphabet = "0123456789.reqsf ";
        int[] glyphs = {
            0b111101101101111, 0b010110010010111, 0b111001111100111, 0b111001111001111,
            0b101101111001001, 0b111100111001111, 0b111100111101111, 0b111001001001001,
            0b111101111101111, 0b111101111001111, 0b000000000000010, 0b000110101100100,
            0b000111110100111, 0b000111101111001, 0b111100111001111, 0b111100110100100, 0
        };
        for (int i = 0; i < text.length(); i++) {
            int index = alphabet.indexOf(text.charAt(i));
            int glyph = index < 0 ? 0 : glyphs[index];
            for (int row = 0; row < 5; row++) for (int column = 0; column < 3; column++) {
                if ((glyph & (1 << (14 - row * 3 - column))) == 0) continue;
                for (int dy = 0; dy < 3; dy++) for (int dx = 0; dx < 3; dx++) {
                    int px = x + i * 12 + column * 3 + dx;
                    int py = y + row * 3 + dy;
                    if (px >= 0 && px < width && py >= 0 && py < height) pixels[py * width + px] = 0xffeeeeee;
                }
            }
        }
    }

    private static Map<String, Object> writeJpeg(Object bitmap, File output, int quality) throws Exception {
        File parent = output.getAbsoluteFile().getParentFile();
        if (parent != null && !parent.isDirectory() && !parent.mkdirs()) {
            throw new IllegalStateException("Cannot create output directory");
        }
        File partial = new File(output.getAbsolutePath() + ".part");
        if (output.exists() || !partial.createNewFile()) {
            throw new IllegalStateException("Output or partial output already exists; choose a new path");
        }
        Class<?> formatClass = Class.forName("android.graphics.Bitmap$CompressFormat");
        Object jpeg = formatClass.getField("JPEG").get(null);
        try (FileOutputStream stream = new FileOutputStream(partial)) {
            boolean ok = (Boolean) call(bitmap, "compress",
                    new Class<?>[] {formatClass, int.class, OutputStream.class}, jpeg, quality, stream);
            if (!ok) throw new IllegalStateException("JPEG compression failed; partial output retained");
            stream.getFD().sync();
        }
        if (!partial.renameTo(output)) throw new IllegalStateException("Cannot finalize JPEG; partial output retained");
        Map<String, Object> result = object();
        result.put("file", output.getName());
        result.put("bytes", output.length());
        result.put("width", dimension(bitmap, "getWidth"));
        result.put("height", dimension(bitmap, "getHeight"));
        result.put("jpeg_quality", quality);
        return result;
    }

    private static File directory(String path) {
        File directory = new File(path);
        if (!directory.isDirectory() && !directory.mkdirs()) {
            throw new IllegalArgumentException("Cannot create output directory");
        }
        return directory;
    }

    private static int dimension(Object bitmap, String method) throws Exception {
        return (Integer) call(bitmap, method, new Class<?>[0]);
    }

    private static void recycle(Object bitmap) throws Exception {
        call(bitmap, "recycle", new Class<?>[0]);
    }

    private static Object call(Object receiver, String method, Class<?>[] signature, Object... args)
            throws Exception {
        Method selected = receiver.getClass().getMethod(method, signature);
        return selected.invoke(receiver, args);
    }

    private static int positive(String value, String name, int max) {
        int number = Integer.parseInt(value);
        if (number < 1 || number > max) throw new IllegalArgumentException(name + " must be 1.." + max);
        return number;
    }

    private static int quality(String value) {
        int quality = Integer.parseInt(value);
        if (quality < 1 || quality > 100) throw new IllegalArgumentException("JPEG quality must be 1..100");
        return quality;
    }

    private static long timeUs(String seconds) {
        long value = new BigDecimal(seconds).multiply(new BigDecimal("1000000")).longValueExact();
        if (value < 0) throw new IllegalArgumentException("Timestamp must be nonnegative");
        return value;
    }

    private static int selection(String name) {
        if (name.equals("closest")) return 3;
        if (name.equals("sync")) return 2;
        throw new IllegalArgumentException("Selection must be closest or sync");
    }

    private static String optionName(int option) {
        return option == 3 ? "OPTION_CLOSEST" : "OPTION_CLOSEST_SYNC";
    }

    private static Map<String, Object> object() { return new LinkedHashMap<String, Object>(); }

    private static String json(Object value) {
        if (value == null) return "null";
        if (value instanceof Number || value instanceof Boolean) return value.toString();
        if (value instanceof Map) {
            StringBuilder result = new StringBuilder("{");
            for (Map.Entry<?, ?> entry : ((Map<?, ?>) value).entrySet()) {
                if (result.length() > 1) result.append(',');
                result.append(json(entry.getKey().toString())).append(':').append(json(entry.getValue()));
            }
            return result.append('}').toString();
        }
        if (value instanceof List) {
            StringBuilder result = new StringBuilder("[");
            for (Object entry : (List<?>) value) {
                if (result.length() > 1) result.append(',');
                result.append(json(entry));
            }
            return result.append(']').toString();
        }
        StringBuilder result = new StringBuilder("\"");
        String source = value.toString();
        for (int i = 0; i < source.length(); i++) {
            char character = source.charAt(i);
            if (character == '"' || character == '\\') result.append('\\').append(character);
            else if (character < 32) result.append(String.format(Locale.ROOT, "\\u%04x", (int) character));
            else result.append(character);
        }
        return result.append('"').toString();
    }

    private static String usage() {
        return "metadata INPUT | frames INPUT OUT_DIR MAX_SIDE QUALITY SECONDS_CSV [closest|sync]"
                + " | indices INPUT OUT_DIR MAX_SIDE QUALITY INDICES_CSV"
                + " | contact INPUT OUT_JPEG TILE_WIDTH TILE_HEIGHT COLUMNS QUALITY SECONDS_CSV [closest|sync]"
                + " | contact-indices INPUT OUT_JPEG TILE_WIDTH TILE_HEIGHT COLUMNS QUALITY INDICES_CSV";
    }
}
