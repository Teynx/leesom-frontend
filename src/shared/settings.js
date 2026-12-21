import { activities } from '../track/activities.js'

export function notifications(status, progress) {
  const items = []
  const last = Object.keys(progress?.records ?? {}).at(-1)
  const activity = status?.items?.[last] ?? activities[last]
  if (last && activity) {
    if (!status?.items || status.names.length) items.push({ id:'new-' + last, message:`새로운 기업 ${status?.names?.length ?? activity.companies}곳이 추천되었어요.`,
      time:'방금 전', path:'/companies', params:{activity:last} })
    items.push({ id:'done-' + last, message:activity.name + ' 활동을 완료했어요.',
      time:'방금 전', path:'/track', params:{tab:'history'} })
  }
  if (progress?.team) items.push({ id:'team', message:'공모전 팀원 매칭이 완료됐어요.',
    time:'10분 전', path:'/track', params:{team:1} })
  if (!status?.items && !progress?.records.toeic) items.push({ id:'toeic', message:'TOEIC 시험 접수까지 3일 남았어요.',
    time:'어제', path:'/track', params:{task:'toeic'} })
  if (status) items.push({ id:'condition-' + status.month, message:'이번 달 컨디션을 기록해보세요.',
    time:'2일 전', path:'/track', params:{condition:1} })
  items.push({ id:'report', message:'성장 리포트', path:'/report' })
  return items
}

export function resetDemo(storage) {
  const keys = ['signedIn','profile','diagnosis','simulation','track','interests','documents','applications','seen','practice','practiceTrack']
  for (const key of keys) storage.removeItem('naeipfit.' + key + '.v1')
  for (let i=1; i<=12; i++) {
    storage.removeItem('naeipfit.progress.v1.' + i)
    storage.removeItem('naeipfit.practiceProgress.v1.' + i)
    storage.removeItem('naeipfit.condition.' + i + '.v1')
    storage.removeItem('naeipfit.practiceCondition.' + i + '.v1')
  }
}
