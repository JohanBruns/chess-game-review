// Serializes the searches of one engine worker. This Stockfish build crashes ("unreachable") on
// a `go` that arrives before the previous search's bestmove — even right after a `stop`. So a
// request that supersedes a running search stops it and waits for its bestmove; only the newest
// waiting request is kept. The replaced search's output belongs to another position and has to
// be ignored: `isLive` is false for its info lines, `finished` returns false for its bestmove.
export interface SearchQueue {
  // `start` posts the search's position + go commands, now or once the engine is free.
  request: (start: () => void) => void
  // Ends the running search without a successor and drops a waiting one.
  cancel: () => void
  // Call on every bestmove. True when it answers the latest request.
  finished: () => boolean
  isLive: () => boolean
}

export function createSearchQueue(post: (command: string) => void): SearchQueue {
  let running = false
  let replaced = false
  let waiting: (() => void) | null = null

  const run = (start: () => void) => {
    running = true
    replaced = false
    start()
  }
  const replaceRunning = () => {
    if (!replaced) post('stop')
    replaced = true
  }

  return {
    request(start) {
      if (!running) return run(start)
      waiting = start
      replaceRunning()
    },
    cancel() {
      waiting = null
      if (running) replaceRunning()
    },
    finished() {
      const wanted = running && !replaced
      const next = waiting
      running = false
      waiting = null
      if (next) run(next)
      return wanted
    },
    isLive: () => running && !replaced,
  }
}
