import { useState } from 'react'
import { ArrowRight, Check, Circle } from 'lucide-react'
import Section from '../report/Section'
import { Panel, Steps } from '../track/Dialogs'
import { ProfileFields } from './Fields'
import { blankProfile, completion, labels } from './model'
import { sample } from './sample'
import './profile.css'

export default function Profile({ profile, save, finish, returning, notify, tags, busy }) {
  const [step,setStep] = useState(0)
  const [draft,setDraft] = useState(null)
  const [loading,setLoading] = useState(false)
  const p = profile ?? blankProfile
  const done = completion(p)
  const percent = done.filter(Boolean).length * 25
  function fill() {
    setLoading(false)
    setDraft(null)
    save(sample)
    setStep(0)
  }
  function start() {
    if (draft) { setStep(2); notify('편집하고 있는 활동을 등록하거나 취소해 주세요.'); return }
    if (percent !== 100) {
      setStep(done.indexOf(false))
      notify('미완료 단계의 입력값을 확인해 주세요.')
      return
    }
    finish(p)
  }
  return <main className="report fit-page profile-page">
    <div className="page-title">
      <h1>내 프로필</h1>
      <div className="actions"><button disabled={busy} onClick={start}>{returning ? '저장하고 서류로 돌아가기' : 'AI 취업 진단 시작'}<ArrowRight size={16} /></button></div>
    </div>
    <div className="report-grid">
      <Section title={labels[step]} extra={<small>{step+1} / 4단계</small>}>
        <div className="switch">{labels.map((label,i) => <button key={label} aria-pressed={step === i} onClick={() => setStep(i)}>{label}</button>)}</div>
        <ProfileFields tags={tags} step={step} profile={p} save={save} draft={draft} setDraft={setDraft} analyze={() => setLoading(true)} />
        <div className="actions track-buttons">
          {step > 0 && <button className="secondary" onClick={() => setStep(step-1)}>이전 단계</button>}
          {step < 3 ? <button onClick={() => setStep(step+1)}>다음 단계<ArrowRight size={16} /></button>
            : <button disabled={busy} onClick={start}>{returning ? '저장하고 돌아가기' : 'AI 취업 진단 시작'}</button>}
        </div>
      </Section>
      <Section title="프로필 완성도" className="evaluation">
        {tags && <p>진단을 시작하면 이 프로필이 계정에 저장돼요. 활동 경험에서 직접 수행한 항목을 선택해 주세요.</p>}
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
