import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from '../src/companies/catalog.js'
import { sample } from '../src/profile/sample.js'
import { draftKey, generate, material } from '../src/documents/generate.js'
import { statusFor, finishDemo, emptyProgress } from '../src/track/progress.js'

const progress = finishDemo(emptyProgress())
progress.records.contest.summary = '직접 고친 경험'
const status = statusFor(6, progress)
const [pixel, morning] = catalog(status).slice(3, 5)
test('리포트 예시 서류와 내 기록으로 만든 수정본은 공고별로 분리한다', () => {
  assert.notEqual(draftKey(pixel,pixel.jobs[0],true), draftKey(pixel,pixel.jobs[0],false))
  assert.notEqual(draftKey(pixel,pixel.jobs[0]), draftKey(pixel,pixel.jobs[1]))
})
const make = c => generate(material(sample, status, c), c, c.jobs[0])

test('6개월 등록 경험과 수정 요약만 서류에 반영한다', () => {
  const data = material(sample, status, pixel)
  assert.deepEqual([data.records.length, data.projects.length, data.certificates.length], [9,5,3])
  assert.match(data.languages[0], /850/)
  const draft = make(pixel)
  assert.equal(draft.cover.length, 6)
  assert.equal(draft.portfolio.length, 8)
  assert.match(JSON.stringify(draft.resume), /직접 고친 경험/)
  assert.doesNotMatch(JSON.stringify(draft), /수상|컨디션|스트레스/)
})
test('회사별 경험 순서, 지원 동기와 프로젝트를 구분한다', () => {
  const a = make(pixel)
  const b = make(morning)
  assert.match(a.cover[0].text, /픽셀웨이브/)
  assert.match(b.cover[0].text, /모닝그레인/)
  assert.notEqual(a.portfolio[3].text, b.portfolio[3].text)
  assert.match(b.resume.find(s => s.title === '직무 관련 경험').text, /^브랜드 마케팅/)
})
