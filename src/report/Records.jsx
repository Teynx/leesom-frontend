import { ChevronRight, LockKeyhole } from 'lucide-react'
import Section from './Section'
import { LineChart } from './Charts'
import { activityCount, costNames, initial, moodNames } from './data'

export function Timeline({ history, show }) {
  return <Section title="월별 활동" extra={<small>총 {activityCount(history.length - 1)}개 완료</small>}>
    <div className="timeline">
      {history.slice(1).map((month, i) => <button key={month.title} onClick={() => show({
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

export function Costs({ current }) {
  const total = current.costs.reduce((sum, cost) => sum + cost, 0)
  return <Section title="취업 준비 비용" extra={<small>예산 {won(500000)}</small>}>
    <div className="spending">
      <strong>{won(total)}</strong>남은 예산 {won(500000 - total)}
    </div>
    <ul className="costs">
      {current.costs.map((value, i) => <li key={costNames[i]}>
        {costNames[i]}<b>{won(value)}</b><small>{(value / total * 100).toFixed(1)}%</small>
      </li>)}
    </ul>
  </Section>
}

// Weekday activity levels, Monday to Friday, for the sample track.
const weeks = [
  '01210', '13122', '22112', '20212', '23131', '11222', '13222', '22303', '21321',
  '23412', '32332', '23433', '12232', '21213', '23324', '32232', '33123', '43234',
  '34443', '34344', '43344', '44234', '23334', '31233', '22432', '13220',
]
const monthStarts = [0, 4, 8, 13, 17, 22, 26]
const shades = ['#f0f3f2', '#d7ede3', '#9fd3bb', '#54af89', '#087551']

export function Activity({ period }) {
  const count = monthStarts[period]
  return <Section title="활동 현황">
    <div className="activity">
      <div className="heatmap" style={{ gridTemplateColumns: `20px repeat(${count}, 1fr)` }}>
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

export function Wellbeing({ history }) {
  const current = history.at(-1)
  return <Section title="마음 건강" className="wide wellbeing" extra={<small><LockKeyhole size={14} />나만 보기</small>}>
    <div className="wellbeing-body">
      <div>
        <div className="legend"><span>취업 스트레스</span><span>취업 자신감</span></div>
        <LineChart history={history} field="mood" />
      </div>
      <table>
        <thead><tr><th scope="col">항목</th><th scope="col">첫 진단</th><th scope="col">{history.length - 1}개월 차</th></tr></thead>
        <tbody>
          {moodNames.map((name, i) => <tr key={name}>
            <th scope="row">{name}</th><td>{initial.mood[i]}점</td><td>{current.mood[i]}점</td>
          </tr>)}
        </tbody>
      </table>
    </div>
  </Section>
}
