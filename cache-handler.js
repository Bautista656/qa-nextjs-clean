// cache-handler.js: pages that revalidate, revalidateTag and revalidatePath, shared in Redis.
const fs = require('node:fs')
const path = require('node:path')
const { createClient } = require('redis')

// One connection per instance, opened as soon as Next.js loads this file. A page never waits
// for Redis: while it is down or still connecting, commands fail at once (disableOfflineQueue)
// and the cache answers a miss, so Next.js renders the page; each command gives up after
// half a second; and it keeps reconnecting in the background, with a PING every second.
// Without REDIS_URL (in the build, for example), or with one it cannot use, nothing is shared.
let client
let down = false
function redis() {
  if (!process.env.REDIS_URL || client === null) return null
  if (!client) {
    try {
      client = createClient({
        url: process.env.REDIS_URL,
        disableOfflineQueue: true,
        pingInterval: 1000,
        socket: { connectTimeout: 1000, reconnectStrategy: (retries) => Math.min(retries * 200, 5000) },
      })
    } catch (error) {
      console.error('Next.js cache: REDIS_URL cannot be used, pages are rendered without Redis:', error.message)
      client = null
      return null
    }
    client.on('error', (error) => {
      if (!down) console.error('Next.js cache: Redis is not answering, pages are rendered without it:', error.message || error.code)
      down = true
    })
    client.on('ready', () => (down = false))
    client.connect().catch(() => {})
  }
  return client.isReady ? client : null
}
redis()
const within = (command, ms = 500) =>
  Promise.race([command, new Promise((_, reject) => setTimeout(() => reject(new Error('Redis took too long')), ms).unref())])

// Pages carry binary data (Buffers, and a Map of them): kept as base64 inside the JSON.
const pack = (value) =>
  value instanceof Uint8Array ? { $buffer: Buffer.from(value).toString('base64') }
  : value instanceof Map ? { $map: [...value].map(([key, item]) => [key, pack(item)]) }
  : Array.isArray(value) ? value.map(pack)
  : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, pack(item)]))
  : value
const unpack = (key, value) =>
  typeof value?.$buffer === 'string' ? Buffer.from(value.$buffer, 'base64')
  : Array.isArray(value?.$map) ? new Map(value.$map)
  : value

module.exports = class CacheHandler {
  constructor(options) {
    // Each deployment keeps its own pages: one of the deployment before names files this
    // one does not have.
    let build = 'dev'
    try {
      build = fs.readFileSync(path.join(options.serverDistDir, '..', 'BUILD_ID'), 'utf8').trim()
    } catch {}
    this.prefix = `next:${build}:`
  }

  async get(key, ctx) {
    const client = redis()
    if (!client) return null
    try {
      const stored = await within(client.get(this.prefix + key))
      if (!stored) return null
      const entry = JSON.parse(stored, unpack)
      // A tag revalidated after the entry was written, on any instance, makes it a miss.
      const tags =
        entry.value?.kind === 'FETCH'
          ? [...(ctx?.tags ?? []), ...(ctx?.softTags ?? [])]
          : String(entry.value?.headers?.['x-next-cache-tags'] ?? '').split(',').filter(Boolean)
      if (tags.length) {
        const revalidated = await within(client.hmGet('next:revalidated-tags', tags))
        if (revalidated.some((at) => Number(at) > entry.lastModified)) return null
      }
      return entry
    } catch {
      return null
    }
  }

  async set(key, data) {
    const client = redis()
    if (!client) return
    try {
      const entry = JSON.stringify({ value: pack(data), lastModified: Date.now() })
      // A week unused and it goes: Next.js renders the page again when it is asked for.
      await within(client.set(this.prefix + key, entry, { expiration: { type: 'EX', value: 7 * 24 * 60 * 60 } }))
    } catch {}
  }

  // revalidateTag, and revalidatePath, which calls it with the path's own tag.
  async revalidateTag(tags) {
    const client = redis()
    if (!client) return
    const now = String(Date.now())
    try {
      await within(client.hSet('next:revalidated-tags', Object.fromEntries([tags].flat().map((tag) => [tag, now]))))
    } catch {}
  }

  resetRequestCache() {}
}
