// Account data uses the same section order, markup and styles as the fixed presentation report.
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronDown, ChevronRight, Download, Info, LockKeyhole, X } from 'lucide-react'
import { averageFit, skillNames, costNames, moodNames } from '../report/data'
import Section from '../report/Section'
import { identity } from '../profile/model'

function Summary({ period, current, initial }) {
  return <Section title="진단 요약" className="summary">
    <table>
      <thead><tr><th scope="col">항목</th><th scope="col">첫 진단</th><th scope="col">{period}개월 차</th></tr></thead>
      <tbody>
        <tr><th scope="row">직무 순위 (예상)</th><td>상위 {initial.rank}%</td><td>상위 {current.rank}%</td></tr>
        <tr><th scope="row">추천 기업</th><td>{initial.companies}곳</td><td>{current.companies}곳</td></tr>
        <tr><th scope="row">추천 채용 공고</th><td>{initial.jobs}건</td><td>{current.jobs}건</td></tr>
        <tr><th scope="row">관심 기업 평균 적합도</th><td>{initial.fit.length ? averageFit(initial)+'%' : '–'}</td><td>{current.fit.length ? averageFit(current)+'%' : '–'}</td></tr>
      </tbody>
    </table>
  </Section>
}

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

function Skills({ current, initial }) {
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
  score: [100,75,50,25,0],
  rank: [0,25,50,75,100],
  mood: [100,75,50,25,0],
}

function LineChart({ history, field }) {
  const [active, setActive] = useState(null)
  const ticks = axes[field]
  const mood = field === 'mood'
  const series = mood ? [history.map(m => m.mood[0]), history.map(m => m.mood[1])] : [history.map(m => m[field])]
  const x = i => i * 100 / Math.max(1,history.length - 1)
  const y = value => (value - ticks[0]) * 100 / (ticks.at(-1) - ticks[0])
  const item = history[active]
  const label = i => mood ? history[i].month+'개월' : i ? `${i}개월` : '첫 진단'
  const reading = month => mood ? `스트레스 ${month.mood[0]}점 · 자신감 ${month.mood[1]}점`
    : field === 'rank' ? `상위 ${month.rank}%` : `취업 경쟁력 ${month.score}점`

  return <div className="chart-scroll" style={{'--plot-width':history.length*43+'px'}}><div className="line-chart">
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
  </div></div>
}

function Trend({ history }) {
  const [field, setField] = useState('score')
  const initial = history[0]
  const rank = field === 'rank'
  const current = history.at(-1)
  const help = rank ? '준비도 점수를 역순으로 표시한 시연용 추정치예요.' : '진단 점수에 완료한 활동별 성장 점수를 더해요. 만점은 100점이에요.'
  const title = <>취업 경쟁력<button className="info" aria-label={help}>
    <Info size={15} /><span role="tooltip">{help}</span>
  </button></>
  return <Section title={title} className="trend"
    extra={<Switch options={{ score: '점수', rank: '예상 순위' }} value={field} onChange={setField} />}>
    <div className="reading">
      <strong>{rank ? <><small>상위 </small>{current.rank}<small>%</small></> : <>{current.score}<small>점</small></>}</strong>
      <span>첫 진단보다 {rank ? `${initial.rank - current.rank}%p` : `${current.score - initial.score}점`} 상승</span>
    </div>
    <LineChart history={history} field={field} />
  </Section>
}

function Opportunities({ history }) {
  const [field, setField] = useState('companies')
  const unit = field === 'companies' ? '곳' : '건'
  const max = Math.max(1,...history.map(m=>m[field]))
  return <Section title="월별 추천 수" className="opportunities"
    extra={<Switch options={{ companies: '기업', jobs: '채용 공고' }} value={field} onChange={setField} />}>
    <Legend before="기존" after="신규" />
    <div className="chart-scroll" style={{'--plot-width':history.length*48+'px'}}><div className="columns">
      {history.map((month, i) => {
        const old = i ? history[i - 1][field] : month[field]
        return <div key={i} title={`기존 ${old}${unit} · 신규 ${month[field] - old}${unit}`}>
          <b>{month[field]}</b>
          <div className="bar" style={{ height: `${month[field] / max * 85}%` }}>
            <div style={{ height: `${old / (month[field] || 1) * 100}%` }} />
          </div>
          <small>{i ? `${i}개월` : '첫 진단'}</small>
        </div>
      })}
    </div></div>
  </Section>
}

