import test from 'node:test'
import assert from 'node:assert/strict'
import { metrics } from '../src/diagnosis/metrics.js'
import { initial, months } from '../src/report/data.js'
import { emptyProgress, finishDemo, statusFor } from '../src/track/progress.js'

test('진단은 첫 상태와 활동 반영 상태를 구분한다', () => {
  const progress = emptyProgress()
  assert.deepEqual(metrics().skills, initial.skills)
  progress.records.contest = {}
  const current = metrics(statusFor(6, progress))
  assert.deepEqual([current.score, current.companies, current.skills[3], current.skills[5]], [74, 20, 55, 75])
  const final = metrics(statusFor(6, finishDemo(progress)))
  for (const key of ['score','rank','companies','jobs','fit','skills']) assert.deepEqual(final[key], months[6][key])
})
