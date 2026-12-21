import { useState } from 'react'
import { Panel } from '../track/Dialogs'

const labels = { login: '로그인', signup: '회원가입', recover: '비밀번호 재설정' }

export default function AccountForm({ api, quick, close, enter }) {
  const [mode, setMode] = useState(quick ? 'signup' : 'login')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [handle, setHandle] = useState('')
  const title = labels[mode]

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const values = Object.fromEntries(new FormData(event.currentTarget))
    setError('')
    setBusy(true)
    try {
      if (mode === 'login') enter(await api.login(values, quick))
      else setCode((await api[mode](values)).recoveryCode)
    } catch (e) {
      setError(e.message)
    } finally { setBusy(false) }
  }
  function switchTo(next) {
    setError('')
    setCode('')
    setMode(next)
  }
  return <Panel title={code ? '복구 코드를 보관해 주세요' : title} className="visit-dialog"
    close={event => { if (busy || code) event?.preventDefault(); else close() }}>
    {code ? <>
      <p>비밀번호를 잊었을 때 필요해요. 이 코드는 한 번만 보여 드려요.</p>
      <p><code>{code}</code></p>
      <button className="visit-primary" onClick={() => switchTo('login')}>보관했어요. 로그인하기</button>
    </> : <form className="profile-fields" onSubmit={submit}>
      <label>아이디<input name="handle" autoComplete="username" value={handle} required maxLength={64} disabled={busy}
        placeholder="영문, 숫자, 밑줄 4~24자" onChange={e => setHandle(e.target.value)} /></label>
      {mode === 'recover' && <label>복구 코드<input name="recoveryCode" required disabled={busy} autoComplete="off" /></label>}
      <label>{mode === 'recover' ? '새 비밀번호' : '비밀번호'}
        <input key={mode} name="password" disabled={busy} type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          placeholder="8자 이상" required minLength={8} /></label>
      {quick && mode === 'login' && <small>로그인하면 이번 답변으로 계정의 간편 진단을 갱신해요.</small>}
      {mode === 'signup' && <small>계정과 입력 기록은 서버에 저장돼요. 가상 정보만 사용해 주세요.</small>}
      {error && <p role="alert">{error}</p>}
      <button disabled={busy} className="visit-primary">{busy ? '처리 중…' : title}</button>
      <div className="track-links">{Object.keys(labels).filter(k => k !== mode).map(k =>
        <button key={k} type="button" className="text-action" disabled={busy} onClick={() => switchTo(k)}>{labels[k]}</button>)}</div>
    </form>}
  </Panel>
}
