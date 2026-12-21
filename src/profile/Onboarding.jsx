import { ErrorState } from '../shared/feedback'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronDown } from 'lucide-react'
import AccountForm from '../account/AccountForm'
import { Gauge } from '../diagnosis/Diagnosis'
import Clover from '../shared/Clover'
import Question from './Question'
import { initial, questions, surveySteps, answerPatch, questionFor, responses } from './survey'
import { quickReport, proofLabel } from '../diagnosis/quick'
import ReportRows from '../diagnosis/ReportRows'
import Welcome from './Welcome'
import './onboarding.css'

function AnswerSheet({ answers, current }) {
  const [open, setOpen] = useState(false)
  return <aside className="visit-sheet">
    <h2>진단 내역</h2>
    <button className="visit-sheet-toggle" aria-label={answers.job + ' 진단 내역'} aria-expanded={open} aria-controls="visit-answers"
      onClick={() => setOpen(!open)}>
      <span>{answers.job}</span><ChevronDown size={18} />
    </button>
    <dl id="visit-answers">
      <div><dt>희망 직무</dt><dd>{answers.job}</dd></div>
      {questions.map(({ key, label, multiple, options }) => {
        const answer = multiple ? answers[key].join(', ') : options[answers[key]]
        return <div key={key} aria-current={key === current ? 'step' : undefined}>
          <dt>{key === 'portfolio' ? proofLabel(answers.job) : label}</dt><dd>{answer || (key === current ? '선택 중' : '—')}</dd>
        </div>
      })}
    </dl>
  </aside>
}

function Preview({ api, answers, signup, back }) {
  const [report, setReport] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    const timer = setTimeout(() => {
      api.preview(responses(answers)).then(result => { if (active) setReport(result) })
        .catch(e => { if (active) setError(e) })
    }, 0)
    return () => { active = false; clearTimeout(timer) }
  }, [api, answers, attempt])
  if (error) return <ErrorState title="진단 결과를 불러오지 못했어요." error={error}
    retry={() => { setError(''); setAttempt(n => n + 1) }}>
    <button className="text-action" onClick={back}>이전으로</button>
  </ErrorState>
  if (!report) return <div className="fb-delay" role="status" aria-label="점수 계산 중"><Clover /></div>
  const { score, items } = quickReport(responses(answers), report)
  return <section className="visit-result">
    <div className="page-title">
      <div><h1>취업 준비도 보고서</h1><p>{answers.job}</p></div>
    </div>
    <div className="visit-breakdown">
      <div className="visit-total"><Gauge score={score} /></div>
      <ReportRows items={items} />
    </div>
    <button className="visit-primary" onClick={() => signup(score)}>
      가입하고 전체 결과 보기<ArrowRight size={17} />
    </button>
  </section>
}

export default function Onboarding({ api, enter, expired }) {
  const [page, setPage] = useState(0)
  const [answers, setAnswers] = useState(initial)
  const [modal, setModal] = useState(expired ? { expired:true } : null)
  const content = useRef(null)
  const steps = surveySteps(answers)
  const question = questionFor(steps[page - 1], answers.job)
  const title = question?.title ?? (page ? '취업 준비도 보고서' : '내 취업 준비도는 몇 점일까?')
  useEffect(() => {
    document.title = title + ' · 내잎핏'
    content.current.focus({ preventScroll: true })
    window.scrollTo({ top: 0 })
  }, [title])

  function choose(value) {
    setAnswers({ ...answers, ...answerPatch(answers, question.key, value) })
    if (!question.multiple) setPage(page + 1)
  }

  return <main className="first-visit fit-page">
    <div className="visit-top">
      <div className="brand"><img src="/favicon.svg" alt="" width="32" height="32" />내잎핏</div>
      {!page && <button onClick={() => setModal({})}>로그인</button>}
      {question && <span>0{page} / 0{steps.length}</span>}
    </div>
    {question && <div className="visit-progress"><span style={{ width: page / steps.length * 100 + '%' }} /></div>}
    <div className="visit-body" ref={content} tabIndex={-1}>
      {!page ? <Welcome job={answers.job} paused={!!modal} start={job => {
        setAnswers({ ...answers, ...answerPatch(answers, 'job', job) })
        setPage(1)
      }} /> : question ? <div className="visit-survey" key={question.key}>
        <Question question={question} answers={answers} choose={choose}
          back={() => setPage(page - 1)} next={() => setPage(page + 1)} />
        <AnswerSheet answers={answers} current={question.key} />
      </div> : <Preview api={api} answers={answers} back={() => setPage(steps.length)}
        signup={score => setModal({ quick: responses(answers), score })} />}
    </div>
    {modal && <AccountForm api={api} expired={modal.expired} quick={modal.quick} score={modal.score}
      close={() => setModal(null)} enter={data => enter(data, !!modal.quick)} />}
  </main>
}
