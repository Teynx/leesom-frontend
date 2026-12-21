import test from 'node:test'
import assert from 'node:assert/strict'
import { chunks, experienceRows, paginate } from '../src/documents/pagination.js'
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
  assert.equal(data.languages[0], 'TOEIC 850점')
  const draft = make(pixel)
  assert.equal(draft.cover.length, 6)
  assert.equal(draft.portfolio.length, 8)
  assert.match(JSON.stringify(draft.resume), /직접 고친 경험/)
  assert.doesNotMatch(JSON.stringify(draft), /수상|컨디션|스트레스/)
})
test('서류에 첨부 파일명만 남기고 시연 문구를 넣지 않는다', () => {
  const data = material({ ...sample, attachment: true }, status, pixel)
  data.projects[0].evidence = true
  const draft = generate(data, pixel, pixel.jobs[0])
  assert.match(draft.resume.at(-1).text, /포트폴리오\.pdf/)
  assert.ok(draft.portfolio.some(item => item.text.includes('활동_결과물.pdf')))
  assert.doesNotMatch(JSON.stringify(draft), /가상 증빙|가상 첨부|6개월 시연/)
})

test('회사별 경험 순서, 지원 동기와 프로젝트를 구분한다', () => {
  const a = make(pixel)
  const b = make(morning)
  assert.match(a.cover[0].text, /픽셀웨이브/)
  assert.match(b.cover[0].text, /모닝그레인/)
  assert.notEqual(a.portfolio[3].text, b.portfolio[3].text)
  assert.match(b.resume.find(s => s.title === '직무 관련 경험').text, /^브랜드 마케팅/)
})

test('이력서에 입력한 지원자와 경험의 기간·역할·도구를 담고 사진은 저장하지 않는다', () => {
  const profile = { ...sample, name:'이윤서', phone:'010-0000-0000', portfolio:'https://example.org/work' }
  const draft = generate(material(profile, status, pixel), pixel, pixel.jobs[0])
  assert.match(draft.resume[0].text, /^이윤서 · .*지원자\nminji@example.com · 010-0000-0000\n24세 · 서울특별시$/)
  assert.doesNotMatch(JSON.stringify(draft.resume), /avatar|data:image|\.png|\.jpg/)
  const work = experienceRows(draft.resume.find(item => item.title === '직무 관련 경험').text)
  assert.equal(work.length,5)
  const contest = work.find(row => row.name.includes('브랜드 마케팅'))
  assert.equal(contest.period, '2026.03 ~ 2026.03')
  assert.equal(contest.role, progress.records.contest.role)
  assert.ok(contest.body.includes('직접 고친 경험'))
  assert.match(contest.body.join(' '),/사용 도구 · Excel/)
  assert.match(draft.resume.at(-1).text, /example.org/)
})

test('기간이 없는 이전 수정본의 첫 문장과 긴 본문을 유지한다', () => {
  const [row] = experienceRows('프로젝트 · 기획\n저장한 첫 문장\n수정한 두 번째 문장')
  assert.equal(row.period, '')
  assert.deepEqual(row.body, ['저장한 첫 문장', '수정한 두 번째 문장'])
  const text = '분석 결과입니다. '.repeat(150) + '\n성과'.repeat(40)
  const parts = chunks(text)
  assert.ok(parts.every(part => part.length <= 420 && part.split('\n').length <= 12))
  assert.equal(parts.join('').replace(/\s/g,''), text.replace(/\s/g,''))
})

test('장 제목 높이와 본문 높이에 맞춰 경력기술서와 자기소개서를 새 쪽에서 시작한다', () => {
  const blocks = [{}, { chapter:'경력기술서', newPage:true }, { chapter:'경력기술서' }, {}, { chapter:'자기소개서', newPage:true }]
  const pages = paginate(blocks, [30,55,40,50,40], 100, 10)
  assert.deepEqual(pages.map(p => p.indexes), [[0],[1],[2,3],[4]])
  assert.deepEqual(pages.map(p => p.chapter), [undefined,'경력기술서','경력기술서','자기소개서'])
})
