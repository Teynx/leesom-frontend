import { EmptyState } from '../shared/feedback'
import { useState } from 'react'
import { ArrowRight, ChevronDown, Circle, CircleCheck, CircleDot, CalendarClock, Plus } from 'lucide-react'
import Section from '../report/Section'
import { forecast, roadmap, won } from '../simulation/forecast'
import { activities as originalActivities } from './activities'
import { joinTeam, saveRecord, scheduleTask } from './progress'
import { ActivityDetail, Recommendations, ActivityHistory, Costs } from './ActivityViews'
import { GrowthResult } from './Dialogs'
import { readDemo, saveDemo } from '../lib/demo'
import Condition from './Condition'
import { moodHistory } from './management'
import TeamMatching from './TeamMatching'
import ActivityRecord from './ActivityRecord'
import './track.css'

const tabs = ['성장 로드맵', '추천 활동', '나의 활동 이력', '비용 관리']

function Overview({ plan, status, progress, update }) {
  const goal = status.goal ?? forecast(plan.period)
  const remaining = plan.budget - status.cost
  const thisMonth = status.tasks.filter(task => task.month === status.month)
  const todos = !status.items && status.month <= 2 && plan.period >= 2
    ? [['basics', '데이터 분석 강의'], ['mock', 'TOEIC 모의고사'], ['team', '공모전 팀 구성']]
    : thisMonth.map(({ id, activity }) => [id, activity.name])
  return <>
    <Section title="성장 트랙 진행률" extra={<small>{plan.period}개월 과정 · 주 {plan.hours}시간</small>}>
      <div className="reading">
        <strong>{status.percent}<small>%</small></strong>
        <span>{status.percent === 100 ? '과정 완료' : `${status.month}개월 차 진행 중`} · 필수 활동 {status.done}/{status.total}개 완료</span>
      </div>
      <div className="skill-bar track-meter"><span style={{ width: status.percent + '%' }} /></div>
      <h3>이번 주 할 일</h3>
      <div className="track-todos">
        {todos.map(([id, label]) => {
          const done = Boolean(thisMonth.find(t=>t.id===id)?.record || progress.records[id] || (id === 'team' && progress.team))
          return <label key={id}>
            <input type="checkbox" checked={done || Boolean(progress.checks[id])} disabled={done}
              onChange={e => update({ ...progress, checks: { ...progress.checks, [id]: e.target.checked } })} />
            {label}
          </label>
        })}
      </div>
    </Section>
    <Section title="성장 목표" className="summary"
      extra={<small className={remaining < 0 ? 'track-alert' : ''}>{remaining < 0 ? '예산 초과' : '남은 예산'} {won(Math.abs(remaining))}</small>}>
      <table>
        <thead><tr><th scope="col">항목</th><th scope="col">현재</th><th scope="col">{plan.period}개월 후</th></tr></thead>
        <tbody>
          <tr><th scope="row">취업 경쟁력</th><td>{status.score}점</td><td>{goal.score}점</td></tr>
          <tr><th scope="row">추천 기업</th><td>{status.companies}곳</td><td>{goal.companies}곳</td></tr>
          <tr><th scope="row">추천 공고</th><td>{status.jobs}건</td><td>{goal.jobs}건</td></tr>
          <tr><th scope="row">준비 비용</th><td>{won(status.cost)}</td><td>{won(goal.cost)}</td></tr>
        </tbody>
      </table>
      {status.score !== status.combined.score && <small>선택 활동 포함 · {status.combined.score}점 · 추천 기업 {status.combined.companies}곳</small>}
    </Section>
  </>
}

