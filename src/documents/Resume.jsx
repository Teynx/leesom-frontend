import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Mail, MapPin, Pencil, Phone, UserRound } from 'lucide-react'
import { chunks, experienceRows, paginate } from './pagination'
import './resume.css'

const number = n => String(n).padStart(2, '0')

function Contact({ text }) {
  const [heading, contact = '', personal = '', ...other] = text.split('\n')
  const [name, ...role] = heading.split(' · ')
  const [email, ...phone] = contact.split(' · ')
  const [age, ...region] = personal.split(' · ')
  return <div className="cv-contact">
    <div>
      <h2>{name}</h2>
      <div className="cv-info">
        <span><UserRound />{age || role.join(' · ')}</span>
        {email && <span><Mail />{email}</span>}
        {!!phone.length && <span><Phone />{phone.join(' · ')}</span>}
        {!!region.length && <span><MapPin />{region.join(' · ')}</span>}
      </div>
      {age && role.length > 0 && <p>{role.join(' · ')}</p>}
      {other.join('\n')}
    </div>
    <div className="cv-photo" role="img" aria-label="빈 증명사진 칸" />
  </div>
}

function Row({ row, detail, index }) {
  const { name, role, period, body } = row
  if (detail) return <div className="cv-project">
    <h3><span>{index+1}) 프로젝트명</span> {name}</h3>
    {period && <div>참여 기간　{period}</div>}
    {role && <div>주요 역할　{role}</div>}
    {body.length > 0 && <b>업무 성과</b>}
    {body.map((line,i) => <p key={i}>{line}</p>)}
  </div>
  return <div className="cv-row">
    <div><h3>{name}</h3><span>{period}</span></div>
    <div><strong>{role}</strong>
      {body.length > 0 && <b>[주요 활동]</b>}
      {body.map((line,i) => <p key={i}>- {line}</p>)}
    </div>
  </div>
}

function Education({ text }) {
  const [school, major, state, ...grade] = text.split(' · ')
  return <div className="cv-row cv-school">
    <div>최종학력</div>
    <div><strong>{school}</strong><span>{state}</span>
      <p>{[major, ...grade].filter(Boolean).join(' · ')}</p></div>
  </div>
}

