import { ErrorState, LoadingButton } from '../shared/feedback'
import { useState } from 'react'

export function Activity({ activity, contest, update, busy, action }) {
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
