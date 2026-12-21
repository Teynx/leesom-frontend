import { activities, recommendations } from '../track/activities.js'
import { emptyProgress, scheduleFor } from '../track/progress.js'
import { forecast, roadmap } from '../simulation/forecast.js'
import { expenses } from '../track/management.js'
import { careerFor, roleSkills } from '../profile/directory.js'
import { skillNames } from '../report/data.js'

const cap = n => Math.min(100, Math.max(0, Math.round(n)))
export const conditions = ({ period, hours, budget }) => ({ period, hours, budget })
export const progressAt = (growth, period) => growth?.periods?.[period] ?? { ...emptyProgress(), moods:{} }
const unique = items => [...new Set(items.filter(Boolean))]

export function companiesFor(rows, profile, family) {
  return rows.map(c => {
    const weight = j => (j.role === profile?.job && j.role ? 2000 : j.family === family && !j.role ? 1000 : 0) + (j.fit?.score ?? -1)
    const jobs = c.jobs.toSorted((a,b) => weight(b) - weight(a))
    const best = jobs[0]
    const focus = unique([...Object.values(best.requirements).flat(), best.family, '협업', '문서 작성'])
    const fit = best.fit?.score ?? 0
    return { ...c, jobs, group:0, index:-1, focus, job:best.title, fit, start:fit,
      pending:best.fit?.score == null, target:weight(best) >= 999, end:cap(fit + (100-fit)*.45),
      strategy:best.title + '에 필요한 ' + focus.slice(0,3).join(', ') + ' 경험을 결과물과 함께 소개하세요.' }
  }).sort((a,b) => Number(b.target)-Number(a.target) || b.fit-a.fit)
}

function activityCatalog(profile, catalog, simulation, selected) {
  const group = careerFor(profile.job)
  const skills = roleSkills(profile.job)
  const output = group?.output ?? '결과물'
  const names = {
    basics:skills[0] + ' 기초 실습', contest:profile.job + ' 아이디어 공모전',
    marketingCert:profile.job + ' 기초 자격 준비', analyticsCert:skills[1] + ' 역량 인증',
    intern:profile.job + ' 단기 인턴', conversion:output + ' 프로젝트', portfolio:'공모전 출품 및 포트폴리오 정리',
    outreach:profile.job + ' 서포터즈', lecture:skills[0] + ' 실무 강의', segment:skills[2] + ' 실습',
    dataCert:skills[3] + ' 역량 인증', strategy:profile.job + ' 실무 공모전', campaign:output + ' 설계',
    extraIntern:profile.job + ' 추가 인턴',
  }
  const items = { ...activities }
  if (!/마케팅|브랜드|광고/.test(profile.job)) {
    for (const [i,[id,name]] of Object.entries(names).entries()) {
      const tags = unique([skills[i % skills.length], group?.duty, output, id === 'contest' && '협업'])
      items[id] = { ...items[id], name, skills:tags, role:profile.job, tools:'', summary:null, related:null,
        example:name + ' 활동에서 ' + tags.join(', ') + ' 업무를 맡았습니다.',
        reason:profile.job + ' 공고에 필요한 ' + tags.join(', ') + ' 경험을 쌓아 보세요.', host:'직무역량센터' }
    }
  }
  for (const c of catalog.contests) {
    const relevant = simulation.demand.filter(d => c.tags.includes(d.tag))
    const related = selected.filter(f => f.focus.some(tag => c.tags.includes(tag))).map(f => f.name)
    items['market_' + c.id] = { ...c, type:c.id.startsWith('practice_') ? '프로젝트' : '공모전',
      people:c.team, skills:c.tags, host:'직무 실습 프로그램', score:Math.min(6, c.tags.length + 1),
      rating:cap(60 + relevant.length * 8), relatedNames:related,
      reason:(related.length ? related.join(', ') : profile.job) + '에서 요구하는 ' +
        (relevant.map(d => d.tag).join(', ') || c.tags.join(', ')) + ' 경험을 보완해요.',
      example:c.tags.join(', ') + ' 업무를 수행하고 결과를 정리했습니다.' }
  }
  return items
}

function taskList(plan, progress, items, existing) {
  if (!plan) return []
  const tasks = scheduleFor(plan.period, progress).map(t => ({ ...t, activity:items[t.id] }))
  for (const [id,month] of Object.entries(progress.schedule)) {
    if (!tasks.some(t => t.id === id) && items[id]) tasks.push({ id, month, required:false, activity:items[id], record:progress.records[id] })
  }
  for (const a of existing) {
    const id = 'market_' + a.id
    const r = a.record
    if (!items[id] || tasks.some(t => t.id === id)) continue
    tasks.push({ id, legacy:a, month:Math.min(plan.period,Math.ceil(a.week * 12 / 52)), required:false, activity:items[id],
      record:r && { ...r, skills:r.tags.join(', '), content:r.summary, tools:r.tools ?? '', solution:r.solution ?? '', evidence:false, contribution:r.contribution ?? 100 } })
  }
  return tasks.sort((a,b) => a.month-b.month)
}

