import { useState } from 'react'
import { ArrowRight, ChevronRight, RefreshCw } from 'lucide-react'
import Section from '../report/Section'
import { initial, skillNames } from '../report/data'
import { Panel, Score, Steps } from '../track/Dialogs'
import { saveDemo } from '../lib/demo'
import { metrics } from './metrics'
import { profileReport } from './profileReport'
import ReportRows from './ReportRows'
import './diagnosis.css'

const stages = ['프로필 분석', '희망 직무 역량 비교', '채용 조건 비교', '맞춤 기업 탐색', '성장 방향 설계']

export function Gauge({ score }) {
  return <div className="diagnosis-gauge reading">
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="100" r="91" fill="none" stroke="var(--mint)" strokeWidth="8" />
      <circle cx="100" cy="100" r="91" fill="none" stroke="var(--green)" strokeWidth="8"
        pathLength="100" strokeDasharray="100" strokeDashoffset={100-score} transform="rotate(-90 100 100)" />
    </svg>
    <Score key={score} from={0} to={score} unit={<small>점</small>} />
    <span>100점 만점</span>
  </div>
}

function Distribution({ rank, job }) {
  const y = x => 114 - 102 * Math.exp(-(((x - 180) / 83) ** 2))
  const curve = Array.from({ length: 91 }, (_, i) => [4 * i, y(4 * i)])
  const x = 360 * (1 - rank / 100)
  return <Section title="동일 직무 내 나의 위치" extra={<small>{job} · 예상</small>}>
    <div className="reading"><strong><small>상위 </small>{rank}<small>%</small></strong></div>
    <svg className="diagnosis-plot" viewBox="0 0 360 145" aria-hidden="true">
      <polygon points={[[x, 114], [x, y(x)], ...curve.filter(([n]) => n > x), [360,114]].join(' ')} fill="var(--mint)" />
      <path d="M0 114H360" stroke="var(--rule)" />
      <polyline points={curve.join(' ')} fill="none" stroke="var(--green)" strokeWidth="2" />
      <path d={`M${x} 6V118`} stroke="var(--deep)" strokeDasharray="4 4" />
      <circle cx={x} cy={y(x)} r="5" fill="var(--deep)" />
      <text x={x} y="138" textAnchor="middle" fill="var(--deep)" fontSize="14">나</text>
    </svg>
  </Section>
}

function Skills({ profile: p, skills, completed }) {
  const [active, setActive] = useState(3)
  const evidence = [
    `${p.school} ${p.major} · ${p.grade == null ? '학점 미등록' : '학점 ' + p.grade + ' / ' + p.scale}`,
    p.languages.map(l => l.name + ' ' + l.score).join(', ') || '등록된 어학 성적이 없어요.',
    p.skills.join(', ') || '보유 기술을 등록해 보세요.',
    p.experiences.filter(e => ['인턴','프로젝트','공모전'].includes(e.type)).map(e => e.name).join(', ') ||
      '등록된 인턴 경험이 없고 직무 관련 프로젝트가 부족해요.',
    p.experiences.filter(e => e.type === '대외활동').map(e => e.name).join(', ') || '등록된 대외활동이 없어요.',
    p.experiences.map(e => e.name + ' · ' + e.role).join(', '),
  ]
  const types = [[], ['어학'], ['자격증', '인강'], ['인턴', '공모전', '프로젝트'], ['대외활동', '공모전'], ['공모전', '인턴']]
  const related = completed.filter(t => types[active].includes(t.activity.type))
  return <Section title="세부 역량 분석" extra={<small>100점 기준</small>}>
    {skills.map((n, i) => <button key={i} className="diagnosis-skill" aria-pressed={active === i}
      onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)}>
      {skillNames[i]}<span className="skill-bar"><span style={{ width: n + '%' }} /></span>
      <b>{n}점</b><small>{n >= 80 ? '강점' : n >= 70 ? '양호' : n >= 60 ? '보통' : n >= 50 ? '보완 필요' : '우선 보완'}</small>
    </button>)}
    <p className="fit-note" aria-live="polite"><em>{skillNames[active]} {skills[active]}점</em> · {related.length
      ? related.map(t => t.activity.name).join(', ') + ' 기록을 반영했어요.' : evidence[active]}</p>
  </Section>
}

