import { useEffect, useRef, useState } from 'react'
import { Check, Circle, CircleDot, X } from 'lucide-react'
import { projectedFit } from '../companies/analysis'
import { comparisonPeriods, forecast, periodLabel, won } from './forecast'

const rows = [
  ['취업 경쟁력', m => `${m.score}점`],
  ['직무 순위 (예상)', m => `상위 ${m.rank}%`],
  ['추천 기업', m => `${m.companies}곳`],
  ['추천 채용 공고', m => `${m.jobs}건`],
  ['TOEIC (예시)', m => `${m.toeic}점`],
  ['추가 공모전', m => `${m.contests}회`],
  ['추가 자격증', m => `${m.certificates}개`],
  ['추가 인턴', m => `${m.internships}회`],
  ['예상 준비 비용', m => won(m.cost)],

]

function Modal({ title, close, children, className }) {
  const ref = useRef(null)
  useEffect(() => { ref.current.showModal() }, [])
  return <dialog ref={ref} className={className} aria-labelledby="sim-title" onClose={close}
    onClick={event => { if (event.target === ref.current) ref.current.close() }}>
    <div>
      <div className="section-heading">
        <h2 id="sim-title">{title}</h2>
        <button aria-label="닫기" onClick={() => ref.current.close()}><X /></button>
      </div>
      {children}
    </div>
  </dialog>
}

export function Comparison({ selected, period, close, projections }) {
  const allRows = [...rows, ...selected.map((c,i) => [c.name + ' 적합도', m => (c.id ? m.fit[i] : projectedFit(c, m)) + '%'])]
  const points = comparisonPeriods(period).map(n => projections?.[n] ?? forecast(n))
  const highlight = point => point.period === period ? 'selected' : undefined
  return <Modal title="기간별 상세 비교" close={close} className="sim-table">
    <div className="sim-scroll" tabIndex={0} role="region" aria-label="준비 기간별 예상 지표">
      <table>
        <thead><tr>
          <th scope="col">항목</th>
          {points.map(point => <th key={point.period} className={highlight(point)} scope="col">
            {periodLabel(point.period)}
          </th>)}
        </tr></thead>
        <tbody>{allRows.map(([name, format]) => <tr key={name}>
          <th scope="row">{name}</th>
          {points.map(point => <td key={point.period} className={highlight(point)}>{format(point)}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
  </Modal>
}

export function Generating({ count, close, createTrack }) {
  const steps = ['희망 직무의 핵심 역량 분석', count ? `관심 기업 ${count}곳의 공통 조건 분석` : '추천 기업의 공통 조건 분석', '활동 일정 및 예산 조정', '맞춤형 성장 로드맵 구성']
  const [step, setStep] = useState(0)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (step === steps.length) createTrack()
      else setStep(step + 1)
    }, step === steps.length ? 350 : 600)
    return () => clearTimeout(timer)
  }, [step, createTrack, steps.length])

  return <Modal title="성장 트랙 생성" close={close} className="sim-loading">
    <img src="/favicon.svg" width="42" height="42" alt="" />
    <ol aria-live="polite">
      {steps.map((label, i) => {
        const Icon = i < step ? Check : i === step ? CircleDot : Circle
        return <li key={label} className={i <= step ? 'selected' : undefined} aria-current={i === step ? 'step' : undefined}>
          <Icon size={16} />{label}
        </li>
      })}
    </ol>
  </Modal>
}
