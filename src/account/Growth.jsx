import { useState } from 'react'
import Section from '../report/Section'

function Activity({ activity, contest, update, busy }) {
  const [week, setWeek] = useState(activity.week)
  const [edit, setEdit] = useState(false)
  const { id, record } = activity
  function finish(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    update('activity', { id, week: Number(week), record: { ...Object.fromEntries(form), tags: form.getAll('tags') } })
  }
  return <div className="account-row">
    <b>{contest.name} · {activity.week}주 차 · {record ? '완료' : '예정'}</b>
    <small>{contest.weeks}주 · 주 {contest.hours}시간 · {contest.cost.toLocaleString()}원 · {activity.team.join(', ') || '개인'}</small>
    {record ? <p>{record.role} · {record.achievement}</p> : <>
      <div className="company-filter">
        <label>시작 주 <input type="number" min={1} max={52} value={week} onChange={e => setWeek(e.target.value)} /></label>
        <button className="text-action" disabled={busy || !week} onClick={() => update('activity', { id, week:Number(week) })}>일정 변경</button>
        <button className="text-action" disabled={busy} onClick={() => update('activity', { id, cancel:true })}>계획 취소</button>
        <button className="text-action" aria-expanded={edit} onClick={() => setEdit(!edit)}>활동 완료</button>
      </div>
      {edit && <form className="profile-fields" onSubmit={finish}>
        <div className="profile-pair"><label>시작 월<input required name="start" type="month" /></label>
          <label>종료 월<input required name="end" type="month" /></label></div>
        <label>담당 역할<input required name="role" maxLength={150} /></label>
        <label>활동 내용<textarea required name="summary" maxLength={3000} /></label>
        <label>주요 성과<textarea required name="achievement" maxLength={3000} /></label>
        직접 수행한 항목
        <div className="company-filter">{contest.tags.map(tag => <label key={tag} className="account-check">
          <input name="tags" type="checkbox" value={tag} />{tag}</label>)}</div>
        <small>완료한 활동은 수정하거나 취소할 수 없어요.</small>
        <div className="actions"><button disabled={busy}>저장하고 활동 완료</button></div>
      </form>}
    </>}
  </div>
}

export default function Growth({ api, data, simulate, me, navigate, run, update, busy }) {
  const { period, hours, budget } = me.profile
  const [plan, setPlan] = useState({ period, hours, budget, team:4 })
  const [result, setResult] = useState(null)
  const contest = id => data.contests.find(c => c.id === id)
  const points = value => value == null ? '평가 보류' : value + '점'
  if (!simulate) return <div className="report-grid">
    <Section className="wide" title={'등록한 활동 ' + me.activities.length + '개'}
      extra={<button className="text-action" onClick={() => navigate('/simulation')}>추천 활동 보기</button>}>
      {!me.activities.length && <p>성장 시뮬레이션에서 추천 활동을 추가해 주세요.</p>}
      {me.activities.toSorted((a,b) => a.week - b.week).map(a =>
        <Activity key={a.id} activity={a} contest={contest(a.id)} update={update} busy={busy} />)}
      <button className="text-action" onClick={() => navigate('/report')}>성장 리포트 보기</button>
    </Section>
  </div>
  return <div className="report-grid">
    <Section title="준비 조건">
      <form className="profile-fields" onSubmit={event => {
        event.preventDefault()
        run(async () => setResult(await api.call('simulate', plan)))
      }}>
        {[
          ['period','준비 기간 (개월)',1,12], ['hours','주간 시간',1,40],
          ['budget','예산 (원)',0,2000000], ['team','본인 포함 최대 인원',1,4],
        ].map(([key,label,min,max]) => <label key={key}>{label}
          <input required type="number" min={min} max={max} value={plan[key]} disabled={busy} onChange={e => {
            setPlan({ ...plan, [key]:e.target.value === '' ? '' : Number(e.target.value) })
            setResult(null)
          }} /></label>)}
        <div className="actions"><button disabled={busy}>시뮬레이션 시작</button></div>
      </form>
      <p className="fit-note">조건 변경은 예상 결과에만 반영돼요. 활동 등록에는 프로필의 기간과 시간, 예산을 적용해요.</p>
      <button className="text-action" onClick={() => navigate('/profile')}>프로필에서 조건 변경하기</button>
    </Section>
    <Section title="예상 결과">
      {result ? <>
        <div className="reading"><strong>{points(result.current)} → {points(result.expected)}</strong></div>
        <p>기존 활동 포함 {result.cost.toLocaleString()}원 · 가장 바쁜 주 {Math.max(...result.calendar)}시간</p>
        {result.schedule.map(item => {
          const c = contest(item.id)
          return <div key={item.id} className="account-row">
            <b>{item.week}주 차 · {c.name}</b>
            <small>{c.weeks}주 · 주 {c.hours}시간 · {c.cost.toLocaleString()}원 · {c.team}명</small>
            <span>{c.tags.join(' · ')}</span>
            <button className="text-action" disabled={busy} onClick={() => update('activity', item)}>트랙에 추가</button>
          </div>
        })}
        {!result.schedule.length && <p className="fit-note">추가 추천이 없어요. 관심 기업의 공고와 희망 직무, 준비 조건을 확인해 주세요.</p>}
        <p className="fit-note">기업별 요구 항목　{result.demand.map(d => d.tag + ' ' + d.count + '/' + d.companies).join(' · ')}</p>
      </> : <p>준비 조건을 선택하고 시뮬레이션을 시작해 주세요.</p>}
    </Section>
  </div>
}
