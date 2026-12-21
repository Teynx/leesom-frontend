import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { ArrowRight, Check, Circle, CircleCheck, CircleDot, X } from 'lucide-react'
import Clover from '../shared/Clover'
import { months } from '../report/data'
import { activities, newCompanies } from './activities'

export function Panel({ title, close, children, className = '', locked = false }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  useEffect(() => {
    ref.current.scrollTop = 0
    ref.current.querySelector('h2').focus()
  }, [title])
  return <dialog ref={ref} className={className} aria-labelledby="track-title"
    onCancel={locked ? e => e.preventDefault() : close} onClick={e => { if (!locked && e.target === ref.current) close() }}>
    <div>
      <div className="section-heading">
        <h2 tabIndex={-1} id="track-title">{title}</h2>
        {!locked && <button aria-label="닫기" onClick={close}><X /></button>}
      </div>
      {children}
    </div>
  </dialog>
}

export function Steps({ labels, interval, finish, scores, requests, analysis }) {
  const [step, setStep] = useState(0)
  const onFinish = useEffectEvent(finish)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (step === labels.length) onFinish()
      else setStep(step + 1)
    }, step === labels.length ? 350 : interval)
    return () => clearTimeout(timer)
  }, [step, interval, labels.length])
  return <div className="track-steps" aria-live="polite">
    {analysis ? <>
      <Clover />
      <div className="fit-steps">
        <div className="skill-bar"><span style={{ width: step / labels.length * 100 + '%' }} /></div>
        <small>{Math.round(step / labels.length * 100)}%</small>
      </div>
    </> : <img src="/favicon.svg" width="42" alt="" />}
    {scores && <strong>{months[step].score}점</strong>}
    <ol>
      {labels.map((label, i) => {
        const Icon = i < step ? Check : i === step ? CircleDot : Circle
        return <li key={label} className={i <= step ? 'track-green' : ''} aria-current={i === step ? 'step' : undefined}>
          <Icon size={16} />{label}
          {requests && (i < step ? ' 참여 수락' : ' 응답 대기')}
          {scores && i < step && <b>{months[i + 1].score}점</b>}
        </li>
      })}
    </ol>
  </div>
}

const timeline = ['기초 역량 강화', '어학 점수 향상', '마케팅 공모전 완료', '데이터 분석 자격증 취득', '인턴 및 실무 경험 확보', '최종 성과 정리']
  .map((title, i) => `${i + 1}개월 차 · ${title}`)

export function Demo({ close, finish, name = '김민지' }) {
  return <Panel title={(name === '김민지' ? '민지' : name) + '님의 6개월이 지나고 있어요'} className="track-center" close={close}>
    <p>예시로 필수 활동 9개를 완료해요. 내 계정 기록은 그대로 유지돼요.</p>
    <Steps labels={timeline} interval={700} finish={finish} scores />
  </Panel>
}

export function Score({ from, to, unit = '점' }) {
  const instant = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [value, setValue] = useState(instant ? to : from)
  useEffect(() => {
    if (instant) return
    const start = performance.now()
    let id
    function frame(time) {
      const t = Math.max(0, Math.min((time - start) / 900, 1))
      setValue(Math.round(from + (to - from) * (1 - (1 - t) ** 3)))
      if (t < 1) id = requestAnimationFrame(frame)
    }
    id = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(id)
  }, [from, to, instant])
  return <strong>{value}{unit}</strong>
}

export function GrowthResult({ explore, id, before, after, close }) {
  const [list, setList] = useState(false)
  const added = after.companies - before.companies
  const names = after.names?.filter(([name]) => !before.names?.some(([old]) => old === name)) ?? newCompanies[id] ?? []
  const activity = after.items?.[id] ?? activities[id]
  return <Panel title={list ? `신규 추천 기업 ${added}곳` : '활동 완료'} close={close} className="track-center">
    {list ? <>
      <dl className="track-facts">
        {names.map(([name, role]) => <div key={name}><dt>{name}</dt><dd>{role}</dd></div>)}
      </dl>
      <button className="text-action" onClick={explore}>기업 탐색에서 보기<ArrowRight size={16} /></button>
      <button className="text-action" onClick={() => setList(false)}>성장 결과로 돌아가기</button>
    </> : <>
      <div className="track-clover" aria-hidden="true">
        <img src="/favicon.svg" width="44" alt="" />
        <img src="/favicon.svg" width="44" alt="" />
      </div>
      <p><CircleCheck size={17} className="track-green" /> {activity.name}</p>
      <div className="track-result">{before.score}점 <ArrowRight size={18} /><Score from={before.score} to={after.score} />
        <em>+{after.score - before.score}점</em>
      </div>
      <div className="track-result">추천 기업 {before.companies}곳 <ArrowRight size={18} /> {after.companies}곳 <em>+{added}곳</em></div>
      <div className="track-logos">
        {names.slice(0, 3).map(([name], i) => <span key={name} style={{ animationDelay: i * 150 + 'ms' }}>
          <b aria-hidden="true">{name[0]}</b>{name}
        </span>)}
        {added > 3 && <small>+{added - 3}</small>}
      </div>
      <p>{id === 'contest' ? '실무 경험 +15점 · 협업 경험 +10점' : activity.skills.join(' · ')}</p>
      <div className="actions track-buttons">
        <button className="track-secondary" onClick={close}>계속 준비하기</button>
        {names.length > 0 && <button onClick={() => setList(true)}>새로운 기업 보기</button>}
      </div>
    </>}
  </Panel>
}