function Roadmap({ recorded, plan, status, progress, open, focusMonth }) {
  const activities = status.items ?? originalActivities
  const contest = activities.contest
  const matched = progress.team
  const finished = progress.records.contest
  const next = (status.recommendations ?? ['analyticsCert', 'lecture', 'outreach', 'speaking', 'intern']).filter(id => id !== 'contest').find(id => !progress.records[id])
  return <>
    <Section title="월별 성장 로드맵" className="track-roadmap">
      {roadmap.slice(0, plan.period).map(({ title }, i) => {
        const month = i + 1
        const items = status.tasks.filter(task => task.month === month)
        const required = items.filter(task => task.required)
        const done = items.length > 0 && (required.length ? required : items).every(task => task.record)
        const current = !done && items.length > 0 && month === status.month
        const Icon = done ? CircleCheck : current ? CircleDot : Circle
        return <details key={month} open={month === focusMonth || current}>
          <summary>
            <Icon size={16} className={done || current ? 'track-green' : ''} />
            <span>{month}개월 차</span>{title}
            <small className={done || current ? 'track-green' : ''}>{!items.length ? '일정 변경' : done ? '완료' : current ? '진행 중' : '예정'}</small>
            <ChevronDown size={16} />
          </summary>
          {!items.length && <small>이번 달 활동을 다른 달로 옮겼어요.</small>}
          {items.map(({ id, activity, required, original, record, legacy }) =>
            <div className="track-task" key={id}>
              <button onClick={() => open('detail', id)}>
                {record && <CircleCheck size={15} className="track-green" aria-label="완료" />}
                {activity.name}{!required && ' (선택)'}
              </button>
              <button className="text-action" onClick={() => open('record', id)}>{record ? '기록 보기' : '활동 완료'}</button>
              {original && original !== month && <small><CalendarClock size={14} />{original}개월 차에서 일정 변경</small>}
              {!record && activity.deadline && <small className="track-alert">마감 D-{activity.deadline}</small>}
              {activity.people > 1 && !legacy && (!record || progress.teams?.[id] || (id==='contest' && matched)) &&
                <button className="text-action" onClick={() => open('team',id)}>{(id==='contest' ? matched : progress.teams?.[id]) ? '팀 구성 완료 · '+activity.people+'명' : 'AI 팀원 매칭'}</button>}
            </div>)}
        </details>
      })}
    </Section>
    <Section title="AI 추천 활동" className="evaluation">
      <h3>{contest.name}</h3>
      <p>{finished ? '활동 완료' : matched ? '팀 구성 완료' : <span className="track-alert">마감 D-{contest.deadline}</span>}
        {' · '}{contest.weeks}주 · {contest.people}명 · {won(contest.cost)}</p>
      <div className="track-links">
        <button className="text-action" onClick={() => open('detail', 'contest')}>상세 보기</button>
        {(!finished || matched) && <button className="text-action" onClick={() => open('team')}>{matched ? '팀원 보기' : 'AI 팀원 매칭'}<ArrowRight size={16} /></button>}
        <button className="text-action" onClick={() => open('record', 'contest')}>{finished ? '기록 보기' : '활동 완료'}</button>
      </div>
      <div className="track-next">
        <h3>이번 달 컨디션</h3>
        <button className="text-action" onClick={() => open('condition')}>{recorded ? '컨디션 기록 보기' : '컨디션 기록하기'}<ArrowRight size={16} /></button>
      </div>
      {next && <div className="track-next">
        <h3>{activities[next].name}</h3>
        <p>{activities[next].reason}</p>
        <button className="text-action" onClick={() => open('detail', next)}>추천 이유 보기<ArrowRight size={16} /></button>
      </div>}
    </Section>
  </>
}

