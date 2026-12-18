import { CircleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

export function ErrorMessage({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <p className="error">
      <CircleAlert size={18} aria-hidden="true" />
      {children}
    </p>
  )
}
