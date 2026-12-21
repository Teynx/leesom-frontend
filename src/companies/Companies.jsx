import { EmptyState } from '../shared/feedback'
import { useState } from 'react'
import { ArrowRight, Heart, SearchX, X } from 'lucide-react'
import Section from '../report/Section'
import { demand, filters, level, levels, matches, tags } from './analysis'
import './companies.css'
import Details from './Details'

function Analysis({ selected, toggle, score, go, explore }) {
  if (!selected.length) return <Section title="관심 기업" className="wide">
    <EmptyState icon={Heart} action="기업 탐색" onAction={explore}>아직 관심 기업이 없어요.</EmptyState>
  </Section>
  return <Section title="관심 기업의 공통 요구 역량" className="wide"
    extra={<button className="text-action" onClick={go}>맞춤 성장 시뮬레이션 시작하기<ArrowRight size={16} /></button>}>
    <div className="company-chips">{selected.map(c => <button key={c.name} onClick={() => toggle(c.name)}
      aria-label={c.name + ' 관심 해제'}>{c.name}<X size={14} /></button>)}</div>
    <table>
      <thead><tr><th>역량</th><th>요구 비율</th><th>현재 역량</th><th>우선순위</th></tr></thead>
      <tbody>{demand(selected,score).map(r => <tr key={r.skill}>
        <th scope="row">{r.skill}</th>
        <td><div className="company-ratio"><span className="skill-bar"><span style={{width:r.ratio+'%'}} /></span>{r.ratio}%</div></td>
        <td>{r.current}%</td><td>{r.priority}</td>
      </tr>)}</tbody>
    </table>
  </Section>
}

export default function Companies({ api, caption, list, selected, toggle, score, query, navigate }) {
  const [tab, setTab] = useState(query.get('tab') === 'jobs' ? 1 : 0)
  const [detail, setDetail] = useState(() => list.find(c => c.name === query.get('name')))
  const [job, setJob] = useState(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState({})
  const [sort, setSort] = useState('적합도순')
  const go = () => navigate('/simulation')
  const tabs = ['AI 추천 기업', '채용 공고', '관심 기업 ' + selected.length]
  const [focus, setFocus] = useState(query.get('activity'))
  const rows = (tab === 2 ? selected : list).flatMap(c => tab === 1
    ? c.jobs.map((j,i) => ({ c:j.id ? { ...c, job:j.title, fit:j.fit?.score ?? 0, pending:j.fit?.score == null, focus:Object.values(j.requirements).flat() } : c, i, title: j.title })) : [{ c }])
    .filter(({ c, title }) => matches(c, filter, search, title) && (!focus || (c.id ? c.isNew : c.activity === focus) || tab !== 0))
    .sort((a,b) => sort === '기업명순' ? a.c.name.localeCompare(b.c.name,'ko') : sort === '신규순'
      ? Number(b.c.isNew) - Number(a.c.isNew) : Number(!!b.c.target)-Number(!!a.c.target) || b.c.fit - a.c.fit)
  function reset() { setFocus(null); setFilter({}); setSearch(''); setSort('적합도순') }
  function change(i) { reset(); setTab(i) }
  const liked = c => selected.some(item => item.name === c.name)
  return <main className="report fit-page companies">
    <div className="page-title">
      <div><h1>기업 탐색</h1><p>{caption}</p></div>
      <div className="actions">
        <button className="secondary" onClick={() => change(2)}><Heart size={16} />관심 기업 {selected.length}</button>
        <button onClick={go}>성장 계획 세우기<ArrowRight size={16} /></button>
      </div>
    </div>
    <div className="report-grid">
      <div className="wide switch company-tabs">{tabs.map((title,i) =>
        <button key={i} aria-pressed={i === tab} onClick={() => change(i)}>{title}</button>)}</div>
      {tab === 2 && <Analysis selected={selected} score={score} toggle={toggle} go={go} explore={() => change(0)} />}
      {(tab !== 2 || selected.length > 0) && <Section className="wide" title={(tab === 1 ? '채용 공고 ' : '기업 ') + rows.length + (tab === 1 ? '건' : '곳')}
        extra={<select aria-label="정렬" value={sort} onChange={e => setSort(e.target.value)}>{['적합도순','기업명순','신규순'].map(s => <option key={s}>{s}</option>)}</select>}>
        <div className="company-filter">
          <input type="search" aria-label="기업명, 직무, 기술 검색" placeholder="기업명, 직무, 기술 검색" value={search} onChange={e => setSearch(e.target.value)} />
          {Object.entries(filters).map(([key,label]) => <select aria-label={label} key={key} value={filter[key] ?? ''}
            onChange={e => setFilter({ ...filter, [key]:e.target.value })}>
            <option value="">{label}</option>{[...new Set(list.flatMap(c => key==='job' && tab===1 && c.id ? c.jobs.map(j=>j.title) : [c[key]]))].map(v => <option key={v}>{v}</option>)}
          </select>)}
          <button className="text-action" onClick={reset}>초기화</button>
        </div>
        <div className="switch company-tabs">{['전체', ...levels].map((label,i) =>
          <button key={label} aria-pressed={i ? filter.level === label : !filter.level}
            onClick={() => setFilter({ ...filter, level: i ? label : '' })}>{label}</button>)}</div>
        {!rows.length && <EmptyState icon={SearchX} action="필터 초기화" onAction={reset}>검색 결과가 없어요.</EmptyState>}
        {rows.map(({c,i,title}) => <div className="company-row" key={c.name + i}>
          <button className="company-open" onClick={() => { setDetail(c); setJob(i) }}>
            <span className="company-icon" aria-hidden="true">{c.name[0]}</span>
            <span><b>{c.name}</b> {c.isNew && <em>NEW</em>}<small>{title || c.job}</small></span>
            <span>{c.region} · {c.size}<small>{(c.id ? c.focus.slice(0,3) : tags[c.group]).join(' · ')}</small></span>
            <span><b>{c.pending ? '평가 전' : c.fit+'%'}</b>　{!c.pending && level(c.fit)}<span className="skill-bar"><span style={{width:c.fit+'%'}} /></span></span>
            <small>{title ? 'D-' + c.jobs[i].deadline : '공고 ' + c.jobs.length + '건'}</small>
          </button>
          <button className="company-heart" aria-pressed={liked(c)} aria-label={c.name + ' 관심 기업'} onClick={() => toggle(c.name)}>
            <Heart size={19} fill={liked(c) ? 'currentColor' : 'none'} />
          </button>
        </div>)}
      </Section>}
      {tab !== 2 && selected.length > 0 && <Section title={tabs[2] + '곳'} className="wide" extra={<button className="text-action" onClick={() => change(2)}>공통 요구 역량 보기<ArrowRight size={16} /></button>}>
        {selected.map(c => c.name).join(' · ')}
      </Section>}
    </div>
    {detail && <Details api={api} list={list} company={detail} job={job} score={score} liked={liked(detail)} toggle={() => toggle(detail.name)}
      navigate={navigate} close={() => setDetail(null)} />}
  </main>
}
