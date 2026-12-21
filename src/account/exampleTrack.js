import { months } from '../report/data.js'
import { exampleRecord, scheduleFor } from '../track/progress.js'
import { generate, keys, material, paragraph } from '../documents/generate.js'
import { progressAt } from './journey.js'

export const templates = ['resume_v1', 'cover_v1', 'portfolio_v1']

// Keep the same activity IDs as the editable roadmap. Never invent attachments or team consent.
const outcomes = {
  toeicCourse: ['자주 놓치는 표현을 모아 매일 10분씩 받아썼습니다.', '듣기 모의고사 오답을 18개에서 9개로 줄였습니다.', '오답 노트'],
  basics: ['실습 예제마다 다른 입력값을 같은 양식으로 정리해 결과를 비교했습니다.', '다른 사람이 따라 할 수 있는 실습 안내서 1편을 작성했습니다.', 'Excel'],
  toeic: ['응시 준비와 팀 회의가 겹쳐 시험 전까지는 회의 안건을 문서로 먼저 공유했습니다.', '어학 시험에 응시하고 팀원 4명의 역할과 일정을 확정했습니다.', 'Google Calendar'],
  contest: ['팀원마다 제안한 방향이 달라 사용자 12명의 의견을 모았습니다. 자주 나온 불편과 해결에 걸리는 시간을 기준으로 우선순위를 정했습니다.', '세 가지 제안 중 한 가지를 골라 팀원 4명과 발표 자료 12장을 완성했습니다.', 'Google Forms, PPT'],
  marketingCert: ['기출문제를 풀면서 틀린 개념마다 실제 적용 사례를 하나씩 적었습니다.', '연습 문제 50개 중 45개를 맞혔습니다.', 'Notion'],
  analyticsCert: ['같은 유형에서 거듭 틀린 문제를 찾아 풀이 순서를 단계별로 점검했습니다.', '모의시험 점수를 68점에서 86점으로 올렸습니다.', 'Excel'],
  intern: ['매주 자료 취합이 늦어지는 이유를 담당자에게 물었습니다. 보고 양식에 빠지기 쉬운 항목과 마감 시간을 표시했습니다.', '주간 보고 자료 정리 시간을 90분에서 50분으로 단축했습니다.', 'Excel, Slack'],
  conversion: ['두 차례 실험 결과가 달라 원본 자료를 대조했습니다. 중복 항목을 제거하고 같은 조건으로 다시 비교했습니다.', '검토 대상 120건 중 중복 8건을 찾아 결과를 수정하고 재검증 절차를 문서로 남겼습니다.', 'Excel, Google Docs'],
  portfolio: ['동료 두 명에게 초안을 보여 준 뒤 팀 성과와 직접 맡은 일을 구분해 적었습니다.', '대표 프로젝트 2건을 담은 포트폴리오를 완성했습니다.', 'PPT, PDF'],
}

const exampleMonths = 6
export const usesExamples = (me, period) => me.isTestAccount && period >= exampleMonths

export function trackRequest(me, model, draft) {
  const { period } = draft
  const request = { track:draft, draft }
  if (!usesExamples(me, period)) return request
  const saved = progressAt(me.growth, period)
  const records = { ...saved.records }
  const moods = { ...saved.moods }
  for (let i=1; i<=exampleMonths; i++) moods[i] ??= [...months[i].mood]
  for (const { id, month, required } of scheduleFor(exampleMonths, saved)) {
    if (!required || month > exampleMonths || records[id]) continue
    const activity = model.items[id]
    const base = exampleRecord(id, month, saved.team, activity)
    const [solution, achievement, tools] = outcomes[id]
    records[id] = { ...base, name:activity.name, type:activity.type, content:base.summary,
      solution, achievement, tools:base.tools || tools, summary:base.summary + ' ' + achievement }
  }
  const companies = model.selected.length ? model.selected : model.list.slice(0,4)
  const job = model.list.flatMap(c=>c.jobs).find(j=>j.id===me.growth?.exampleJobId)
    ?? (companies.find(c=>c.target) ?? model.list[0]).jobs[0]
  return { ...request, period, progress:{ ...saved, records, moods },
    example:{ jobId:job.id, companies:companies.slice(0,4).map(c=>c.id) } }
}

export async function fillExampleDocuments(api, me, model) {
  const jobId = me.growth?.exampleJobId
  if (!jobId || !usesExamples(me, model.plan?.period)) return
  const company = model.list.find(c=>c.jobs.some(j=>j.id===jobId))
  const job = company.jobs.find(j=>j.id===jobId)
  const documents = await api.call('documents')
  const data = material(me.profile, model.status, company)
  const draft = generate(data, company, job)
  const evidence = ['intern','basics','analyticsCert','contest','conversion','portfolio']
  draft.cover.forEach((row, i) => {
    const selected = data.experiences.findIndex(e=>e.id===evidence[i])
    if (selected < 0) return
    const experience = data.experiences[selected]
    row.selected = selected
    row.text = paragraph(company,job,i,{ ...experience,
      summary:[experience.content, i === 4 ? '' : experience.solution, experience.achievement].filter(Boolean).join(' ') })
  })
  // Retry only missing templates. A user-edited or intentionally empty section must survive.
  const writes = await Promise.allSettled(templates.map(async (template,i)=>{
    if (documents.some(d=>d.job_id===jobId && d.template===template)) return
    const sections = draft[keys[i]]
    await api.call('documents',{ jobId, template, sections, version:0 })
  }))
  const failure = writes.find(r=>r.status==='rejected')
  if (failure) throw failure.reason
}
