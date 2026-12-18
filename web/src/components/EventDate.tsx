import { Calendar } from 'lucide-react'
import { formatDateTime } from '../utils/format'

export function EventDate({
  iso,
  large = false,
}: Readonly<{ iso: string; large?: boolean }>) {
  return (
    <div className={`event-date stack muted${large ? ' large' : ''}`}>
      <Calendar size={large ? 17 : 16} aria-hidden="true" />
      {formatDateTime(iso)}
    </div>
  )
}
