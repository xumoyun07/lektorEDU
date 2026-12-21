import { Link } from 'react-router-dom';
import { Brand, LanguageButton, useI18n, useSession } from '../App.tsx';
import { landingCopy } from '../landing-copy.ts';

const PREVIEW = [
  ['skill.reading', 130],
  ['skill.writing', 122],
  ['skill.speaking', 138],
  ['skill.listening', 141],
  ['skill.literacy', 126],
  ['skill.comprehension', 136],
  ['skill.conversation', 140],
  ['skill.production', 130],
] as const;

export function LandingScreen() {
  const { user } = useSession();
  const { lang, t } = useI18n();
  const copy = landingCopy(lang);
  const target = user ? '/app' : '/login?mode=signup';

  return (
    <div className="landing">
      <nav className="landing-nav">
        <Brand />
        <div className="nav-right">
          <LanguageButton />
          <Link className="btn ghost nav-help" to="/help">{copy.navHelp}</Link>
          <Link className="btn secondary" to={user ? '/app' : '/login?mode=login'}>{user ? copy.navOpen : copy.navLogin}</Link>
        </div>
      </nav>

      <header className="hero">
        <div className="hero-copy">
          <p className="kicker">{copy.heroKicker}</p>
          <h1 style={{ marginTop: 16 }}>{copy.heroTitle}</h1>
          <p className="sub">{copy.heroSub}</p>
          <div className="hero-actions">
            <Link className="btn" to={target}>{copy.heroCta}</Link>
            <a className="text-link" href="#how">{copy.heroSecond}</a>
          </div>
        </div>
        <div className="hero-art" role="img" aria-label={copy.previewLabel}>
          <div className="preview" aria-hidden="true">
            <div className="preview-inner">
              <p className="preview-kicker">{t('result.estimate')}</p>
              <div className="preview-score-line">
                <span className="preview-score">135</span>
                <span className="preview-unit">{copy.previewOutOf}</span>
              </div>
              <div className="preview-pills">
                {copy.previewPills.map(pill => <span className="preview-pill" key={pill}>{pill}</span>)}
              </div>
              <div className="preview-subscores">
                {PREVIEW.map(([label, value]) => (
                  <div className="preview-sub" key={label}>
                    <div className="preview-label"><span>{t(label)}</span><strong>{value}</strong></div>
                    <div className="preview-bar"><span style={{ width: Math.max(0, ((value - 10) / 150) * 100) + '%' }} /></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="facts">
        {copy.stats.map(fact => (
          <div className="fact" key={fact.label}>
            <span className="fact-value">{fact.value}</span>
            <span className="fact-label">{fact.label}</span>
          </div>
        ))}
      </div>

      <section className="section" id="how">
        <div className="section-head">
          <h2>{copy.stepsTitle}</h2>
        </div>
        <div className="steps">
          {copy.steps.map((step, index) => (
            <div className="step" key={step.title}>
              <span className="step-num">{String(index + 1).padStart(2, '0')}</span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="honest-band">
          <h2>{copy.honestTitle}</h2>
          <p className="honest-lead">{copy.honestLead}</p>
          <div className="honest-grid">
            {copy.honest.map(item => (
              <div className="honest-item" key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>{copy.featuresTitle}</h2>
          <p className="section-lead">{copy.featuresLead}</p>
        </div>
        <div className="feature-list">
          {copy.features.map(([title, body]) => (
            <div className="feature-item" key={title}>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section faq">
        <div className="section-head">
          <h2>{copy.faqTitle}</h2>
        </div>
        {copy.faq.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}</summary>
            <p className="muted small">{answer}</p>
          </details>
        ))}
        <p className="small" style={{ marginTop: 16 }}>
          {copy.faqMore} <Link to="/help">{copy.navHelp}</Link>
        </p>
      </section>

      <section className="cta-final">
        <h2>{copy.ctaTitle}</h2>
        <Link className="btn" to={target}>{copy.heroCta}</Link>
      </section>

      <footer className="landing-footer">
        <span>{copy.footer}</span>
        <span><Link to="/legal/terms">{copy.legalTerms}</Link> · <Link to="/legal/privacy">{copy.legalPrivacy}</Link> · <Link to="/legal/cookies">{copy.legalCookies}</Link></span>
        <span>{copy.disclaimer}</span>
      </footer>
    </div>
  );
}

