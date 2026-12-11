import { tolerance } from './production-plan.mjs';

// A 180-degree shutter, clipped to the shot containing the reference frame.
// Sample midpoints inside the open interval to avoid mixing two shots at a cut.
export function exposureTimes(frame, plan, count) {
  if (!Number.isInteger(count) || count < 2 || count > 16) throw new Error('Use 2 to 16 exposure samples.');
  if (!Number.isSafeInteger(frame) || frame < 0 || frame >= plan.frameCount) throw new Error('Frame outside the plan.');
  const fps = plan.video.fps, t = frame / fps;
  const epsilon = tolerance(plan.video.duration, fps);
  const shot = plan.shots.find(s => s.start <= t + epsilon && t + epsilon < s.end);
  if (!shot) throw new Error(`No shot at frame ${frame}.`);
  const start = Math.max(t - 0.25 / fps, shot.start);
  const end = Math.min(t + 0.25 / fps, shot.end);
  return Array.from({ length: count }, (_, i) => start + (end - start) * (i + 0.5) / count);
}

// Canvas exports premultiplied RGBA. Match the normal H.264 path's black
// background and integrate intensity in linear light, preserving bright trails.
const linear = Uint16Array.from({ length: 256 }, (_, i) => {
  const x = i / 255;
  return Math.round(65535 * (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
});
const srgb = Uint8Array.from({ length: 65536 }, (_, i) => {
  const x = i / 65535;
  return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055));
});

export function createExposure(plan, count) {
  const pixels = plan.video.width * plan.video.height;
  return async (frame, draw) => {
    const sum = new Uint32Array(pixels * 3);
    for (const time of exposureTimes(frame, plan, count)) {
      const rgba = await draw(time);
      if (!(rgba instanceof Uint8Array || rgba instanceof Uint8ClampedArray) || rgba.length !== pixels * 4) {
        throw new Error('Expected one full RGBA byte buffer per subframe.');
      }
      for (let i = 0, j = 0; i < rgba.length; i += 4) {
        sum[j++] += linear[rgba[i]];
        sum[j++] += linear[rgba[i + 1]];
        sum[j++] += linear[rgba[i + 2]];
      }
    }
    const output = Buffer.allocUnsafe(pixels * 4);
    for (let i = 0, j = 0; i < output.length; i += 4) {
      output[i] = srgb[Math.round(sum[j++] / count)];
      output[i + 1] = srgb[Math.round(sum[j++] / count)];
      output[i + 2] = srgb[Math.round(sum[j++] / count)];
      output[i + 3] = 255;
    }
    return output;
  };
}
