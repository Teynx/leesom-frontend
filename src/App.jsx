import { useEffect, useState } from 'react'
import {
  Bell, Building2, ChartNoAxesColumn, ChartPie, ChartSpline, Check, ChevronDown,
  ChevronRight, Files, Menu, Route, Sprout, UserRound, X,
} from 'lucide-react'
import Report from './report/Report'
import { Demo } from './track/Dialogs'
import { useAlerts } from './shared/useAlerts'
import { Alerts, DemoMenu } from './shared/Menu'
import Onboarding from './profile/Onboarding'
import Profile from './profile/Profile'
import { identity, isProfile } from './profile/model'
import { sample } from './profile/sample'
import Companies from './companies/Companies'
import { catalog, favorites } from './companies/catalog'
import { readDemo, saveDemo, selectDemoAccount } from './lib/demo'
import { draftKey, generate, material } from './documents/generate'
import Documents from './documents/Documents'
import { createApi } from './lib/supabase'
import AccountPages from './account/AccountPages'
import { profileReport } from './diagnosis/profileReport'
import Diagnosis from './diagnosis/Diagnosis'
import './shared/fit.css'
import Simulation from './simulation/Simulation'
import Track from './track/Track'
import { defaultPlan } from './simulation/forecast'
import { emptyProgress, finishDemo, readProgress, statusFor, writeProgress } from './track/progress'
import { readPlan, savePlan } from './simulation/storage'

const pages = {
  '/profile': '내 프로필',
  '/companies': '기업 탐색',
  '/documents': '지원 서류',
  '/diagnosis': 'AI 취업 진단',
  '/report': '성장 리포트',
  '/simulation': '성장 시뮬레이션',
  '/track': '나의 성장 트랙',
}

function currentPath() {
  const path = window.location.pathname.replace(/\/$/, '')
  return Object.hasOwn(pages, path) ? path : '/diagnosis'
}

function TrackStatus({ plan, status: { done, total, percent } }) {
  const background = percent ? `linear-gradient(to right, var(--green) ${percent}%, var(--line) ${percent}%)` : 'var(--line)'
  return <section className="track">
    <h2>나의 성장 트랙</h2>
    <p>마케팅 · {plan.period}개월 과정</p>
    <div><span style={{ background }} />{percent}%</div>
    <small>{total}개 중 {done}개 활동 완료</small>
  </section>
}

const groups = [
  ['취업 준비', [[UserRound, '내 프로필'], [ChartNoAxesColumn, 'AI 취업 진단'], [Building2, '기업 탐색']]],
  ['성장 관리', [[ChartSpline, '성장 시뮬레이션'], [Route, '나의 성장 트랙'], [ChartPie, '성장 리포트']]],
  ['취업 지원', [[Files, '지원 서류']]],
]

function Sidebar({ account, open, close, notify, path, navigate, track, status }) {
  return <>
    {open && <button className="backdrop" aria-label="메뉴 닫기" onClick={close} />}
    <aside className={open ? 'sidebar open' : 'sidebar'}>
      <div className="brand">
        <a href="/diagnosis" onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey) return
          event.preventDefault()
          close()
          navigate('/diagnosis')
        }}><img src="/favicon.svg" alt="" width="36" />내잎핏</a>
        <button className="mobile" aria-label="메뉴 닫기" onClick={close}><X /></button>
      </div>
      <nav aria-label="주요 메뉴">
        {groups.map(([title, items]) => <div className="group" key={title}>
          <h2>{title}</h2>
          {items.map(([Icon, label]) => {
            const destination = Object.keys(pages).find(key => pages[key] === label)
            const current = path === destination
            return <button key={label} aria-current={current ? 'page' : undefined}
              onClick={() => {
                close()
                if (current) window.scrollTo({ top: 0 })
                else if (destination) navigate(destination)
                else notify()
              }}>
              <Icon size={20} />{label}
            </button>
          })}
        </div>)}
      </nav>
      <div className="sidebar-bottom">
        {!account && path === '/report' ? <section className="track">
          <h2><Sprout size={18} />나의 성장 트랙</h2>
          <p>마케팅 · 6개월 과정</p>
          <div><span />100%</div>
          <small><Check size={14} />9개 중 9개 활동 완료</small>
        </section> : track && <TrackStatus plan={track} status={status} />}
      </div>
    </aside>
  </>
}

