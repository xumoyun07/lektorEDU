import { Link } from 'react-router-dom';
import { Brand, LanguageButton, useI18n, useSession } from '../App.tsx';
import { landingCopy } from '../landing-copy.ts';

export function LandingScreen() {
  const { user } = useSession();
  const { lang } = useI18n();
  const copy = landingCopy(lang);
  const target = user ? '/app' : '/login?mode=signup';

  return (
    <div className="landing">
      <nav className="landing-nav">
        <Brand />
        <div className="row">
          <LanguageButton />
          <Link className="btn ghost" to="/help">{copy.navHelp}</Link>
          <Link className="btn" to={user ? '/app' : '/login?mode=login'}>{user ? copy.navOpen : copy.navLogin}</Link>
        </div>
      </nav>

      <header className="hero">
        <div>
          <h1>{copy.heroTitle}</h1>
          <p className="sub">{copy.heroSub}</p>
          <div className="row" style={{ marginTop: 26 }}>
            <Link className="btn" to={target}>{copy.heroCta}</Link>
            <a className="btn secondary" href="#how">{copy.heroSecond}</a>
          </div>
        </div>
        <img
          className="hero-shot"
          src="/img/product-result.png"
          alt="A lektor result: 135 out of 160 with eight subscores"
          width={1440}
          height={900}
          fetchPriority="high"
          decoding="async"
        />
      </header>

      <section className="section">
        <h2>{copy.problemTitle}</h2>
        <div className="problem">
          {copy.problems.map(problem => (
            <div className="problem-card" key={problem.title}>
              <h3>{problem.title}</h3>
              <p className="muted small" style={{ marginTop: 8 }}>{problem.body}</p>
            </div>
          ))}
        </div>
        <p className="muted small" style={{ marginTop: 20 }}>{copy.problemNote}</p>
      </section>

      <section className="section" id="how">
        <h2>{copy.stepsTitle}</h2>
        <div className="steps">
          {copy.steps.map((step, index) => (
            <div className="step" key={step.title}>
              <div className="num">{index + 1}</div>
              <h3>{step.title}</h3>
              <p className="muted small" style={{ marginTop: 6 }}>{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>{copy.featuresTitle}</h2>
        <table className="feature-table">
          <tbody>
            {copy.features.map(([title, body]) => (
              <tr key={title}>
                <td>{title}</td>
                <td className="muted">{body}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="section faq">
        <h2>{copy.faqTitle}</h2>
        {copy.faq.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}</summary>
            <p className="muted small" style={{ marginTop: 8 }}>{answer}</p>
          </details>
        ))}
        <p className="small" style={{ marginTop: 16 }}>
          {copy.faqMore} <Link to="/help">{copy.navHelp}</Link>
        </p>
      </section>

      <section className="cta-band">
        <h2>{copy.ctaTitle}</h2>
        <Link className="btn" to={target}>{copy.heroCta}</Link>
      </section>

      <footer className="landing-footer">
        <span>{copy.footer}</span>
        <span><Link to="/legal/terms">Terms</Link> - <Link to="/legal/privacy">Privacy</Link> - <Link to="/legal/cookies">Cookies</Link></span>
        <span>{copy.disclaimer}</span>
      </footer>
    </div>
  );
}