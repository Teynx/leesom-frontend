import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronDown } from 'lucide-react'
import Section from '../report/Section'
import { projectedFit } from '../companies/analysis'
import { budgets, comparisonPeriods, forecast, milestones, periodLabel, recommended, weeklyHours, won } from './forecast'
import { Comparison, Generating } from './Dialogs'
import './simulation.css'

function Setting({ label, value, options, format, change }) {
  return <label>
    <span>{label}</span>
    <select value={value} onChange={event => change(Number(event.target.value))}>
      {[...new Set([...options, value])].sort((a,b) => a - b).map(option => <option key={option} value={option}>{format(option)}</option>)}
    </select>
    <ChevronDown size={15} />
  </label>
}

function Controls({ plan, update }) {
  const { period, hours, budget } = plan
  const presets = <div className="switch">
    {milestones.slice(1).map(month =>
      <button key={month} aria-pressed={period === month} onClick={() => update({ period: month })}>
        {periodLabel(month)}{month === recommended && <em>추천</em>}
      </button>)}
  </div>
  return <Section title="취업 준비 기간" extra={presets} className="sim-controls">
    <div className="reading">
      <strong>{period}<small>개월</small></strong>
      <span>{period ? `주 ${hours}시간씩 약 ${hours * 4 * period}시간` : '현재 진단 결과'}</span>
    </div>
    <div className="sim-range">
      <input type="range" min="0" max="12" step="1" value={period} aria-label="취업 준비 기간"
        aria-valuetext={periodLabel(period)} style={{ '--progress': `${period / 12 * 100}%` }}
        onChange={event => update({ period: Number(event.target.value) })} />
      <div aria-hidden="true">{[0, 3, 6, 9, 12].map(month => <span key={month}>{periodLabel(month)}</span>)}</div>
    </div>
    <div className="actions sim-settings">
      <Setting label="주간 투자 시간" value={hours} options={weeklyHours}
        format={n => `${n}시간`} change={hours => update({ hours })} />
      <Setting label="준비 예산" value={budget} options={budgets} format={won} change={budget => update({ budget })} />
    </div>
  </Section>
}

const defaults = Array.from({ length: 13 }, (_, i) => forecast(i))

function useAnimatedForecast(period, projections) {
  const [frame, setFrame] = useState(projections[period])
  const previous = useRef(frame)
  useEffect(() => {
    const from = previous.current
    const to = projections[period]
    if (from === to) return
    const start = performance.now()
    const instant = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let id
    function animate(now) {
      const progress = instant ? 1 : Math.min(1, Math.max(0, now - start) / 400)
      const interpolate = (a, b) => Math.round(a + (b - a) * (1 - (1 - progress) ** 3))
      const next = { ...to, fit: to.fit.map((value, i) => interpolate(from.fit[i] ?? value, value)) }
      for (const key of ['score', 'rank', 'companies', 'jobs', 'cost']) {
        next[key] = interpolate(from[key], to[key])
      }
      previous.current = progress === 1 ? to : next
      setFrame(previous.current)
      if (progress < 1) id = requestAnimationFrame(animate)
    }
    id = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(id)
  }, [period, projections])
  return frame
}

function Summary({ plan, frame, result, initial }) {
  const remaining = plan.budget - result.cost
  const change = (amount, unit) => amount ? `+${amount}${unit}` : '–'
  return <Section title="예상 결과" className="summary sim-summary"
    extra={<small className={remaining < 0 ? 'sim-over' : ''}>
      {remaining < 0 ? `예산 ${won(-remaining)} 초과` : `남은 예산 ${won(remaining)}`}
    </small>}>
    <table aria-label="현재와 예상 결과 비교">
      <thead><tr><th scope="col">항목</th><th scope="col">현재</th>
        <th scope="col">{plan.period ? `${plan.period}개월 후` : '0개월'}</th><th scope="col">변화</th></tr></thead>
      <tbody>
        <tr><th scope="row">취업 경쟁력</th><td>{initial.score}점</td><td>{frame.score}점</td>
          <td>{change(frame.score - initial.score, '점')}</td></tr>
        <tr><th scope="row">직무 순위 (예상)</th><td>상위 {initial.rank}%</td><td>상위 {frame.rank}%</td>
          <td>{change(initial.rank - frame.rank, '%p')}</td></tr>
        <tr><th scope="row">추천 기업</th><td>{initial.companies}곳</td><td>{frame.companies}곳</td>
          <td>{change(frame.companies - initial.companies, '곳')}</td></tr>
        <tr><th scope="row">예상 준비 비용</th><td>0원</td><td>{frame.cost ? `${Math.round(frame.cost / 10000)}만원` : '0원'}</td>
          <td className={remaining < 0 ? 'sim-over' : ''}>{remaining < 0 ? '예산 초과' : '예산 내'}</td></tr>
      </tbody>
    </table>
  </Section>
}

