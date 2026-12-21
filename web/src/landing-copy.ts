import type { Lang } from './i18n.ts';

export type LandingCopy = {
  navHelp: string;
  navLogin: string;
  navOpen: string;
  heroKicker: string;
  heroTitle: string;
  heroSub: string;
  heroCta: string;
  heroSecond: string;
  previewLabel: string;
  previewOutOf: string;
  previewPills: string[];
  stats: Array<{ value: string; label: string }>;
  stepsTitle: string;
  steps: Array<{ title: string; body: string }>;
  honestTitle: string;
  honestLead: string;
  honest: Array<{ title: string; body: string }>;
  featuresTitle: string;
  featuresLead: string;
  features: Array<[string, string]>;
  faqTitle: string;
  faq: Array<[string, string]>;
  faqMore: string;
  ctaTitle: string;
  footer: string;
  disclaimer: string;
  legalTerms: string;
  legalPrivacy: string;
  legalCookies: string;
};

const EN: LandingCopy = {
  navHelp: 'Help',
  navLogin: 'Log in',
  navOpen: 'Open your runs',
  heroKicker: 'Free English practice test',
  heroTitle: 'Find out where your English actually is.',
  heroSub: '25 adaptive questions, a score from 10 to 160 with eight subscores, in about fifteen minutes. Free, no appointment, nobody watching.',
  heroCta: 'Start a free run',
  heroSecond: 'See how it works',
  previewLabel: 'Example result: 135 out of 160, with eight subscores',
  previewOutOf: 'of 160 · practice estimate',
  previewPills: ['25 questions', 'about 15 minutes'],
  stats: [
    { value: '25', label: 'adaptive questions' },
    { value: '15', label: 'minutes, roughly' },
    { value: '10–160', label: 'score scale' },
    { value: '8', label: 'subscores' },
  ],
  stepsTitle: 'How it works',
  steps: [
    { title: 'Sign up', body: 'Email and a password. Twenty seconds, no card.' },
    { title: 'Answer 25 questions', body: 'Reading, listening, writing and speaking. The difficulty follows your answers, so it finds your edge in a quarter of the time a fixed test needs.' },
    { title: 'Read your result', body: '10 to 160 plus eight subscores, with the same arithmetic the big tests publish. Share a link if you want to.' },
  ],
  honestTitle: 'Honest by design.',
  honestLead: 'A practice estimate should say what it is. This one says it on every screen.',
  honest: [
    { title: 'Not a certificate, and it says so.', body: 'Every result and shared page calls itself a self-administered practice estimate. No institution should accept it as anything else.' },
    { title: 'No proctoring, no pressure.', body: 'The camera preview stays visible while you speak and your recordings stay yours. Stop halfway and nothing breaks, nothing is charged.' },
    { title: 'Free, with no paid tier behind it.', body: 'It runs on one small server. There is no card, no trial countdown, and no upgrade waiting after the score.' },
  ],
  featuresTitle: 'What you get',
  featuresLead: 'The full format minus the price of a proctored exam: adaptive difficulty, eight published subscores and a model-graded writing and speaking section.',
  features: [
    ['Adaptive difficulty', 'A hard question means the last one went well. You are not answering forty easy ones to find your level.'],
    ['Eight subscores', 'Reading, writing, speaking and listening, plus literacy, comprehension, conversation and production, so you know what to work on.'],
    ['Scored by a model', 'Written and spoken answers go to a language model with a published rubric, not to a keyword counter.'],
    ['Replay your spoken answers', 'Every spoken answer is recorded so you can listen back to it in the review. The camera preview stays visible while you record.'],
    ['Share link with a code', 'A verification code on the certificate, so a link in a CV can actually be checked.'],
    ['Unlimited retakes', 'Every run is free, and the home screen keeps your best score.'],
    ['English and Russian', 'Sign-up, setup, the run shell, the result and settings switch between both languages. The questions themselves are in English, obviously.'],
    ['Your data is yours', 'Export everything as JSON, and delete the account with one password confirmation.'],
  ],
  faqTitle: 'Questions',
  faq: [
    ['Is this an official certificate?', 'No. It is a practice estimate with a published method. No university accepts it, and none should.'],
    ['Why is it free?', 'Because it runs on one small server and nobody is paying for proctoring. There is no paid tier hiding behind this one.'],
    ['Do I need a camera?', 'For the speaking questions, yes. Everything else works without one.'],
    ['What happens to my recordings?', 'They stay on the server, only you can open them, and deleting the account deletes them.'],
    ['How close is it to a real test?', 'The item types and the score arithmetic follow the public format. The calibration behind a commercial test is not something an outsider can reproduce, and we say so instead of implying otherwise.'],
  ],
  faqMore: 'More in the help centre, or write to us from there.',
  ctaTitle: 'Fifteen minutes. No card. Find out where you are.',
  footer: 'lektor EDU - a free practice test.',
  disclaimer: 'Not affiliated with, endorsed by, or connected to Duolingo.',
  legalTerms: 'Terms',
  legalPrivacy: 'Privacy',
  legalCookies: 'Cookies',
};

