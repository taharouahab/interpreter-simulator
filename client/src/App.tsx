import './.css'

const domains = [
        { icon: '✚', name: 'Medical', detail: 'Consultations, emergencies and patient care' },
        { icon: '⚖', name: 'Legal', detail: 'Police interviews, hearings and statements' },
        { icon: '◎', name: 'Community', detail: 'Social services, education and immigration' },
        { icon: '⛑', name: 'HSE & Industrial', detail: 'Safety briefings, incidents and risk assessments' },
]

const languages = ['ENz – FR', 'EN – AR', 'FR – AR']

function App() {
        return (
                <div className="app-shell">
                        <aside className="sidebar">
                                <div className="brand">
                                        <div className="brand-icon">IS</div>
                                        <div><strong>Interpreter</strong><span>SIMULATOR</span></div>
                                </div>
                                <div className="nav-label">WORKSPACE</div>
                                <nav>
                                        <a className="nav-item active" href="#dashboard">⌂ <span>Dashboard</span></a>
                                        <a className="nav-item" href="#scenarios">▤ <span>Scenario library</span></a>
                                        <a className="nav-item" href="#simulation">◉ <span>Simulation room</span></a>
                                        <a className="nav-item" href="#assessment">▥ <span>Performance assessment</span></a>
                                        <a className="nav-item" href="#terminology">◇ <span>Terminology laboratory</span></a>
                                        <a className="nav-item" href="#history">◷ <span>Session history</span></a>
                                </nav>
                                <div className="sidebar-bottom">
                                        <a className="nav-item" href="#settings">⚙ <span>Settings</span></a>
                                        <div className="profile">
                                                <div className="avatar">I</div>
                                                <div><strong>Interpreter</strong><span>Individual workspace</span></div>
                                        </div>
                                </div>
                        </aside>

                        <main className="main-content" id="dashboard">
                                <header className="topbar">
                                        <div className="mobile-brand">IS <strong>Interpreter Simulator</strong></div>
                                        <span className="workspace-label">PROFESSIONAL TRAINING WORKSPACE</span>
                                        <div className="status"><span className="status-dot" /> Training environment</div>
                                </header>

                                <section className="welcome">
                                        <div>
                                                <div className="eyebrow">YOUR PROFESSIONAL PRACTICE SPACE</div>
                                                <h1>Train for the moments<br />that matter.</h1>
                                                <p>Build interpreting skills through realistic, voice-based professional simulations.</p>
                                                <a className="primary-button" href="#scenarios">Explore scenarios <span>→</span></a>
                                        </div>
                                        <div className="welcome-art">
                                                <div className="sound-ring ring-one" />
                                                <div className="sound-ring ring-two" />
                                                <div className="mic-icon">🎙</div>
                                                <span>LISTEN · INTERPRET · IMPROVE</span>
                                        </div>
                                </section>

                                <section className="section" id="scenarios">
                                        <div className="section-heading">
                                                <div><div className="eyebrow">PRACTICE AREAS</div><h2>Choose your domain</h2></div>
                                                <span className="muted">04 domains</span>
                                        </div>
                                        <div className="domain-grid">
                                                {domains.map((domain) => (
                                                        <article className="domain-card" key={domain.name}>
                                                                <div className="domain-icon">{domain.icon}</div>
                                                                <h3>{domain.name}</h3>
                                                                <p>{domain.detail}</p>
                                                                <a href="#simulation">Explore scenarios <span>→</span></a>
                                                        </article>
                                                ))}
                                        </div>
                                </section>

                                <section className="section lower-grid">
                                        <article className="panel" id="simulation">
                                                <div className="eyebrow">YOUR NEXT SESSION</div>
                                                <h2>Ready to practise?</h2>
                                                <p>Choose a scenario, listen to the speaker and interpret in your target language.</p>
                                                <div className="language-list">
                                                        {languages.map((language) => <span key={language}>{language}</span>)}
                                                </div>
                                                <button className="primary-button" onClick={() => alert('Simulation setup will be available in the next development stage.')}>Set up a simulation <span>→</span></button>
                                                <small>Consecutive interpreting · Initial training mode</small>
                                        </article>

                                        <article className="panel progress-panel" id="assessment">
                                                <div className="eyebrow">YOUR DEVELOPMENT</div>
                                                <h2>Progress & assessment</h2>
                                                <p>Your practice history and performance insights will appear here.</p>
                                                <div className="progress-placeholder"><span>01</span><div><strong>Accuracy</strong><small>Assessment not yet available</small></div></div>
                                                <div className="progress-placeholder"><span>02</span><div><strong>Terminology</strong><small>Assessment not yet available</small></div></div>
                                                <a href="#history" className="text-link">View session history →</a>
                                        </article>
                                </section>

                                <footer>INTERPRETER SIMULATOR <span>·</span> PROFESSIONAL PRACTICE, POWERED BY AI</footer>
                        </main>
                </div>
        )
}

export default App

