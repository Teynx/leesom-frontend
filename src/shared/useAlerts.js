import { useState } from 'react'
import { readDemo, saveDemo } from '../lib/demo'
import { notifications } from './settings'

export function useAlerts({ status, progress, notify }) {
  const items = notifications(status,progress)
  const [seen,setSeen] = useState(() => readDemo('seen', [], Array.isArray))
  function mark(ids) {
    const next = [...new Set([...seen, ...ids])]
    setSeen(next)
    saveDemo('seen',next,notify)
  }
  return { items, seen, mark, unread: items.some(a => !seen.includes(a.id)) }
}
