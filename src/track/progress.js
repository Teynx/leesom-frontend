import { demoKey } from '../lib/demo.js'
import { initial } from '../report/data.js'
import { roadmap } from '../simulation/forecast.js'
import { activities, recommendations } from './activities.js'

export const emptyProgress = () => ({ schedule: {}, records: {}, team: null, checks: {}, demo: false })

// 필수 활동은 원래 ID를 그대로 사용한다. 일정 변경과 추가 활동만 별도로 저장한다.
export function scheduleFor(period, progress) {
  const tasks = new Map()
  roadmap.slice(0, period).forEach(({ tasks: ids, optional }, index) => {
    for (const id of ids) tasks.set(id, { id, required: true, original: index + 1 })
    if (optional) tasks.set(optional, { id: optional, required: false, original: index + 1 })
  })
  for (const id of recommendations) {
    if (progress.schedule[id] && !tasks.has(id)) tasks.set(id, { id, required: false })
  }
  return Array.from(tasks.values(), task => ({
    ...task, month: progress.schedule[task.id] ?? task.original,
    activity: activities[task.id], record: progress.records[task.id],
  })).sort((a, b) => a.month - b.month)
}

export function statusFor(period, progress) {
  const tasks = scheduleFor(period, progress)
  const required = tasks.filter(task => task.required)
  const done = required.filter(task => task.record).length
  const month = required.find(task => !task.record)?.month ?? period
  const completed = tasks.filter(task => task.record)
  const combined = totalsFor(completed)
  const demo = progress.demo && period === 6 && done === required.length
  const current = demo ? totalsFor(required) : combined
  return {
    ...current, combined, month, tasks, done, total: required.length,
    percent: Math.round(done / required.length * 100),
  }
}

function totalsFor(completed) {
  const totals = { score: initial.score, companies: initial.companies, jobs: initial.jobs, cost: 0 }
  for (const { activity } of completed) {
    for (const key of Object.keys(totals)) totals[key] += activity[key]
  }
  return totals
}

export function scheduleTask(progress, id, month) {
  return { ...progress, schedule: { ...progress.schedule, [id]: month } }
}

export function joinTeam(period, progress, team) {
  const contest = scheduleFor(period, progress).find(task => task.id === 'contest')
  return { ...scheduleTask(progress, 'contest', contest?.month ?? period), team }
}

const contestExamples = {
  디자인: '소비자 설문조사 결과를 그래프로 표현하고 전략 제안서의 시각 자료를 제작했습니다.',
  '데이터 분석': '소비자 설문조사 응답을 고객군별로 분류하고 선호도 차이를 분석했습니다.',
  발표: '소비자 설문조사에서 도출한 마케팅 전략을 발표하고 질의응답을 맡았습니다.',
  개발: '소비자 설문조사 응답을 수집하고 결과를 확인할 수 있는 웹 화면을 구현했습니다.',
}

export function exampleRecord(id, month, team, activity = activities[id]) {
  const example = id === 'contest' && activity === activities.contest && team && Object.hasOwn(contestExamples, team.role)
    ? contestExamples[team.role] : null
  const date = `2026-${String(month).padStart(2, '0')}`
  return {
    start: date + '-01', end: date + '-28', role: example ? team.role : activity.role ?? '개인 참여',
    content: example ?? activity.example, solution: '', achievement: '', tools: activity.tools ?? '',
    contribution: activity.people ? 40 : 100, evidence: false,
    summary: example ?? activity.summary ?? activity.example, skills: activity.skills.join(', '),
  }
}

export function organizeRecord(id, record, activity = activities[id]) {
  const content = record.content.trim()
  const text = activity.summary && content === activity.example && record.role === activity.role
    ? activity.summary : `${record.role.trim()} 역할로 참여했습니다. ${content}`
  return [text, record.solution.trim(), record.achievement.trim()].filter(Boolean).join(' ')
}

export function saveRecord(progress, id, record) {
  return {
    ...progress, demo: progress.demo && Boolean(progress.records[id]),
    records: { ...progress.records, [id]: record },
  }
}

export function finishDemo(progress) {
  const records = { ...progress.records }
  for (const task of scheduleFor(6, progress)) {
    if (task.required && !task.record) records[task.id] = exampleRecord(task.id, task.month, progress.team)
  }
  return { ...progress, records, demo: true }
}

const storageKey = (period, practice) => `naeipfit.${practice ? 'practiceProgress' : 'progress'}.v1.${period}`
export function writeProgress(period, progress, practice = false) {
  try {
    localStorage.setItem(demoKey(storageKey(period, practice)), JSON.stringify(progress))
    return true
  } catch {
    return false
  }
}

function isRecord(record) {
  return record && ['start', 'end', 'role', 'content', 'solution', 'achievement', 'tools', 'summary', 'skills']
    .every(key => typeof record[key] === 'string') && Number.isFinite(record.contribution)
    && typeof record.evidence === 'boolean'
}

export function readProgress(period, practice = false) {
  const progress = emptyProgress()
  try {
    const saved = JSON.parse(localStorage.getItem(demoKey(storageKey(period, practice))))
    if (!saved) return progress
    for (const [id, month] of Object.entries(saved.schedule ?? {})) {
      if (Object.hasOwn(activities, id) && Number.isInteger(month) && month > 0 && month <= period) {
        progress.schedule[id] = month
      }
    }
    for (const { id } of scheduleFor(period, progress)) {
      if (isRecord(saved.records?.[id])) progress.records[id] = saved.records[id]
    }
    progress.demo = saved.demo === true
    const team = saved.team
    if (team && typeof team.role === 'string' && typeof team.mode === 'string'
      && [team.times, team.goals].every(list => Array.isArray(list) && list.every(item => typeof item === 'string'))) {
      progress.team = team
    }
    if (saved.checks && typeof saved.checks === 'object') progress.checks = saved.checks
  } catch {
    // 저장소에 접근할 수 없어도 이번 시연은 계속할 수 있다.
  }
  return progress
}
