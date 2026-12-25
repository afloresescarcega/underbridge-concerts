import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { Program, passages } from '../src/music/program.ts'

test('every passage has one playable asset in the published library', () => {
  const clips = readdirSync('public/audio').filter(x => x.endsWith('.mp3') && x !== 'air.mp3')
  assert.deepEqual(clips.sort(), passages.map(name => name + '.mp3').sort())
})

test('each set includes all passages, with a repeat buffer even across set boundaries', () => {
  const program = new Program()
  const previous: string[] = []
  for (let i = 0; i < 60; i++) {
    const unique = new Set<string>()
    for (let j = 0; j < passages.length; j++) {
      const id = program.next()
      assert.ok(!previous.includes(id))
      previous.push(id)
      if (previous.length > passages.length / 2) previous.shift()
      unique.add(id)
    }
    assert.deepEqual(unique, new Set(passages))
  }
})

test('natural continuations are possible and a new concert can open differently', () => {
  const first = new Program(() => 0)
  assert.deepEqual([first.next(), first.next()], ['viaduct-0', 'viaduct-1'])
  const other = new Program(() => 0.99)
  assert.notEqual(other.next(), 'viaduct-0')
})

test('a fixed choice at either end of the library cannot run out of eligible material', () => {
  for (const value of [0, 1 - Number.EPSILON]) {
    const program = new Program(() => value)
    for (let i = 0; i < 3; i++) {
      assert.deepEqual(new Set(passages.map(() => program.next())), new Set(passages))
    }
  }
})
