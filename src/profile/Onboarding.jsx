import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, LockKeyhole } from 'lucide-react'
import Section from '../report/Section'
import { skillNames } from '../report/data'
import { Gauge } from '../diagnosis/Diagnosis'
import { metrics } from '../diagnosis/metrics'
import { ProfileFields } from './Fields'
import { blankProfile, completion, labels } from './model'
import { sample } from './sample'

const validationMessages = [
  '이름, 나이, 거주 지역과 이메일을 확인해 주세요.',
  '학교, 전공, 졸업 상태, 학점과 추가한 항목을 확인해 주세요.',
  '활동 유형을 선택하고 경험을 한 가지 이상 등록해 주세요.',
  '희망 직무, 산업, 기업 규모, 연봉과 준비 계획을 확인해 주세요.',
]

function Preview({ profile, status, edit, signup }) {
  const { score, rank, skills } = metrics(status)
  const strongest = skills.indexOf(Math.max(...skills))
  return <main className="report fit-page diagnosis entry-preview">
    <div className="page-title">
      <div><h1>AI 취업 진단</h1><p>{profile.name} · {profile.job}</p></div>
      <button className="text-action" onClick={edit}><ArrowLeft size={15} />입력 정보 수정</button>
    </div>
    <div className="report-grid">
      <Section title="나의 취업 경쟁력">
        <Gauge score={score} />
      </Section>
      <Section title="진단 요약" className="evaluation">
        <div className="reading"><strong><small>상위 </small>{rank}<small>%</small></strong><span>마케팅 직무 · 예시</span></div>
        <p>강점 · <em>{skillNames[strongest]} {skills[strongest]}점</em></p>
        <p>{profile.experiences[0].name} · {profile.experiences[0].role}</p>
      </Section>
      <section className="wide entry-locked">
        <div className="entry-blur" aria-hidden="true" inert>
          <Section title="세부 역량 분석">
            {skillNames.map((name,i) => <div key={name} className="diagnosis-skill">
              {name}<span className="skill-bar"><span style={{width: skills[i] + '%'}} /></span>
              <b>{skills[i]}점</b>
            </div>)}
          </Section>
          <Section title="맞춤 추천 기업">
            {['추천 기업', '추천 공고', '추천 준비 기간', '예상 준비 비용'].map(name =>
              <div className="entry-row" key={name}>{name}<span /></div>)}
          </Section>
        </div>
        <div className="entry-unlock">
          <LockKeyhole size={23} />
          <h2>전체 진단 결과를 보려면 회원가입하세요</h2>
          <div className="actions"><button onClick={() => signup(profile)}>회원가입하기<ArrowRight size={16} /></button></div>
        </div>
      </section>
    </div>
  </main>
}

export default function Onboarding({ initial, status, signup, notify }) {
  const [profile, save] = useState(initial ?? blankProfile)
  const [draft, setDraft] = useState(null)
  const [step, setStep] = useState(0)
  const preview = step === labels.length
  const done = completion(profile)
  const complete = done.every(Boolean) && !draft
  useEffect(() => {
    document.title = (preview ? '진단 결과 미리보기' : '내 정보 입력') + ' · 내잎핏'
    window.scrollTo({ top: 0 })
  }, [preview, step])

  function advance() {
    if (draft) {
      setStep(2)
      return notify('편집 중인 활동을 등록하거나 취소해 주세요.')
    }
    if (complete) return setStep(labels.length)
    if (done[step] && step < labels.length - 1) return setStep(step+1)
    const missing = done[step] ? done.indexOf(false) : step
    setStep(missing)
    notify(validationMessages[missing])
  }

  return <>
    <header>
      <div className="header-inner">
        <div className="brand"><img src="/favicon.svg" alt="" width="30" />내잎핏</div>
      </div>
    </header>
    {preview ? <Preview profile={profile} status={status} signup={signup} edit={() => setStep(0)} /> :
      <main className="report fit-page entry-form">
        <div className="page-title">
          <h1>내 정보 입력</h1>
          <button className="text-action" onClick={() => { save(sample); setDraft(null); setStep(0) }}>
            예시 데이터 불러오기<ArrowRight size={15} />
          </button>
        </div>
        <nav aria-label="입력 단계" className="entry-steps">
          {labels.map((label,i) => <button key={label} aria-current={step === i ? 'step' : undefined} onClick={() => setStep(i)}>
            <span>{done[i] ? <Check size={15} /> : i+1}</span>{label}
          </button>)}
        </nav>
        <Section title={labels[step]} extra={<small>{step+1} / 4단계</small>}>
          <ProfileFields step={step} profile={profile} save={save} draft={draft} setDraft={setDraft} />
          <div className="actions track-buttons">
            {step > 0 && <button className="secondary" onClick={() => setStep(step-1)}>이전 단계</button>}
            <button onClick={advance}>{complete || step === labels.length-1 ? '진단 결과 보기' : '다음 단계'}<ArrowRight size={16} /></button>
          </div>
        </Section>
      </main>}
  </>
}
