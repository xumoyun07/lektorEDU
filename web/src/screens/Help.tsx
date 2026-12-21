import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.ts';
import { Brand, LanguageButton, useI18n, useSession } from '../App.tsx';
import type { Lang } from '../i18n.ts';

type Article = { topic: string; question: string; answer: string };

const ARTICLES: Record<Lang, Article[]> = {
  en: [
    { topic: 'The run', question: 'How long does a run take?', answer: 'About fifteen minutes: 25 questions, no timer that cuts you off. You can close the tab and come back; the run continues where you stopped.' },
    { topic: 'The run', question: 'Why did the questions suddenly get harder?', answer: 'They are supposed to. Answer one well and the next is a step harder; miss one and it steps back. That is how 25 questions find your edge.' },
    { topic: 'The run', question: 'Can I use my phone?', answer: 'Yes. The site works in Safari and Chrome on a phone, and the camera preview works there too.' },
    { topic: 'The run', question: 'What if my camera does not work?', answer: 'Speaking questions need a microphone. Reading, listening and writing do not. If the browser blocks the camera, allow it in the address bar and check again from the setup screen.' },
    { topic: 'Scoring', question: 'How is the score calculated?', answer: 'Each answer earns 0 to 10 points. Points are averaged per skill, scaled to 10-160, and the overall is the mean of the four skills rounded to the nearest five. Integrated subscores are the means of their pairs.' },
    { topic: 'Scoring', question: 'Who grades the written and spoken answers?', answer: 'A language model with a rubric covering task response, language and cohesion. Answers are cached, so retaking with the same words returns the same score.' },
    { topic: 'Scoring', question: 'Why do I see "scoring your answers" sometimes?', answer: 'Free-text answers are graded one at a time after you submit. It usually takes a few seconds.' },
    { topic: 'Results', question: 'Is this a certificate?', answer: 'No. It is a practice estimate. Every result and every shared page says so, because a university would be wrong to treat it as anything else.' },
    { topic: 'Results', question: 'What is the verification code?', answer: 'Creating a public link turns the link slug into a verification code printed on the certificate. Anyone holding the link can open the same result and see it is genuine.' },
    { topic: 'Results', question: 'Can I delete a shared link?', answer: 'Yes. Revoking it kills the link and the code with it. The result itself stays in your account.' },
    { topic: 'Account', question: 'I did not get the confirmation email.', answer: 'There may be no mail provider configured on this deployment. The home screen shows the link directly when that is the case. If it does not, use "send it again".' },
    { topic: 'Account', question: 'I forgot my password.', answer: 'Use the reset link on the sign-in screen. The link works once and for an hour, and it signs out every other device.' },
    { topic: 'Account', question: 'How do I delete my account?', answer: 'Settings, then Delete the account, then your password. It removes the account, the runs, the recordings and the links. There is no undo.' },
    { topic: 'Privacy', question: 'What do you store?', answer: 'Email, name if you give one, country if you set one, and the runs themselves: answers, audio, and scores. No passport, no precise location, no trackers beyond a page view counter.' },
    { topic: 'Privacy', question: 'Can I take my data elsewhere?', answer: 'Settings, Download JSON. It contains the account, every run, every answer and every share link.' },
  ],
  ru: [
    { topic: 'Прогон', question: 'Сколько длится прогон?', answer: 'Около пятнадцати минут: 25 вопросов, таймера, который выключает тест, нет. Можно закрыть вкладку и вернуться — прогон продолжится с того же места.' },
    { topic: 'Прогон', question: 'Почему вопросы вдруг стали сложнее?', answer: 'Так и задумано. Ответили хорошо — следующий на шаг сложнее; ошиблись — шаг назад. Так 25 вопросов находят ваш уровень.' },
    { topic: 'Прогон', question: 'Можно с телефона?', answer: 'Да. Сайт работает в Safari и Chrome на телефоне, камера там тоже видна.' },
    { topic: 'Прогон', question: 'Что делать, если не работает камера?', answer: 'Для вопросов на говорение нужен микрофон. Чтению, аудированию и письму камера не нужна. Если браузер её заблокировал, разрешите в адресной строке и проверьте ещё раз на экране подготовки.' },
    { topic: 'Оценка', question: 'Как считается оценка?', answer: 'Каждый ответ даёт от 0 до 10 баллов. Баллы усредняются по навыку и переводятся в шкалу 10–160, а итог — среднее четырёх навыков с округлением до пяти. Интегральные сабскоры — средние их пар.' },
    { topic: 'Оценка', question: 'Кто проверяет письменные и устные ответы?', answer: 'Языковая модель по рубрике: выполнение задания, язык и связность. Ответы кэшируются, поэтому те же слова дают ту же оценку.' },
    { topic: 'Оценка', question: 'Почему иногда пишет «оцениваем ответы»?', answer: 'Развёрнутые ответы проверяются по одному после отправки. Обычно это несколько секунд.' },
    { topic: 'Результат', question: 'Это сертификат?', answer: 'Нет, это тренировочная оценка. Об этом написано и в результате, и на каждой публичной странице: вуз не должен принимать её за что-то другое.' },
    { topic: 'Результат', question: 'Что за код проверки?', answer: 'После создания публичной ссылки её код печатается на сертификате. Любой, у кого есть ссылка, откроет тот же результат и увидит, что он настоящий.' },
    { topic: 'Результат', question: 'Можно удалить публичную ссылку?', answer: 'Да. Отзыв ссылки убивает и её, и код. Сам результат остаётся в аккаунте.' },
    { topic: 'Аккаунт', question: 'Не пришло письмо с подтверждением.', answer: 'На этом сервере может быть не настроен почтовый провайдер. Тогда главная показывает ссылку прямо на экране. Если её нет — нажмите «отправить ещё раз».' },
    { topic: 'Аккаунт', question: 'Забыл пароль.', answer: 'Ссылка сброса есть на экране входа. Она работает один раз и час, после чего вы выходите на всех остальных устройствах.' },
    { topic: 'Аккаунт', question: 'Как удалить аккаунт?', answer: 'Настройки, затем «Удалить аккаунт», затем пароль. Удаляются аккаунт, прогоны, записи и ссылки. Отменить это нельзя.' },
    { topic: 'Приватность', question: 'Что вы храните?', answer: 'Почту, имя (если указали), страну (если указали) и сами прогоны: ответы, аудио и оценки. Ни паспорта, ни точной геолокации, никаких трекеров кроме счётчика просмотров.' },
    { topic: 'Приватность', question: 'Можно забрать данные?', answer: 'Настройки → «Скачать JSON». Там аккаунт, каждый прогон, каждый ответ и каждая публичная ссылка.' },
  ],
};

