import test from 'node:test'
import assert from 'node:assert/strict'
import { resetDemo, notifications } from '../src/shared/settings.js'
import { emptyProgress, readProgress, writeProgress, exampleRecord, statusFor } from '../src/track/progress.js'

test('초기화 대상은 현재 앱이 쓰는 저장 키와 1~12개월 과정으로 한정한다', () => {
  const removed = new Set()
  resetDemo({removeItem: key => removed.add(key)})
  for (const key of ['signedIn.v1','profile.v1','track.v1','practiceTrack.v1','seen.v1','documents.v1','applications.v1','condition.12.v1','progress.v1.1','practiceProgress.v1.6']) {
    assert.ok(removed.has('naeipfit.' + key))
  }
  assert.ok(!removed.has('other'))
  assert.ok(!removed.has('naeipfit.unrelated.v1'))
  assert.equal(removed.size,59)
})
test('단계 이동용 시연과 기존 6개월 트랙을 분리하고 활동 알림은 실제 기록으로 만든다', t => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const map = new Map()
  Object.defineProperty(globalThis,'localStorage',{ configurable:true, value:{
    getItem:k => map.get(k), setItem:(k,v) => map.set(k,v),
  }})
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis,'localStorage',descriptor)
    else delete globalThis.localStorage
  })
  const p = emptyProgress()
  p.records.contest = exampleRecord('contest',3)
  writeProgress(6,p)
  writeProgress(6,emptyProgress(),true)
  assert.deepEqual(readProgress(6),p)
  assert.deepEqual(readProgress(6,true),emptyProgress())
  const items = notifications(statusFor(6,p),p)
  assert.equal(items[0].params.activity,'contest')
  assert.match(items[0].message,/8곳/)
})
