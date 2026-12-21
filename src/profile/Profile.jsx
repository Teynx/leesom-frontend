import { useState } from 'react'
import { ArrowRight, Check, Circle } from 'lucide-react'
import Section from '../report/Section'
import { Panel, Steps } from '../track/Dialogs'
import { Basic, Education, Experiences, Field, Goals } from './Fields'
import { blankProfile, completion, labels } from './model'
import { sample } from './sample'
import './profile.css'

export default function Profile({ profile, save, finish, returning, notify }) {
  const [step,setStep] = useState(0)
  const [draft,setDraft] = useState(null)
  const [loading,setLoading] = useState(false)
  const p = profile ?? blankProfile
  const done = completion(p)
  const percent = done.filter(Boolean).length * 25
  function patch(values) { save({ ...p, ...values }) }
  const field = (key,label,options) => <Field label={label} value={p[key]} change={v => patch({[key]:v})} {...options} />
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
      <div><h1>내 프로필</h1><p>지금까지 쌓아온 경험을 알려주세요.</p></div>
      <div className="actions"><button onClick={start}>{returning ? '저장하고 서류로 돌아가기' : 'AI 취업 진단 시작'}<ArrowRight size={16} /></button></div>
    </div>
    <div className="report-grid">
      <Section title={labels[step]} extra={<small>{step+1} / 4단계</small>}>
        <div className="switch">{labels.map((label,i) => <button key={label} aria-pressed={step === i} onClick={() => setStep(i)}>{label}</button>)}</div>
        <small className="fit-note">입력한 내용은 이 브라우저에 자동 저장돼요. 가상 정보만 입력해 주세요.</small>
        <div className="profile-fields">
          {step === 0 && <Basic field={field} profile={p} patch={patch} analyze={() => setLoading(true)} />}
          {step === 1 && <Education field={field} profile={p} patch={patch} />}
          {step === 2 && <Experiences rows={p.experiences} change={experiences => patch({ experiences })} draft={draft} setDraft={setDraft} />}
          {step === 3 && <Goals field={field} profile={p} patch={patch} />}
        </div>
        <div className="actions track-buttons">
          {step > 0 && <button className="secondary" onClick={() => setStep(step-1)}>이전 단계</button>}
          {step < 3 ? <button onClick={() => setStep(step+1)}>다음 단계<ArrowRight size={16} /></button>
            : <button onClick={start}>{returning ? '저장하고 돌아가기' : 'AI 취업 진단 시작'}</button>}
        </div>
      </Section>
      <Section title="프로필 완성도" className="evaluation">
        <div className="reading"><strong>{percent}<small>%</small></strong>
          <button className="text-action" onClick={fill}>예시 데이터 불러오기<ArrowRight size={16} /></button>
        </div>
        <div className="skill-bar track-meter"><span style={{width:percent+'%'}} /></div>
        {labels.map((label,i) => <button className="profile-step" key={label} onClick={() => setStep(i)}>
          {done[i] ? <Check size={16} /> : <Circle size={16} />}{label}<small>{done[i] ? '완료' : '미완료'}</small></button>)}
        <p>예시를 불러오면 네 단계의 입력 내용이 김민지의 가상 프로필로 바뀌어요.</p>
        {!profile && <button className="text-action" onClick={fill}>김민지 프로필로 시작하기</button>}
      </Section>
    </div>
    {loading && <Panel title="가상 이력서를 분석하고 있어요" className="fit-modal" close={() => setLoading(false)}>
      <Steps analysis interval={700} finish={fill} labels={['기본 정보 확인', '학력과 보유 기술 분석', '활동 경험과 목표 정리']} />
    </Panel>}
  </main>
}
