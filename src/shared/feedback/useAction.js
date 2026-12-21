import { useRef, useState } from 'react'

// Serialize writes that share a revision while showing progress only at the initiating control.
export function useAction() {
  const lock = useRef(false)
  const [pending, setPending] = useState(null)
  const [failure, setFailure] = useState(null)
  async function run(key, work) {
    if (lock.current) return
    lock.current = true
    setPending(key)
    setFailure(null)
    try { await work() }
    catch (error) { setFailure({ key, error }) }
    finally { setPending(null); lock.current = false }
  }
  return {
    run, pending, busy:pending !== null,
    errorFor:key => failure?.key === key ? failure.error : null,
    clear:() => setFailure(null),
  }
}
