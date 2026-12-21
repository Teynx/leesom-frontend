import Section from '../report/Section'
import { Skeleton } from '../shared/feedback'
import { labels } from '../profile/model'

function repeat(count, render) {
  return Array.from({ length:count }, (_, i) => render(i))
}

function Rows({ count = 5, fields = false, bars = false }) {
  return repeat(count, i => <div className={fields ? 'fb-input' : 'account-row'} key={i}>
    <Skeleton width={fields ? '26%' : (44 + i % 3 * 9) + '%'} />
    <Skeleton width={fields || bars ? '100%' : '74%'} height={fields ? 39 : bars ? 6 : 13} />
    {bars && <Skeleton width="60%" height={12} />}
  </div>)
}

function MarketSkeleton() {
  return <div className="report-grid companies">
    <div className="wide company-tabs fb-line"><Skeleton width={44} /><Skeleton width={70} /><Skeleton width={86} /></div>
    <Section className="wide" title={<Skeleton width={96} height={20} />}>
      <div className="company-filter fb-filters">
        <Skeleton height={39} />{repeat(4, i => <Skeleton key={i} height={39} />)}
      </div>
      {repeat(6, i => <div key={i} className="company-row">
        <div className="company-open">
          <Skeleton width={32} height={32} className="company-icon" />
          <div><Skeleton width={i % 2 ? '55%' : '72%'} /><small><Skeleton width="84%" height={12} /></small></div>
          <div><Skeleton width="77%" /><small><Skeleton width="52%" height={12} /></small></div>
          <Skeleton width={44} /><Skeleton width={56} />
        </div>
        <div className="company-heart fb-line"><Skeleton width={19} height={19} /></div>
      </div>)}
    </Section>
  </div>
}

function Layout({ path }) {
  if (path === '/companies') return <MarketSkeleton />
  if (path === '/track') return <div className="report-grid">
    <Section title="등록한 활동" className="wide"><Rows count={5} bars /></Section>
  </div>
  if (path === '/documents') return <div className="documents">
    <div className="doc-select"><Rows count={2} fields /><Skeleton width={110} height={38} /></div>
    <div className="report-grid doc-grid">
      <Section title="이력서"><Rows fields /></Section>
      <Section title="미리보기"><div className="fb-sheet"><Skeleton width="38%" height={28} /><Rows /></div></Section>
    </div>
  </div>
  if (path === '/profile' || path === '/simulation') {
    const profile = path === '/profile'
    return <div className="report-grid">
      <Section title={profile ? labels[0] : '준비 조건'}><Rows fields count={profile ? 6 : 4} /></Section>
      <Section title={profile ? '프로필 완성도' : '예상 결과'}>
        {profile && <Skeleton width={90} height={44} />}
        <Rows count={profile ? 4 : 1} />
      </Section>
    </div>
  }
  return <div className="report-grid">
    <Section title="희망 직무 적합도">
      <Skeleton className="fb-gauge" width={200} height={200} />
      <Skeleton width="90%" />
    </Section>
    <Section title="세부 역량 분석"><Rows bars /></Section>
    {path === '/report' && <>
      <Section title="진단 기록"><Rows count={3} /></Section>
      <Section title="활동 결과"><Rows count={3} /></Section>
    </>}
  </div>
}

export default function PageSkeleton({ path, title }) {
  return <div className="fb-delay account-page" role="status" aria-label={title + ' 불러오는 중'}>
    <div aria-hidden="true"><Layout path={path} /></div>
  </div>
}
