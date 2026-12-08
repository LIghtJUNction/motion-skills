// Neutral integration study: one declared event drives the object's arrival.
// This exercises the production contract; it is not a product-film template.
const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => { const t = clamp(value); return t * t * (3 - 2 * t); };

export function render(ctx, seconds, width, height, plan) {
  if (!plan) throw new Error('This study needs --plan with production-plan.example.json.');
  const contact = plan.events.find(event => event.id === 'contact');
  const detail = plan.events.find(event => event.id === 'detail');
  const shot = plan.shots.find(item => item.id === 'result');
  const label = plan.text.find(item => item.id === 'inspection-label');
  if (!contact || !detail || !shot || !label) throw new Error('The study requires its named events, shot and text interval.');

  ctx.fillStyle = '#fafbf9'; ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.scale(width / plan.video.width, height / plan.video.height);
  const { width: w, height: h } = plan.video;
  const guide = w * 0.5, center = h * 0.45, size = w * 0.115;
  const movement = smooth(seconds / contact.at);
  const x = (w * 0.15) * (1 - movement) + (guide - size) * movement;
  const zoom = 1 + 0.6 * smooth((seconds - shot.start) / (detail.at - shot.start));

  ctx.save();
  ctx.translate(guide, center); ctx.scale(zoom, zoom); ctx.translate(-guide, -center);
  ctx.strokeStyle = '#c3cbd0'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(guide, h * 0.2); ctx.lineTo(guide, h * 0.7); ctx.stroke();
  ctx.fillStyle = '#427ac3';
  ctx.fillRect(x, center - size / 2, size, size);
  const arrival = clamp((seconds - contact.at) / 0.18);
  if (seconds >= contact.at) {
    ctx.strokeStyle = `rgba(37,105,73,${arrival})`; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(guide, center - size / 2); ctx.lineTo(guide, center + size / 2); ctx.stroke();
  }
  ctx.restore();

  if (seconds >= label.enter && seconds < label.exit) {
    const entrance = smooth((seconds - label.enter) / (label.readable_from - label.enter));
    const departure = 1 - smooth((seconds - label.readable_until) / (label.exit - label.readable_until));
    ctx.globalAlpha = entrance * departure;
    ctx.fillStyle = '#283039'; ctx.font = `${Math.round(h * 0.044)}px "DejaVu Sans"`;
    ctx.textBaseline = 'top';
    ctx.fillText(label.text, label.bounds.x, label.bounds.y);
  }
  ctx.restore();
}
