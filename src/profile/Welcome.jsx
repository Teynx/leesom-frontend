import { useEffect, useState } from 'react'
import { ArrowRight, BriefcaseBusiness, ChartNoAxesCombined, Check, ChevronDown, FileText, UserPlus } from 'lucide-react'
import { Panel } from '../track/Dialogs'
import { careers, searchJobs } from './directory'
import JobField from './JobField'
import ReportExample, { ExampleSubtitle } from './ReportExample'

const updates = [
  [UserPlus, '김*현 님이 새로 가입했어요'],
  [UserPlus, '이*진 님이 새로 가입했어요'],
  [ChartNoAxesCombined, '박*우 님이 역량 분석을 마쳤어요'],
  [ChartNoAxesCombined, '정*연 님이 취업 진단을 마쳤어요'],
  [BriefcaseBusiness, '마케팅 공고 3건이 추가됐어요'],
  [BriefcaseBusiness, '개발 직무 공고 5건이 추가됐어요'],
  [FileText, '한*원 님이 이력서를 완성했어요'],
  [FileText, '최*민 님이 포트폴리오를 등록했어요'],
]

function ExampleUpdates({ paused }) {
  const [index, setIndex] = useState(() => Math.floor(Math.random() * updates.length))
  const [Icon, text] = updates[index]
  function next() {
    const offset = 1 + Math.floor(Math.random() * (updates.length - 1))
    setIndex((index + offset) % updates.length)
  }
  return <div className="visit-updates" data-paused={paused} title="시연용 알림입니다">
    <span key={index} onAnimationEnd={next}>
      <Icon size={16} />{text}
    </span>
  </div>
}

function JobPicker({ value, change, close }) {
  const [query, setQuery] = useState('')
  const term = query.trim()
  const [group, setGroup] = useState(null)
  const choices = term ? searchJobs(term) : group?.roles ?? []
  if (term && !choices.includes(term)) choices.push(term)
  return <Panel title="희망 직무" className="visit-dialog visit-picker" close={close}>
    <form onSubmit={event => { event.preventDefault(); if (term) change(term) }}>
      <input aria-label="직무 검색 또는 직접 입력" maxLength={150} placeholder="검색 또는 직접 입력" value={query}
        onChange={event => setQuery(event.target.value)} />
    </form>
    {!term && <div>{group
      ? <button onClick={() => setGroup(null)}>‹ 전체 직군 · {group.label}</button>
      : careers.map(item => <button key={item.label} onClick={e => {
        setGroup(item)
        e.currentTarget.closest('dialog').scrollTop = 0
      }}>{item.label}<span aria-hidden="true">›</span></button>)}</div>}
    <div>{choices.map(job => <button key={job} aria-pressed={job === value} onClick={() => change(job)}>
      {job}{job === value && <Check size={18} />}
    </button>)}</div>
  </Panel>
}

export default function Welcome({ job, start, paused }) {
  const [value, setValue] = useState(job)
  const [error, setError] = useState('')
  const [picker, setPicker] = useState(false)
  const [focused, setFocused] = useState(false)
  const [scene, setScene] = useState(0)
  const [hidden, setHidden] = useState(document.hidden)
  const stopped = paused || focused || picker || hidden
  useEffect(() => {
    const update = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])

  function change(next) {
    setValue(next)
    setError('')
    setPicker(false)
  }
  function submit(event) {
    event.preventDefault()
    if (value.trim().length > 150) return setError('직무는 150자 이내로 입력해 주세요.')
    if (value.trim()) return start(value.trim())
    if (window.matchMedia('(max-width: 680px)').matches) return setPicker(true)
    setError('희망 직무를 선택하거나 입력해 주세요.')
    event.currentTarget.elements.job.focus()
  }

  return <div className="visit-welcome">
    <div className="visit-intro" onFocus={() => setFocused(true)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}>
      <ExampleUpdates paused={stopped} />
      <h1>내 취업 준비도는<br /><em>몇 점</em>일까?</h1>
      <ExampleSubtitle scene={scene} />
      <form noValidate autoComplete="off" onSubmit={submit}>
        <div className="visit-desktop">
          <JobField value={value} change={change} error={error} />
        </div>
        <button type="button" className="visit-mobile" aria-haspopup="dialog" onClick={() => setPicker(true)}>
          <span>{value || '희망 직무 선택'}</span><ChevronDown size={20} />
        </button>
        <button className="visit-primary">진단 시작하기<ArrowRight size={20} /></button>
      </form>
    </div>
    <ReportExample scene={scene} setScene={setScene} paused={stopped} />
    {picker && <JobPicker value={value} change={change} close={() => setPicker(false)} />}
  </div>
}
