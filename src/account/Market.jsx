import { useState } from 'react'
import { Heart } from 'lucide-react'
import Section from '../report/Section'

const constraints = { graduation: '졸업 상태', certificate: '자격증', career: '경력 기간' }
const score = fit => fit == null ? '평가 전' : fit + '%'

export default function Market({ api, data, me, update, busy, run, navigate }) {
  const [filter, setFilter] = useState({})
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState(0)
  const [open, setOpen] = useState(null)
  const [similar, setSimilar] = useState({})
  const firms = data.rows
  const rows = firms.filter(c => (tab !== 2 || me.favorites.includes(c.id)) &&
    ['industry','region','size'].every(key => !filter[key] || filter[key] === c[key]))
    .flatMap(c => {
      const jobs = c.jobs.filter(j => (!filter.family || j.family === filter.family) &&
        [c.name, c.product, j.title, j.description, ...Object.values(j.requirements).flat()]
          .join(' ').toLowerCase().includes(search.trim().toLowerCase()))
      if (tab === 1) return jobs.map(j => ({ c, jobs: [j], key: j.id }))
      return jobs.length ? [{ c, jobs, key: c.id }] : []
    }).sort((a,b) => (b.jobs[0].fit?.score ?? -1) - (a.jobs[0].fit?.score ?? -1))
  return <div className="report-grid companies">
    <div className="wide switch company-tabs">{['기업', '채용 공고', '관심 기업 ' + me.favorites.length].map((label,i) =>
      <button key={i} aria-pressed={i === tab} onClick={() => { setTab(i); setOpen(null) }}>{label}</button>)}</div>
    <Section title={tab === 1 ? '공고 ' + rows.length + '건' : '기업 ' + rows.length + '곳'} className="wide"
      extra={<button className="text-action" onClick={() => navigate('/simulation')}>성장 계획 세우기</button>}>
      <div className="company-filter">
        <input type="search" placeholder="기업명, 직무, 기술 검색" aria-label="기업명, 직무, 기술 검색" value={search} onChange={e => setSearch(e.target.value)} />
        {Object.entries({ family:'직무', region:'지역', size:'기업 규모', industry:'산업' }).map(([key,label]) =>
          <select aria-label={label} key={key} value={filter[key] ?? ''} onChange={e => setFilter({ ...filter, [key]:e.target.value })}>
            <option value="">{label}</option>
            {[...new Set(firms.flatMap(c => key === 'family' ? c.jobs.map(j => j.family) : [c[key]]))].map(v => <option key={v}>{v}</option>)}
          </select>)}
        <button className="text-action" onClick={() => { setFilter({}); setSearch('') }}>초기화</button>
      </div>
      <p className="fit-note">가상 기업과 공고예요. {me.profile ? '기업명을 눌러 공고별 적합도와 근거를 확인하세요.' : '상세 프로필을 저장하면 적합도를 확인할 수 있어요.'}</p>
      {rows.map(({ c, jobs, key }) => {
        const liked = me.favorites.includes(c.id)
        const first = jobs[0]
        return <div key={key}>
          <div className="company-row">
            <button className="company-open" aria-expanded={open === key} onClick={() => setOpen(open === key ? null : key)}>
              <span className="company-icon">{c.name[0]}</span><span><b>{c.name}</b><small>{first.title}</small></span>
              <span>{c.region} · {c.size}<small>{c.industry}</small></span>
              <span><b>{score(first.fit?.score)}</b></span><small>{tab === 1 ? 'D-' + first.deadline : '공고 ' + jobs.length + '건'}</small>
            </button>
            <button className="company-heart" aria-pressed={liked} aria-label={c.name + ' 관심 기업'} disabled={busy}
              onClick={() => update('favorite', { id:c.id, selected:!liked })}><Heart size={19} fill={liked ? 'currentColor' : 'none'} /></button>
          </div>
          {open === key && <div className="account-detail">
            <strong>{c.product}</strong>
            {jobs.map(j => <div key={j.id} className="account-row">
              <b>{j.title} · {j.salary.toLocaleString()}만원 · D-{j.deadline} · {score(j.fit?.score)}</b>
              <p>{j.description}</p>
              <small>{j.fit ? j.fit.evidence.map(e => e.tag + ' (' + e.reason + ')').join(' · ') : Object.values(j.requirements).flat().join(' · ')}</small>
              {j.fit && j.fit.score == null && <p>확인할 조건　{[...j.fit.blocked,...j.fit.unknown].map(k => constraints[k]).join(', ') || '활동별 수행 항목'}</p>}
              <button className="text-action" onClick={() => navigate('/documents', { job:j.id })}>지원 서류 작성</button>
            </div>)}
            {me.profile && <button className="text-action" disabled={busy} onClick={() => run(async () => {
              const list = await api.call('similar?' + new URLSearchParams({ id:c.id, family:first.family }))
              setSimilar({ ...similar, [first.id]:list.slice(0,5) })
            })}>유사 기업 비교</button>}
            {similar[first.id]?.map(row => <p key={row.company}>{firms.find(f => f.id === row.company)?.name} · {row.similarity}% · {row.shared.join(', ')}</p>)}
            {similar[first.id]?.length === 0 && <p>비교할 기업이 없어요.</p>}
          </div>}
        </div>
      })}
    </Section>
  </div>
}
