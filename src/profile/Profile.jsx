import { ErrorState, LoadingButton } from '../shared/feedback'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, Circle } from 'lucide-react'
import Section from '../report/Section'
import { Panel, Steps } from '../track/Dialogs'
import { ProfileFields } from './Fields'
import { blankProfile, profileIssues, labels } from './model'
import { experienceLabels, portfolioLabels, proofLabel } from '../diagnosis/quick'
import { sample } from './sample'
import './profile.css'

export default function Profile({ quick, profile, save, finish, returning, tags, busy, saving, error }) {
  const [step,setStep] = useState(0)
  const [draft,setDraft] = useState(null)
  const [loading,setLoading] = useState(false)
  const p = profile ?? blankProfile
  const issues = profileIssues(p)
  const done = issues.map(issue => !issue)
  const [invalid,setInvalid] = useState(null)
  const [source,setSource] = useState('top')
  const page = useRef(null)
  useEffect(() => {
    if (invalid) page.current.querySelector('[aria-invalid=true], .profile-fields .switch button')?.focus()
  }, [invalid])
  const issue = invalid?.step === step ? invalid.name : null
  const percent = done.filter(Boolean).length * 25
  const basicOnly = !!tags && !p.experiences.length
  const submitLabel = basicOnly ? '프로필 저장' : 'AI 취업 진단 시작'
  function fill() {
    setInvalid(null)
    setLoading(false)
    setDraft(null)
    save(sample)
    setStep(0)
  }
  function start(origin) {
    const next = draft ? 2 : done.findIndex((complete,i) => !complete && !(basicOnly && i === 2))
    if (next !== -1) {
      setStep(next)
      setInvalid({ step:next, name:draft ? 'draft' : issues[next] })
      return
    }
    setInvalid(null)
    setSource(origin)
    finish(p)
  }
  return <main ref={page} className="report fit-page profile-page">
    <div className="page-title">
      <h1>내 프로필</h1>
      <div className="actions"><LoadingButton disabled={busy} loading={saving && source === 'top'} onClick={() => start('top')}>{returning ? '저장하고 서류로 돌아가기' : submitLabel}<ArrowRight size={16} /></LoadingButton></div>
    </div>
    {source === 'top' && <ErrorState inline error={error} />}
    <div className="report-grid" inert={saving || undefined}>
      <Section title={labels[step]} extra={<small>{step+1} / 4단계</small>}>
        <div className="switch">{labels.map((label,i) => <button key={label} aria-pressed={step === i} onClick={() => setStep(i)}>{label}</button>)}</div>
        {issue === 'experiences' && <ErrorState inline error="활동 유형을 선택하고 경험을 한 개 이상 등록해 주세요." />}
        {issue === 'draft' && <ErrorState inline error="편집 중인 활동을 등록하거나 취소해 주세요." />}
        <ProfileFields invalid={issue} tags={tags} step={step} profile={p} save={value => { setInvalid(null); save(value) }}
          draft={draft} setDraft={value => { setInvalid(null); setDraft(value) }} analyze={() => setLoading(true)} />
        <div className="actions track-buttons">
          {step > 0 && <button className="secondary" onClick={() => setStep(step-1)}>이전 단계</button>}
          {step < 3 ? <button onClick={() => setStep(step+1)}>다음 단계<ArrowRight size={16} /></button>
            : <LoadingButton disabled={busy} loading={saving && source === 'bottom'} onClick={() => start('bottom')}>{returning ? '저장하고 돌아가기' : submitLabel}</LoadingButton>}
        </div>
        {source === 'bottom' && <ErrorState inline error={error} />}
      </Section>
      <Section title="프로필 완성도" className="evaluation">
        {tags && <p>활동을 나중에 추가해도 프로필을 저장할 수 있어요. 공고별 적합도를 보려면 활동에서 직접 수행한 항목을 선택해 주세요.</p>}
        {quick && <p>간편 진단 · {quick.job}<br />관련 경험 {experienceLabels[quick.experience]} · {quick.credentials.join(', ') || '어학·자격 없음'}<br />
          {proofLabel(quick.job)} · {portfolioLabels[quick.portfolio]}</p>}
        <div className="reading"><strong>{percent}<small>%</small></strong>
          <button className="text-action" onClick={fill}>예시 프로필 불러오기<ArrowRight size={16} /></button>
        </div>
        <div className="skill-bar track-meter"><span style={{width:percent+'%'}} /></div>
        {labels.map((label,i) => <button className="profile-step" key={label} onClick={() => setStep(i)}>
          {done[i] ? <Check size={16} /> : <Circle size={16} />}{label}<small>{done[i] ? '완료' : '미완료'}</small></button>)}
        {!profile && <button className="text-action" onClick={fill}>김민지 프로필로 시작하기</button>}
      </Section>
    </div>
    {loading && <Panel title="이력서 분석 중" className="fit-modal" close={() => setLoading(false)}>
      <Steps analysis interval={700} finish={fill} labels={['기본 정보 확인', '학력과 보유 기술 분석', '활동 경험과 목표 정리']} />
    </Panel>}
  </main>
}
