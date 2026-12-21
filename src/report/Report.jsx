import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronDown, Download, X } from 'lucide-react'
import { averageFit, initial, months } from './data'
import { Skills, Trend, Opportunities, CompanyFit } from './Charts'
import { Timeline, Costs, Activity, Wellbeing } from './Records'
import Section from './Section'
import './report.css'

function Summary({ period, current }) {
  return <Section title="진단 요약" className="summary">
    <table>
      <thead><tr><th scope="col">항목</th><th scope="col">첫 진단</th><th scope="col">{period}개월 차</th></tr></thead>
      <tbody>
        <tr><th scope="row">마케팅 직무 순위</th><td>상위 {initial.rank}%</td><td>상위 {current.rank}%</td></tr>
        <tr><th scope="row">추천 기업</th><td>{initial.companies}곳</td><td>{current.companies}곳</td></tr>
        <tr><th scope="row">추천 채용 공고</th><td>{initial.jobs}건</td><td>{current.jobs}건</td></tr>
        <tr><th scope="row">관심 기업 평균 적합도</th><td>{averageFit(initial)}%</td><td>{averageFit(current)}%</td></tr>
      </tbody>
    </table>
  </Section>
}

const writingTips = [
  '브랜드별 고객 분석 노트에서 고객층이 달랐던 두 브랜드를 골라 보세요. 어떤 차이를 발견했나요?',
  '지원할 브랜드의 고객층을 분석 노트와 비교해 보세요. 그 고객에게 어떤 문구로 제품을 소개할지 적어 보세요.',
  '공모전 설문에서 눈에 띈 응답 하나를 고르고, 그 응답이 브랜드 전략에 어떤 영향을 줬는지 적어 보세요.',
  'SNS 운영 보고서에서 반응이 달랐던 게시물 두 개를 골라 보세요. 무엇을 바꿨고 결과는 어땠나요?',
  '광고 전환율 분석 보고서에서 캠페인 기획에 참고할 만한 수치를 골라 보세요. 그 수치를 보고 어떤 결정을 내렸나요?',
  '포트폴리오에 광고 전환율 분석 사례를 넣어 보세요. 어떤 수치를 보고 캠페인을 어떻게 바꿀지 판단했는지 적으면 좋아요.',
]

function Evaluation({ period, notify }) {
  return <Section title="지원 서류 준비" className="wide evaluation"
    extra={<button className="text-action" onClick={notify}>지원 서류 작성<ArrowRight size={16} /></button>}>
    <p>{writingTips[period - 1]}</p>
    <p className="roles"><b>추천 직무</b>브랜드 마케팅, 퍼포먼스 마케팅, 콘텐츠 기획</p>
  </Section>
}

function Detail({ detail, close }) {
  const ref = useRef(null)
  useEffect(() => { ref.current.showModal() }, [])
  return <dialog ref={ref} onClose={close} aria-labelledby="detail-title"
    onClick={event => { if (event.target === ref.current) ref.current.close() }}>
    <div>
      <div className="section-heading">
        <h2 id="detail-title">{detail.title}</h2>
        <button aria-label="닫기" onClick={() => ref.current.close()}><X /></button>
      </div>
      {detail.content}
    </div>
  </dialog>
}

export default function Report({ notify }) {
  const [period, setPeriod] = useState(months.length - 1)
  const [detail, setDetail] = useState(null)
  const current = months[period]
  const history = months.slice(0, period + 1)

  return <main className="report">
    <div className="page-title">
      <div><h1>성장 리포트</h1><p>김민지 · 마케팅</p></div>
      <div className="actions">
        <label>
          <select aria-label="리포트 기간" value={period} onChange={event => setPeriod(Number(event.target.value))}>
            {months.slice(1).map((_, i) => <option value={i + 1} key={i}>{i + 1}개월 차까지</option>).reverse()}
          </select>
          <ChevronDown size={15} />
        </label>
        <button onClick={() => window.print()}><Download size={16} />리포트 저장</button>
      </div>
    </div>
    <div className="report-grid">
      <Trend history={history} />
      <Summary period={period} current={current} />
      <Skills current={current} />
      <Timeline history={history} show={setDetail} />
      <Opportunities history={history} />
      <CompanyFit current={current} show={setDetail} />
      <Costs current={current} />
      <Activity period={period} />
      <Wellbeing history={history} />
      <Evaluation period={period} notify={notify} />
    </div>
    {detail && <Detail detail={detail} close={() => setDetail(null)} />}
  </main>
}
