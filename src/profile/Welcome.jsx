import { useEffect, useState } from 'react'
import { ArrowRight, Check, ChevronDown } from 'lucide-react'
import { Panel } from '../track/Dialogs'
import { jobOptions } from '../companies/catalog'
import JobField from './JobField'
import ReportExample from './ReportExample'

const random = (min, max) => min + Math.floor(Math.random() * (max - min + 1))
const familyNames = [...'김이박최정강윤장임한오서신권황안송']
const sampleNews = [
  () => familyNames[random(0, familyNames.length - 1)] + '**님이 방금 점수를 확인했어요.',
  () => '새 채용 공고 ' + random(12, 89) + '건이 올라왔어요.',
  () => '오늘 ' + random(120, 460) + '명이 진단을 마쳤어요.',
  () => '새 대외활동 ' + random(5, 27) + '건이 등록됐어요.',
]

function usePlayback(blocked) {
  const [scene, setScene] = useState(0)
  const [news] = useState(() => sampleNews.map(make => make()))
  const [index, setIndex] = useState(0)
  const [hidden, setHidden] = useState(document.hidden)
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const running = playing && !blocked && !hidden
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const motion = () => { if (media.matches) setPlaying(false) }
    const visibility = () => setHidden(document.hidden)
    media.addEventListener?.('change', motion)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      media.removeEventListener?.('change', motion)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])
  useEffect(() => {
    if (!running) return
    // 그래픽 사이에 소식을 바꿔 두 곳이 동시에 움직이지 않게 한다.
    const notice = setTimeout(() => setIndex(i => (i + 1) % sampleNews.length), 2750)
    const advance = setTimeout(() => setScene(scene + 1), 5000)
    return () => { clearTimeout(notice); clearTimeout(advance) }
  }, [scene, running])
  return { scene, setScene, playing, setPlaying, news: news[index], running }
}

function JobPicker({ value, change, close }) {
  const [query, setQuery] = useState('')
  const term = query.trim()
  const choices = jobOptions.filter(job => job.includes(term))
  if (term && !choices.includes(term)) choices.push(term)
  return <Panel title="희망 직무" className="visit-dialog visit-picker" close={close}>
    <form onSubmit={event => { event.preventDefault(); if (term) change(term) }}>
      <input aria-label="직무 검색 또는 직접 입력" placeholder="검색 또는 직접 입력" value={query}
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
  const [editing, setEditing] = useState(false)
  const [hover, setHover] = useState(false)
  const playback = usePlayback(paused || editing || picker || hover)
  function change(next) {
    setValue(next)
    setError('')
    setPicker(false)
  }
  function submit(event) {
    event.preventDefault()
    if (value.trim()) return start(value.trim())
    if (window.matchMedia('(max-width: 680px)').matches) return setPicker(true)
    setError('희망 직무를 선택하거나 입력해 주세요.')
    event.currentTarget.elements.job.focus()
  }

  return <div className="visit-welcome">
    <div className="visit-intro">
      <div className="visit-news" aria-label="가상 소식" title="시연용 소식">
        <span key={playback.news}>{playback.news}</span>
      </div>
      <h1>내 취업 준비도는<br /><em>몇 점</em>일까?</h1>
      <form noValidate autoComplete="off" onSubmit={submit}>
        <div className="visit-desktop" onFocus={() => setEditing(true)} onBlur={() => setEditing(false)}>
          <JobField value={value} change={change} error={error} />
        </div>
        <button type="button" className="visit-mobile" aria-haspopup="dialog" onClick={() => setPicker(true)}>
          <span>{value || '희망 직무 선택'}</span><ChevronDown size={20} />
        </button>
        <button className="visit-primary">진단 시작하기<ArrowRight size={20} /></button>
      </form>
    </div>
    <ReportExample {...playback} setHover={setHover} />
    {picker && <JobPicker value={value} change={change} close={() => setPicker(false)} />}
  </div>
}
