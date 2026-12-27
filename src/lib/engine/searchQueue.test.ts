import { describe, it, expect } from 'vitest'
import { createSearchQueue } from './searchQueue'

// Stands in for the engine worker: like the real build, it dies on a `go` during a search.
function setup() {
  const posted: string[] = []
  let searching = false
  const post = (command: string) => {
    if (command.startsWith('go') && searching) throw new Error('unreachable')
    if (command.startsWith('go')) searching = true
    posted.push(command)
  }
  const queue = createSearchQueue(post)
  return {
    posted,
    queue,
    search: (name: string) => queue.request(() => post(`go ${name}`)),
    bestmove: () => {
      searching = false
      return queue.finished()
    },
  }
}

describe('createSearchQueue', () => {
  it('starts a search at once while the engine is idle', () => {
    const { posted, queue, search, bestmove } = setup()
    expect(queue.isLive()).toBe(false)
    search('a')
    expect(posted).toEqual(['go a'])
    expect(queue.isLive()).toBe(true)
    expect(bestmove()).toBe(true)
    expect(queue.isLive()).toBe(false)
    search('b')
    expect(posted).toEqual(['go a', 'go b'])
  })

  it('stops a superseded search and starts only the newest one after its bestmove', () => {
    const { posted, queue, search, bestmove } = setup()
    search('a')
    search('b')
    search('c')
    expect(posted).toEqual(['go a', 'stop'])
    expect(queue.isLive()).toBe(false) // a's info lines must not count for c

    expect(bestmove()).toBe(false) // a's
    expect(posted).toEqual(['go a', 'stop', 'go c'])
    expect(queue.isLive()).toBe(true)
    expect(bestmove()).toBe(true) // c's
  })

  it('cancel ends the running search, drops the waiting one and ignores the late bestmove', () => {
    const { posted, queue, search, bestmove } = setup()
    search('a')
    search('b')
    queue.cancel()
    expect(bestmove()).toBe(false)
    expect(posted).toEqual(['go a', 'stop'])
  })

  it('a search requested after a cancel still waits for the old bestmove', () => {
    const { posted, queue, search, bestmove } = setup()
    search('a')
    queue.cancel()
    search('b')
    expect(posted).toEqual(['go a', 'stop'])
    expect(bestmove()).toBe(false)
    expect(posted).toEqual(['go a', 'stop', 'go b'])
    expect(bestmove()).toBe(true)
  })

  it('does nothing on a cancel while idle', () => {
    const { posted, queue } = setup()
    queue.cancel()
    expect(posted).toEqual([])
  })
})