const RU: LandingCopy = {
  navHelp: 'Помощь',
  navLogin: 'Войти',
  navOpen: 'Мои прогоны',
  heroKicker: 'Бесплатный тренировочный тест по английскому',
  heroTitle: 'Узнайте, где на самом деле ваш английский.',
  heroSub: '25 адаптивных вопросов, оценка от 10 до 160 и восемь сабскоров - примерно за пятнадцать минут. Бесплатно, без записи, и никто не следит.',
  heroCta: 'Начать бесплатно',
  heroSecond: 'Как это работает',
  previewLabel: 'Пример результата: 135 из 160 и восемь сабскоров',
  previewOutOf: 'из 160 · тренировочная оценка',
  previewPills: ['25 вопросов', 'около 15 минут'],
  stats: [
    { value: '25', label: 'адаптивных вопросов' },
    { value: '15', label: 'минут примерно' },
    { value: '10–160', label: 'шкала оценки' },
    { value: '8', label: 'сабскоров' },
  ],
  stepsTitle: 'Как это работает',
  steps: [
    { title: 'Регистрация', body: 'Почта и пароль. Двадцать секунд, без карты.' },
    { title: '25 вопросов', body: 'Чтение, аудирование, письмо и говорение. Сложность подстраивается под ответы, поэтому уровень находится вчетверо быстрее фиксированного теста.' },
    { title: 'Результат', body: 'От 10 до 160 плюс восемь сабскоров, по той же арифметике, что публикуют большие тесты. Ссылкой можно поделиться.' },
  ],
  honestTitle: 'Честно по замыслу.',
  honestLead: 'Тренировочная оценка должна говорить, что она такое. Эта говорит на каждом экране.',
  honest: [
    { title: 'Не сертификат, и так и написано.', body: 'Каждый результат и каждая публичная страница называют его самостоятельной тренировочной оценкой. Ни один вуз не должен принимать её за что-то другое.' },
    { title: 'Без прокторинга и давления.', body: 'Пока вы говорите, видно превью камеры, а записи остаются вашими. Остановитесь на середине - ничего не сломается и ничего не спишется.' },
    { title: 'Бесплатно, без платного уровня за спиной.', body: 'Всё работает на одном небольшом сервере. Нет карты, нет обратного отсчёта пробного периода и нет предложения «улучшить» после оценки.' },
  ],
  featuresTitle: 'Что вы получаете',
  featuresLead: 'Полный формат без цены прокторингового экзамена: адаптивная сложность, восемь опубликованных сабскоров и письмо с говорением, оценённые моделью.',
  features: [
    ['Адаптивная сложность', 'Трудный вопрос значит, что предыдущий вы ответили хорошо. Не нужно отвечать на сорок лёгких, чтобы найти свой уровень.'],
    ['Восемь сабскоров', 'Чтение, письмо, говорение и аудирование, плюс грамотность, понимание, разговор и продукция - понятно, над чем работать.'],
    ['Оценка моделью', 'Письменные и устные ответы уходят языковой модели с опубликованной рубрикой, а не счётчику ключевых слов.'],
    ['Записи можно переслушать', 'Каждый устный ответ записывается, чтобы вы могли переслушать его в разборе. Пока идёт запись, видно превью камеры.'],
    ['Ссылка с кодом', 'Код верификации на сертификате, так что ссылку в резюме действительно можно проверить.'],
    ['Сколько угодно попыток', 'Каждый прогон бесплатный, а главная хранит лучший результат.'],
    ['Английский и русский', 'Регистрация, подготовка, ход теста, результат и настройки переключаются между двумя языками. Сами вопросы, разумеется, на английском.'],
    ['Данные - ваши', 'Экспорт всего в JSON и удаление аккаунта с одним подтверждением пароля.'],
  ],
  faqTitle: 'Вопросы',
  faq: [
    ['Это официальный сертификат?', 'Нет. Это практическая оценка с опубликованным методом. Ни один вуз её не принимает, и не должен.'],
    ['Почему бесплатно?', 'Потому что всё работает на одном небольшом сервере и никто не платит за прокторинг. Платного уровня за этим нет.'],
    ['Нужна камера?', 'Для вопросов на говорение - да. Всё остальное работает и без неё.'],
    ['Что происходит с записями?', 'Они лежат на сервере, открыть их можете только вы, а удаление аккаунта удаляет и их.'],
    ['Насколько это близко к настоящему тесту?', 'Типы заданий и арифметика оценки повторяют публичный формат. Калибровку коммерческого теста снаружи не воспроизвести, и мы говорим это прямо, а не намекаем на обратное.'],
  ],
  faqMore: 'Больше в центре помощи - и там же можно написать нам.',
  ctaTitle: 'Пятнадцать минут. Без карты. Узнайте, где вы.',
  footer: 'lektor EDU - бесплатный тренировочный тест.',
  disclaimer: 'Не связано с Duolingo и не одобрено компанией.',
  legalTerms: 'Условия',
  legalPrivacy: 'Приватность',
  legalCookies: 'Cookies',
};

export function landingCopy(lang: Lang): LandingCopy {
  return lang === 'ru' ? RU : EN;
}

