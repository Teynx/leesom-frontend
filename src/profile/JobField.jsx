import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { BriefcaseBusiness, Check, ChevronDown } from 'lucide-react'
import { careers, searchJobs } from './directory'

const groups = careers.map(g => g.label)
const back = '‹ 전체 직군'

export default function JobField({ value, change, error }) {
  const input = useRef(null)
  const list = useRef(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [filter, setFilter] = useState('')
  const [group, setGroup] = useState(null)
  const options = filter.trim() ? searchJobs(filter) : group ? [back, ...group.roles] : groups
  const expanded = open && options.length > 0

  useLayoutEffect(() => {
    if (!expanded) return
    const viewport = window.visualViewport ?? window
    function position() {
      const { top, bottom } = input.current.getBoundingClientRect()
      const above = top - (viewport.offsetTop ?? 0)
      const below = (viewport.height ?? window.innerHeight) - above - (bottom - top)
      list.current.classList.toggle('above', below < list.current.offsetHeight + 12 && above > below)
    }
    position()
    viewport.addEventListener('resize', position)
    return () => viewport.removeEventListener('resize', position)
  }, [expanded, options.length, group])

  useEffect(() => {
    if (expanded && active >= 0) list.current.children[active].scrollIntoView({ block: 'nearest' })
  }, [active, expanded])

  function show() {
    setFilter('')
    setActive(-1)
    setGroup(null)
    setOpen(true)
  }

  function select(job) {
    if (!filter.trim() && (!group || job === back)) {
      setGroup(careers.find(g => g.label === job))
      setActive(-1)
      list.current.scrollTop = 0
      return
    }
    change(job)
    input.current.focus()
    setOpen(false)
  }

  function handleKey(event) {
    if (event.nativeEvent.isComposing) return
    const { key } = event
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault()
      if (!expanded) {
        show()
        setActive(key === 'ArrowDown' ? 0 : groups.length - 1)
        return
      }
      const last = options.length - 1
      setActive(key === 'ArrowDown' ? (active === last ? 0 : active + 1) : (active <= 0 ? last : active - 1))
    } else if (expanded && key === 'Enter' && active >= 0) {
      event.preventDefault()
      select(options[active])
    } else if (key === 'Escape') {
      if (open) event.preventDefault()
      setOpen(false)
    }
  }

  return <div className="job-field" onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
  }}>
    <label htmlFor="job">희망 직무</label>
    <div className="job-control">
      <BriefcaseBusiness size={18} aria-hidden="true" />
      <input ref={input} id="job" maxLength={150} name="job" role="combobox" autoComplete="off" required
        placeholder="직무 선택 또는 직접 입력" value={value}
        aria-expanded={expanded} aria-controls={expanded ? 'job-list' : undefined} aria-autocomplete="list"
        aria-activedescendant={expanded && active >= 0 ? 'job-' + active : undefined}
        aria-invalid={!!error} aria-describedby={error ? 'job-error' : undefined}
        onClick={() => { if (!expanded) show() }} onKeyDown={handleKey}
        onChange={e => {
          change(e.target.value)
          setFilter(e.target.value)
          setGroup(null)
          setActive(-1)
          setOpen(true)
        }} />
      <button type="button" tabIndex={-1} aria-label={expanded ? '직무 목록 닫기' : '직무 목록 열기'}
        onMouseDown={e => e.preventDefault()} onClick={() => {
          input.current.focus()
          if (expanded) setOpen(false)
          else show()
        }}><ChevronDown size={18} /></button>
      {expanded && <ul id="job-list" ref={list} role="listbox" aria-label="희망 직무">
        {options.map((job, i) => <li key={job} id={'job-' + i} role="option" aria-selected={job === value}
          className={i === active ? 'active' : undefined} onMouseDown={e => e.preventDefault()}
          onClick={() => select(job)}>
          {job}{!group && !filter.trim() && <span aria-hidden="true">›</span>}{job === value && <Check size={16} />}
        </li>)}
      </ul>}
    </div>
    {error && <p id="job-error" role="alert">{error}</p>}
  </div>
}
