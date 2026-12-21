import { useState } from 'react'
import { ChevronRight, Info } from 'lucide-react'
import Section from './Section'
import { companies, initial, skillNames } from './data'
import './charts.css'

function Switch({ options, value, onChange }) {
  return <div className="switch">
    {Object.entries(options).map(([key, label]) =>
      <button key={key} aria-pressed={value === key} onClick={() => onChange(key)}>{label}</button>
    )}
  </div>
}

function Legend({ before = '첫 진단', after = '현재' }) {
  return <div className="legend"><span>{before}</span><span>{after}</span></div>
}

export function Skills({ current }) {
  return <Section title="역량별 점수" extra={<Legend />}>
    <div className="skill-list">
      {skillNames.map((name, i) => <div key={name}>
        {name}
        <div className="skill-bar" aria-hidden="true">
          <span style={{ width: `${current.skills[i]}%` }} />
          <i style={{ left: `${initial.skills[i]}%` }} />
        </div>
        <span>{initial.skills[i]}</span><b>{current.skills[i]}</b>
      </div>)}
    </div>
  </Section>
}

const axes = {
  score: [90, 80, 70, 60],
  rank: [10, 20, 30, 40, 50],
  mood: [90, 80, 70, 60, 50, 40],
}

export function LineChart({ history, field }) {
  const [active, setActive] = useState(null)
  const ticks = axes[field]
  const mood = field === 'mood'
  const series = mood ? [history.map(m => m.mood[0]), history.map(m => m.mood[1])] : [history.map(m => m[field])]
  const x = i => i * 100 / (history.length - 1)
  const y = value => (value - ticks[0]) * 100 / (ticks.at(-1) - ticks[0])
  const item = history[active]
  const label = i => i ? `${i}개월` : '첫 진단'
  const reading = month => mood ? `스트레스 ${month.mood[0]}점 · 자신감 ${month.mood[1]}점`
    : field === 'rank' ? `상위 ${month.rank}%` : `취업 경쟁력 ${month.score}점`

  return <div className="line-chart">
    {ticks.map(tick => <div className="grid-line" key={tick} style={{ top: `${y(tick)}%` }}>
      <span>{tick}{field === 'rank' && '%'}</span>
    </div>)}
    {series.map((values, j) => <div className={mood && !j ? 'series stress' : 'series'} key={j} aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
          fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      {values.map((value, i) =>
        <i key={i} className={active === i ? 'active' : ''} style={{ left: `${x(i)}%`, top: `${y(value)}%` }}>
          {!mood && <span>{value}{field === 'rank' && '%'}</span>}
        </i>
      )}
    </div>)}
    {history.map((month, i) => <button key={i} aria-label={`${label(i)} ${reading(month)}`}
      style={{ left: `${x(i)}%`, width: `${Math.min(14, x(1))}%` }}
      onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)}
      onFocus={() => setActive(i)} onBlur={() => setActive(null)}
      onClick={() => setActive(i)} onKeyDown={event => { if (event.key === 'Escape') setActive(null) }}>
      <span>{label(i)}</span>
    </button>)}
    {item && <div role="tooltip" className="tooltip" style={{ left: `clamp(60px, ${x(active)}%, 100% - 80px)`, top: `${y(series[0][active])}%` }}>
      <b>{label(active)} · {reading(item)}</b>
      {!mood && item.activities.map(([title]) => <div key={title}>{title}</div>)}
      {active > 0 && field === 'score' && <div>{active === 1 ? '첫 진단' : '전월'} 대비 +{item.score - history[active - 1].score}점</div>}
    </div>}
  </div>
}

export function Trend({ history }) {
  const [field, setField] = useState('score')
  const rank = field === 'rank'
  const current = history.at(-1)
  const help = rank ? '같은 직무를 준비하는 사람들 중 상위 몇 퍼센트에 드는지 표시해요.' : '희망 직무에 필요한 여섯 가지 역량을 종합한 점수예요. 만점은 100점이에요.'
  const title = <>취업 경쟁력<button className="info" aria-label={help}>
    <Info size={15} /><span role="tooltip">{help}</span>
  </button></>
  return <Section title={title} className="trend"
    extra={<Switch options={{ score: '점수', rank: '순위' }} value={field} onChange={setField} />}>
    <div className="reading">
      <strong>{rank ? <><small>상위 </small>{current.rank}<small>%</small></> : <>{current.score}<small>점</small></>}</strong>
      <span>첫 진단보다 {rank ? `${initial.rank - current.rank}%p` : `${current.score - initial.score}점`} 상승</span>
    </div>
    <LineChart history={history} field={field} />
  </Section>
}

export function Opportunities({ history }) {
  const [field, setField] = useState('companies')
  const unit = field === 'companies' ? '곳' : '건'
  const max = Math.ceil(history.at(-1)[field] / 10) * 10
  return <Section title="월별 추천 수" className="opportunities"
    extra={<Switch options={{ companies: '기업', jobs: '채용 공고' }} value={field} onChange={setField} />}>
    <Legend before="기존" after="신규" />
    <div className="columns">
      {history.map((month, i) => {
        const old = i ? history[i - 1][field] : month[field]
        return <div key={i} title={`기존 ${old}${unit} · 신규 ${month[field] - old}${unit}`}>
          <b>{month[field]}</b>
          <div className="bar" style={{ height: `${month[field] / max * 85}%` }}>
            <div style={{ height: `${old / month[field] * 100}%` }} />
          </div>
          <small>{i ? `${i}개월` : '첫 진단'}</small>
        </div>
      })}
    </div>
  </Section>
}

export function CompanyFit({ current, show }) {
  return <Section title="관심 기업별 적합도" extra={<Legend />}>
    <div className="company-list">
      {companies.map(([name, sector, advice], i) => <button key={name} onClick={() => show({
        title: name,
        content: <><p>{sector} · 마케팅</p><h3>직무 적합도</h3><strong>{initial.fit[i]}% → {current.fit[i]}%</strong><h3>지원 전략</h3><p>{advice}</p></>,
      })}>
        <b>{name}</b>
        <span>{[initial.fit[i], current.fit[i]].map((value, j) => <span className="pair" key={j}>
          <span><i style={{ width: `${value}%` }} /></span>{value}%
        </span>)}</span>
        <ChevronRight size={16} />
      </button>)}
    </div>
  </Section>
}
