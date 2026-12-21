import { ArrowRight, Check, Pause, Play } from 'lucide-react'
import { companies, initial, months, skillNames } from '../report/data'
import { Score } from '../track/Dialogs'
import './example.css'

const final = months[6]
const labels = ['현재', '3개월', '6개월']

function Forecast() {
  return <svg className="example-growth" viewBox="0 0 500 326" role="img" aria-label="현재 68점, 3개월 후 76점, 6개월 후 85점">
    <defs>
      <pattern id="forecast-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
        <path d="M0 0V7" stroke="currentColor" strokeWidth="1.5" opacity=".19" />
      </pattern>
    </defs>
    {[112, 167, 222, 277].map(y => <path key={y} d={'M18 ' + y + 'H482'} stroke="#dce4df" strokeDasharray="3 5" />)}
    <path className="example-area" d="M50 237C128 237 178 179 250 179S381 99 450 99V277H50Z" fill="url(#forecast-hatch)" />
    <path className="example-line" pathLength="1" d="M50 237C128 237 178 179 250 179S381 99 450 99"
      fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
    {[[50,237],[250,179],[450,99]].map(([x,y], i) => <g key={x}>
      <text x={x} y="310" textAnchor="middle" fontSize="18" fill="#61736a">{labels[i]}</text>
      <g className="example-point" style={{ animationDelay: i * .42 + 's' }}>
        <path d={'M'+ x +' '+ y +'V277'} stroke="currentColor" strokeDasharray="4 5" opacity=".5" />
        {i === 2 && <circle cx={x} cy={y} r="21" fill="currentColor" opacity=".12" />}
        <circle cx={x} cy={y} r={i === 2 ? 9 : 6} fill={i === 2 ? 'currentColor' : 'white'} stroke="currentColor" strokeWidth="3.5" />
        {i < 2 ? <text x={x} y={y-21} textAnchor="middle" fill="#344d43" fontSize="26" fontWeight="650">{months[i*3].score}점</text> :
          <text x="479" y="64" textAnchor="end" fill="currentColor" fontWeight="730" fontSize="76" letterSpacing="-4">
            {final.score}<tspan fontSize="32" dx="5" letterSpacing="-1">점</tspan>
          </text>}
      </g>
    </g>)}
  </svg>
}

function Matches() {
  return <div className="example-list">
    <div className="example-value">{initial.companies}<small>곳</small><ArrowRight />
      <Score from={initial.companies} to={final.companies} unit={<small>곳</small>} /></div>
    {companies.map(([name], i) => <div className="example-row" key={name} style={{ '--i': i }}>
      {name}<b>{final.fit[i]}%</b>
    </div>)}
  </div>
}

const milestones = [1, 3, 5, 6].map(i => months[i].activities[0][0])
function Timeline() {
  return <div className="example-list example-timeline">
    {milestones.map((name, i) => <div className="example-row" key={name} style={{ '--i': i }}>
      <span>{i < 3 && <Check size={16} strokeWidth={3} />}</span>{name}
    </div>)}
  </div>
}

function Resume() {
  return <div className="example-paper">
    <strong>이력서</strong>
    <div className="example-paper-lines" />
    <b>주요 활동</b>
    {milestones.slice(1).map((name, i) => <div key={name} className="example-row" style={{ '--i': i }}>{name}</div>)}
  </div>
}

function Skills() {
  return <div className="example-list">
    <div className="example-value"><Score from={0} to={initial.score} unit={<small>점</small>} /></div>
    {[3,2,1,5].map((index, i) => <div className="example-row" key={index} style={{ '--i': i }}>
      {skillNames[index]}<div><span style={{ width: initial.skills[index] + '%' }} /></div><b>{initial.skills[index]}</b>
    </div>)}
  </div>
}

const scenes = [
  ['6개월 후 내 경쟁력', Forecast],
  ['나와 맞는 기업', Matches],
  ['나만의 성장 계획', Timeline],
  ['활동 기록으로 이력서 완성', Resume],
  ['내 경쟁력 분석', Skills],
]

export default function ReportExample({ scene: position, setScene, playing, setPlaying, running, setHover }) {
  const scene = position % scenes.length
  const [title, Graphic] = scenes[scene]
  return <section className="visit-example" aria-label="기능 미리보기"
    onPointerEnter={event => { if (event.pointerType === 'mouse') setHover(true) }}
    onPointerLeave={() => setHover(false)}
    onFocus={event => { if (event.target.matches(':focus-visible')) setPlaying(false) }}>
    <div className="example-stage" key={scene}>
      <div className="example-art"><Graphic /></div>
      <h2>{title}</h2>
    </div>
    <div className="example-controls">
      {scenes.map(([label], i) => <button key={label} aria-label={label} aria-pressed={i === scene} onClick={() => setScene(i)}>
        <span>{i === scene && <i className={running ? 'running' : ''} />}</span>
      </button>)}
      <button aria-label={playing ? '자동 넘김 정지' : '자동 넘김 시작'} onClick={() => setPlaying(!playing)}>
        {playing ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
      </button>
    </div>
  </section>
}
