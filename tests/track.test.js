import test from 'node:test'
import assert from 'node:assert/strict'
import { activities, newCompanies } from '../src/track/activities.js'
import { forecast } from '../src/simulation/forecast.js'
import {
  emptyProgress, exampleRecord, finishDemo, joinTeam, organizeRecord, readProgress, saveRecord,
  scheduleFor, scheduleTask, statusFor, writeProgress,
} from '../src/track/progress.js'

const team = { role: '기획', times: ['평일 저녁', '주말 오후'], mode: '온라인', goals: ['실무 경험'] }

test('1~12개월 과정에서 필수 활동별 ID가 고유하고 선택 활동은 진행률에 포함하지 않는다', () => {
  for (let period = 1; period <= 12; period++) {
    let progress = emptyProgress()
    const tasks = scheduleFor(period, progress)
    assert.equal(new Set(tasks.map(t => t.id)).size, tasks.length)
    assert.equal(statusFor(period, progress).percent, 0)
    for (const { id, required, month } of tasks) {
      if (required) progress = saveRecord(progress, id, exampleRecord(id, month))
    }
    const status = statusFor(period, progress)
    assert.equal(status.percent, 100)
    assert.equal(status.total, tasks.filter(t => t.required).length)
    if (period >= 6) {
      for (const key of ['score', 'companies', 'jobs', 'cost']) assert.equal(status[key], forecast(period)[key])
    }
  }
})

test('기본 과정 3건 완료 시 33%, 74점, 20곳, 잔여 32만원', () => {
  let progress = emptyProgress()
  for (const { id, month } of scheduleFor(6, progress).slice(0, 3)) {
    progress = saveRecord(progress, id, exampleRecord(id, month))
  }
  const { done, total, percent, score, companies, cost } = statusFor(6, progress)
  assert.deepEqual([done, total, percent, score, companies, 500000 - cost], [3, 9, 33, 74, 20, 320000])
})

test('일정 이동과 팀 구성은 기존 공모전을 유지하고 단기 트랙에는 한 번만 추가한다', () => {
  for (const period of [2, 6]) {
    const before = period === 6 ? scheduleTask(emptyProgress(), 'contest', 2) : emptyProgress()
    const progress = joinTeam(period, joinTeam(period, before, team), team)
    const tasks = scheduleFor(period, progress).filter(t => t.id === 'contest')
    assert.equal(tasks.length, 1)
    assert.equal(tasks[0].month, 2)
    assert.equal(tasks[0].required, period === 6)
    assert.equal(statusFor(period, progress).done, 0)
  }
})

test('공모전 첫 완료와 수정, 다른 활동 후 완료 모두 한 번만 합산한다', () => {
  const record = exampleRecord('contest', 3)
  for (const before of [emptyProgress(), saveRecord(emptyProgress(), 'basics', exampleRecord('basics', 1))]) {
    const start = statusFor(6, before)
    const first = saveRecord(before, 'contest', record)
    const edited = saveRecord(first, 'contest', { ...record, summary: '수정한 문장' })
    for (const progress of [first, edited]) {
      const end = statusFor(6, progress)
      assert.deepEqual([end.score - start.score, end.companies - start.companies, end.cost - start.cost, end.done - start.done],
        [6, 8, 20000, 1])
    }
    assert.equal(first.records.contest.summary, record.summary)
    assert.equal(edited.records.contest.summary, '수정한 문장')
  }
})

test('시연 정리는 입력한 활동과 성과만 반영하며 수상을 임의로 추가하지 않는다', () => {
  const record = exampleRecord('contest', 3)
  assert.doesNotMatch(organizeRecord('contest', record), /수상|대상|우수상/)
  const custom = { ...record, content: '인터뷰를 진행했습니다.', solution: '질문 수를 줄였습니다.', achievement: '우수상 수상' }
  const summary = organizeRecord('contest', custom)
  assert.match(summary, /인터뷰.*질문 수.*우수상/)
  assert.doesNotMatch(summary, /설문조사/)
})

test('6개월 후 시연은 기존 팀과 수정한 기록을 보존하고 재실행해도 같은 결과를 낸다', () => {
  const record = { ...exampleRecord('contest', 3), summary: '직접 수정', evidence: true }
  const progress = saveRecord(joinTeam(6, emptyProgress(), team), 'contest', record)
  const final = finishDemo(progress)
  assert.deepEqual(finishDemo(final), final)
  assert.deepEqual(final.records.contest, record)
  assert.deepEqual(final.team, team)
  assert.equal(Object.keys(progress.records).length, 1)
  const { percent, done, score, companies, jobs, cost } = statusFor(6, final)
  assert.deepEqual([percent, done, score, companies, jobs, cost], [100, 9, 85, 47, 68, 420000])
})

test('저장 후 기간별 복원, 선택 활동 및 주간 체크 분리, 손상된 값과 저장 차단 처리', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
  const values = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, value: { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) },
  })
  const progress = scheduleTask(joinTeam(6, emptyProgress(), team), 'lecture', 4)
  progress.checks.mock = true
  const saved = saveRecord(progress, 'lecture', exampleRecord('lecture', 4))
  assert.equal(writeProgress(6, saved), true)
  assert.deepEqual(readProgress(6), saved)
  assert.equal(statusFor(6, readProgress(6)).percent, 0)
  assert.deepEqual(readProgress(3), emptyProgress())
  writeProgress(6, { schedule: { lecture: 13 }, team: {}, records: { basics: true } })
  assert.deepEqual(readProgress(6), emptyProgress())
  values.set('naeipfit.progress.v1.6', '{')
  assert.deepEqual(readProgress(6), emptyProgress())
  delete globalThis.localStorage
  assert.equal(writeProgress(6, saved), false)
  assert.deepEqual(readProgress(6), emptyProgress())
})

test('추가 활동 기록을 보존하면서 6개월 후 시연 수치는 필수 활동 기준으로 표시한다', () => {
  const progress = scheduleTask(emptyProgress(), 'lecture', 2)
  const final = finishDemo(saveRecord(progress, 'lecture', exampleRecord('lecture', 2)))
  const status = statusFor(6, final)
  assert.deepEqual([status.score, status.companies, status.done, status.total], [85, 47, 9, 9])
  assert.deepEqual([status.combined.score, status.combined.companies], [87, 50])
  assert.ok(final.records.lecture)
})

test('활동별 신규 기업 수와 목록이 일치하고 기업이 중복되지 않는다', () => {
  const names = Object.values(newCompanies).flat().map(([name]) => name)
  assert.equal(new Set(names).size, names.length)
  for (const [id, activity] of Object.entries(activities)) {
    assert.equal(newCompanies[id].length, activity.companies)
  }
})
