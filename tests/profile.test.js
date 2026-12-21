import test from 'node:test'
import assert from 'node:assert/strict'
import { blankProfile, completion, isProfile } from '../src/profile/model.js'
import { sample } from '../src/profile/sample.js'

test('프로필 단계별 완성도와 예시 목표', () => {
  assert.deepEqual(completion(blankProfile), [false,false,false,false])
  assert.ok(isProfile(sample) && completion(sample).every(Boolean))
  assert.deepEqual([sample.period,sample.hours,sample.budget],[6,15,500000])
  assert.deepEqual(completion({...sample, grade:5, experiences:[], period:0}), [true,false,false,false])
  assert.equal(isProfile({...sample, experiences:[null]}) ?? false, false)
})
