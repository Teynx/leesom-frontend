import test from 'node:test'
import assert from 'node:assert/strict'
import { profileReport } from '../src/diagnosis/profileReport.js'
import { credentials, isQuick, quickReport, skillsFor } from '../src/diagnosis/quick.js'
import { blankProfile, completion, isProfile } from '../src/profile/model.js'
import { sample } from '../src/profile/sample.js'

test('준비도는 새 이력으로만 계산하고 신상 정보는 반영하지 않는다', () => {
  assert.equal(profileReport(blankProfile).score, 0)
  const report = profileReport(sample)
  assert.equal(report.items.length, 6)
  assert.equal(report.items.reduce((sum, item) => sum + item.max, 0), 100)
  assert.equal(report.score, report.items.reduce((sum, item) => sum + item.points, 0))
  assert.deepEqual(profileReport({...sample, name:'', email:'', school:'', age:75, salary:5000}), report)
  assert.ok(report.priorities[0].label === '성과 기록')
})

test('활동과 성과를 수정하면 미리보기와 상세 보고서에 같은 배점이 적용된다', () => {
  const full = { ...sample, readiness:true, portfolio:'https://example.org',
    experiences:sample.experiences.map(e => ({ ...e, achievement:'목표 달성' })) }
  const report = profileReport(full)
  assert.equal(report.score, 100)
  assert.deepEqual(report.priorities, [])
  assert.deepEqual(profileReport(JSON.parse(JSON.stringify(full))), report)
  assert.equal(profileReport({ ...full, experiences:full.experiences.slice(0,1) }).score, 90)
  assert.equal(profileReport({ ...full, skills:['Figma','Figma'] }).score, 95)
  assert.equal(profileReport({ ...full, experiences:sample.experiences }).score, 80)
})

test('상세 이력의 활동 두 건 중 한 건에 성과를 쓰면 70점에서 80점으로 오른다', () => {
  const [first, second] = sample.experiences
  const updated = { ...sample, experiences:[{ ...first, achievement:'저장 수 증가' }, second] }
  assert.equal(profileReport(sample).score, 70)
  assert.equal(profileReport(updated).score, 80)
})

test('상세 프로필은 네 단계를 모두 채워야 하며 직무만으로 완료할 수 없다', () => {
  const p = { ...blankProfile, job:'기획', readiness:true }
  assert.deepEqual(completion(p), [false,false,false,false])
  for (const change of [{email:''},{school:''},{experiences:[]},{job:''}]) {
    assert.equal(completion({ ...sample, ...change }).every(Boolean), false)
  }
})

const quick = { job:'콘텐츠 마케팅', experience:2, outcome:1,
  skills:['GA4','Figma'], credentials:['어학 성적'], portfolio:1 }

test('간편 진단의 가입 전후 점수가 같고 상세 이력과 분리된다', () => {
  const profile = { ...blankProfile, job:quick.job, skills:quick.skills, readiness:true, quick }
  const saved = JSON.parse(JSON.stringify(profile))
  assert.ok(isProfile(saved))
  assert.equal(completion(saved).every(Boolean), false)
  assert.deepEqual(profileReport(saved), quickReport(quick))
  const { score, items, priorities } = quickReport(quick)
  assert.equal(items.length, 5)
  assert.equal(score, 55)
  assert.equal(priorities[0].label, '기술 활용')
  assert.equal(quickReport({ ...quick, skills:[], credentials:[] }).score, 40)
})

test('경험이 없으면 성과도 0이며 최대 배점의 합은 100이다', () => {
  const empty = { ...quick, experience:0, outcome:0, skills:[], credentials:[], portfolio:0 }
  assert.ok(isQuick(empty))
  assert.equal(quickReport(empty).score, 0)
  const full = { ...quick, experience:3, outcome:2, skills:skillsFor(quick.job), credentials, portfolio:2 }
  assert.ok(isQuick(full))
  assert.equal(quickReport(full).score, 100)
  assert.deepEqual(quickReport(full).priorities, [])
})

test('간편 진단은 선택지 외 응답, 경험 수를 넘는 성과, 중복과 조작된 저장값을 거른다', () => {
  for (const change of [{ job:'  ' }, { skills:['GA4','GA4'] }, { job:'개발자' },
    { experience:0 }, { outcome:3 }, { portfolio:null }, { credentials:['해당 없음'] }, { skills:null }]) {
    const invalid = { ...quick, ...change }
    assert.equal(isQuick(invalid), false)
    assert.equal(isProfile({ ...blankProfile, quick:invalid }), false)
  }
})
