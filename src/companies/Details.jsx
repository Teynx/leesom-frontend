import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Panel } from '../track/Dialogs'
import { tags } from './analysis'

const tabs = ['기업 정보', '채용 공고', 'AI 맞춤 분석']
const businesses = [
  ['디지털 광고 운영', '고객 데이터 분석', '광고 자동화 솔루션'],
  ['소비자 조사', '브랜드 전략 수립', '신제품 홍보'],
  ['사용자 행동 분석', '플랫폼 서비스 기획', '광고 상품 운영'],
  ['SNS 콘텐츠 제작', '브랜드 채널 운영', '영상 기획'],
]

function Info({ company: c }) {
  if (c.id) return <>
    <h3>기업 소개</h3><p>{c.industry} · {c.product}</p>
    <dl className="track-facts">
      <div><dt>기업 규모</dt><dd>{c.size}</dd></div>
      <div><dt>근무 지역</dt><dd>{c.region}</dd></div>
      <div><dt>공고 연봉</dt><dd>{Math.min(...c.jobs.map(j=>j.salary)).toLocaleString()}만원부터</dd></div>
    </dl>
    <h3>주요 사업과 업무</h3><p>{c.jobs[0].description}</p>
    <h3>주요 요구 역량</h3><p>{c.focus.join(' · ')}</p>
  </>
  const revenue = c.index === 0 ? 580 : c.start * 4
  return <>
    <h3>기업 소개</h3>
    <p>{c.index === 0 ? '데이터 기반 광고 솔루션을 제공하는 디지털 마케팅 전문 기업이에요.'
      : `${c.industry} 분야에서 ${businesses[c.group][0]} 업무를 맡는 기업이에요.`}</p>
    <dl className="track-facts">
      <div><dt>설립</dt><dd>{c.index === 0 ? 2016 : 2000 + c.start % 23}년</dd></div>
      <div><dt>임직원 수</dt><dd>{c.index === 0 ? 320 : c.start * 2}명</dd></div>
      <div><dt>신입 초봉</dt><dd>{(c.index === 0 ? 3800 : 3000 + c.start * 10).toLocaleString('ko-KR')}만원</dd></div>
    </dl>
    <h3>연간 매출</h3>
    {[.7,.86,1].map((ratio,i) => <div className="company-sales" key={i}>
      {2023+i}년<span className="skill-bar"><span style={{width: ratio*100+'%'}} /></span>{Math.round(revenue*ratio)}억원
    </div>)}
    <h3>주요 사업과 근무 환경</h3>
    <p>{businesses[c.group].join(' · ')}</p>
    <p>시차 출퇴근과 주 2일 재택근무를 운영하고 직무 교육비를 지원해요.</p>
    <h3>동향과 시장 위치</h3>
    <p>{c.name}는 {c.industry} 분야에서 {c.fit >= 80 ? '기존 고객층을 넓히며' : '신규 시장을 개척하며'} 경쟁사와 차별화하기 위해 {businesses[c.group][1]}에 투자하고 있어요. 협력사와 공동 캠페인을 준비하고 있어요.</p>
  </>
}

function Jobs({ company: c, index, apply }) {
  return c.jobs.map((job,i) => <details key={i} open={index === i}>
    <summary>{job.title} · D-{job.deadline}</summary>
    <p>{c.region} · {job.id ? job.salary.toLocaleString()+'만원' : job.type+' · 신입'}</p>
    <dl className="track-facts">
      <div><dt>담당 업무</dt><dd>{job.id ? job.description : i === 1 ? '캠페인 운영 지원' : i === 2 ? '콘텐츠 제작' : businesses[c.group][0]}</dd></div>
      <div><dt>필수 조건</dt><dd>{job.id ? [...job.requirements.skills,...job.requirements.duties,...(job.fit?.education ?? [])].join(', ') : c.focus[0] + ' 기초, 문서 작성'}</dd></div>
      <div><dt>우대 조건</dt><dd>{(job.requirements?.bonus ?? tags[c.group]).join(' · ')}</dd></div>
      <div><dt>채용 절차</dt><dd>서류 → 직무 면접 → 최종 면접</dd></div>
      <div><dt>제출 서류</dt><dd>이력서, 자기소개서, 포트폴리오</dd></div>
    </dl>
    {job.fit && <><p>{job.fit.score == null ? '평가 보류' : '적합도 '+job.fit.score+'%'} · {job.fit.evidence.map(e=>e.tag+' ('+e.reason+')').join(' · ')}</p>
      <small>{[...job.fit.unknown,...job.fit.blocked].map(k=>({degree:'학력',grade:'학점',career:'경력',graduation:'졸업 여부',certificate:'자격증'})[k]+' 확인 필요').join(' · ')}</small></>}
    <button className="text-action" onClick={() => apply(i)}>지원 서류 작성<ArrowRight size={16} /></button>
  </details>)
}

export default function Details({ api, list, company: c, job, liked, toggle, close, navigate, score }) {
  const [comparison,setComparison] = useState(null)
  async function compare() {
    setComparison('비교 중')
    try {
      const rows = await api.call('similar?'+new URLSearchParams({id:c.id,family:c.jobs[0].family}))
      setComparison(rows.slice(0,5).map(row=>[list.find(f=>f.id===row.company)?.name,row.similarity+'%',row.shared.join(', ')].join(' · ')).join(' / ') || '비교할 기업이 없어요.')
    } catch(e) { setComparison(e.message) }
  }
  const [tab, setTab] = useState(job == null ? 0 : 1)
  return <Panel title={c.name} close={close}>
    <small>{c.industry} · {c.region} · {c.size}</small>
    <div className="switch company-tabs">{tabs.map((title,i) =>
      <button key={title} aria-pressed={i === tab} onClick={() => setTab(i)}>{title}</button>)}</div>
    {tab !== 1 && <>
      <p>현재 적합도 <strong>{c.pending ? '평가 전' : c.fit+'%'}</strong> · 6개월 목표 {c.end}%</p>
      <div className="skill-bar"><span style={{ width: c.fit + '%' }} /></div>
    </>}
    {tab === 0 && <Info company={c} />}
    {tab === 1 && <Jobs company={c} index={job} apply={i => navigate('/documents', { name:c.name, job:i })} />}
    {tab === 2 && <>
      <dl className="track-facts">
        <div><dt>역량 일치도</dt><dd>{score}%</dd></div>
        <div><dt>준비 기간</dt><dd>6개월</dd></div>
        <div><dt>우선 보완</dt><dd>{c.index === 0 ? '데이터 분석, 광고 실무' : c.focus.slice(0,2).join(', ')}</dd></div>
      </dl>
      <h3>지원 전략</h3><p>{c.strategy}</p>
      <h3>추천 준비 활동</h3><p>{c.id ? c.focus.slice(0,3).join(' · ')+' 관련 프로젝트' : '데이터 분석 자격증 취득 · '+businesses[c.group][0]+' 프로젝트 · 마케팅 공모전 참여'}</p>
      <button className="text-action" onClick={() => navigate('/simulation')}>성장 계획 세우기<ArrowRight size={16} /></button>
    </>}
    {api && <><button className="text-action" onClick={compare}>유사 기업 비교</button><p>{comparison}</p></>}
    <div className="actions track-buttons"><button className="secondary" onClick={toggle}>{liked ? '관심 기업 해제' : '관심 기업 추가'}</button>
      {tab !== 1 && <button onClick={() => setTab(1)}>공고 보기<ArrowRight size={16} /></button>}
    </div>
  </Panel>
}
