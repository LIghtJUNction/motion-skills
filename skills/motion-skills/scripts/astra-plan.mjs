import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const args = process.argv.slice(2)
const search = args[0] === '--search'
const plan = JSON.parse(readFileSync(args[search ? 1 : 0], 'utf8'))
const filled = x => typeof x === 'string' && x.trim().length > 0
if (search) {
  assert(filled(args[2]), 'provide keyword')
  const rows = Array.isArray(plan) ? plan : plan.projects
  assert(Array.isArray(rows), 'expected projects array')
  rows.forEach((row, i) => {
    if (JSON.stringify(row).toLowerCase().includes(args[2].toLowerCase()))
      console.log(i, JSON.stringify(row?.title ?? row?.name ?? '').slice(0, 160))
  })
} else {
  const {fps, frames, shots, review} = plan
  assert(Number.isFinite(fps) && fps > 0 && Number.isSafeInteger(frames) && frames > 0, 'fps/frames')
  assert(Array.isArray(shots) && shots.length, 'shots')
  let cursor = 0
  for (const [i, s] of shots.entries()) {
    assert(s.start === cursor && Number.isSafeInteger(s.end) && s.end > cursor, 'interval at shot '+i)
    for (const key of ['before','action','after','sound']) assert(filled(s[key]), key+' at shot '+i)
    if (i && s.before !== shots[i-1].after) assert(filled(s.bridge), 'missing bridge at shot '+i)
    cursor = s.end
  }
  assert.equal(cursor, frames)
  if (args.includes('--final')) {
    for (const key of ['audio','silent','together','audience']) {
      const item = review?.[key]
      assert(Number.isSafeInteger(item?.frame) && item.frame >= 0 && item.frame < frames && filled(item.note), 'review '+key)
    }
  }
  console.log('Structure OK', shots.length, 'shots', frames/fps, 's')
}
