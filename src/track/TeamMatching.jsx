import { useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { activities } from './activities'
import { Panel, Steps } from './Dialogs'

const preferences = [
  ['role', '희망 역할', ['기획', '디자인', '데이터 분석', '발표', '개발']],
  ['times', '활동 가능 시간', ['평일 저녁', '주말 오전', '주말 오후']],
  ['mode', '선호 협업 방식', ['온라인', '오프라인', '혼합']],
  ['goals', '참여 목표', ['수상', '포트폴리오', '실무 경험']],
]
const defaults = { role: '기획', times: ['평일 저녁', '주말 오후'], mode: '온라인', goals: ['포트폴리오', '실무 경험'] }
const skills = {
  기획: '시장 조사 · 전략 수립', 디자인: 'Figma · 그래픽', '데이터 분석': 'Python · 통계',
  발표: 'PPT · 영상 제작', 개발: '웹 개발 · 시각화',
}
const steps = ['필요한 역할 분석', '활동 가능 시간 비교', '협업 성향 분석', '최적의 팀 구성']
const titles = { setup: 'AI 팀원 매칭', finding: 'AI 팀원 매칭', result: 'AI 팀원 매칭 결과', waiting: '팀 참여 요청', joined: '팀 구성이 완료되었어요!' }

function Settings({ options, setOptions, find }) {
  const [consent, setConsent] = useState(false)
  return <>
    {preferences.map(([key, title, choices]) => {
      const value = options[key]
      const multiple = Array.isArray(value)
      return <fieldset key={key}>
        <legend>{title}</legend>
        {choices.map(choice => {
          const selected = multiple ? value.includes(choice) : value === choice
          function choose() {
            const next = selected ? value.filter(item => item !== choice) : [...value, choice]
            setOptions({ ...options, [key]: next })
          }
          return <button key={choice} aria-pressed={selected}
            onClick={multiple ? choose : () => setOptions({ ...options, [key]: choice })}>
            {choice}{selected && <Check size={14} />}
          </button>
        })}
      </fieldset>
    })}
    <label className="track-consent">
      <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />
      팀원 매칭을 위한 프로필 정보 공개에 동의합니다.
    </label>
    <small>가상 팀원과 진행하는 시연으로 실제 프로필을 전송하지 않아요.</small>
    <div className="actions track-buttons">
      <button disabled={!consent || !options.times.length || !options.goals.length} onClick={find}>
        AI 팀원 찾기<ArrowRight size={16} />
      </button>
    </div>
  </>
}

export default function TeamMatching({ user, team, close, join, back }) {
  const [options, setOptions] = useState(team ?? defaults)
  const [stage, setStage] = useState(team ? 'joined' : 'setup')
  const names = options.alternate ? ['정○○', '윤○○', '최○○'] : ['김○○', '이○○', '박○○']
  const roles = [options.role, ...Object.keys(skills).filter(role => role !== options.role)].slice(0, 4)
  return <Panel title={titles[stage]} close={close} className="track-center track-team">
    <small>{activities.contest.name}</small>
    {stage === 'setup' && <Settings options={options} setOptions={setOptions} find={() => setStage('finding')} />}
    {stage === 'finding' && <>
      <p>서로의 강점을 채워줄 팀원을 찾고 있어요.</p>
      <Steps labels={steps} interval={550} finish={() => setStage('result')} />
    </>}
    {stage === 'waiting' && <>
      <p>가상 팀원 3명에게 참여를 요청했어요.</p>
      <Steps labels={names} requests interval={600} finish={() => {
        join(options)
        setStage('joined')
      }} />
    </>}
    {(stage === 'result' || stage === 'joined') && <>
      <p>팀 적합도 <strong>94%</strong></p>
      <div className="track-members">
        {[user + ' · 나', ...names].map((name, i) =>
          <div key={name} style={{ animationDelay: i * 120 + 'ms' }}>
            {i ? <span aria-hidden="true">{name[0]}</span> : <img src="/avatar.svg" width="34" alt="" />}
            <b>{name} {!i && <em>팀장</em>}</b>
            {roles[i] === '기획' ? '마케팅 기획' : roles[i] === '발표' ? '발표·콘텐츠' : roles[i]}
            <small>{skills[roles[i]]}</small>
            {stage === 'joined' && i > 0 && <small className="track-green">참여 수락 ✓</small>}
          </div>)}
      </div>
      <h3>AI 팀 구성 분석</h3>
      <p>{roles.join(', ')} 역할을 나눠 맡았어요. 모두 {options.times.join(', ')}에 {options.mode} 방식으로 참여할 수 있어요.</p>
      <small>참여 목표 · {options.goals.join(', ')}</small>
      {stage === 'joined' ? <>
        <p>성장 트랙에 공모전 일정을 등록했어요.</p>
        <button className="text-action" onClick={back}>성장 트랙으로 돌아가기<ArrowRight size={16} /></button>
      </> : <div className="actions track-buttons">
        <button className="track-secondary" onClick={() => {
          setOptions({ ...options, alternate: !options.alternate })
          setStage('finding')
        }}>다시 매칭하기</button>
        <button onClick={() => setStage('waiting')}>팀 참여 요청 보내기</button>
      </div>}
    </>}
  </Panel>
}
