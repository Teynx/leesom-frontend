import { useState } from 'react'
import { Minus, Pencil, Plus } from 'lucide-react'
import Resume from './Resume'
import { Panel } from '../track/Dialogs'
import Section from '../report/Section'
import { keys, paragraph, types } from './generate'

function Block({ item, index, type, data, company, job, update }) {
  const [editing, setEditing] = useState(false)
  const cover = type === 1
  const portfolio = type === 2
  function regenerate(selected, alternate) {
    update({ selected, alternate, text: paragraph(company, job, index, data.experiences[selected], alternate) })
    setEditing(false)
  }
  return <section className="doc-block">
    <h3><em>{String(index + 1).padStart(2, '0')}</em> {item.title}
      <button aria-label={item.title + ' 수정'} onClick={() => setEditing(!editing)}><Pencil size={15} /></button>
    </h3>
    {editing && <textarea aria-label={item.title} value={item.text} rows={8} autoFocus maxLength={cover ? 500 : undefined}
      onChange={e => update({ text: e.target.value })} />}
    {portfolio && index === 1
      ? <div className="doc-tags">{item.text.split(' · ').map((s,i) => <span key={i}>{s}</span>)}</div>
      : <p className={editing ? 'doc-print-only' : ''}>{item.text}</p>}
    {portfolio && item.contribution != null && <div className="doc-contribution">
      <div className="legend"><span>팀원</span><span>개인 기여도 {item.contribution}%</span></div>
      <div className="skill-bar"><span style={{ width: item.contribution + '%' }} /></div>
    </div>}
    {portfolio && item.text.includes('가상 증빙') && <div className="doc-attachment">활동_결과물.pdf</div>}
    {cover && <div className="doc-source">
      <small>{item.text.length} / 500자</small>
      {!!data.experiences.length && <label>활용 경험
        <select value={item.selected} onChange={e => regenerate(Number(e.target.value), false)}>
          {data.experiences.map((e, i) => <option key={i} value={i}>{e.name}</option>)}
        </select>
      </label>}
    </div>}
    <div className="doc-tools">
      <button className="text-action" onClick={() => setEditing(!editing)}>{editing ? '수정 완료' : '직접 수정'}</button>
      {cover && <>
        <button className="text-action" disabled={!item.text.trim()} onClick={() => {
          const short = item.text.trim().replace(/[^.]*\.$/, '').trim() || item.text.slice(0, Math.floor(item.text.length * .75))
          update({ text: short })
        }}>분량 줄이기</button>
        <button className="text-action" onClick={() => regenerate(item.selected, !item.alternate)}>다시 생성</button>
      </>}
    </div>
  </section>
}

export default function Editor({ company, job, data, draft, update, type, setType, regenerate, change }) {
  const [zoom, setZoom] = useState(100)
  const [editing, edit] = useState(null)
  const [includeCover, setIncludeCover] = useState(true)
  const resume = type === 0
  const canInclude = draft.selected.includes(1)
  const [page, setPage] = useState(0)
  const key = keys[type]
  const items = draft[key]
  const portfolio = type === 2
  const current = Math.min(page, items.length - 1)
  return <div className="report-grid doc-grid">
    <Section title="AI 맞춤 분석" className="evaluation">
      <h3>{company.name} · {company.job}</h3>
      <p>직무 적합도 <em>{company.fit}%</em></p>
      <p>{company.strategy}</p>
      <p className="roles"><b>강조한 역량</b>{company.focus.join(', ')}</p>
      {change && <details className="doc-change" open>
        <summary>변경 내용 확인하기</summary>
        <p>{change}</p>
      </details>}
      <h3 className="doc-outline">문서 구성</h3>
      {resume ? items.map((item,i) => <div key={i} className="cv-index">
        <button className="doc-index" onClick={() => {
          const section = document.querySelector('.cv-stack [data-section="' + i + '"]')
          if (section) section.scrollIntoView({ block:'start' })
          else edit(i)
        }}>{String(i+1).padStart(2,'0')}　{item.title}</button>
        <button aria-label={item.title+' 직접 수정'} onClick={() => edit(i)}><Pencil size={14} /></button>
      </div>) : items.map((item,i) => <button key={i} className="doc-index" aria-current={portfolio && current === i ? 'page' : undefined}
        onClick={() => { setPage(i); document.getElementById(portfolio ? 'doc-view' : 'block-' + i)?.scrollIntoView({ block:'start' }) }}>
        {String(i+1).padStart(2,'0')}　{item.title}</button>)}
      <button className="text-action" onClick={regenerate}>다시 생성하기</button>
    </Section>
    <Section title="문서 미리보기" extra={<div className="switch">
      {draft.selected.map(i => <button key={i} onClick={() => setType(i)} aria-pressed={type === i}>{types[i]}</button>)}
    </div>}>
      {resume ? <>
        {canInclude && <label className="track-consent cv-options">
          <input type="checkbox" checked={includeCover} onChange={e => setIncludeCover(e.target.checked)} />
          이력서에 자기소개서 포함
        </label>}
        <Resume items={items} cover={canInclude && includeCover ? draft.cover : []} zoom={zoom} edit={edit} />
        {editing != null && <Panel title={items[editing].title + ' 수정'} close={() => edit(null)} className="fit-modal cv-editor">
          <textarea aria-label={items[editing].title} rows={12} value={items[editing].text}
            onChange={e => update({...draft, resume:items.map((item,i) => i === editing ? {...item,text:e.target.value} : item)})} />
          <div className="actions track-buttons"><button onClick={() => edit(null)}>수정 완료</button></div>
        </Panel>}
      </> : <div id="doc-view" className="doc-view" style={{ '--zoom': zoom + '%' }}>
        {items.map((item,i) => <div id={'block-' + i} key={key + i}
          className={portfolio ? 'doc-slide' + (i === current ? ' visible' : '') : 'doc-part'}>
          <Block item={item} data={data} index={i} type={type} company={company} job={job}
            update={patch => update({ ...draft, [key]: items.map((entry,j) => i === j ? { ...entry, ...patch } : entry) })} />
        </div>)}
      </div>}
      <div className="doc-zoom">
        {portfolio && <span>{current + 1} / {items.length}</span>}
        <button aria-label="축소" disabled={zoom <= 60} onClick={() => setZoom(zoom - 10)}><Minus size={16} /></button>
        {zoom}%
        <button aria-label="확대" disabled={zoom >= 130} onClick={() => setZoom(zoom + 10)}><Plus size={16} /></button>
      </div>
    </Section>
  </div>
}
