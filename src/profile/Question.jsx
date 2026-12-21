import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { skillsFor } from '../diagnosis/quick'
const none = '해당 없음'

export default function Question({ question, answers, choose, next, back, compact }) {
  const { key, title, multiple } = question
  let options = question.options ?? skillsFor(answers.job)
  if (key === 'outcome') options = options.slice(0, answers.experience + 1)
  const value = answers[key]
  return <section className="visit-question">
    {!compact && <h1>{title}</h1>}
    <div className="visit-options">
      {multiple ? [...options, none].map(option => {
        const active = value.includes(option)
        function toggle() {
          if (active) choose(value.filter(item => item !== option))
          else choose(option === none ? [none] : [...value.filter(item => item !== none), option])
        }
        return <button key={option} aria-pressed={active} onClick={toggle}>
          {option}<span>{active && <Check size={16} />}</span>
        </button>
      }) : options.map((option, i) =>
        <button key={option} aria-pressed={value === i} onClick={() => choose(i)}>
          {option}<span className="visit-radio" />
        </button>)}
    </div>
    <div className="visit-nav">
      <button onClick={back}><ArrowLeft size={17} />이전</button>
      {multiple && <button className="visit-primary" disabled={!value.length} onClick={next}>
        다음<ArrowRight size={17} />
      </button>}
    </div>
  </section>
}

