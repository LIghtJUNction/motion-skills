import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, mkdtempSync, writeFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

test('Astra plan, review evidence and local search', t => {
  const dir = mkdtempSync(join(tmpdir(), 'astra-'))
  t.after(() => rmSync(dir, {recursive:true, force:true}))
  const path = join(dir,'fixture.json')
  const doc = readFileSync(new URL('../references/astra-production.md',import.meta.url),'utf8')
  const plan = JSON.parse(doc.split('```json')[1].split('```')[0])
  function run(data, ...args) {
    writeFileSync(path,JSON.stringify(data))
    return spawnSync(process.execPath,[fileURLToPath(new URL('astra-plan.mjs',import.meta.url)), ...args],{encoding:'utf8'})
  }
  assert.equal(run(plan,path).status,0)
  assert.equal(run(plan,path,'--final').status,1)
  plan.review = Object.fromEntries(['audio','silent','together','audience'].map(k=>[k,{frame:0,note:'fixture'}]))
  assert.equal(run(plan,path,'--final').status,0)
  plan.review.audio.frame = plan.frames
  assert.equal(run(plan,path,'--final').status,1)
  plan.shots[1].start++
  assert.equal(run(plan,path).status,1)
  plan.shots[1].start--
  plan.shots[1].before = 'jump'
  assert.equal(run(plan,path).status,1)
  plan.shots[1].bridge = 'cutaway'
  assert.equal(run(plan,path).status,0)
  assert.equal(run({projects:[{title:'Rain'},{title:'Snow'}]},'--search',path,'rain').stdout.trim(),'0 "Rain"')
})
