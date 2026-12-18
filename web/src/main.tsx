import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router'
import './index.css'
import { CreateEvent } from './pages/CreateEvent'
import { EventsList } from './pages/EventsList'
import { NotFound } from './pages/NotFound'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <nav className="top">
        <Link to="/">Seats</Link>
      </nav>
      <Routes>
        <Route path="/" element={<EventsList />} />
        <Route path="/events/new" element={<CreateEvent />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