function Header({ person, openSidebar, title, action, navigate, practice, alerts, example = false }) {
  const [popup, setPopup] = useState(null)
  const choose = fn => { setPopup(null); fn() }
  const toggle = name => setPopup(value => value === name ? null : name)

  useEffect(() => {
    if (!popup) return
    function dismiss(event) {
      if (!event.target.closest('.account') || event.key === 'Escape') setPopup(null)
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', dismiss)
    }
  }, [popup])

  return <header>
    <div className="header-inner">
      <button className="mobile" aria-label="메뉴 열기" onClick={openSidebar}><Menu /></button>
      <div className="breadcrumb">{groups.find(([, items]) => items.some(([, label]) => label === title))[0]}<ChevronRight size={15} /><strong>{title}</strong></div>
      <div className="account">
        {alerts && <button aria-label="알림" aria-expanded={popup === 'alerts'} className={alerts.unread ? 'bell unread' : 'bell'}
          onClick={() => toggle('alerts')}><Bell size={21} /></button>}
        <button className="profile" aria-expanded={popup === 'user'} onClick={() => toggle('user')}>
          <img src="/avatar.svg" alt="" width="34" height="34" />{person.name || '내 프로필'}<ChevronDown size={16} />
        </button>
        {popup && <div className="popup">
          {popup === 'demo' ? <DemoMenu practice={practice} select={key => choose(() => action(key))} />
            : popup === 'alerts' ? <Alerts alerts={alerts} open={(path,params) => choose(() => navigate(path,params))} />
            : <div className="menu-items">
              <strong>{person.name || '내 프로필'}</strong><p>{person.school} {person.major}</p><p>{person.job}</p>
              <button onClick={() => choose(() => navigate('/profile'))}>프로필 수정<ChevronRight size={15} /></button>
              {example ? <>
                <button onClick={() => choose(() => action('account'))}>내 계정으로 돌아가기<ChevronRight size={15} /></button>
                <button onClick={() => setPopup('demo')}>단계 이동<ChevronRight size={15} /></button>
              </> : <button onClick={() => choose(() => action('example'))}>예시 화면 보기<ChevronRight size={15} /></button>}
              <button onClick={() => choose(() => action('logout'))}>로그아웃<ChevronRight size={15} /></button>
            </div>}
        </div>}
      </div>
    </div>
  </header>
}

