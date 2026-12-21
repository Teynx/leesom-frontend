import { demoKey } from '../lib/demo.js'
import { defaultPlan } from './forecast.js'

const keys = { draft: 'naeipfit.simulation.v1', track: 'naeipfit.track.v1', practiceTrack: 'naeipfit.practiceTrack.v1' }

export function readPlan(type) {
  try {
    const { period, hours, budget } = JSON.parse(localStorage.getItem(demoKey(keys[type])) ?? '{}')
    if (Number.isInteger(period) && period >= (type === 'draft' ? 0 : 1) && period <= 12
      && Number.isInteger(hours) && hours >= 1 && hours <= 40
      && Number.isInteger(budget) && budget >= 0 && budget <= 2000000) {
      return { period, hours, budget }
    }
  } catch {
    // 저장소 접근이 차단되어도 시연은 계속한다.
  }
  return type === 'draft' ? defaultPlan : null
}

export function savePlan(type, plan) {
  try {
    localStorage.setItem(demoKey(keys[type]), JSON.stringify(plan))
    return true
  } catch {
    return false
  }
}
