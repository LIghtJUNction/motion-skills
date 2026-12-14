import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const text = value => typeof value === 'string' && value.trim().length > 0;
const list = value => Array.isArray(value) ? value : [];
const REVIEW_METHODS = {
  visual: ['encoded-frames', 'complete-normal-speed'],
  playback: ['complete-normal-speed'],
  audio: ['heard-full-mix'],
};

/** Validate a review record, not the artistic merit of its images. */
export function validateCuration(plan, record) {
  const errors = [], pending = [];
  const need = (condition, message) => { if (!condition) errors.push(message); };
  if (!plan || !record || typeof plan !== 'object' || typeof record !== 'object') {
    return {valid: false, errors: ['Plan and review must be objects.'], pending};
  }
  need(record.schema_version === 1, 'Review schema_version must be 1.');
  need(text(record.artifact?.path), 'Review artifact.path is required.');
  need(/^[a-f0-9]{64}$/i.test(record.artifact?.sha256 || ''), 'Review artifact.sha256 must identify the reviewed encoded file.');
  for (const key of ['reviewer', 'intent', 'calibration', 'comparison', 'subtraction']) {
    need(text(record[key]), `Review ${key} must describe the actual observation or its stated absence.`);
  }

  const planShots = list(plan.shots), reviewedShots = list(record.shots);
  need(planShots.length > 0, 'The production plan needs at least one shot.');
  need(Array.isArray(record.shots), 'Review shots must be an array.');
  const ids = new Set(), reviews = new Map();
  for (const shot of planShots) {
    need(text(shot?.id), 'Every planned shot needs an ID.');
    need(!ids.has(shot?.id), `Duplicate planned shot ID: ${shot?.id}.`);
    ids.add(shot?.id);
  }
  for (const shot of reviewedShots) {
    need(text(shot?.id), 'Every reviewed shot needs an ID.');
    need(!reviews.has(shot?.id), `Duplicate reviewed shot ID: ${shot?.id}.`);
    reviews.set(shot?.id, shot);
    need(ids.has(shot?.id), `Reviewed shot ${shot?.id} is absent from the final plan; move removed candidates to discarded.`);
  }

  for (const shot of planShots) {
    const review = reviews.get(shot.id);
    if (!review) { errors.push(`Missing review for included shot ${shot.id}.`); continue; }
    need(review.decision === 'keep', `Included shot ${shot.id} has unresolved decision ${review.decision ?? '(missing)'}.`);
    need(review.reviewed === true, `Included shot ${shot.id} has not been reviewed.`);
    need(text(review.reason), `Shot ${shot.id} needs a reason for inclusion.`);
    need(list(review.samples).length > 0, `Shot ${shot.id} needs rendered evidence.`);
    for (const sample of list(review.samples)) {
      need(Number.isFinite(sample?.at) && sample.at >= shot.start && sample.at < shot.end,
        `Shot ${shot.id} evidence time must lie within [${shot.start}, ${shot.end}).`);
      need(text(sample?.file) && text(sample?.observation), `Shot ${shot.id} evidence needs a file and an observed finding.`);
    }
    need(Array.isArray(review.issues), `Shot ${shot.id} issues must be an explicit array.`);
    for (const issue of list(review.issues)) {
      need(text(issue?.observation), `Shot ${shot.id} issue needs an observation.`);
      need(issue?.status === 'resolved', `Shot ${shot.id} contains an unresolved issue.`);
      need(text(issue?.resolution) && text(issue?.evidence), `Shot ${shot.id} resolved issue needs the correction and its reviewed evidence.`);
    }
  }

  for (const kind of Object.keys(REVIEW_METHODS)) {
    const review = record.reviews?.[kind];
    need(review && ['complete', 'pending', 'not-applicable'].includes(review.status), `Review scope ${kind} needs an explicit status.`);
    if (!review) continue;
    if (review.status === 'complete') {
      need(REVIEW_METHODS[kind].includes(review.method), `Review scope ${kind} cannot be completed by method ${review.method ?? '(missing)'}.`);
      need(text(review.evidence), `Completed ${kind} review needs observed evidence.`);
    } else if (review.status === 'pending') {
      pending.push(kind);
      need(text(review.reason), `Pending ${kind} review needs its reason.`);
    } else if (review.status === 'not-applicable') {
      need(kind === 'audio' && plan.video?.audio === 'forbidden', `Only a film with forbidden audio can mark audio review not-applicable.`);
      need(text(review.reason), `Inapplicable ${kind} review needs its reason.`);
    }
  }
  need(record.reviews?.visual?.status === 'complete', 'Included shots require completed encoded-frame visual review.');

  // A collection of good shots can still lose the thought between them.
  // Keep older records readable as drafts without inventing a viewing.
  const expression = record.reviews?.expression;
  if (expression === undefined || expression?.status === 'pending') {
    pending.push('expression');
    if (expression) need(text(expression.reason), 'Pending expression review needs its reason.');
  } else if (expression?.status === 'complete') {
    need(record.reviews?.playback?.status === 'complete', 'Expression review requires complete normal-speed playback.');
    need(!pending.includes('audio'), 'Listen to the full mix before completing expression review.');
    need(text(expression.retelling), 'Retell the film in everyday words after watching it.');
    need(text(expression.shot) && ids.has(expression.shot), 'Expression review must identify a shot in the final plan.');
    need(text(expression.connection), 'Describe which detail in that shot changed your understanding or feeling and why.');
    need(text(expression.wording), 'Describe how the lines read or sounded, or what carried the thought without words.');
  } else {
    errors.push('Expression review must be complete or pending. Rework a failed cut and review the new render.');
  }

  for (const removed of list(record.discarded)) {
    need(text(removed?.id) && !ids.has(removed.id), 'A discarded candidate must be identified and absent from the final plan.');
    need(text(removed?.reason) && text(removed?.evidence), 'A discarded candidate needs its observed reason and evidence.');
  }
  return {valid: errors.length === 0, errors, pending};
}

export function main(args = process.argv.slice(2)) {
  const value = flag => { const at = args.indexOf(flag); return at < 0 ? undefined : args[at + 1]; };
  const planPath = value('--plan'), reviewPath = value('--review'), videoPath = value('--video');
  if (!planPath || !reviewPath) throw new Error('Usage: node check-curation.mjs --plan plan.json --review curation.json [--video film.mp4]');
  const plan = JSON.parse(readFileSync(planPath, 'utf8'));
  const record = JSON.parse(readFileSync(reviewPath, 'utf8'));
  const result = validateCuration(plan, record);
  if (videoPath) {
    const actual = createHash('sha256').update(readFileSync(videoPath)).digest('hex');
    if (actual !== record.artifact?.sha256?.toLowerCase()) {
      result.errors.push('The supplied video differs from the reviewed artifact. Review the current render before delivery.');
      result.valid = false;
    }
  }
  // A draft can be well formed while the film is still awaiting review.
  console.log(JSON.stringify({check: 'curation-record', ...result}, null, 2));
  if (!result.valid) process.exitCode = 1;
  else if (videoPath && result.pending.length) process.exitCode = 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