export default function Track({ practice, query, person, caption, navigate, plan, edit, progress, update, status, notify, setDemo, legacy, saveLegacy }) {
  const moodKey = (practice ? 'practiceCondition.' : 'condition.') + plan?.period
  const [local, setHistory] = useState(() => practice ? readDemo(moodKey, {}, moodHistory) : {})
  const history = practice ? local : progress.moods ?? {}
  const items = status?.items ?? originalActivities
  const [tab, setTab] = useState(tabs[{costs:3, history:2}[query.get('tab')] ?? 0])
  const [dialog, setDialog] = useState(() => {
    if (!plan) return null
    if (query.has('condition')) return {view:'condition'}
    if (query.has('team') && progress.team) return {view:'team'}
    if (query.get('task') === 'toeic' && plan.period >= 2) return {view:'detail',id:'toeic'}
    return null
  })
  const [focusMonth, setFocusMonth] = useState(null)
  const open = (view, id) => setDialog({ view, id })
  const close = () => setDialog(null)
  const id = dialog?.id ?? (dialog?.view === 'team' ? 'contest' : undefined)
  const team = id === 'contest' ? progress.team : progress.teams?.[id]
  const task = status?.tasks.find(item => item.id === id)
  const month = task?.month ?? status?.month

  function showMonth(value) {
    setFocusMonth(value)
    setTab(tabs[0])
    close()
  }

  async function schedule(value) {
    const saved = await update(scheduleTask(progress, id, value))
    if (!saved) { close(); return }
    showMonth(value)
    if (saved) notify(`${value}개월 차${task ? '로 일정을 변경했어요.' : '에 활동을 추가했어요.'}`)
  }

  async function complete(record) {
    if (task?.legacy) {
      close()
      return saveLegacy(task.legacy, record, close)
    }
    record = { ...record, name:items[id].name, type:items[id].type }
    const next = task ? progress : scheduleTask(progress, id, month)
    const saved = await update(saveRecord(next, id, record))
    if (!saved) { close(); return }
    if (task?.record) {
      close()
      if (saved) notify('활동 기록을 수정했어요.')
    } else {
      setDialog({ view: 'result', id, before: { ...status.combined, names:status.names } })
    }
  }

  return <main className="report track-page">
    <div className="page-title">
      <div><h1>나의 성장 트랙</h1><p>{caption}</p></div>
      {plan && <div className="actions">
        <button className="track-secondary" onClick={edit}>준비 조건 변경<ArrowRight size={16} /></button>
        <button onClick={() => { setTab(tabs[1]); document.getElementById('track-tabs').scrollIntoView() }}>활동 추가<Plus size={16} /></button>
      </div>}
    </div>
    <div className="report-grid">
      {!plan ? <Section title="등록한 활동" className="wide evaluation">
        <EmptyState action="성장 시뮬레이션" onAction={edit}>아직 성장 트랙이 없어요.</EmptyState>
      </Section> : <>
        <Overview plan={plan} status={status} progress={progress} update={update} />
        <div className="wide switch" id="track-tabs">
          {tabs.map(name => <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>)}
        </div>
        {tab === tabs[0] && <Roadmap recorded={history[status.month]} plan={plan} status={status} progress={progress} open={open} focusMonth={focusMonth} />}
        {tab === tabs[1] && <Recommendations teams={progress.teams} status={status} open={open} team={progress.team} />}
        {tab === tabs[2] && <ActivityHistory status={status} open={open} />}
        {tab === tabs[3] && <Costs plan={plan} status={status} />}
      </>}
    </div>
    {status?.warning && <p className="track-alert">기존 주차별 일정과 준비 조건을 확인하면 추가 공모전을 추천받을 수 있어요.</p>}
    {legacy}
    <button className="text-action track-mobile-demo" onClick={() => setDemo(true)}>6개월 후로 이동<ArrowRight size={16} /></button>
    {dialog?.view === 'condition' && <Condition status={status} plan={plan} history={history} close={close} save={next => {
      if (!practice) return update({ ...progress, moods: next })
      setHistory(next)
      return saveDemo(moodKey, next, notify)
    }} />}
    {dialog?.view === 'detail' && <ActivityDetail item={items[id]} id={id} task={task} period={plan.period} month={month}
      team={team} schedule={schedule} open={open} close={close} />}
    {dialog?.view === 'team' && <TeamMatching activity={items[id]} user={person.name} team={team} close={close}
      join={options => {
        const accepted = { ...options, consent:true }
        if (id==='contest') return update(joinTeam(plan.period,progress,accepted))
        return update({ ...scheduleTask(progress,id,month),teams:{...progress.teams,[id]:accepted} })
      }}
      back={() => showMonth(status.tasks.find(item => item.id === id)?.month ?? 1)} />}
    {dialog?.view === 'record' && <ActivityRecord activity={items[id]} legacy={!!task?.legacy} id={id} month={month} team={team} record={task?.record} save={complete} close={close} />}
    {dialog?.view === 'result' && <GrowthResult explore={() => navigate('/companies', { activity: id })} id={id} before={dialog.before} after={status} close={close} />}
  </main>
}
