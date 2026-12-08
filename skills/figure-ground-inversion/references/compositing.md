# Compositing and sampling

## Pointwise construction

Import `polarityCoverage(subject, field)` from `../scripts/polarity.mjs`. Both finite inputs must be in [0,1]. The returned normalized palette weight is `subject + field - 2*subject*field`. The function has no clock, geometry, renderer or color conversion.

| Subject sample | Field sample | Output palette weight |
| --- | --- | --- |
| 0 | 0 | 0 |
| 0 | 1 | 1 |
| 1 | 0 | 1 |
| 1 | 1 | 0 |

The empty region follows the field; the filled region complements it. Apply both masks in the same coordinate system at the same time. If a camera changes, sample both through the same inverse transform. A local field crossing and contour deformation are separate parameters; direct seeking should reproduce both states.

## Filter after combination

Geometric coverage values already averaged over a pixel do not retain where the covered subpixels lie. If the subject and field have the same edge, their binary sample pairs can be (0,0) and (1,1): every combined sample is zero. Averaging those masks first produces (0.5,0.5), whose soft mix is 0.5 and creates a false gray seam. Evaluate the operation at shared spatial samples, then downsample, or use an equivalent compositor that preserves the required overlap.

Fractional inputs are valid for intentional soft fields. At field 0.5 the result is 0.5 for every subject value, so a full-field fade through that value loses the contour. This is a property of the operation, not a tracking failure. Keep a separate outline or choose a spatial boundary or held state when identity must remain readable.

## Color and review

The helper returns a weight, not encoded RGB. Mix the two selected endpoints in a declared color space and let the export pipeline encode them consistently. A difference blend applied to arbitrary colored footage is not necessarily this two-tone operation. Inspect the actual renderer over both endpoints, coincident edges and small contour features.

Check contrast at the intended viewing size and through any compression. Keep semantic colors, measurements and reading text outside the group when inversion would change their meaning. A static vector study verifies spatial ownership only; exported playback is needed to evaluate cadence and brightness changes.
