import { EmptyState, ErrorState, LoadingButton, Spinner } from '../shared/feedback'
import { useAction } from '../shared/feedback/useAction'
import { useState } from 'react'
import Section from '../report/Section'

function Activity({ activity, contest, update, busy, action }) {
  const [week, setWeek] = useState(activity.week)
  const [edit, setEdit] = useState(false)
  const { id, record } = activity
  const invalidWeek = !Number.isInteger(Number(week)) || +week < 1 || +week > 52
  const change = 'week:' + id
  const cancel = 'cancel:' + id
  const complete = 'complete:' + id
  function finish(event) {
    event.preventDefault()
    if (invalidWeek || busy) return
    const form = new FormData(event.currentTarget)
    update('activity', { id, week: Number(week), record: { ...Object.fromEntries(form), tags: form.getAll('tags') } }, complete)
  }
  return <div className="account-row">
    <b>{contest.name} · {activity.week}주 차 · {record ? '완료' : '예정'}</b>
    <small>{contest.weeks}주 · 주 {contest.hours}시간 · {contest.cost.toLocaleString()}원 · {activity.team.join(', ') || '개인'}</small>
    {record ? <p>{record.role} · {record.achievement}</p> : <>
      <div className="company-filter">
        <label>시작 주 <input disabled={busy} aria-invalid={invalidWeek || undefined} type="number" min={1} max={52} value={week} onChange={e => setWeek(e.target.value)} /></label>
        <LoadingButton loading={action.pending === change} className="text-action" disabled={busy || invalidWeek} onClick={() => update('activity', { id, week:Number(week) }, change)}>일정 변경</LoadingButton>
        <LoadingButton className="text-action" loading={action.pending === cancel} disabled={busy} onClick={() => update('activity', { id, cancel:true }, cancel)}>계획 취소</LoadingButton>
        <button className="text-action" disabled={busy} aria-expanded={edit} onClick={() => setEdit(!edit)}>활동 완료</button>
      </div>
      {invalidWeek && <span className="fb-field-error" role="alert">시작 주는 1~52 사이의 정수로 입력해 주세요.</span>}
      <ErrorState inline error={action.errorFor(change) || action.errorFor(cancel)} />
      {edit && <form className="profile-fields" inert={action.pending === complete || undefined} onSubmit={finish}>
        <div className="profile-pair"><label>시작 월<input required name="start" type="month" /></label>
          <label>종료 월<input required name="end" type="month" /></label></div>
        <label>담당 역할<input required name="role" maxLength={150} /></label>
        <label>활동 내용<textarea required name="summary" maxLength={3000} /></label>
        <label>주요 성과<textarea required name="achievement" maxLength={3000} /></label>
        직접 수행한 항목
        <div className="company-filter">{contest.tags.map(tag => <label key={tag} className="account-check">
          <input name="tags" type="checkbox" value={tag} />{tag}</label>)}</div>
        <small>완료한 활동은 수정하거나 취소할 수 없어요.</small>
        <div className="actions"><LoadingButton disabled={busy || invalidWeek} loading={action.pending === complete}>저장하고 활동 완료</LoadingButton></div>
        <ErrorState inline error={action.errorFor(complete)} />
      </form>}
    </>}
  </div>
}

export default function Growth({ api, data, simulate, me, navigate, action, update, busy }) {
  const { period, hours, budget } = me.profile
  const [plan, setPlan] = useState({ period, hours, budget, team:4 })
  const [result, setResult] = useState(null)
  const simulation = useAction()
  const calculate = () => simulation.run('simulate', async () => setResult(await api.call('simulate', plan)))
  const contest = id => data.contests.find(c => c.id === id)
  const points = value => value == null ? '평가 보류' : value + '점'
  if (!simulate) return <div className="report-grid">
    <Section className="wide" title={'등록한 활동 ' + me.activities.length + '개'}
      extra={me.activities.length > 0 && <button className="text-action" onClick={() => navigate('/simulation')}>추천 활동 보기</button>}>
      {!me.activities.length && <EmptyState action="추천 활동 보기" onAction={() => navigate('/simulation')}>등록한 활동이 없어요.</EmptyState>}
      {me.activities.toSorted((a,b) => a.week - b.week).map(a =>
        <Activity key={a.id} activity={a} contest={contest(a.id)} update={update} busy={busy} action={action} />)}
      <button className="text-action" onClick={() => navigate('/report')}>성장 리포트 보기</button>
    </Section>
  </div>
  return <div className="report-grid">
    <Section title="준비 조건">
      <form className="profile-fields" onSubmit={event => {
        event.preventDefault()
        calculate()
      }}>
        {[
          ['period','준비 기간 (개월)',1,12], ['hours','주간 시간',1,40],
          ['budget','예산 (원)',0,2000000], ['team','본인 포함 최대 인원',1,4],
        ].map(([key,label,min,max]) => <label key={key}>{label}
          <input required type="number" min={min} max={max} value={plan[key]} disabled={busy || simulation.busy} onChange={e => {
            setPlan({ ...plan, [key]:e.target.value === '' ? '' : Number(e.target.value) })
            simulation.clear()
            setResult(null)
          }} /></label>)}
        <div className="actions"><button disabled={busy || simulation.busy}>시뮬레이션 시작</button></div>
      </form>
      <p className="fit-note">조건 변경은 예상 결과에만 반영돼요. 활동 등록에는 프로필의 기간과 시간, 예산을 적용해요.</p>
      <button className="text-action" onClick={() => navigate('/profile')}>프로필에서 조건 변경하기</button>
    </Section>
    <Section title="예상 결과">
      {simulation.busy && <Spinner label="예상 결과 계산 중" />}
      <ErrorState error={simulation.errorFor('simulate')} retry={calculate} inline={!!result} />
      {result ? <>
        <div className="reading"><strong>{points(result.current)} → {points(result.expected)}</strong></div>
        <p>기존 활동 포함 {result.cost.toLocaleString()}원 · 가장 바쁜 주 {Math.max(...result.calendar)}시간</p>
        {result.schedule.map(item => {
          const c = contest(item.id)
          return <div key={item.id} className="account-row">
            <b>{item.week}주 차 · {c.name}</b>
            <small>{c.weeks}주 · 주 {c.hours}시간 · {c.cost.toLocaleString()}원 · {c.team}명</small>
            <span>{c.tags.join(' · ')}</span>
            <LoadingButton className="text-action" disabled={busy || simulation.busy} loading={action.pending === 'add:' + item.id}
              onClick={() => update('activity', item, 'add:' + item.id)}>트랙에 추가</LoadingButton>
            <ErrorState inline error={action.errorFor('add:' + item.id)} />
          </div>
        })}
        {!result.schedule.length && <EmptyState>추가 추천이 없어요. 관심 기업의 공고와 희망 직무, 준비 조건을 확인해 주세요.</EmptyState>}
        <p className="fit-note">기업별 요구 항목　{result.demand.map(d => d.tag + ' ' + d.count + '/' + d.companies).join(' · ')}</p>
      </> : !simulation.busy && !simulation.errorFor('simulate') && <p>준비 조건을 선택하고 시뮬레이션을 시작해 주세요.</p>}
    </Section>
  </div>
}
