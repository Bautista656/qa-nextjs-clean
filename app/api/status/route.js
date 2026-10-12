// Read on every request, on the server: a key belongs to the running app, not to its
// build, so changing it needs no new build. Only whether it is set is answered, never
// its value.
export const dynamic = 'force-dynamic'

export function GET() {
  return Response.json({
    instance_url: process.env.NEXT_PUBLIC_API_URL || null,
    key_configured: Boolean(process.env.QA_API_KEY),
  })
}
