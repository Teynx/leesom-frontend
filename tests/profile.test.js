import test from 'node:test'
import assert from 'node:assert/strict'
import { blankProfile, completion, isProfile, profileIssues } from '../src/profile/model.js'
import { sample } from '../src/profile/sample.js'

test('프로필 단계별 완성도와 예시 목표', () => {
  assert.deepEqual(completion(blankProfile), [false,false,false,false])
  assert.ok(isProfile(sample) && completion(sample).every(Boolean))
  assert.deepEqual([sample.period,sample.hours,sample.budget],[6,15,500000])
  assert.deepEqual(completion({...sample, grade:5, experiences:[], period:0}), [true,false,false,false])
  assert.equal(isProfile({...sample, experiences:[null]}) ?? false, false)
})

test('단계별 첫 오류는 해당 입력과 연결되고 수정 후 사라진다', () => {
  const invalid = { ...sample, email:'test', languages:[...sample.languages,{ name:'시험', score:'' }],
    experiences:[], hours:41 }
  assert.deepEqual(profileIssues(invalid), ['email', 'languages1score', 'experiences', 'hours'])
  assert.deepEqual(completion(invalid), [false,false,false,false])
  assert.equal(profileIssues({ ...invalid, languages:sample.languages }).find(Boolean),'email')
  assert.ok(!profileIssues(sample).some(Boolean))
})