// The readiness scale and the vacancy-specific fit percentage are separate measures.
export function journey(me, market, catalog, growth = me.growth) {
  const p = me.profile
  const detail = market.growth
  const list = companiesFor(market.rows, p, detail?.family)
  const selected = me.favorites.map(id => list.find(c => c.id === id)).filter(Boolean)
  if (!p) return { list, selected }
  const plan = growth?.track ?? (me.activities.length ? conditions(p) : null)
  const progress = progressAt(growth, plan?.period)
  const items = activityCatalog(p, catalog, detail.simulation, selected)
  for (const [id,record] of Object.entries(progress.records)) {
    if (items[id] && record.name) items[id] = { ...items[id], name:record.name, type:record.type }
  }
  const tasks = taskList(plan, progress, items, me.activities)
  const required = tasks.filter(t => t.required)
  const done = required.filter(t => t.record).length
  const baseline = detail.baseline
  const score = (me.quick?.job === p.job && me.quickReport?.score != null && !p.experiences.length)
    ? me.quickReport.score : baseline.score ?? 0
  const startSkills = skillNames.map(name => {
    const value = baseline.competencies.find(c => c.name === name)
    return value ? cap(100*(value.matched + value.partial/2)/value.required) : 0
  })
  const rank = n => Math.max(1,100-n)
  const initial = { score, skills:startSkills, completed:[], rank:rank(score), companies:baseline.companies, jobs:baseline.jobs,
    fit:selected.map(c => detail.timeline.history[0].fits[c.jobs[0].id] ?? 0),
    costs:[0,0,0,0], activities:[], mood:null }
  const targets = list.filter(c => c.target)
  const first = new Set(baseline.representatives.map(r => r.company))
  const newcomers = targets.filter(c => !first.has(c.id) && !c.pending)
  for (const company of newcomers) company.isNew = true
  const completed = tasks.filter(t => t.record)
  const history = [initial]
  const categories = [[], ['어학'], ['자격증','인강'], ['인턴','프로젝트','공모전'], ['대외활동','공모전'], ['공모전','인턴']]
  for (let month=1; month <= (plan?.period ?? 1); month++) {
    const through = completed.filter(t => t.month <= month)
    const monthly = through.filter(t => t.month === month)
    const gain = through.reduce((sum,t) => sum + t.activity.score, 0)
    const n = cap(score + gain)
    const skills = startSkills.map((v,i) => cap(v + through.reduce((sum,t) =>
      sum + (categories[i].includes(t.activity.type) ? t.activity.score * (i === 3 ? 2.5 : 1.6) : 0),0)))
    const point = detail.timeline.history[month]
    history.push({ score:n, rank:rank(n), skills, completed:through,
      companies:point.companies, jobs:point.jobs,
      fit:selected.map(c => point.fits[c.jobs[0].id] ?? 0),
      title:monthly.map(t => t.activity.name).join(' · ') || '완료 기록 없음',
      activities:monthly.map(t => [t.activity.name,t.record.achievement || t.record.summary]),
      costs:expenses({tasks:through},plan?.budget ?? p.budget).categories.map(c => c.spent),
      mood:progress.moods?.[month] ?? null })
  }
  const current = history.at(-1)
  const projections = Array.from({length:13}, (_,period) => {
    const frame = forecast(period)
    const planned = roadmap.slice(0,period).flatMap(r => r.tasks).filter(id => !progress.records[id])
    const gain = planned.reduce((s,id) => s + items[id].score,0)
    const predicted = cap(current.score + gain)
    const point = detail.timeline.forecasts[period]
    return { ...frame, score:predicted, rank:rank(predicted), companies:point.companies, jobs:point.jobs,
      fit:selected.map(c => point.fits[c.jobs[0].id] ?? 0), cost:planned.reduce((s,id) => s+items[id].cost,0) }
  })
  const suggested = unique([...Object.keys(progress.schedule).filter(id=>id.startsWith('market_')),
    ...detail.simulation.schedule.map(c => 'market_' + c.id)])
  selected.forEach((c,i)=>{ c.end = projections[6].fit[i] })
  const names = newcomers.map(c => [c.name,c.job])
  const status = plan && { ...current, warning:detail.simulation.warning, tasks, done, total:required.length, items, recommendations:[...suggested,...recommendations],
    month:required.find(t => !t.record)?.month ?? plan.period, percent:Math.round(100*done/required.length),
    cost:current.costs.reduce((s,c)=>s+c,0), combined:current, goal:{ ...projections[plan.period], cost:expenses({tasks},plan.budget).total },
    names }
  return { list, selected, items, suggested, plan, progress, status, initial, current, history, projections, detail }
}
