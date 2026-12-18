import { Link } from 'react-router'

export function NotFound() {
  return (
    <main>
      <h1>Page not found</h1>
      <Link to="/">Back to events</Link>
    </main>
  )
}