function Opportunities({ period, frame, projections, initial }) {
  const [field, setField] = useState('companies')
  const unit = field === 'companies' ? '곳' : '건'
  const max = projections[12][field] || 1
  const filters = <div className="switch">
    <button aria-pressed={field === 'companies'} onClick={() => setField('companies')}>기업</button>
    <button aria-pressed={field === 'jobs'} onClick={() => setField('jobs')}>채용 공고</button>
  </div>
  return <Section title="기간별 추천 수" extra={filters}>
    <div className="reading">
      <strong>{frame[field]}<small>{unit}</small></strong>
      <span>{period ? `현재보다 ${frame[field] - initial[field]}${unit} 증가` : '현재 추천 수'}</span>
    </div>
    <div className="sim-bars">
      {comparisonPeriods(period).map(month => {
        const selected = month === period
        const value = projections[month][field]
        return <div key={selected ? 'selected' : month} className={selected ? 'selected' : undefined}>
          {periodLabel(month)}
          <div className="skill-bar"><span style={{ width: `${value / max * 100}%` }} /></div>
          <b>{selected ? frame[field] : value}{unit}</b>
        </div>
      })}
    </div>
  </Section>
}

function Fit({ frame, result, selected, navigate }) {
  return <Section title="관심 기업별 적합도"
    extra={<div className="legend"><span>현재</span><span>예상</span></div>}>
    <div className="sim-fit">
      {!selected.length && <button className="text-action" onClick={() => navigate('/companies')}>관심 기업 선택하기<ArrowRight size={16} /></button>}
      {selected.map((c,i) => <div key={c.name}>
        <b>{c.name}</b>
        <div>
          {[c.start, c.id ? result.fit[i] : projectedFit(c, result)].map((value, j) => <span className="pair" key={j}>
            <span><i style={{ width: `${value}%` }} /></span>{j ? c.id ? frame.fit[i] : projectedFit(c, frame) : value}%
          </span>)}
        </div>
        <em>+{(c.id ? frame.fit[i] : projectedFit(c, frame)) - c.start}%p</em>
      </div>)}
    </div>
  </Section>
}

function Advice({ plan, result, apply, projections, initial }) {
  const target = projections[recommended]
  const shortage = result.cost - plan.budget
  return <Section title="AI 추천 기간" className="wide evaluation"
    extra={<button className="text-action" onClick={apply}>6개월 적용<ArrowRight size={16} /></button>}>
    <p>직무 공모전부터 인턴까지 경험하려면 6개월을 추천해요. 주 {plan.hours}시간씩 준비하면
      취업 경쟁력은 {initial.score}점에서 {target.score}점으로, 예상 추천 기업은 {target.companies}곳이에요.</p>
    {plan.hours < 15 && <p>주 {plan.hours}시간이라면 기초 실습과 공모전을 먼저 준비하고 인턴 일정은 뒤로 미뤄 보세요.</p>}
    {shortage > 0 && <p className="sim-over">{plan.period}개월 과정에는 예산보다 {won(shortage)}이 더 필요해요. 유료 강의를 무료 강의로 바꿔 보세요.</p>}
  </Section>
}

export default function Simulation({ caption, selected, navigate, plan, setPlan, createTrack, projections = defaults, busy, extra, testAccount }) {
  const [dialog, setDialog] = useState(null)
  const { period } = plan
  const result = projections[period]
  const frame = useAnimatedForecast(period, projections)
  const initial = projections[0]
  const update = changes => setPlan({ ...plan, ...changes })
  const close = () => setDialog(null)

  return <main className="report simulation">
    <div className="page-title">
      <div><h1>성장 시뮬레이션</h1><p>{caption}</p>
        {testAccount && <p>테스트 계정은 트랙을 만들면 6개월 활동과 지원 서류 예시가 저장되고 성장 리포트가 열려요.</p>}
      </div>
      <div className="actions">
        <button className="sim-compare" onClick={() => setDialog('compare')}>기간별 상세 비교</button>
        <button disabled={!period || busy} onClick={() => setDialog('generate')}>
          {period ? `${testAccount ? 6 : period}개월 성장 트랙 생성` : '기간을 선택하세요'}<ArrowRight size={16} />
        </button>
      </div>
    </div>
    <div className="report-grid">
      <Controls plan={plan} update={update} />
      <Summary initial={initial} plan={plan} result={result} frame={frame} />
      <Opportunities initial={initial} projections={projections} period={period} frame={frame} />
      <Fit selected={selected} navigate={navigate} frame={frame} result={result} />
      {extra}
      <Advice initial={initial} projections={projections} plan={plan} result={result} apply={() => { update({ period: recommended }); window.scrollTo({ top: 0 }) }} />
    </div>
    {dialog === 'compare' && <Comparison projections={projections} selected={selected} period={period} close={close} />}
    {dialog === 'generate' && <Generating count={selected.length} close={close} createTrack={() => { close(); createTrack() }} />}
  </main>
}
