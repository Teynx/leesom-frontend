import { useEffect, useState } from 'react'
import { ArrowRight, Check, ChevronDown } from 'lucide-react'
import { Panel } from '../track/Dialogs'
import { jobOptions } from '../companies/catalog'
import JobField from './JobField'
import ReportExample, { ExampleDescription } from './ReportExample'

function usePlayback(blocked) {
  const [scene, setScene] = useState(0)
  useEffect(() => {
    if (blocked) return
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    let timer
    function schedule() {
      clearTimeout(timer)
      if (document.hidden || media.matches) return
      timer = setTimeout(() => setScene(scene + 1), 3500)
    }
    schedule()
    media.addEventListener?.('change', schedule)
    document.addEventListener('visibilitychange', schedule)
    return () => {
      clearTimeout(timer)
      media.removeEventListener?.('change', schedule)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [scene, blocked])
  return [scene, setScene]
}

function JobPicker({ value, change, close }) {
  const [query, setQuery] = useState('')
  const term = query.trim()
  const choices = jobOptions.filter(job => job.includes(term))
  if (term && !choices.includes(term)) choices.push(term)
  return <Panel title="희망 직무" className="visit-dialog visit-picker" close={close}>
    <form onSubmit={event => { event.preventDefault(); if (term) change(term) }}>
      <input aria-label="직무 검색 또는 직접 입력" maxLength={150} placeholder="검색 또는 직접 입력" value={query}
        onChange={event => setQuery(event.target.value)} />
    </form>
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
  const [hover, setHover] = useState(false)
  const [scene, setScene] = usePlayback(paused || focused || picker || hover)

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

  return <div className="visit-welcome" onFocus={() => setFocused(true)}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}>
    <div className="visit-intro">
      <h1>취업 시장에서<br />나는 <em>상위 몇 %</em>일까?</h1>
      <ExampleDescription position={scene} />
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
    <ReportExample position={scene} setScene={setScene} setHover={setHover} />
    {picker && <JobPicker value={value} change={change} close={() => setPicker(false)} />}
  </div>
}
