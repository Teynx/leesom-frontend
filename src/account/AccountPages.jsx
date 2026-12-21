import { EmptyState, ErrorState, LoadingButton } from '../shared/feedback'
import { useAction } from '../shared/feedback/useAction'
import { useCallback, useState } from 'react'
import Profile from '../profile/Profile'
import { blankProfile, identity } from '../profile/model'
import Diagnosis, { Gauge } from '../diagnosis/Diagnosis'
import { quickReport } from '../diagnosis/quick'
import Section from '../report/Section'
import Resource from './Resource'
import Market from './Market'
import Growth from './Growth'
import Papers from './Papers'
import '../companies/companies.css'
import '../documents/documents.css'
import './account.css'

function Results({ data, navigate }) {
  const result = data.current ?? data
  return <div className="report-grid">
    <Section title="희망 직무 적합도" extra={<button className="text-action" onClick={() => navigate('/profile')}>프로필 수정</button>}>
      {result.score == null ? <p>점수 산정을 보류했어요. 희망 직무와 활동별 수행 항목, 지원 자격을 확인해 주세요.</p> : <Gauge score={result.score} />}
      {!!result.education?.evaluated && <p>희망 직무의 가상 공고 {result.education.evaluated}건 중 {result.education.meets}건의 필수 학력 조건을 충족해요. 전공 우대는 적합도에 반영해요.</p>}
      <p className="fit-note">평가 대상 기업 {result.companies}곳 · 채용 공고 {result.jobs}건 · 보류 또는 자격 미충족 {result.other.length}건</p>
      <button className="text-action" onClick={() => navigate('/companies')}>공고별 근거 보기</button>
    </Section>
    <Section title="세부 역량 분석" extra={<small>일치 / 전체 요구 항목</small>}>
      {result.competencies.map(c => <div key={c.name} className="account-row">
        <b>{c.name}　{c.matched} / {c.required}</b>
        <span className="skill-bar"><span style={{ width: 100 * c.matched / c.required + '%' }} /></span>
        <small>부분 일치 {c.partial}개{c.missing.length > 0 && ' · 보완할 항목 ' + c.missing.join(', ')}</small>
      </div>)}
      <button className="text-action" onClick={() => navigate('/simulation')}>성장 계획 세우기</button>
    </Section>
    {data.history && <>
      <Section title="진단 기록">
        {!data.history.length && <EmptyState>저장된 진단 기록이 없어요.</EmptyState>}
        {data.history.map(row => <div className="account-row" key={row.revision}>
          {new Date(row.created_at).toLocaleString('ko-KR')} · {row.result.score == null ? '평가 보류' : row.result.score + '점'}
        </div>)}
      </Section>
      <Section title="활동 결과">
        <p>{data.total}개 중 {data.completed}개 완료 · 지출 {data.spent.toLocaleString()}원</p>
        {!data.completed && <EmptyState action="성장 트랙 보기" onAction={() => navigate('/track')}>아직 완료한 활동이 없어요.</EmptyState>}
        {data.activities.filter(a => a.record).map(({ id, record }) =>
          <div key={id} className="account-row"><b>{record.name}</b>{record.achievement}</div>)}
        <button className="text-action" onClick={() => navigate('/documents')}>지원 서류 작성</button>
      </Section>
    </>}
  </div>
}

export default function AccountPages({ api, me, setMe, path, title, navigate, query }) {
  const [profile, setProfile] = useState(() => ({
    ...blankProfile, job: me.quick?.job ?? '', skills: me.quick?.skills ?? [], ...me.profile,
  }))
  const action = useAction()
  const [syncFailed, setSyncFailed] = useState(false)
  const busy = action.busy || syncFailed
  const revision = path === '/diagnosis' || path === '/report' ? me.revision : undefined
  const load = useCallback(() => {
    switch (path) {
      case '/profile':
      case '/track':
      case '/simulation': return api.catalog()
      default: return api.call(path.slice(1))
    }
  }, [api, path])

  async function refreshActivity() {
    try {
      const latest = await api.call('me')
      setMe(latest)
      setSyncFailed(false)
      if (path === '/simulation' && window.location.pathname === path) navigate('/track')
    } catch {
      setSyncFailed(true)
    }
  }
  function save(next) {
    return action.run('profile', async () => {
      const saved = await api.call('profile', { profile: next, revision: me.revision })
      setMe({ ...me, profile: saved.profile, education:saved.education, revision: saved.revision })
      setProfile({ ...blankProfile, ...saved.profile })
      if (window.location.pathname === path) navigate('/diagnosis')
    })
  }
  function update(route, body, key) {
    return action.run(key, async () => {
      const { revision } = await api.call(route, { ...body, revision: me.revision })
      if (route === 'favorite') {
        const favorites = body.selected ? [...me.favorites, body.id] : me.favorites.filter(id => id !== body.id)
        setMe({ ...me, revision, favorites })
      } else {
        await refreshActivity()
      }
    })
  }
  function content() {
    if (path === '/profile') return <Resource path={path} title={title} load={load}>{catalog =>
      <Profile quick={me.quick} profile={profile} save={setProfile} finish={save} tags={catalog.tags} error={action.errorFor('profile')} busy={busy} saving={action.pending === 'profile'} />}
    </Resource>
    if (path === '/diagnosis' && me.quick && (!me.profile || query.has('quick') || (me.quick.job === me.profile.job && !me.profile.experiences.length && !me.activities.some(a => a.record) && !query.has('detail')))) return <>
      {me.profile && <div className="account-return"><button className="text-action" onClick={() => navigate('/diagnosis', { detail:1 })}>공고별 적합도 확인</button></div>}
      <Diagnosis profile={{ ...me.profile, education:me.education, quick: me.quick, readiness: true }} report={quickReport(me.quick, me.quickReport)} navigate={navigate} />
    </>
    return <main className="report fit-page account-page">
      <div className="page-title"><div><h1>{title}</h1><p>{identity(me.profile ?? profile)}</p></div>
        {path === '/diagnosis' && me.quick && <button className="text-action" onClick={() => navigate('/diagnosis', { quick:1 })}>간편 진단 보기</button>}
      </div>
      {!me.profile && path !== '/companies' ? <div className="report-grid">
        <Section title="상세 프로필을 먼저 작성해 주세요" className="wide">
          <button className="text-action" onClick={() => navigate('/profile')}>프로필 작성하기</button>
        </Section>
      </div> : path === '/documents' ? <Papers api={api} title={title} me={me} navigate={navigate} query={query} /> :
        <Resource key={path} path={path} title={title} load={load} revision={revision}>{data => {
          const props = { data, me, api, navigate, query, action, busy, update }
          if (path === '/companies') return <Market {...props} />
          if (path === '/simulation' || path === '/track') return <Growth {...props} simulate={path === '/simulation'} />
          return <Results data={data} navigate={navigate} />
        }}</Resource>}
    </main>
  }
  return <>
    {syncFailed && <div className="account-error">
      <ErrorState inline error="활동은 저장했어요. 최신 기록을 다시 불러와 주세요.">
        <LoadingButton className="text-action" loading={action.pending === 'refresh'}
          onClick={() => action.run('refresh', refreshActivity)}>다시 불러오기</LoadingButton>
      </ErrorState>
    </div>}
    {content()}
  </>
}
