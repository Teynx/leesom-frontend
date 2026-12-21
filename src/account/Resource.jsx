import { useResource } from '../shared/feedback/useResource'
import { ErrorState, Spinner } from '../shared/feedback'
import PageSkeleton from './PageSkeletons'

export default function Resource({ path, title, load, revision, children }) {
  const { data, error, pending, retry } = useResource(load, revision)
  if (data != null) return <>
    {pending && <Spinner label="최신 기록 확인 중" size={18} />}
    <ErrorState inline error={error} retry={retry} />
    {children(data)}
  </>
  const state = pending ? <PageSkeleton path={path} title={title} /> :
    <ErrorState title={title + ' 화면을 불러오지 못했어요.'} error={error} retry={retry} />
  return path === '/profile' ? <main className="report fit-page profile-page">
    <div className="page-title"><h1>{title}</h1></div>{state}
  </main> : state
}