export default function App() {
  const [me, setMe] = useState(null)
  const [example, setExample] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [error, setError] = useState('')
  function leave() {
    setMe(null)
    setExample(false)
    window.history.replaceState(null, '', '/')
  }
  const [api] = useState(() => {
    let storage
    try { storage = window.sessionStorage } catch { /* 메모리 세션 */ }
    return createApi({ storage, expired: leave })
  })
  const [loading, setLoading] = useState(api.hasSession)
  useEffect(() => {
    if (!loading) return
    let active = true
    api.call('me').then(data => { if (active) setMe(data) })
      .catch(e => { if (active && e.status !== 401) setError(e.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [api, loading])

  async function action(key) {
    if (key === 'logout') {
      setLeaving(true)
      try { await api.logout() }
      catch { setError('이 탭에서 로그아웃했어요. 서버의 세션 종료 여부는 확인하지 못했어요.') }
      leave()
      setLeaving(false)
      return
    }
    window.history.replaceState(null, '', '/diagnosis')
    if (key === 'example') selectDemoAccount(me.user_id)
    setExample(key === 'example')
    window.scrollTo({ top: 0 })
  }

  if (loading || leaving || error) return <div className="report-page onboarding"><main className="first-visit fit-page">
    <div className="visit-body" role="status">{error ? <div>{error}
      <button className="visit-primary" onClick={() => { setError(''); setLoading(api.hasSession()) }}>
        {api.hasSession() ? '다시 시도' : '첫 화면으로'}</button>
    </div> : leaving ? '로그아웃하고 있어요.' : '저장한 기록을 불러오고 있어요.'}</div>
  </main></div>
  if (!me) return <div className="report-page onboarding"><Onboarding api={api} enter={data => {
    window.history.replaceState(null, '', '/diagnosis')
    window.scrollTo({ top: 0 })
    setMe(data)
  }} /></div>
  if (example) return <DemoWorkspace accountAction={action} />
  return <AccountWorkspace api={api} me={me} setMe={setMe} action={action} />
}

function AccountWorkspace({ api, me, setMe, action }) {
  const [path, setPath] = useState(currentPath)
  const [query, setQuery] = useState(() => new URLSearchParams(window.location.search))
  const [menu, setMenu] = useState(false)
  function sync() {
    setPath(currentPath())
    setQuery(new URLSearchParams(window.location.search))
    setMenu(false)
  }
  useEffect(() => {
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])
  useEffect(() => { document.title = pages[path] + ' · 내잎핏' }, [path])
  function navigate(next, params) {
    const search = new URLSearchParams(params)
    window.history.pushState(null, '', next + (search.size ? '?' + search : ''))
    sync()
    window.scrollTo({ top: 0 })
  }
  return <div className="report-page" onKeyDown={e => { if (e.key === 'Escape') setMenu(false) }}>
    <Sidebar account path={path} navigate={navigate} open={menu} close={() => setMenu(false)} />
    <Header key={path} navigate={navigate} action={action} person={me.profile ?? me.quick ?? {}} title={pages[path]} openSidebar={() => setMenu(true)} />
    <AccountPages api={api} me={me} setMe={setMe} path={path} title={pages[path]} navigate={navigate} query={query} />
  </div>
}

function DemoWorkspace({ accountAction }) {
  const [path, setPath] = useState(currentPath)
  const [query, setQuery] = useState(() => new URLSearchParams(window.location.search))
  const [profile, setProfile] = useState(() => readDemo('profile', null, isProfile))
  const person = profile ?? sample
  const caption = identity(person)
  function saveProfile(next) {
    setProfile(next)
    saveDemo('profile', next, notify)
  }
  function finishProfile({ period, hours, budget, quick, ...fields }) {
    updatePlan({ period, hours, budget })
    if (quick && !query.has('returnTo')) {
      const next = { ...fields, period, hours, budget }
      saveProfile(next)
      const { score, items } = profileReport(next)
      saveDemo('diagnosis', { score, items }, notify)
    }
    const company = catalog(documentStatus).find(c => c.name === query.get('returnTo'))
    const job = company?.jobs[Number(query.get('job'))]
    if (!job) return navigate('/diagnosis', { analyze: 1 })
    const versions = readDemo('documents', {})
    const saved = versions?.[draftKey(company,job,reportExample)]
    if (saved?.resume?.length) {
      // 지원자 수정 후 이력서 기본 정보만 갱신하고 작성 중인 본문은 보존한다.
      saved.resume[0] = generate(material(person, documentStatus, company), company, job).resume[0]
      saveDemo('documents', versions, notify)
    }
    navigate('/documents', { name:company.name, job:query.get('job'), edit:1, ...(reportExample && {source:'report'}) })
  }
  const [plan, setPlan] = useState(() => readPlan('draft'))
  const [practice, setPractice] = useState(() => readDemo('practice', false) === true)
  const trackKey = practice ? 'practiceTrack' : 'track'
  const [track, setTrack] = useState(() => readPlan(trackKey))
  const [progress, setProgress] = useState(() => track && readProgress(track.period, practice))
  const [interests, setInterests] = useState(() => readDemo('interests', favorites, Array.isArray))
  const [demo, setDemo] = useState(false)
  const status = track && statusFor(track.period, progress)
  // 고정 리포트에서 트랙 없이 바로 작성할 때만 가상 완료 기록을 읽는다.
  // 실제 트랙이나 개인 프로필에 예시 활동을 추가하지 않는다.
  const reportExample = query.get('source') === 'report' && !track
  const documentStatus = reportExample ? statusFor(6, finishDemo(emptyProgress())) : status
  const alerts = useAlerts({ status, progress, notify })
  const list = catalog(status)
  const selected = interests.map(name => list.find(c => c.name === name)).filter(Boolean)
  function toggle(name) {
    const next = interests.includes(name) ? interests.filter(n => n !== name) : [...interests, name]
    setInterests(next)
    saveDemo('interests', next, notify)
  }
  const [menu, setMenu] = useState(false)
  const [toast, setToast] = useState(null)
  function notify(message) {
    setToast({ message: typeof message === 'string' ? message : '아직 준비 중인 기능이에요.' })
  }

  useEffect(() => {
    function onPopState() {
      setPath(currentPath())
      setQuery(new URLSearchParams(window.location.search))
      setDemo(false)
      setMenu(false)
      setToast(null)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    document.title = `${pages[path]} · 예시 · 내잎핏`
  }, [path])

  function navigate(next, params = {}) {
    if (!pages[next]) return notify()
    const search = new URLSearchParams(params)
    setQuery(search)
    setDemo(false)
    window.history.pushState(null, '', next + (search.size ? '?' + search : ''))
    setPath(next)
    setToast(null)
    window.scrollTo({ top: 0 })
  }

  function updatePlan(next) {
    setPlan(next)
    if (!savePlan('draft', next)) notify('성장 계획을 저장하지 못했어요.')
  }

  function createTrack() {
    setTrack(plan)
    if (plan.period !== track?.period) setProgress(readProgress(plan.period, practice))
    navigate('/track')
    if (!savePlan(trackKey, plan)) notify('성장 트랙을 저장하지 못했어요. 새로고침하면 트랙이 사라져요.')
  }

  function updateProgress(next, period = track.period) {
    setProgress(next)
    const saved = writeProgress(period, next, practice)
    if (!saved) notify('활동 기록을 저장하지 못했어요. 새로고침하면 변경 사항이 사라져요.')
    return saved
  }

  function action(key) {
    if (key === 'logout' || key === 'account') return accountAction(key)
    if (key === 'finish') return setDemo(true)
    if (key === 'sample') {
      saveProfile(sample)
      updatePlan(defaultPlan)
      navigate('/profile')
      return
    }
    const preview = key !== 'restore'
    const next = preview ? (key === 'created' ? defaultPlan : null) : readPlan('track')
    setPractice(preview)
    setTrack(next)
    setProgress(next && (preview ? emptyProgress() : readProgress(next.period)))
    if (preview) {
      savePlan('practiceTrack', next)
      writeProgress(6, emptyProgress(), true)
      updatePlan(defaultPlan)
    }
    saveDemo('practice', preview, notify)
    navigate(key === 'initial' ? '/diagnosis' : '/track')
  }

  function completeDemo() {
    const target = track?.period === 6 ? track : defaultPlan
    const saved = track?.period === 6 ? progress : readProgress(6, practice)
    navigate('/report')
    setTrack(target)
    if (!savePlan(trackKey, target)) notify('성장 트랙을 저장하지 못했어요.')
    updateProgress(finishDemo(saved), 6)
  }

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(timer)
  }, [toast])

  return <div className="report-page" onKeyDown={event => { if (event.key === 'Escape') setMenu(false) }}>
    <Sidebar path={path} navigate={navigate} track={track} status={status} open={menu} close={() => setMenu(false)} notify={notify} />
    <Header key={path} example practice={practice} alerts={alerts} navigate={navigate} action={action} person={person} title={pages[path]} openSidebar={() => setMenu(true)} />
    <div className="example-notice">예시 화면 · 변경 사항은 이 브라우저에만 저장돼요.
      <button className="text-action" onClick={() => accountAction('account')}>내 계정으로 돌아가기</button></div>
    {path === '/profile' && <Profile key={query.toString()} profile={profile} save={saveProfile} finish={finishProfile} returning={query.has('returnTo')} notify={notify} />}
    {path === '/diagnosis' && <Diagnosis key={String(practice)} profile={person} caption={caption} list={list} status={status} navigate={navigate} analyze={query.has('analyze')} notify={notify} />}
    {path === '/companies' && <Companies key={query.toString()} caption={caption} list={list} selected={selected} score={status?.score ?? 68}
      toggle={toggle} navigate={navigate} query={query} />}
    {path === '/report' && <Report notify={() => navigate('/documents', !track ? {source:'report'} : {})} />}
    {path === '/documents' && <Documents key={query.toString()} reportExample={reportExample} profile={person} interests={selected.map(c => c.name)} status={documentStatus} query={query} notify={notify} navigate={navigate} />}
    {path === '/simulation' && <Simulation caption={caption} selected={selected} navigate={navigate} plan={plan} setPlan={updatePlan} createTrack={createTrack} />}
    {path === '/track' && <Track practice={practice} key={String(practice) + track?.period + query.toString()} query={query} person={person} caption={caption} navigate={navigate} plan={track} status={status} progress={progress} update={updateProgress}
      setDemo={setDemo} notify={notify} edit={() => {
      navigate('/simulation')
      if (track) updatePlan(track)
    }} />}
    {demo && <div className="report track-page menu-overlay"><Demo name={person.name || '회원'} close={() => setDemo(false)} finish={completeDemo} /></div>}
    {toast && <div className="toast" role="status">{toast.message}</div>}
  </div>
}
