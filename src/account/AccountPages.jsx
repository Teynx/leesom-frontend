import { useCallback, useRef, useState } from 'react'
import Profile from '../profile/Profile'
import { blankProfile, identity } from '../profile/model'
import Diagnosis, { Gauge } from '../diagnosis/Diagnosis'
import { quickReport } from '../diagnosis/quick'
import Section from '../report/Section'
import Resource from './Resource'
import Market from './Market'
import Growth from './Growth'
import Papers from './Papers'
import './account.css'

function Results({ data, navigate }) {
  const result = data.current ?? data
  return <div className="report-grid">
    <Section title="희망 직무 적합도" extra={<button className="text-action" onClick={() => navigate('/profile')}>프로필 수정</button>}>
      {result.score == null ? <p>점수 산정을 보류했어요. 희망 직무와 활동별 수행 항목, 지원 자격을 확인해 주세요.</p> : <Gauge score={result.score} />}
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
        {data.history.map(row => <div className="account-row" key={row.revision}>
          {new Date(row.created_at).toLocaleString('ko-KR')} · {row.result.score == null ? '평가 보류' : row.result.score + '점'}
        </div>)}
      </Section>
      <Section title="활동 결과">
        <p>{data.total}개 중 {data.completed}개 완료 · 지출 {data.spent.toLocaleString()}원</p>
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
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const locked = useRef(false)
  const load = useCallback(() => {
    switch (path) {
      case '/profile':
      case '/track':
      case '/simulation': return api.catalog()
      case '/documents': return Promise.all(['companies','documents','applications'].map(route => api.call(route)))
      default: return api.call(path.slice(1))
    }
  }, [api, path])

  async function run(work) {
    if (locked.current) return
    locked.current = true
    setBusy(true)
    setError('')
    try { await work() }
    catch (e) { setError(e.message) }
    finally { setBusy(false); locked.current = false }
  }
  function save(next) {
    return run(async () => {
      const saved = await api.call('profile', { profile: next, revision: me.revision })
      setMe({ ...me, profile: saved.profile, revision: saved.revision })
      setProfile({ ...blankProfile, ...saved.profile })
      navigate('/diagnosis')
    })
  }
  function update(route, body) {
    return run(async () => {
      const { revision } = await api.call(route, { ...body, revision: me.revision })
      if (route === 'favorite') {
        const favorites = body.selected ? [...me.favorites, body.id] : me.favorites.filter(id => id !== body.id)
        setMe({ ...me, revision, favorites })
      } else {
        try {
          setMe(await api.call('me'))
          navigate('/track')
        } catch {
          setError('활동을 저장했지만 최신 기록을 불러오지 못했어요. 새로고침해 주세요.')
        }
      }
    })
  }
  function content() {
    if (path === '/profile') return <Resource load={load}>{catalog =>
      <Profile profile={profile} save={setProfile} finish={save} tags={catalog.tags} notify={setError} busy={busy} />}
    </Resource>
    if (path === '/diagnosis' && me.quick && (!me.profile || query.has('quick'))) return <>
      {me.profile && <div className="example-notice"><button className="text-action" onClick={() => navigate('/diagnosis')}>상세 진단으로 돌아가기</button></div>}
      <Diagnosis profile={{ quick: me.quick, readiness: true }} report={quickReport(me.quick, me.quickReport)} navigate={navigate} />
    </>
    return <main className="report fit-page account-page">
      <div className="page-title"><div><h1>{title}</h1><p>{identity(me.profile ?? profile)}</p></div>
        {path === '/diagnosis' && me.quick && <button className="text-action" onClick={() => navigate('/diagnosis', { quick:1 })}>간편 진단 보기</button>}
      </div>
      {!me.profile && path !== '/companies' ? <div className="report-grid">
        <Section title="상세 프로필을 먼저 작성해 주세요" className="wide">
          <button className="text-action" onClick={() => navigate('/profile')}>프로필 작성하기</button>
        </Section>
      </div> : <Resource key={path + (path === '/companies' ? '' : me.revision)} load={load}>{data => {
        const props = { data, me, api, navigate, query, run, busy, update }
        if (path === '/companies') return <Market {...props} />
        if (path === '/simulation' || path === '/track') return <Growth {...props} simulate={path === '/simulation'} />
        if (path === '/documents') return <Papers {...props} />
        return <Results data={data} navigate={navigate} />
      }}</Resource>}
    </main>
  }
  return <>
    {error && <div className="account-error" role="alert">{error}<button onClick={() => setError('')}>닫기</button></div>}
    {busy && <div className="toast" role="status">처리 중…</div>}
    {content()}
  </>
}
