export function readDemo(name, fallback, valid = () => true) {
  try {
    const raw = localStorage.getItem('naeipfit.' + name + '.v1')
    if (raw !== null) {
      const value = JSON.parse(raw)
      if (valid(value)) return value
    }
  } catch { /* 손상된 저장값은 기본값으로 복원한다. */ }
  return fallback
}

export function saveDemo(name, value, notify) {
  try {
    localStorage.setItem('naeipfit.' + name + '.v1', JSON.stringify(value))
    return true
  } catch {
    notify('브라우저에 저장하지 못했어요. 새로고침하면 변경 사항이 사라져요.')
    return false
  }
}
