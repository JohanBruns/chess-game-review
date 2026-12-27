import { useCallback, useRef } from 'react'

// For lookups that can overtake each other: call the returned function when one starts, and the
// check it returns before using the answer — it's false once a newer one has started.
export function useLatestRequest() {
  const latestRef = useRef(0)
  return useCallback(() => {
    const request = ++latestRef.current
    return () => request === latestRef.current
  }, [])
}
