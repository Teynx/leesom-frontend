import { Check } from 'lucide-react'
import { companies, initial, months, skillNames } from '../report/data'
import './example.css'

function Skills() {
  return <div className="example-list">
    <div className="example-summary">
      <strong>상위 {initial.rank}%</strong>
      <span>종합 점수 <b>{initial.score}점</b></span>
    </div>
    {[2, 3, 1, 5].map(index => <div className="example-row" key={index}>
      {skillNames[index]}
      <div className="example-bar"><span style={{ width: initial.skills[index] + '%' }} /></div>
      <b>{initial.skills[index]}</b>
    </div>)}
  </div>
}

function Matches() {
  return <div className="example-list">
    <div className="example-summary">
      <strong>추천 기업 {initial.companies}곳</strong>
      <span>직무 적합도</span>
    </div>
    {companies.map(([name, industry], i) => <div className="example-row" key={name}>
      {name}<small>{industry}</small><b>{initial.fit[i]}%</b>
    </div>)}
  </div>
}

function Forecast() {
  return <svg className="example-growth" viewBox="0 0 500 300" role="img" aria-label="현재 68점, 3개월 후 76점, 6개월 후 85점">
    {[56, 116, 176, 236].map(y => <path key={y} d={'M8 ' + y + 'H492'} stroke="#dce4df" strokeDasharray="4 5" />)}
    <path d="M48 214L250 150L452 78V236H48Z" fill="var(--mint)" />
    <path d="M48 214L250 150L452 78" fill="none" stroke="var(--green)" strokeWidth="4" />
    {[[48, 214], [250, 150], [452, 78]].map(([x, y], i) => <g key={x}>
      <text x={x} y="282" textAnchor="middle" fontSize="23" fill="var(--muted)">{i ? i * 3 + '개월' : '현재'}</text>
      <circle cx={x} cy={y} r="6" fill={i === 2 ? 'var(--green)' : 'white'} stroke="var(--green)" strokeWidth="3" />
      <text x={x} y={y - 23} textAnchor="middle" fill={i === 2 ? 'var(--deep)' : 'var(--text)'} fontSize="32" fontWeight="680">
        {months[i * 3].score}점
      </text>
    </g>)}
  </svg>
}

const milestones = [1, 3, 5, 6].map(month => ({ month, activity: months[month].activities[0] }))

function Timeline() {
  return <div className="example-list">
    {milestones.map(({ month, activity }, i) => <div className="example-row" key={month}>
      <small>{month}개월 차</small>{activity[0]}
      {i < 3 ? <Check size={18} aria-label="완료" /> : <b>진행 중</b>}
    </div>)}
  </div>
}

function Resume() {
  return <div className="example-list">
    <div className="example-summary"><strong>김민지</strong><span>콘텐츠 마케팅</span></div>
    {milestones.slice(1).map(({ month, activity }) => <div className="example-entry" key={month}>
      {activity[0]}<small>{activity[1]}</small>
    </div>)}
  </div>
}

const scenes = [
  { title: '나의 취업 경쟁력', Graphic: Skills,
    description: ['같은 직무를 준비하는 사람들과 비교해', '내 강점과 부족한 부분을 확인해 보세요.'] },
  { title: '나와 맞는 기업', Graphic: Matches,
    description: ['내 경험을 살릴 수 있는 기업을 찾고', '채용 조건과 얼마나 맞는지 살펴보세요.'] },
  { title: '6개월 후 예상 경쟁력', Graphic: Forecast,
    description: ['지금부터 6개월 동안 준비하면', '내 점수가 얼마나 오를지 알아보세요.'] },
  { title: '나의 취업 준비 계획', Graphic: Timeline,
    description: ['무엇부터 시작할지 고민된다면', '한 달씩 나눠서 준비 계획을 세워 보세요.'] },
  { title: '이력서 미리보기', Graphic: Resume,
    description: ['공모전부터 인턴십까지,', '기록해 둔 활동을 이력서에 담아 보세요.'] },
]

export function ExampleDescription({ position }) {
  const { description } = scenes[position % scenes.length]
  return <p className="visit-description" key={position}>{description[0]}<br />{description[1]}</p>
}

export default function ReportExample({ position, setScene, setHover }) {
  const scene = position % scenes.length
  const { title, Graphic } = scenes[scene]
  return <section className="visit-example" aria-label="기능 미리보기"
    onPointerEnter={event => { if (event.pointerType === 'mouse') setHover(true) }}
    onPointerLeave={() => setHover(false)}>
    <div className="example-stage">
      <div className="example-heading">
        <h2>{title}</h2>
        <small>예시 {String(scene + 1).padStart(2, '0')} / {String(scenes.length).padStart(2, '0')}</small>
      </div>
      <div className="example-art" key={scene}><Graphic /></div>
    </div>
    <div className="example-controls">
      {scenes.map(({ title: label }, i) => <button key={label} aria-label={label} aria-pressed={i === scene} onClick={() => setScene(i)}>
        <span />
      </button>)}
    </div>
  </section>
}
