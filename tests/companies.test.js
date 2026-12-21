import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog, favorites, jobOptions } from '../src/companies/catalog.js'
import { matches, demand, level, projectedFit } from '../src/companies/analysis.js'
import { emptyProgress, statusFor } from '../src/track/progress.js'
import { forecast } from '../src/simulation/forecast.js'

test('희망 직무 선택지는 첫 기업 목록의 직무를 중복 없이 제공한다', () => {
  assert.deepEqual(jobOptions, [...new Set(catalog().map(company => company.job))])
})

test('모든 기간의 트랙 집계와 기업 및 공고 행 수가 일치한다', () => {
  for (let period = 1; period <= 12; period++) {
    const p = emptyProgress()
    for (const t of statusFor(period,p).tasks) if (t.required) p.records[t.id] = {}
    const s = statusFor(period,p)
    const list = catalog(s)
    assert.equal(list.length, s.companies)
    assert.equal(list.flatMap(c => c.jobs).length, s.jobs)
  }
  assert.equal(catalog().flatMap(c => c.jobs).length, 18)
})
test('관심 기업 선택과 순서가 요구 비율, 적합도에 반영된다', () => {
  const selected = favorites.map(n => catalog().find(c => c.name === n))
  assert.deepEqual(demand(selected,68).map(r => r.ratio), [100,100,75,75,50])
  assert.equal(demand(selected.slice(0,1),68).find(r => r.skill === '콘텐츠 기획').ratio, 0)
  assert.deepEqual(selected.reverse().map(c => projectedFit(c, forecast(6))), [85,92,82,89])
})
test('적합도 경계와 기술명, 지역 복합 검색', () => {
  assert.deepEqual([90,80,70,69].map(level), ['적극 지원 추천','지원 가능','도전 가능','성장 후 추천'])
  const pixel = catalog()[3]
  assert.ok(matches(pixel, {region:'서울'}, 'ga4'))
  assert.ok(!matches(pixel, {size:'스타트업'}, '데이터분석'))
})
