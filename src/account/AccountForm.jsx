import { initial, responses } from '../profile/survey'
import { ErrorState, LoadingButton } from '../shared/feedback'
import { useEffect, useRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import Clover from '../shared/Clover'
import { Panel } from '../track/Dialogs'
import SignupSteps, { Progress } from './SignupSteps'
import { signupProfile, signupSteps } from './signup'
import './auth.css'

function welcomeAnimation() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  return new Promise(resolve => setTimeout(resolve, 700))
}

export default function AccountForm({ api, quick, score, close, enter, expired }) {
  const [mode, setMode] = useState(quick ? 'signup' : 'login')
  const [error, setError] = useState('')
  const [registered, setRegistered] = useState(null)
  const [busy, setBusy] = useState(false)
  const [handle, setHandle] = useState('')
  const [visible, setVisible] = useState(false)
  const [draft, setDraft] = useState({ scale:4.5, grade:'', answers:initial })
  const [page, setPage] = useState(0)
  const steps = signupSteps(draft, quick)
  const step = steps[page]
  const patch = values => setDraft(prev => ({ ...prev, ...values }))
  const login = mode === 'login'
  const title = login ? '로그인' : '회원가입'

  const form = useRef(null)
  const field = ['handle', 'handle_unavailable'].includes(error?.code) ? 'handle' :
    ['credentials_format', 'invalid_credentials'].includes(error?.code) ? 'password' : null
  useEffect(() => {
    if (field && !busy) form.current.elements[field].focus()
  }, [field, busy])
  useEffect(() => {
    if (!login && step === 'account') {
      form.current.closest('dialog').scrollTop = 0
      form.current.querySelector('h3').focus({ preventScroll:true })
    }
  }, [login, step])
  function validation(name) {
    if (name !== field) return {}
    return { 'aria-invalid':true, 'aria-describedby':'auth-error' }
  }
  const warning = field && <small id="auth-error" className="fb-field-error" role="alert">{error.message}</small>

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const values = Object.fromEntries(new FormData(event.currentTarget))
    setError('')
    setBusy(true)
    try {
      let registration = registered?.handle === handle ? registered : null
      if (!login) {
        const answers = quick ?? responses({ ...draft.answers, job:draft.answers.job.trim() })
        registration = { handle, profile:signupProfile(draft, answers), quick:answers }
        await api.signup({ ...values, ...registration })
        switchTo('login', registration)
      }
      const [me] = await Promise.all([api.login(values, login && !registered ? quick : undefined, registration), !login && welcomeAnimation()])
      enter(me)
    } catch (e) {
      setError(e)
    } finally { setBusy(false) }
  }

  function switchTo(next, justRegistered = null) {
    setError('')
    setRegistered(justRegistered)
    setVisible(false)
    setMode(next)
  }

  if (registered && busy) return <Panel title="가입이 완료됐어요" className="visit-dialog auth-dialog auth-welcome" locked close={close}>
    <div role="status"><Clover />로그인하고 있어요.</div>
  </Panel>

  return <Panel title={title} className="visit-dialog auth-dialog" locked={busy} close={close}>
    {!login && step !== 'account' ? <SignupSteps p={draft} patch={patch} steps={steps} step={step}
      back={() => page ? setPage(page - 1) : quick ? close() : switchTo('login')}
      next={() => setPage(page + 1)} login={() => switchTo('login')} /> :
    <form ref={form} className="auth-form" onSubmit={submit} onInput={() => setError('')}>
      {!login && <Progress step={step} steps={steps} />}
      {expired && login && !registered && <small role="status">로그인이 만료됐어요. 다시 로그인해 주세요.</small>}
      {login && quick && <div className="auth-score"><span>{quick.job}</span><strong>{score}점</strong></div>}
      <label>아이디
        <input {...validation('handle')} name="handle" autoComplete="username" value={handle} required maxLength={24} disabled={busy}
          placeholder={login ? '' : '영문, 숫자, 밑줄 4~24자'}
          onChange={e => setHandle(e.target.value)} />
        {field === 'handle' && warning}
      </label>
      <div className="auth-password">
        <label htmlFor="auth-password">비밀번호</label>
        <div>
          <input {...validation('password')} id="auth-password" key={mode} name="password" disabled={busy} type={visible ? 'text' : 'password'}
            autoComplete={login ? 'current-password' : 'new-password'} placeholder={login ? '' : '8자 이상'} required minLength={8} />
          <button type="button" aria-label={visible ? '비밀번호 숨기기' : '비밀번호 보기'} onClick={() => setVisible(!visible)}>
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {field === 'password' && warning}
      </div>
      {registered && <small role="status">가입은 완료됐어요. 비밀번호를 입력해 다시 로그인해 주세요.</small>}
      {quick && login && !registered && <small>로그인하면 이번 답변으로 간편 진단을 갱신해요.</small>}
      {!field && <ErrorState inline error={error} />}
      <LoadingButton loading={busy} className="visit-primary">{title}</LoadingButton>
      {!login && <button type="button" className="text-action" disabled={busy}
        onClick={() => { setPage(page - 1); setError(''); setVisible(false) }}>이전 단계</button>}
      <button type="button" className="auth-switch" disabled={busy} onClick={() => switchTo(login ? 'signup' : 'login')}>
        {login ? '회원가입' : '로그인'}
      </button>
    </form>}
  </Panel>
}
