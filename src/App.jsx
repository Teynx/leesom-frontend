import { useEffect, useState } from 'react'
import {
  Bell, Building2, ChartNoAxesColumn, ChartPie, ChartSpline, Check, ChevronDown,
  ChevronRight, CircleHelp, Files, Menu, Route, Settings, Sprout, UserRound, X,
} from 'lucide-react'
import Report from './report/Report'

const groups = [
  ['취업 준비', [[UserRound, '내 프로필'], [ChartNoAxesColumn, 'AI 취업 진단'], [Building2, '기업 탐색']]],
  ['성장 관리', [[ChartSpline, '성장 시뮬레이션'], [Route, '나의 성장 트랙'], [ChartPie, '성장 리포트']]],
  ['취업 지원', [[Files, '지원 서류']]],
]

function Sidebar({ open, close, notify }) {
  return <>
    {open && <button className="backdrop" aria-label="메뉴 닫기" onClick={close} />}
    <aside className={open ? 'sidebar open' : 'sidebar'}>
      <div className="brand">
        <a href="/report"><img src="/favicon.svg" alt="" width="36" />내잎핏</a>
        <button className="mobile" aria-label="메뉴 닫기" onClick={close}><X /></button>
      </div>
      <nav aria-label="주요 메뉴">
        {groups.map(([title, items]) => <div className="group" key={title}>
          <h2>{title}</h2>
          {items.map(([Icon, label]) => {
            const current = label === '성장 리포트'
            return <button key={label} aria-current={current ? 'page' : undefined}
              onClick={() => {
                close()
                if (current) window.scrollTo({ top: 0 })
                else notify()
              }}>
              <Icon size={20} />{label}
            </button>
          })}
        </div>)}
      </nav>
      <div className="sidebar-bottom">
        <section className="track">
          <h2><Sprout size={18} />나의 성장 트랙</h2>
          <p>마케팅 · 6개월 과정</p>
          <div><span />100%</div>
          <small><Check size={14} />9개 중 9개 활동 완료</small>
        </section>
        <div className="tools">
          <button onClick={notify}><Settings size={19} />설정</button>
          <button onClick={() => { close(); notify('기간을 선택하고 차트 위에 마우스를 올려 성장 기록을 확인하세요.') }}><CircleHelp size={19} />이용 안내</button>
        </div>
      </div>
    </aside>
  </>
}

function Header({ openSidebar }) {
  const [popup, setPopup] = useState(null)
  const [unread, setUnread] = useState(true)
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
      <div className="breadcrumb">성장 관리<ChevronRight size={15} /><strong>성장 리포트</strong></div>
      <div className="account">
        <span className="demo">시연 모드</span>
        <button aria-label="알림" aria-expanded={popup === 'alerts'} className={unread ? 'bell unread' : 'bell'}
          onClick={() => { toggle('alerts'); setUnread(false) }}><Bell size={21} /></button>
        <button className="profile" aria-expanded={popup === 'user'} onClick={() => toggle('user')}>
          <img src="/avatar.svg" alt="" width="34" height="34" />김민지<ChevronDown size={16} />
        </button>
        {popup && <div className="popup">
          {popup === 'alerts' ? <><strong>알림</strong><p>6개월 성장 리포트가 완성됐어요.</p><p>새로운 기업 9곳이 추천되었어요.</p></>
            : <><strong>김민지</strong><p>한국미래대학교 경영학과</p><p>마케팅 / 브랜드 기획</p></>}
        </div>}
      </div>
    </div>
  </header>
}

export default function App() {
  const [menu, setMenu] = useState(false)
  const [toast, setToast] = useState(null)
  function notify(message) {
    setToast({ message: typeof message === 'string' ? message : '현재는 성장 리포트만 미리 볼 수 있어요.' })
  }

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(timer)
  }, [toast])

  return <div className="report-page" onKeyDown={event => { if (event.key === 'Escape') setMenu(false) }}>
    <Sidebar open={menu} close={() => setMenu(false)} notify={notify} />
    <Header openSidebar={() => setMenu(true)} />
    <Report notify={notify} />
    {toast && <div className="toast" role="status">{toast.message}</div>}
  </div>
}
