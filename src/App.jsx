import { ErrorBoundary, ErrorState, Spinner } from './shared/feedback'
import { useEffect, useState } from 'react'
import {
  Bell, Building2, ChartNoAxesColumn, ChartPie, ChartSpline, Check, ChevronDown,
  ChevronRight, Files, Menu, Route, Sprout, UserRound, X,
} from 'lucide-react'
import { Alerts, DemoMenu } from './shared/Menu'
import './report/charts.css'
import './report/report.css'
import './shared/menu.css'
import Onboarding from './profile/Onboarding'
import { createApi } from './lib/supabase'
import AccountPages from './account/AccountPages'
import './shared/fit.css'
import './track/track.css'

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
    <p>{plan.job} · {plan.period}개월 과정</p>
    <div><span style={{ background }} />{percent}%</div>
    <small>{total}개 중 {done}개 활동 완료</small>
  </section>
}

const groups = [
  ['취업 준비', [[UserRound, '내 프로필'], [ChartNoAxesColumn, 'AI 취업 진단'], [Building2, '기업 탐색']]],
  ['성장 관리', [[ChartSpline, '성장 시뮬레이션'], [Route, '나의 성장 트랙'], [ChartPie, '성장 리포트']]],
  ['취업 지원', [[Files, '지원 서류']]],
]

export function Sidebar({ open, close, notify, path, navigate, track, status }) {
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
        {path === '/report' && track?.example ? <section className="track">
          <h2><Sprout size={18} />나의 성장 트랙</h2>
          <p>마케팅 · 6개월 과정</p>
          <div><span />100%</div>
          <small><Check size={14} />9개 중 9개 활동 완료</small>
        </section> : track && <TrackStatus plan={track} status={status} />}
      </div>
    </aside>
  </>
}

export function Header({ person, openSidebar, title, action, navigate, practice, alerts }) {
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
        <button aria-label="알림" aria-expanded={popup === 'alerts'} className={alerts.unread ? 'bell unread' : 'bell'}
          onClick={() => toggle('alerts')}><Bell size={21} /></button>
        <button className="profile" aria-expanded={popup === 'user'} onClick={() => toggle('user')}>
          <img src="/avatar.svg" alt="" width="34" height="34" />{person.name || '내 프로필'}<ChevronDown size={16} />
        </button>
        {popup && <div className="popup">
          {popup === 'demo' ? <DemoMenu practice={practice} select={key => choose(() => action(key))} />
            : popup === 'alerts' ? <Alerts alerts={alerts} open={(path,params) => choose(() => navigate(path,params))} />
            : <div className="menu-items">
              <strong>{person.name || '내 프로필'}</strong><p>{person.school} {person.major}</p><p>{person.job}</p>
              <button onClick={() => choose(() => navigate('/profile'))}>프로필 수정<ChevronRight size={15} /></button>
              <button onClick={() => setPopup('demo')}>단계 이동<ChevronRight size={15} /></button>
              <button onClick={() => choose(() => action('logout'))}>로그아웃<ChevronRight size={15} /></button>
            </div>}
        </div>}
      </div>
    </div>
  </header>
}

export default function App() {
  const [me, setMe] = useState(null)
  const [leaving, setLeaving] = useState(false)
  const [error, setError] = useState('')
  const [expired, setExpired] = useState(false)
  function leave() {
    setMe(null)
    window.history.replaceState(null, '', '/')
  }
  const [api] = useState(() => {
    let storage
    try { storage = window.sessionStorage } catch { /* 메모리 세션 */ }
    return createApi({ storage, expired: () => { leave(); setExpired(true) } })
  })
  const [loading, setLoading] = useState(api.hasSession)
  useEffect(() => {
    if (!loading) return
    let active = true
    api.call('me').then(data => { if (active) setMe(data) })
      .catch(e => { if (active && e.status !== 401) setError(e) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [api, loading])

  async function logout() {
    setLeaving(true)
    try { await api.logout() }
    catch { setError('이 탭에서 로그아웃했어요. 서버의 세션 종료 여부는 확인하지 못했어요.') }
    leave()
    setExpired(false)
    setLeaving(false)
  }

  if (loading || leaving || error) return <div className="report-page onboarding"><main className="first-visit fit-page">
    <div className="visit-body">{error ?
      <ErrorState error={error} action={api.hasSession() ? '다시 시도' : '첫 화면으로'}
        retry={() => { setError(''); setLoading(api.hasSession()) }} /> :
      <Spinner brand label={leaving ? '로그아웃 중' : '저장한 기록 불러오는 중'} />}
    </div>
  </main></div>
  if (!me) return <div className="report-page onboarding"><Onboarding api={api} expired={expired} enter={(data, fromPreview) => {
    window.history.replaceState(null, '', fromPreview && data.profile ? '/diagnosis?quick=1' : '/diagnosis')
    window.scrollTo({ top: 0 })
    setExpired(false)
    setMe(data)
  }} /></div>
  return <AccountWorkspace api={api} me={me} setMe={setMe} logout={logout} />
}

function AccountWorkspace({ api, me, setMe, logout }) {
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
  return <ErrorBoundary resetKey={path}>
    <AccountPages key={me.user_id} api={api} me={me} setMe={setMe} path={path} title={pages[path]} navigate={navigate}
      query={query} logout={logout} Sidebar={Sidebar} Header={Header} open={menu} setMenu={setMenu} />
  </ErrorBoundary>
}