function CompanyFit({ current, show, initial, companies }) {
  return <Section title="관심 기업별 적합도" extra={<Legend />}>
    <div className="company-list">
      {!companies.length && <p>기업 탐색에서 관심 기업을 선택해 주세요.</p>}
      {companies.map(({name, industry:sector, strategy:advice}, i) => <button key={name} onClick={() => show({
        title: name,
        content: <><p>{sector}</p><h3>직무 적합도</h3><strong>{initial.fit[i]}% → {current.fit[i]}%</strong><h3>지원 전략</h3><p>{advice}</p></>,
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
function Timeline({ history, show }) {
  return <Section title="월별 활동" extra={<small>총 {history.at(-1).completed.length}개 완료</small>}>
    <div className="timeline">
      {history.slice(1).map((month, i) => <button key={i} onClick={() => show({
        title: `${i + 1}개월 차 활동 기록`,
        content: <>
          <p>취업 경쟁력 {month.score}점 · 전월 대비 +{month.score - history[i].score}점</p>
          {month.activities.map(([title, result]) => <div key={title}><h3>{title}</h3><p>결과물 · {result}</p></div>)}
        </>,
      })}>
        <span>{i + 1}개월 차</span><b>{month.title}</b><ChevronRight size={16} />
      </button>)}
    </div>
  </Section>
}

const won = value => value.toLocaleString('ko-KR') + '원'

function Costs({ current, budget }) {
  const total = current.costs.reduce((sum, cost) => sum + cost, 0)
  return <Section title="취업 준비 비용" extra={<small>예산 {won(budget)}</small>}>
    <div className="spending">
      <strong>{won(total)}</strong>남은 예산 {won(budget - total)}
    </div>
    <ul className="costs">
      {current.costs.map((value, i) => <li key={costNames[i]}>
        {costNames[i]}<b>{won(value)}</b><small>{(value / (total || 1) * 100).toFixed(1)}%</small>
      </li>)}
    </ul>
  </Section>
}

const shades = ['#f0f3f2', '#d7ede3', '#9fd3bb', '#54af89', '#087551']

function Activity({ period, current }) {
  const monthStarts = Array.from({length:period+1},(_,i)=>Math.round(i*52/12))
  const count = monthStarts[period]
  const days = Array.from({length:count},()=>Array(5).fill(0))
  for (const task of current.completed) {
    const start = new Date(task.record.start)
    const end = new Date(task.record.end)
    if (task.record.end.length === 7) end.setUTCMonth(end.getUTCMonth()+1,0)
    const offset = (start.getUTCDay()+6)%7
    for (let i=monthStarts[task.month-1];i<monthStarts[task.month];i++) {
      for (let j=0;j<5;j++) {
        const date = new Date(start)
        date.setUTCDate(start.getUTCDate()-offset+(i-monthStarts[task.month-1])*7+j)
        if (date>=start && date<=end) days[i][j] = Math.min(4,days[i][j]+1)
      }
    }
  }
  const weeks = days.map(week=>week.join(''))
  return <Section title="활동 현황">
    <div className="activity">
      <div className="heatmap" style={{ '--calendar-width':20+count*10+'px', gridTemplateColumns: `20px repeat(${count}, 1fr)` }}>
        {monthStarts.slice(0, period).map((index, i) =>
          <span key={i} style={{ gridColumn: `${index + 2} / span 3`, gridRow: 1 }}>{i + 1}월</span>)}
        {['월', '화', '수', '목', '금'].map((day, i) =>
          <span key={day} style={{ gridRow: i + 2, gridColumn: 1 }}>{day}</span>)}
        {weeks.slice(0, count).map((week, i) => week.split('').map((level, j) =>
          <i key={`${i}-${j}`} title={`${i + 1}주 차 · 활동량 ${level}/4`}
            style={{ background: shades[level], gridColumn: i + 2, gridRow: j + 2 }} />))}
      </div>
    </div>
    <div className="scale">활동 적음{shades.map(color => <i key={color} style={{ background: color }} />)}활동 많음</div>
  </Section>
}

function Wellbeing({ history }) {
  history = history.map((m,month)=>({...m,month})).filter(m=>m.mood)
  if (!history.length) return <Section title="마음 건강" className="wide wellbeing"><p>트랙에서 이번 달 컨디션을 기록하면 변화를 볼 수 있어요.</p></Section>
  const initial = history[0]
  const current = history.at(-1)
  return <Section title="마음 건강" className="wide wellbeing" extra={<small><LockKeyhole size={14} />나만 보기</small>}>
    <div className="wellbeing-body">
      <div>
        <div className="legend"><span>취업 스트레스</span><span>취업 자신감</span></div>
        <LineChart history={history} field="mood" />
      </div>
      <table>
        <thead><tr><th scope="col">항목</th><th scope="col">첫 기록</th><th scope="col">{current.month}개월 차</th></tr></thead>
        <tbody>
          {moodNames.map((name, i) => <tr key={name}>
            <th scope="row">{name}</th><td>{initial.mood[i]}점</td><td>{current.mood[i]}점</td>
          </tr>)}
        </tbody>
      </table>
    </div>
  </Section>
}
function Detail({ detail, close }) {
  const ref = useRef(null)
  useEffect(() => { ref.current.showModal() }, [])
  return <dialog ref={ref} onClose={close} aria-labelledby="detail-title"
    onClick={event => { if (event.target === ref.current) ref.current.close() }}>
    <div>
      <div className="section-heading">
        <h2 id="detail-title">{detail.title}</h2>
        <button aria-label="닫기" onClick={() => ref.current.close()}><X /></button>
      </div>
      {detail.content}
    </div>
  </dialog>
}

export default function PersonalReport({ model, profile, navigate }) {
  const { history:months, initial, selected, plan } = model
  const [period, setPeriod] = useState(months.length - 1)
  const [detail, setDetail] = useState(null)
  const current = months[period] ?? months.at(-1)
  const history = months.slice(0, period + 1)

  return <main className="report personal-report">
    <div className="page-title">
      <div><h1>성장 리포트</h1><p>{identity(profile)}</p></div>
      <div className="actions">
        <label>
          <select aria-label="리포트 기간" value={period} onChange={event => setPeriod(Number(event.target.value))}>
            {months.slice(1).map((_, i) => <option value={i + 1} key={i}>{i + 1}개월 차까지</option>).reverse()}
          </select>
          <ChevronDown size={15} />
        </label>
        <button onClick={() => window.print()}><Download size={16} />리포트 저장</button>
      </div>
    </div>
    <div className="report-grid">
      <Trend history={history} />
      <Summary initial={initial} period={period} current={current} />
      <Skills initial={initial} current={current} />
      <Timeline history={history} show={setDetail} />
      <Opportunities history={history} />
      <CompanyFit companies={selected} initial={initial} current={current} show={setDetail} />
      <Costs budget={plan?.budget ?? profile.budget} current={current} />
      <Activity current={current} period={period} />
      <Wellbeing history={history} />
      <Section title="지원 서류 준비" className="wide evaluation" extra={<button className="text-action" onClick={()=>navigate('/documents')}>지원 서류 작성<ArrowRight size={16} /></button>}>
        <p>{current.completed.length ? current.completed.at(-1).activity.name + '에서 맡은 역할과 성과를 지원 서류에 담아 보세요.' : '프로필의 경험과 트랙에서 완료한 활동을 활용할 수 있어요.'}</p>
        <p className="roles"><b>희망 직무</b>{profile.job}</p>
      </Section>
    </div>
    {detail && <Detail detail={detail} close={() => setDetail(null)} />}
  </main>
}
