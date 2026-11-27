import './this-file-does-not-exist'
// The instance's URL, written into the page when it is built: NEXT_PUBLIC_ variables
// reach the browser, so nothing secret ever goes in one.
const apiUrl = process.env.NEXT_PUBLIC_API_URL

export default function Home() {
  return (
    <main>
      <h1>QA app: Next.js</h1>
      <p>No Dockerfile of its own: it is built with the platform's Next.js template.</p>
      <p>
        Whether its key is set is read when the app runs, never when it is built:{' '}
        <a href="/api/status">/api/status</a>
      </p>
      <footer>Instance URL: <code>{apiUrl || 'not set'}</code></footer>
    </main>
  )
}