function Readiness({ profile, caption, navigate, report }) {
  const { score, items, priorities } = report ?? profileReport(profile)
  const job = profile.quick?.job ?? profile.job
  return <main className="report fit-page diagnosis">
    <div className="page-title">
      <div><h1>취업 준비도 보고서</h1><p>{profile.quick ? [profile.name, job].filter(Boolean).join(' · ') : caption}</p></div>
      <div className="actions">
        <button className="secondary" onClick={() => navigate('/profile')}>프로필 수정</button>
        <button className="secondary" onClick={() => navigate('/simulation')}>성장 시뮬레이션</button>
        <button onClick={() => navigate('/companies')}>기업 탐색<ArrowRight size={16} /></button>
      </div>
    </div>
    <div className="report-grid">
      <Section title="나의 취업 준비도">
        <Gauge score={score} />
        {profile.job === job && !!profile.education?.evaluated && <p className="fit-note">
          {profile.school} · {profile.graduation}<br />희망 직무의 가상 공고 {profile.education.evaluated}건 중 {profile.education.meets}건의 필수 학력 조건을 충족해요.
        </p>}
        <p className="diagnosis-role">{profile.quick ? '간편 진단' : [job, profile.industry].filter(Boolean).join(' · ')}</p>
      </Section>
      <Section title="항목별 점수" extra={<small>받은 점수 / 배점</small>}>
        <ReportRows items={items} />
      </Section>
      <Section title={priorities.length ? '먼저 보완할 부분' : '지원 전 확인할 부분'} className="evaluation">
        {priorities.map(({ label, points, max, tip }) =>
          <p key={label}><em>{label} · {max - points}점</em><br />{tip}</p>)}
        {!priorities.length && <p>지원할 공고에서 가장 먼저 언급한 업무와 연결되는 경험을 이력서 첫 줄에 적어 보세요.</p>}
      </Section>
      <Section title="점수는 어떻게 계산하나요?" className="evaluation">
        {profile.quick ? <>
          <p>직무 경험은 1개 10점, 2~3개 20점, 4개 이상 25점이에요. 성과를 설명할 수 있는 경험은 건당 10점씩 최대 20점이에요.</p>
          <p>기술은 하나에 5점씩 최대 25점, 어학 성적과 자격증은 각각 5점이에요. 포트폴리오나 경험 증빙은 준비 중이면 10점, 제출할 수 있으면 20점이에요.</p>
          <p>프로필을 완성하고 진단을 다시 시작하면 상세 이력으로 계산해요.</p>
        </> : <>
          <p>지원 목표는 직무·산업·기업 규모별로 5점, 활동은 한 건에 15점씩 최대 25점이에요. 성과를 적은 활동의 비율에 따라 최대 20점을 받아요.</p>
          <p>보유 기술과 어학·자격은 각각 한 종류에 5점씩 최대 10점이에요. 활동에 사용한 도구와 포트폴리오는 각각 10점이에요.</p>
        </>}
        <p>입력한 이력이 얼마나 구체적인지 확인하는 점수예요. 실제 지원자 순위나 합격 확률과는 관계가 없어요.</p>
      </Section>
    </div>
  </main>
}

export default function Diagnosis(props) {
  return props.profile.readiness ? <Readiness {...props} /> : <FullDiagnosis {...props} />
}

