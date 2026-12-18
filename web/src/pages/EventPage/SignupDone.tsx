import { Check, CircleCheck, Copy } from 'lucide-react'
import { useRef, useState } from 'react'
import type { SignupResult } from '../../api'

export function SignupDone({
  result,
  onAnother,
}: Readonly<{ result: SignupResult; onAnother: () => void }>) {
  // Token goes in the URL fragment: it is never sent to the server in a request line (A2)
  const link = `${window.location.origin}/my-signup#${result.token}`
  const inputRef = useRef<HTMLInputElement>(null)
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      inputRef.current?.select() // clipboard blocked: let the user copy by hand
    }
  }

  return (
    <section className="card notice">
      <h2 className="stack">
        <CircleCheck size={20} aria-hidden="true" />
        {result.status === 'confirmed'
          ? "You're confirmed!"
          : `You're on the waitlist, position ${result.position}`}
      </h2>
      <p>
        <strong>Save this private link.</strong> It is the only way to check or
        cancel your spot, and it will not be shown again.
      </p>
      <div className="link-copy">
        <input
          ref={inputRef}
          readOnly
          value={link}
          onFocus={(e) => e.target.select()}
        />
        <button
          type="button"
          onClick={copy}
          className={copied ? 'secondary' : undefined}
        >
          {copied ? (
            <Check size={17} aria-hidden="true" />
          ) : (
            <Copy size={17} aria-hidden="true" />
          )}
          {copied ? 'Copied' : 'Copy link'}
        </button>
      </div>
      <button type="button" className="secondary" onClick={onAnother}>
        Sign up someone else
      </button>
    </section>
  )
}
