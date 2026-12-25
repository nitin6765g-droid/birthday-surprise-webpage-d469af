import { createHash, timingSafeEqual } from 'node:crypto'
import { getStore } from '@netlify/blobs'
import type { Config, Context } from '@netlify/functions'

// The video and song are bigger than one request may be, so they are stored in
// pieces. A manifest is written last, so a half-finished upload is never shown.
const KINDS = ['video', 'song']
const CHUNK = 2 * 1024 * 1024
const MAX_CHUNKS = 110

type Manifest = { id: string; chunks: number; size: number; type: string; name: string }

const fail = (status: number, error: string) => Response.json({ error }, { status })
const sha = (value: string) => createHash('sha256').update(value).digest()

function isMaker(req: Request) {
  const expected = Netlify.env.get('MAKER_PASSWORD')
  if (!expected) return false
  let given = ''
  try {
    given = decodeURIComponent(req.headers.get('x-maker-password') ?? '')
  } catch {
    return false
  }
  return timingSafeEqual(sha(given), sha(expected))
}

export default async (req: Request, context: Context) => {
  const store = getStore({ name: 'birthday-media', consistency: 'strong' })
  const { kind, id, part } = context.params
  const readManifest = (k: string): Promise<Manifest | null> =>
    store.get(`manifest/${k}`, { type: 'json' })

  if (req.method === 'GET' && !kind) {
    const [video, song] = await Promise.all(KINDS.map(readManifest))
    const siteUrl = (context.site.url ?? '').replace(/^http:\/\/(?!localhost)/, 'https://')
    return Response.json({ video, song, siteUrl }, { headers: { 'Cache-Control': 'no-store' } })
  }

  if (req.method === 'GET') {
    if (!KINDS.includes(kind) || !id || !/^\d+$/.test(part ?? '')) return fail(404, 'not_found')
    const data = await store.get(`${kind}/${id}/${part}`, { type: 'arrayBuffer' })
    if (!data) return fail(404, 'not_found')
    return new Response(data, {
      headers: {
        'Content-Type': 'application/octet-stream',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  }

  if (!isMaker(req)) return fail(401, 'wrong_password')
  if (kind === 'login') return Response.json({ ok: true })
  if (!KINDS.includes(kind)) return fail(404, 'not_found')

  const removeParts = async (keepId?: string) => {
    const { blobs } = await store.list({ prefix: `${kind}/` })
    const old = blobs.filter((b) => !keepId || !b.key.startsWith(`${kind}/${keepId}/`))
    await Promise.all(old.map((b) => store.delete(b.key)))
  }

  if (req.method === 'DELETE') {
    await store.delete(`manifest/${kind}`)
    await removeParts()
    return Response.json({ ok: true })
  }

  if (!id || !/^[a-z0-9-]{8,40}$/.test(id)) return fail(400, 'bad_id')

  if (req.method === 'PUT') {
    if (!/^\d+$/.test(part ?? '') || Number(part) >= MAX_CHUNKS) return fail(400, 'bad_part')
    const body = await req.arrayBuffer()
    if (!body.byteLength || body.byteLength > CHUNK) return fail(413, 'bad_size')
    await store.set(`${kind}/${id}/${Number(part)}`, body)
    return Response.json({ ok: true })
  }

  // POST: every piece has arrived, so make this upload the live one.
  const info = await req.json().catch(() => null)
  const chunks = Number(info?.chunks)
  const size = Number(info?.size)
  if (!Number.isInteger(chunks) || chunks < 1 || chunks > MAX_CHUNKS || !(size > 0)) {
    return fail(400, 'bad_manifest')
  }
  const { blobs } = await store.list({ prefix: `${kind}/${id}/` })
  if (blobs.length !== chunks) return fail(409, 'incomplete')
  const manifest: Manifest = {
    id,
    chunks,
    size,
    type: String(info.type ?? '').slice(0, 80),
    name: String(info.name ?? '').slice(0, 160),
  }
  await store.setJSON(`manifest/${kind}`, manifest)
  await removeParts(id)
  return Response.json({ ok: true })
}

export const config: Config = {
  path: ['/api/media', '/api/media/:kind', '/api/media/:kind/:id', '/api/media/:kind/:id/:part'],
  method: ['GET', 'PUT', 'POST', 'DELETE'],
  rateLimit: { windowLimit: 400, windowSize: 60, aggregateBy: ['ip', 'domain'] },
}
