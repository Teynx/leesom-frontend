import test from 'node:test'
import assert from 'node:assert/strict'
import { expenses, moodHistory, advice } from '../src/track/management.js'
import { emptyProgress, finishDemo, statusFor } from '../src/track/progress.js'
import { defaultPlan } from '../src/simulation/forecast.js'
import { initial } from '../src/report/data.js'

test('6개월 비용은 4개 항목으로 분리되고 지출과 예정 비용을 구분한다', () => {
  const status = statusFor(6, emptyProgress())
  const {categories,total,usage} = expenses(status,500000)
  assert.deepEqual(categories.map(c => c.amount), [210000,110000,60000,40000])
  assert.deepEqual([total,usage], [420000,84])
  assert.ok(categories.every(c => c.spent === 0))
  assert.equal(expenses(status,0).usage,null)
  assert.equal(expenses(status,200000).usage,210)
  const paid = expenses(statusFor(6,finishDemo(emptyProgress())),500000)
  assert.ok(paid.categories.every(c => c.spent === c.amount))
})
test('컨디션 5문항과 실제 일정에 따른 다음 달 변경 제안', () => {
  assert.ok(moodHistory({1:initial.mood}))
  assert.ok(!moodHistory({1:[1,2,3]}))
  assert.match(advice(initial.mood,statusFor(6,emptyProgress()).tasks,1,defaultPlan),/다음 달/)
  assert.doesNotMatch(advice(initial.mood,[],6,defaultPlan),/다음 달/)
})
