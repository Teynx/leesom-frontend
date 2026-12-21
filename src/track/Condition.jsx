import { useState } from 'react'
import { LockKeyhole } from 'lucide-react'
import { Panel } from './Dialogs'
import { initial, moodNames } from '../report/data'
import { advice } from './management'

export default function Condition({ plan, status, history, save, close }) {
  const [month, setMonth] = useState(status.month)
  const [answers, setAnswers] = useState(history[month] ?? initial.mood)
  const [result, setResult] = useState(Boolean(history[month]))
  const [warning, setWarning] = useState(false)
  function select(next) {
    setMonth(next)
    setAnswers(history[next] ?? initial.mood)
    setResult(Boolean(history[next]))
  }
  return <Panel title="이번 달 취업 준비는 어떠셨나요?" close={close} className="track-center">
    <div className="actions track-buttons">
      <label>기록할 달<select value={month} onChange={e => select(Number(e.target.value))}>
        {Array.from({length:plan.period}, (_,i) => <option value={i+1} key={i}>{i+1}개월 차{history[i+1] && ' · 기록 완료'}</option>)}
      </select></label>
    </div>
    {result ? <>
      <dl className="track-facts">{moodNames.map((label,i) =>
        <div key={label}><dt>{label}</dt><dd>{answers[i]}점</dd></div>)}</dl>
      <h3>다음 일정 제안</h3>
      <p>{advice(answers,status.tasks,month,plan)}</p>
      {warning && <p className="track-alert">컨디션 기록을 저장하지 못했어요.</p>}
    </> : moodNames.map((label,i) =>
      <label className="condition-field" key={label}>{label}<b>{answers[i]}점</b>
        <span>낮음<input type="range" value={answers[i]} min="0" max="100" aria-label={label}
          onChange={event => setAnswers(answers.map((n,j) => i === j ? Number(event.target.value) : n))} />높음</span>
      </label>)}
    <p><LockKeyhole size={15} />기업 평가 및 지원 서류에서 제외</p>
    <div className="actions track-buttons">{result ? <>
      <button className="track-secondary" onClick={() => setResult(false)}>기록 수정</button>
      <button onClick={close}>확인</button>
    </> : <button onClick={async () => {
      const ok = await save({ ...history, [month]:answers })
      setWarning(!ok)
      if (ok) setResult(true)
      else close()
    }}>기록 완료</button>}</div>
  </Panel>
}
