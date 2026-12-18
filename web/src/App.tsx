import { Armchair } from 'lucide-react'
import { BrowserRouter, Link, Route, Routes } from 'react-router'
import { CreateEvent } from './pages/CreateEvent'
import { EventPage } from './pages/EventPage/EventPage'
import { EventsList } from './pages/EventsList'
import { MySignup } from './pages/MySignup'
import { NotFound } from './pages/NotFound'

export function App() {
  return (
    <BrowserRouter>
      <NavBar />
      <Routes>
        <Route path="/" element={<EventsList />} />
        <Route path="/events/new" element={<CreateEvent />} />
        <Route path="/events/:id" element={<EventPage />} />
        <Route path="/my-signup" element={<MySignup />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  )
}

function NavBar() {
  return (
    <nav className="top">
      <div className="top-inner">
        <Link to="/" className="brand">
          <Armchair size={22} aria-hidden="true" />
          Seats
        </Link>
      </div>
    </nav>
  )
}
