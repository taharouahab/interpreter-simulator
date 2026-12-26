import { useState } from 'react'

const roles = ['Individual interpreter', 'Interpreting student', 'Trainer or teacher', 'Agency or institution', 'Other']

export default function RequestAccess({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState(roles[0])
  const [message, setMessage] = useState('')
  const [trap, setTrap] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const send = async () => {
    setBusy(true); setError('')
    try {
      const res = await fetch('/api/request-access', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, role, message, website: trap }), signal: AbortSignal.timeout(20000),
      })
      if (res.ok) { setDone(true); return }
      const j = (await res.json().catch(() => ({}))) as { error?: string }
      setError(j.error ?? 'Could not send your request. Please try again.')
    } catch { setError('Could not reach the server. Check your connection and try again.') }
    finally { setBusy(false) }
  }

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" role="dialog" aria-label="Request access" onClick={(e) => e.stopPropagation()}>
        <h3>Request access</h3>
        {done ? (
          <>
            <p className="ok">Thank you! Your request was sent. You will get a reply by email with your access details.</p>
            <div className="actions"><button className="primary-button" onClick={onClose}>Close</button></div>
          </>
        ) : (
          <>
            <p className="muted">Full access includes a much larger daily allowance of practice scoring, the natural Arabic voice, creating your own scenarios and syncing across devices.</p>
            <label>Your name<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} /></label>
            <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={120} /></label>
            <label>I am a<select value={role} onChange={(e) => setRole(e.target.value)}>{roles.map((r) => <option key={r}>{r}</option>)}</select></label>
            <label>Message (optional)<textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={600} placeholder="Language pairs, domains, how you would use it" /></label>
            <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} />
            <p className="muted-note">Your details are used only to reply to your request. Please do not include any confidential information.</p>
            {error && <div className="err">{error}</div>}
            <div className="actions">
              <button className="ghost-button" onClick={onClose}>Cancel</button>
              <button className="primary-button" onClick={send} disabled={busy || name.trim().length < 2 || !email.includes('@')}>{busy ? 'Sending…' : 'Send request'}</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