export function HelpScreen() {
  const { user } = useSession();
  const { t, lang } = useI18n();
  const [query, setQuery] = useState('');
  const [email, setEmail] = useState(user?.email ?? '');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const articles = ARTICLES[lang];
    if (!needle) return articles;
    return articles.filter(article =>
      (article.question + ' ' + article.answer + ' ' + article.topic).toLowerCase().includes(needle),
    );
  }, [query, lang]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.support({ email, subject, body });
      setSent(true);
      setSubject('');
      setBody('');
    } catch {
      setError(t('help.sendError'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="landing" style={{ maxWidth: 760 }}>
      <nav className="landing-nav">
        <Brand />
        <div className="row">
          <LanguageButton />
          <Link className="btn ghost" to={user ? '/app' : '/'}>{user ? t('help.runs') : t('help.home')}</Link>
        </div>
      </nav>

      <h1 style={{ marginTop: 8 }}>{t('help.title')}</h1>
      <p className="muted small" style={{ marginTop: 8 }}>{t('help.sub')}</p>

      <div className="field" style={{ marginTop: 20 }}>
        <label htmlFor="help-search" className="sr-only">{t('help.searchPlaceholder')}</label>
        <input
          id="help-search"
          className="faq-search"
          type="search"
          placeholder={t('help.searchPlaceholder')}
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
      </div>

      <div className="faq" style={{ marginTop: 18 }}>
        {shown.map(article => (
          <details key={article.question}>
            <summary>{article.question}</summary>
            <p className="muted small" style={{ marginTop: 8 }}>{article.answer}</p>
            <p className="tiny muted" style={{ marginTop: 6 }}>{article.topic}</p>
          </details>
        ))}
        {shown.length === 0 && <p className="muted small">{t('help.none')}</p>}
      </div>

      <section className="card" style={{ marginTop: 32 }}>
        <h2>{t('help.stuck')}</h2>
        {sent ? (
          <p className="notice" style={{ marginTop: 12 }}>{t('help.gotIt')}</p>
        ) : (
          <form className="ticket-form" onSubmit={submit}>
            <div className="field">
              <label htmlFor="ticket-email">{t('help.yourEmail')}</label>
              <input id="ticket-email" type="email" required value={email} onChange={event => setEmail(event.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="ticket-subject">{t('help.subject')}</label>
              <input id="ticket-subject" type="text" required minLength={3} maxLength={160} value={subject} onChange={event => setSubject(event.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="ticket-body">{t('help.what')}</label>
              <textarea id="ticket-body" required minLength={10} maxLength={5000} value={body} onChange={event => setBody(event.target.value)} />
            </div>
            {error && <p className="error" role="alert">{error}</p>}
            <div>
              <button className="btn" type="submit" disabled={busy}>{busy ? t('pw.sending') : t('help.send')}</button>
            </div>
          </form>
        )}
      </section>

      <footer className="landing-footer">
        <span>lektor EDU - <Link to="/legal/terms">{t('legal.terms')}</Link> - <Link to="/legal/privacy">{t('legal.privacy')}</Link></span>
        <span>Not affiliated with, endorsed by, or connected to Duolingo.</span>
      </footer>
    </div>
  );
}