function Link({ text }) {
  const [url, ...files] = text.split(' · ')
  return <div className="cv-link"><strong>포트폴리오</strong><div>
    {/^https?:\/\//i.test(url) ? <a href={url} target="_blank" rel="noreferrer">{url}</a> : url}
    {files.map((file,i) => <p key={i}>{file}</p>)}
  </div></div>
}

function buildBlocks(items, cover) {
  const blocks = []
  const find = title => items.findIndex(item => item.title === title)
  function add(index, title, content, options = {}) {
    blocks.push({ index, title, content, ...options })
  }
  const basic = find('기본 정보')
  if (basic >= 0) add(basic, '', <Contact text={items[basic].text} />)
  const work = find('직무 관련 경험')
  const rows = id => id < 0 ? [] : experienceRows(items[id].text)
  const projects = rows(work)
  projects.forEach((row,i) => {
    const summary = row.body[0] ?? ''
    const body = summary ? [summary.length > 130 ? summary.slice(0,127) + '…' : summary] : []
    add(work, i ? '' : '경력 사항', <Row row={{ ...row, body }} />)
  })
  projects.forEach((row,i) => {
    const parts = chunks(row.body.join('\n'))
    if (!parts.length) parts.push('')
    parts.forEach((line,j) => {
      const content = j ? <p className="cv-copy">{line}</p> :
        <Row detail index={i} row={{ ...row, body:line ? line.split('\n') : [] }} />
      add(work, '', content, { chapter:'경력기술서', newPage:!i && !j })
    })
  })
  const outside = find('대외활동')
  rows(outside).forEach((row,i) => {
    const [first, ...rest] = chunks(row.body.join('\n'))
    add(outside, i ? '' : '대외활동', <Row row={{ ...row, body:first ? first.split('\n') : [] }} />)
    rest.forEach(line => add(outside, '', <p className="cv-copy">{line}</p>))
  })
  for (const title of ['핵심 보유 역량', '자기소개']) {
    const id = find(title)
    if (id >= 0) chunks(items[id].text).forEach((line,i) =>
      add(id, i ? '' : title, <p className="cv-copy">{line}</p>))
  }
  const education = find('학력')
  if (education >= 0 && items[education].text.trim()) add(education, '학력', <Education text={items[education].text} />)
  cover.filter(item => item.text.trim()).forEach((item,i) => {
    chunks(item.text).forEach((part,j) =>
      add(null, '', <div className="cv-essay">{!j && <h3>{item.title}</h3>}<p>{part}</p></div>,
        { chapter:'자기소개서', newPage:!i && !j }))
  })
  for (const [key,title] of [['자격증 및 어학 성적','자격/어학'], ['주요 성과 및 수상 경력','주요 성과 및 수상 경력'], ['포트폴리오','포트폴리오/기타문서']]) {
    const id = find(key)
    if (id < 0) continue
    items[id].text.split('\n').filter(line => line.trim()).forEach((line,i) => {
      const [name, ...values] = line.split(' · ')
      add(id, i ? '' : title, key === '포트폴리오' ? <Link text={line} /> :
        <div className="cv-award"><strong>{name}</strong><span>{values.join(' · ')}</span></div>)
    })
  }
  return blocks
}

function Content({ block }) {
  return <>
    {block.title && <h2 className="cv-title">{block.title}</h2>}
    {block.content}
  </>
}

export default function Resume({ items, cover, zoom, edit }) {
  const blocks = useMemo(() => buildBlocks(items, cover), [items, cover])
  const measure = useRef(null)
  const viewport = useRef(null)
  const [pages, setPages] = useState([])
  const [scale, setScale] = useState(1)
  useLayoutEffect(() => {
    const area = measure.current
    const container = viewport.current
    function layout() {
      // 인쇄 중에는 숨겨진 측정 영역의 크기가 0이 되므로 미리보기에서 계산한 쪽을 유지한다.
      if (window.getComputedStyle(area.parentElement).display === 'none') return
      const [heading, ...parts] = area.children
      const heights = parts.map(el => el.getBoundingClientRect().height)
      setPages(paginate(blocks, heights, area.clientHeight || 990, heading.offsetHeight))
      if (container.clientWidth && area.offsetWidth) setScale(container.clientWidth / area.offsetWidth)
    }
    layout()
    const observer = typeof ResizeObserver === 'function' && new ResizeObserver(layout)
    if (observer) {
      observer.observe(container)
      for (const child of area.children) observer.observe(child)
    }
    return () => observer && observer.disconnect()
  }, [blocks])

  return <div id="doc-view" className="doc-view cv-view" ref={viewport}>
    <div className="cv-measure-frame"><div ref={measure} className="cv-paper cv-measure" aria-hidden="true" inert>
      <h2 className="cv-title cv-chapter">경력기술서</h2>
      {blocks.map((block,i) => <div key={i} className="cv-block"><Content block={block} /></div>)}
    </div></div>
    <div className="cv-stack" style={{ zoom:scale * zoom / 100 }}>
      {pages.map(({chapter,indexes},page) => <article key={page} className="cv-paper">
        {chapter && <h2 className="cv-title cv-chapter">{chapter}</h2>}
        {indexes.map(i => {
          const block = blocks[i]
          if (!block) return null
          const id = block.index
          return <div key={i} className="cv-block" data-section={id}>
            <Content block={block} />
            {id != null && <button className="cv-edit" aria-label={items[id].title+' 수정'} onClick={() => edit(id)}><Pencil size={16} /></button>}
          </div>
        })}
        <div className="cv-footer">{number(page+1)}　/　{number(pages.length)}</div>
      </article>)}
    </div>
  </div>
}
