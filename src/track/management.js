import { costNames, initial } from '../report/data.js'

export function expenses({ tasks }, budget) {
  const categories = costNames.map(name => ({ name, spent:0, amount:0 }))
  const rows = tasks.flatMap(({ id, activity, record }) => {
    const category = { 어학:1, 자격증:2, 공모전:3 }[activity.type] ?? 0
    const parts = id === 'portfolio' ? [[3,20000], [1,50000]] : [[category,activity.cost]]
    return parts.map(([index,amount]) => {
      const item = categories[index]
      item.amount += amount
      if (record) item.spent += amount
      return { id:id + index, name:index === 1 && id === 'portfolio' ? '어학 재응시' : activity.name,
        category:item.name, amount, paid:Boolean(record) }
    })
  })
  const total = categories.reduce((sum,r) => sum + r.amount, 0)
  return { categories, rows, total, usage:budget ? Math.round(total / budget * 100) : null }
}

export function moodHistory(value) {
  return value && Object.entries(value).every(([month,answers]) => Number(month) >= 1 && Number(month) <= 12 &&
    Array.isArray(answers) && answers.length === initial.mood.length &&
    answers.every(n => Number.isInteger(n) && n >= 0 && n <= 100))
}

export function advice(answers, tasks, month, plan) {
  const [stress, confidence, motivation, pressure, satisfaction] = answers
  const upcoming = tasks.filter(t => !t.record && t.month === month)
  if (stress >= 70 || pressure >= 70) {
    if (upcoming.length > 1 && month < plan.period) {
      return `${upcoming.map(t => t.activity.name).join(', ')} 일정이 겹쳐 있어요. ‘${upcoming.at(-1).activity.name}’ 일정을 다음 달로 옮겨 보세요.`
    }
    return '이번 주에는 준비 시간을 두 번으로 나누고 하루는 쉬어 보세요. 다음 활동은 지난 기록을 정리한 뒤 시작해요.'
  }
  if (Math.min(confidence,motivation,satisfaction) < 50) return '이번 주는 작은 목표 하나만 정해 보세요. 마친 활동에서 배운 점을 한 줄씩 적어보는 것도 좋아요.'
  return `주 ${plan.hours}시간 안에서 지금의 학습량을 유지해 보세요. 한 주가 끝날 때 남은 일정을 점검해요.`
}
