/** Complement a normalized subject coverage against a local two-tone field. */
export function polarityCoverage(subject, field) {
  for (const value of [subject, field]) {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new RangeError('Coverage must be finite and within [0, 1]');
    }
  }
  return subject + field - 2 * subject * field;
}