function FullDiagnosis({ caption, profile, list, status, navigate, analyze, notify, account, quick }) {
  const [loading, setLoading] = useState(analyze)
  const [first, setFirst] = useState(false)
  const current = account ? (first ? account.initial : account.current) : metrics(first ? null : status)
  const changed = status?.tasks.some(t => t.record)
  const simulation = () => navigate('/simulation')
  const links = [
    ['추천 기업', current.companies + '곳', () => navigate('/companies')],
    ['추천 채용 공고', current.jobs + '건', () => navigate('/companies', { tab: 'jobs' })],
    ['추천 준비 기간', '6개월', simulation],
    ['예상 준비 비용', '42만원', () => status ? navigate('/track', { tab: 'costs' }) : simulation()],
  ]
  function finish() {
    if (!account) saveDemo('diagnosis', { score: initial.score, rank: initial.rank, skills: initial.skills }, notify)
    setFirst(false)
    setLoading(false)
    window.history.replaceState(null, '', '/diagnosis')
  }
  return <main className="report fit-page diagnosis">
    <div className="page-title">
      <div><h1>AI 취업 진단</h1><p>{caption}</p></div>
      <div className="actions">
        <button className="secondary" onClick={() => navigate('/profile')}>프로필 수정</button>
        {account && quick && <button className="secondary" onClick={()=>navigate('/diagnosis',{quick:1})}>간편 진단 보기</button>}
        <button onClick={() => setLoading(true)}><RefreshCw size={15} />다시 분석</button>
      </div>
    </div>
    {loading ? <Panel title={(profile.name === '김민지' ? '민지' : profile.name) + '님의 가능성을 분석하고 있어요'} className="fit-modal" close={() => setLoading(false)}>
      <Steps analysis labels={stages} interval={620} finish={finish} />
    </Panel> : <div className="report-grid">
      <Section title="나의 취업 경쟁력" extra={changed ? <div className="switch">
        <button aria-pressed={first} onClick={() => setFirst(true)}>첫 진단</button>
        <button aria-pressed={!first} onClick={() => setFirst(false)}>현재</button>
      </div> : <small>첫 진단</small>}>
        <Gauge score={current.score} />
        <p className="diagnosis-role">{profile.job}</p>
      </Section>
      <Distribution job={profile.job} rank={current.rank} />
      <Skills profile={profile} {...current} />
      <Section title="AI 종합 분석" className="evaluation">
        <p>{account ? (account.detail.current.score == null ? '공고 적합도 평가를 위해 수행한 활동과 지원 자격을 확인해 주세요.' :
          '희망 직무 공고의 평균 적합도는 ' + account.detail.current.score + '%예요. 필요한 경험을 아래 활동으로 보완해 보세요.') : current.skills[3] < 70 ? '학업 성취도와 대외활동 경험이 강점이에요. 마케팅 실무에서 데이터를 다뤄 보는 활동을 추천해요.'
          : '실무 경험이 강점으로 자리 잡았어요. 분석 결과를 캠페인에 반영한 과정을 서류에 담아 보세요.'}</p>
        <ol className="diagnosis-next">{(account ? ['contest','basics','intern'].map(id=>account.items[id].name) : ['브랜드 마케팅 공모전', '데이터 분석 기초 학습', '단기 마케팅 인턴']).map((name, i) =>
          <li key={name}>{name} {current.completed.some(t => t.id === ['contest','basics','intern'][i]) && <em>완료</em>}</li>)}</ol>
        <button className="text-action" onClick={simulation}>맞춤 성장 계획 확인하기<ArrowRight size={16} /></button>
      </Section>
      <Section title="취업 준비 요약">
        {links.map(([name, value, click]) => <button className="diagnosis-link" onClick={click} key={name}>
          {name}<b>{value}</b><ChevronRight size={16} /></button>)}
      </Section>
      <Section title="지금 지원해볼 수 있는 기업" extra={<button className="text-action" onClick={() => navigate('/companies')}>전체 보기<ArrowRight size={16} /></button>}>
        {list.slice(0,3).map(({name, job, fit, start, pending}) => <button key={name} className="diagnosis-link" onClick={() => navigate('/companies', { name })}>
          {name}<small>{job}</small><b>{pending ? '평가 전' : (first ? start : fit)+'%'}</b><ChevronRight size={16} /></button>)}
      </Section>
    </div>}
  </main>
}
