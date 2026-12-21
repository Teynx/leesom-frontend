import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { Panel, Score } from '../track/Dialogs'
import { credentials, experienceLabels, outcomeLabels, portfolioLabels, quickReport, skillsFor } from '../diagnosis/quick'
import ReportRows from '../diagnosis/ReportRows'
import Welcome from './Welcome'
import './onboarding.css'

const none = '해당 없음'
const initial = { job: '', skills: [], credentials: [] }

function responses(answers) {
  return { ...answers, skills: answers.skills.filter(s => s !== none),
    credentials: answers.credentials.filter(s => s !== none) }
}

const questions = [
  { key: 'experience', title: '직무와 관련된 경험이 몇 개 있나요?', options: experienceLabels },
  { key: 'outcome', title: '그중 성과를 설명할 수 있는 경험은 몇 개인가요?', options: outcomeLabels },
  { key: 'skills', title: '어떤 기술과 도구를 다룰 수 있나요?', multiple: true },
  { key: 'credentials', title: '보유한 어학 성적이나 자격증이 있나요?', options: credentials, multiple: true },
  { key: 'portfolio', title: '포트폴리오를 제출할 수 있나요?', options: portfolioLabels },
]

function Question({ question, answers, choose, next, back }) {
  const { key, title, multiple } = question
  let options = question.options ?? skillsFor(answers.job)
  if (key === 'outcome') options = options.slice(0, answers.experience + 1)
  const value = answers[key]
  return <section className="visit-question">
    <h1>{title}</h1>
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

function Result({ answers, signup, returning, retry, edit }) {
  const { score, items, priorities } = quickReport(responses(answers))
  const first = priorities[0]
  const second = priorities[1] ?? items.find(item => item !== first)
  return <section className="visit-result">
    <h1>{answers.job} 취업 준비도</h1>
    <div className="visit-score" aria-label={score + '점'}>
      <Score from={0} to={score} unit={<small>점</small>} />
    </div>
    <div className="visit-scale" aria-hidden="true">
      <div style={{ width: score + '%' }} /><span>0</span><span>100</span>
    </div>
    <ReportRows items={first ? [first, second] : items.slice(0, 2)} />
    <p>{first ? <><em>{first.label}</em>에서 {first.max - first.points}점을 더 채울 수 있어요.</> : '모든 항목에서 만점을 받았어요.'}</p>
    <button className="visit-primary" onClick={signup}>
      {returning ? '로그인하고 전체 결과 보기' : '가입하고 전체 결과 보기'}<ArrowRight size={18} />
    </button>
    <div className="visit-retry"><button onClick={edit}>답변 수정</button><button onClick={retry}>다시 진단하기</button></div>
  </section>
}

function Account({ returning, signup, proceed, close }) {
  const title = signup ? '전체 결과 보기' : '로그인'
  return <Panel title={title} className="visit-dialog" close={close}>
    {signup && returning && <p>저장한 프로필에 이번 진단을 반영해요.</p>}
    {signup && !returning ? ['카카오', 'Google', '이메일'].map(provider =>
      <button key={provider} className="visit-provider" onClick={proceed}>{provider}로 계속하기</button>) :
      <button className="visit-primary" onClick={proceed}>{returning ? '저장된 계정으로 로그인' : '예시 계정으로 로그인'}</button>}
    <small>모의 {signup && !returning ? '가입' : '로그인'} · 이 브라우저에만 저장</small>
  </Panel>
}

export default function Onboarding({ signup, returning, login }) {
  const [page, setPage] = useState(0)
  const [answers, setAnswers] = useState(initial)
  const [modal, setModal] = useState(null)
  const content = useRef(null)
  const question = questions[page - 1]
  const title = question?.title ?? (page ? '취업 준비도' : '취업 시장에서 나는 상위 몇 %일까?')
  useEffect(() => {
    document.title = title + ' · 내잎핏'
    content.current.focus({ preventScroll: true })
    window.scrollTo({ top: 0 })
  }, [title])

  function choose(value) {
    const next = { ...answers, [question.key]: value }
    if (question.key === 'experience' && value !== answers.experience) {
      next.outcome = value ? undefined : 0
    }
    setAnswers(next)
    if (!question.multiple) setPage(next.experience === 0 && page === 1 ? 3 : page + 1)
  }

  function finish() {
    if (modal === 'login') return login()
    signup(responses(answers))
  }

  return <main className="first-visit fit-page">
    <div className="visit-top">
      <div className="brand"><img src="/favicon.svg" alt="" width="32" height="32" />내잎핏</div>
      {!page && <button onClick={() => setModal('login')}>로그인</button>}
      {question && <span>0{page + 1} / 06</span>}
    </div>
    {question && <div className="visit-progress"><span style={{ width: (page + 1) / 6 * 100 + '%' }} /></div>}
    <div className="visit-body" ref={content} tabIndex={-1}>
      {!page ? <Welcome job={answers.job} paused={!!modal} start={job => {
        setAnswers({ ...answers, job, skills: job === answers.job ? answers.skills : [] })
        setPage(1)
      }} /> : question ? <Question key={question.key} question={question} answers={answers} choose={choose}
        back={() => setPage(page === 3 && !answers.experience ? 1 : page - 1)} next={() => setPage(page + 1)} /> :
        <Result answers={answers} returning={returning} signup={() => setModal('signup')}
          edit={() => setPage(1)} retry={() => { setAnswers(initial); setPage(0) }} />}
    </div>
    {modal && <Account returning={returning} signup={modal === 'signup'} close={() => setModal(null)} proceed={finish} />}
  </main>
}
