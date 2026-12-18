import { Armchair } from '@phosphor-icons/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router'
import './index.css'
import { CreateEvent } from './pages/CreateEvent'
import { EventPage } from './pages/EventPage'
import { EventsList } from './pages/EventsList'
import { MySignup } from './pages/MySignup'
import { NotFound } from './pages/NotFound'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <nav className="top">
        <div className="top-inner">
          <Link to="/" className="brand">
            <Armchair size={22} weight="fill" aria-hidden="true" />
            Seats
          </Link>
        </div>
      </nav>
      <Routes>
        <Route path="/" element={<EventsList />} />
        <Route path="/events/new" element={<CreateEvent />} />
        <Route path="/events/:id" element={<EventPage />} />
        <Route path="/my-signup" element={<MySignup />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
