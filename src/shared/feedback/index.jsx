import { Component } from 'react'
import { CircleAlert, Inbox, RotateCw, WifiOff } from 'lucide-react'
import './feedback.css'

export function Skeleton({ width = '100%', height = 14, className = '' }) {
  return <span className={'fb-block ' + className} style={{ width, height }} aria-hidden="true" />
}

export function Spinner({ label, size = 24, brand = false }) {
  return <div className={'fb-spinner fb-delay' + (brand ? ' fb-brand' : '')} role="status" aria-label={label}>
    {brand && <img src="/favicon.svg" width="46" height="46" alt="내잎핏" />}
    <span className="fb-ring" style={{ width:size, height:size }} aria-hidden="true" />
  </div>
}

export function LoadingButton({ loading, disabled, children, className = '', ...props }) {
  return <button {...props} className={className + (loading ? ' fb-busy' : '')}
    aria-busy={loading || undefined} disabled={disabled || loading}>
    {children}
    {loading && <span className="fb-ring" aria-hidden="true" />}
  </button>
}

export function EmptyState({ icon:Icon = Inbox, children, action, onAction, disabled, loading }) {
  return <div className="fb-state fb-empty">
    <Icon size={26} strokeWidth={1.6} aria-hidden="true" />
    <p>{children}</p>
    {onAction && <LoadingButton type="button" disabled={disabled} loading={loading} className="text-action" onClick={onAction}>{action}</LoadingButton>}
  </div>
}

export function ErrorState({ error, title, retry, action = '다시 시도', inline = false, latestUrl, children }) {
  if (!error) return null
  const Icon = error.code === 'network' ? WifiOff : CircleAlert
  const conflict = ['revision_conflict','version_conflict','conflict','already_completed'].includes(error.code)
  return <div className={'fb-state fb-failure' + (inline ? ' fb-inline' : '')}>
    <Icon size={inline ? 17 : 28} strokeWidth={1.7} aria-hidden="true" />
    <div role="alert">
      {title && <strong>{title}</strong>}
      <p>{typeof error === 'string' ? error : error.message}</p>
    </div>
    {retry && <button type="button" className="text-action" onClick={retry}>
      {action === '다시 시도' && <RotateCw size={15} />}{action}
    </button>}
    {conflict && <button type="button" className="text-action" onClick={() => window.open(latestUrl ?? window.location.href, '_blank')}>
      새 탭에서 최신 기록 확인
    </button>}
    {children}
  </div>
}

export class ErrorBoundary extends Component {
  state = { failed:false }
  static getDerivedStateFromProps(props, state) {
    return props.resetKey !== state.resetKey ? { resetKey:props.resetKey, failed:false } : null
  }
  static getDerivedStateFromError() { return { failed:true } }
  render() {
    if (!this.state.failed) return this.props.children
    return <div className="fb-recover">
      <ErrorState title="화면을 표시하지 못했어요." error="문제가 계속되면 새로고침해 주세요."
        retry={() => this.setState({ failed:false })}>
        <button className="text-action" onClick={() => window.location.reload()}>새로고침</button>
      </ErrorState>
    </div>
  }
}
