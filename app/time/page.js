// Built again at most once a minute, when it is asked for: a page that revalidates. Each
// instance keeps its own copy of it, unless next.config shares the Next.js cache.
export const revalidate = 60

export default function Time() {
  return (
    <main>
      <h1>Rendered at</h1>
      <p>{new Date().toISOString()}</p>
    </main>
  )
}
