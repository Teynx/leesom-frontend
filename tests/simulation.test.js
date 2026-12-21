import test from 'node:test'
import assert from 'node:assert/strict'
import { comparisonPeriods, defaultPlan, forecast, roadmap } from '../src/simulation/forecast.js'
import { readPlan, savePlan } from '../src/simulation/storage.js'

test('FE-04 기준 시점별 예측값과 관심 기업 순서', () => {
  const expected = [
    [0, 68, 42, 12, 18, 720, 0, 0, 0, 0, [63, 52, 71, 58]],
    [3, 76, 30, 24, 36, 800, 1, 1, 0, 180000, [74, 68, 83, 72]],
    [6, 85, 18, 47, 68, 850, 2, 2, 1, 420000, [89, 82, 92, 85]],
    [12, 92, 8, 82, 124, 900, 3, 3, '1~2', 780000, [95, 91, 96, 93]],
  ]
  for (const row of expected) {
    const m = forecast(row[0])
    assert.deepEqual([m.period, m.score, m.rank, m.companies, m.jobs, m.toeic,
      m.contests, m.certificates, m.internships, m.cost, m.fit], row)
  }
})

test('중간 월은 선형 보간하고 활동은 일정에 따라 반영', () => {
  assert.deepEqual(forecast(4), {
    period: 4, score: 79, rank: 26, companies: 32, jobs: 47, toeic: 817,
    contests: 1, certificates: 2, internships: 0, cost: 260000, fit: [79, 73, 86, 76],
  })
  assert.equal(forecast(2).contests, 0)
  assert.equal(forecast(5).internships, 1)
  assert.equal(roadmap.slice(0, 6).flatMap(month => month.tasks).length, 9)
  assert.equal(defaultPlan.budget - forecast(6).cost, 80000)
  assert.equal(defaultPlan.budget - forecast(12).cost, -280000)
})

test('모든 월에서 비교 열이 정렬되고 선택한 기간은 한 번만 표시', () => {
  for (let month = 0; month <= 12; month++) {
    const columns = comparisonPeriods(month)
    assert.deepEqual(columns, [...new Set([0, 3, 6, 12, month])].sort((a, b) => a - b))
    if (!month) continue
    const before = forecast(month - 1)
    const after = forecast(month)
    assert.ok(after.score >= before.score && after.rank <= before.rank)
    assert.ok(after.companies >= before.companies && after.jobs >= before.jobs)
    assert.ok(after.fit.every((fit, i) => fit >= before.fit[i] && fit <= 100))
  }
})

test('시뮬레이션 변경은 생성한 트랙과 분리하고 잘못된 저장값을 무시', t => {
  const values = new Map()
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, value: { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) },
  })
  assert.equal(readPlan('track'), null)
  assert.equal(savePlan('track', defaultPlan), true)
  const draft = { period: 0, hours: 10, budget: 200000 }
  assert.equal(savePlan('draft', draft), true)
  assert.deepEqual(readPlan('draft'), draft)
  assert.deepEqual(readPlan('track'), defaultPlan)
  savePlan('track', draft)
  assert.equal(readPlan('track'), null)
  savePlan('draft', { ...draft, period: 13 })
  assert.deepEqual(readPlan('draft'), defaultPlan)
  values.set('naeipfit.simulation.v1', '{')
  assert.deepEqual(readPlan('draft'), defaultPlan)
  delete globalThis.localStorage
  assert.equal(savePlan('track', defaultPlan), false)
  assert.equal(readPlan('track'), null)
})
