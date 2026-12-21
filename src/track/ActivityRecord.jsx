import { useState } from 'react'
import { Paperclip, Sparkles, X } from 'lucide-react'
import { activities } from './activities'
import { exampleRecord, organizeRecord } from './progress'
import { Panel } from './Dialogs'

const fields = [
  ['content', '어떤 활동을 했나요?'],
  ['solution', '문제 해결 과정'],
  ['achievement', '주요 성과 및 수상 내역'],
]

export default function ActivityRecord({ id, month, team, legacy, activity = activities[id], record, save, close }) {
  const [data, setData] = useState(record ?? {
    start: '', end: '', role: '', content: '', solution: '', achievement: '', tools: '',
    contribution: 40, evidence: false, summary: '', skills: '',
  })
  const [review, setReview] = useState(Boolean(record))
  const [editing, setEditing] = useState(false)
  const change = key => e => {
    const affectsSummary = ['role', 'content', 'solution', 'achievement'].includes(key)
    setData({ ...data, summary: affectsSummary ? '' : data.summary, [key]: e.target.value })
  }
  const tools = data.tools.split(',').map(tool => tool.trim()).filter(Boolean)

  function organize(e) {
    e.preventDefault()
    const summary = data.summary.trim() || organizeRecord(id, data, activity)
    setData({ ...data, summary, skills: data.skills || activity.skills.join(', ') })
    setReview(true)
    setEditing(false)
  }

  return <Panel title={review ? 'AI가 정리한 활동 내용' : '활동 기록하기'} close={close} className="track-record">
    <b>{activity.name}</b>
    {!review ? <form onSubmit={organize}>
      {!record && <button type="button" className="text-action" onClick={() => setData(exampleRecord(id, month, team, activity))}>예시 불러오기</button>}
      <div className="track-dates">
        <label>시작일<input required type="date" value={data.start} onChange={change('start')} /></label>
        <label>종료일<input required type="date" value={data.end} min={data.start} onChange={change('end')} /></label>
      </div>
      <label>담당 역할<input required value={data.role} onChange={change('role')} /></label>
      {fields.map(([key, label]) => <label key={key}>{label}
        <textarea required={key === 'content' || (legacy && key === 'achievement')} rows={key === 'content' ? 3 : 2} value={data[key]} onChange={change(key)} />
      </label>)}
      <label>사용 기술 및 도구
        <input value={data.tools} placeholder="쉼표로 구분" onChange={change('tools')} />
      </label>
      <div className="track-links">
        {tools.map((tool, i) => <button key={i} type="button" aria-label={tool + ' 삭제'}
          onClick={() => setData({ ...data, tools: tools.filter((_, index) => index !== i).join(', ') })}>
          {tool}<X size={13} />
        </button>)}
      </div>
      <label>개인 기여도 {data.contribution}%
        <input type="range" min="0" max="100" value={data.contribution}
          onChange={e => setData({ ...data, contribution: Number(e.target.value) })} />
      </label>
      <label>결과물 및 증빙 자료
        <button type="button" className="text-action" aria-pressed={data.evidence}
          onClick={() => setData({ ...data, evidence: !data.evidence })}>
          <Paperclip size={15} />{data.evidence ? '활동_결과물.pdf · 삭제' : '결과물 첨부'}
        </button>
      </label>
      <div className="actions track-buttons">
        <button disabled={!data.role.trim() || !data.content.trim() || (legacy && !data.achievement.trim())}><Sparkles size={16} />AI로 활동 정리하기</button>
      </div>
    </form> : <>
      <p>{data.start} ~ {data.end}<br />{data.role} · 기여도 {data.contribution}%</p>
      {editing ? <>
        <label>활동 내용<textarea rows="5" value={data.summary} onChange={change('summary')} /></label>
        <label>확보한 역량<input value={data.skills} onChange={change('skills')} /></label>
      </> : <>
        <p>{data.summary}</p>
        <h3>확보한 역량</h3><p>{data.skills}</p>
        {!record?.tags && <button className="text-action" onClick={() => setEditing(true)}>직접 수정</button>}
      </>}
      <h3>활용 가능한 서류</h3>
      <p>이력서 활동 경험 · 자기소개서 직무 역량 · 포트폴리오 프로젝트</p>
      {data.tools && <p>사용 도구 · {data.tools}</p>}
      {data.evidence && <p>증빙 · 활동_결과물.pdf</p>}
      <div className="actions track-buttons">
        {!record?.tags && <button className="track-secondary" onClick={() => setReview(false)}>입력 내용 수정</button>}
        {!record?.tags && <button disabled={!data.summary.trim() || !data.skills.trim()} onClick={() => save(data)}>
          {record ? '수정 내용 저장' : '저장하고 활동 완료'}
        </button>}
      </div>
    </>}
  </Panel>
}
