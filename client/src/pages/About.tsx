import { useState } from 'react'

type Section = 'about' | 'privacy' | 'terms'
const UPDATED = '24 December 2026'

export default function About({ section = 'about' }: { section?: Section }) {
  const [tab, setTab] = useState<Section>(section)
  return (
    <section className="section legal">
      <div className="section-heading"><div><div className="eyebrow">INTERPRETER SIMULATOR</div><h2>{tab === 'about' ? 'About' : tab === 'privacy' ? 'Privacy' : 'Terms of use'}</h2></div><span className="muted">Updated {UPDATED}</span></div>
      <div className="chips">
        {([['about', 'About'], ['privacy', 'Privacy'], ['terms', 'Terms']] as const).map(([k, l]) => <button key={k} className={`chip ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{l}</button>)}
      </div>

      {tab === 'about' && (
        <article className="panel">
          <p>Interpreter Simulator is a practice tool for consecutive interpreters. It turns practice into a realistic three-party call: a professional speaks, you interpret for the other person, the other person answers, and you interpret back.</p>
          <h3>What you can practise</h3>
          <ul>
            <li>Language pairs: English to French, English to Arabic, and French to Arabic.</li>
            <li>Domains: medical, legal, community and HSE / industrial.</li>
            <li>The whole call: opening and closing scripts, repeating and slowing down the speaker, and noisy or fast lines.</li>
          </ul>
          <h3>How feedback works</h3>
          <p>After each call you get scores for accuracy, terminology, completeness, register and delay, a line-by-line review, a suggested rendering, and a short list of what to work on next. AI scoring judges meaning, so a valid alternative rendering is accepted.</p>
          <h3>Demo and full access</h3>
          <p>Anyone can try the demo, which has a small daily allowance of AI scoring and voice. Full access adds a much larger daily allowance of practice scoring, your own AI-generated scenarios and syncing between your devices. Use <b>Request access</b> at the top to ask for it.</p>
          <p className="muted-note">This is an early version, built and improved with feedback from working interpreters.</p>
        </article>
      )}

      {tab === 'privacy' && (
        <article className="panel">
          <p><b>Please do not enter real cases, real names or any confidential information.</b> Use made-up details only. Interpreters work under confidentiality, and this app is for practice, not for real assignments.</p>
          <h3>What is stored on your device</h3>
          <p>Your practice sessions, scores, AI-generated scenarios, your settings, and (if you unlock) your access password are kept in your browser on your device. Clearing your browser data removes them.</p>
          <h3>What is sent to our server</h3>
          <ul>
            <li><b>For AI scoring:</b> the scenario text and what you said or typed, sent to an AI service to be scored.</li>
            <li><b>For voice input:</b> your short recordings are sent to be turned into text. We do not keep the audio. Recordings you play back on the results page exist only in your browser memory and disappear when you close the page.</li>
            <li><b>For the natural Arabic voice:</b> the Arabic lines of the scenario are sent to be turned into speech.</li>
            <li><b>For syncing (optional):</b> your sessions and generated scenarios, stored under a name and personal code you choose. The code is not stored in readable form.</li>
            <li><b>For Request access:</b> your name, email, role and message, used only to reply to you.</li>
          </ul>
          <h3>The AI service</h3>
          <p>Scoring, transcription, scenario generation and the Arabic voice use Google's Gemini service. On free plans, Google may use the content sent to it to improve its products, and human reviewers may read it. This is another reason to use made-up details only.</p>
          <h3>Other services we rely on</h3>
          <ul>
            <li>Render hosts the app and Supabase stores synced histories and access requests.</li>
            <li>Page fonts load from Google Fonts, so your device contacts Google when the page opens.</li>
            <li>To limit daily use, the server counts requests per visitor address in memory. The app keeps no visitor log of its own, though our hosting provider may keep standard server logs.</li>
            <li>We do not use advertising or tracking cookies.</li>
          </ul>
          <h3>Your choices</h3>
          <p>You can clear your history in your browser at any time. To have your synced data or your access request deleted, send a message through <b>Request access</b> saying so, with the name you used.</p>
          <h3>Who it is for</h3>
          <p>The app is for adults (18 and over).</p>
        </article>
      )}

      {tab === 'terms' && (
        <article className="panel">
          <h3>A practice tool</h3>
          <p>Interpreter Simulator is for training and self-assessment. Scores and feedback are automatic estimates and can be wrong. They are not a certification, an exam result or professional advice, and they do not replace a teacher or a qualification.</p>
          <h3>Using the app</h3>
          <ul>
            <li>Use made-up details only, never real or confidential case information.</li>
            <li>Do not misuse the service: no attempts to overload it, bypass the daily limits, copy its content in bulk or use it to build a competing product.</li>
            <li>Keep your access password or personal code to yourself.</li>
            <li>The scenarios, wording and design belong to the app. You may use them for your own practice.</li>
          </ul>
          <h3>Access</h3>
          <p>Demo and pilot access may change, be limited or be withdrawn at any time. If paid plans are introduced, their price and terms will be shown before you pay.</p>
          <h3>No guarantee</h3>
          <p>The service is provided as it is, may be unavailable at times, and may contain mistakes in the scenarios, translations or scoring. To the extent the law allows, we are not responsible for losses that come from using it.</p>
          <h3>Changes</h3>
          <p>We may update these terms and the privacy notice. The date at the top shows the latest version. Continuing to use the app means you accept the current version.</p>
        </article>
      )}
    </section>
  )
}
