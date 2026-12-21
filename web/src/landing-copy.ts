import type { Lang } from './i18n.ts';

export type LandingCopy = {
  navHelp: string;
  navLogin: string;
  navOpen: string;
  heroTitle: string;
  heroSub: string;
  heroCta: string;
  heroSecond: string;
  problemTitle: string;
  problems: Array<{ title: string; body: string }>;
  problemNote: string;
  stepsTitle: string;
  steps: Array<{ title: string; body: string }>;
  featuresTitle: string;
  features: Array<[string, string]>;
  faqTitle: string;
  faq: Array<[string, string]>;
  faqMore: string;
  ctaTitle: string;
  footer: string;
  disclaimer: string;
};

const EN: LandingCopy = {
  navHelp: 'Help',
  navLogin: 'Log in',
  navOpen: 'Open your runs',
  heroTitle: 'Find out where your English actually is.',
  heroSub: '25 adaptive questions, a score from 10 to 160 with eight subscores, in about fifteen minutes. Free, no appointment, nobody watching.',
  heroCta: 'Start a free run',
  heroSecond: 'See how it works',
  problemTitle: 'Two things people say about the big tests',
  problems: [
    { title: 'It costs a month of rent to find out', body: 'A serious English test runs two hundred dollars or more, and you pay before you know whether you are even close.' },
    { title: 'And it is a whole day', body: 'Book a slot, travel to a centre, sit in a room with a stranger watching, then wait days for a number you could probably have guessed.' },
  ],
  problemNote: 'Both are fair. Neither is necessary if all you want is to know where you stand today.',
  stepsTitle: 'How it works',
  steps: [
    { title: 'Sign up', body: 'Email and a password. Twenty seconds, no card.' },
    { title: 'Answer 25 questions', body: 'Reading, listening, writing and speaking. The difficulty follows your answers, so it finds your edge in a quarter of the time a fixed test needs.' },
    { title: 'Read your result', body: '10 to 160 plus eight subscores, with the same arithmetic the big tests publish. Share a link if you want to.' },
  ],
  featuresTitle: 'What you get',
  features: [
    ['Adaptive difficulty', 'A hard question means the last one went well. You are not answering forty easy ones to find your level.'],
    ['Eight subscores', 'Reading, writing, speaking and listening, plus literacy, comprehension, conversation and production, so you know what to work on.'],
    ['Scored by a model', 'Written and spoken answers go to a language model with a published rubric, not to a keyword counter.'],
    ['Camera on, honestly', 'The camera preview stays visible while you speak, and your spoken answers are recorded and stay yours. Nothing is proctored, and every result says so.'],
    ['Share link with a code', 'A verification code on the certificate, so a link in a CV can actually be checked.'],
    ['Unlimited retakes', 'Every run is free, and the home screen keeps your best score.'],
    ['English and Russian', 'Sign-up, setup, the run shell, the result and settings switch between both languages. The questions themselves are in English, obviously.'],
    ['Your data is yours', 'Export everything as JSON, and delete the account with one password confirmation.'],
  ],
  faqTitle: 'Questions',
  faq: [
    ['Is this an official certificate?', 'No. It is a practice estimate with a published method. No university accepts it, and none should.'],
    ['Why is it free?', 'Because it runs on one machine and nobody is paying for proctoring. There is no paid tier hiding behind this one.'],
    ['Do I need a camera?', 'For the speaking questions, yes. Everything else works without one.'],
    ['What happens to my recordings?', 'They stay on the server, only you can open them, and deleting the account deletes them.'],
    ['How close is it to a real test?', 'The item types and the score arithmetic follow the public format. The calibration behind a commercial test is not something an outsider can reproduce, and we say so instead of implying otherwise.'],
  ],
  faqMore: 'More in the help centre, or write to us from there.',
  ctaTitle: 'Fifteen minutes. No card. Find out where you are.',
  footer: 'lektor EDU - a free practice test.',
  disclaimer: 'Not affiliated with, endorsed by, or connected to Duolingo.',
};

const RU: LandingCopy = {
  navHelp: 'Помощь',
  navLogin: 'Войти',
  navOpen: 'Мои прогоны',
  heroTitle: 'Узнайте, где на самом деле ваш английский.',
  heroSub: '25 адаптивных вопросов, оценка от 10 до 160 и восемь сабскоров - примерно за пятнадцать минут. Бесплатно, без записи, и никто не следит.',
  heroCta: 'Начать бесплатно',
  heroSecond: 'Как это работает',
  problemTitle: 'Две вещи, которые говорят о больших тестах',
  problems: [
    { title: 'Узнать стоит как месяц аренды', body: 'Серьёзный тест по английскому стоит двести долларов и больше, и платить нужно до того, как узнаешь, близко ли ты вообще.' },
    { title: 'И это целый день', body: 'Записаться, доехать до центра, сидеть в комнате под присмотром незнакомца, потом ждать днями число, которое ты, скорее всего, и сам угадал бы.' },
  ],
  problemNote: 'Оба аргумента честные. Ни один из них не обязателен, если нужно просто понять, где ты сегодня.',
  stepsTitle: 'Как это работает',
  steps: [
    { title: 'Регистрация', body: 'Почта и пароль. Двадцать секунд, без карты.' },
    { title: '25 вопросов', body: 'Чтение, аудирование, письмо и говорение. Сложность подстраивается под ответы, поэтому уровень находится вчетверо быстрее фиксированного теста.' },
    { title: 'Результат', body: 'От 10 до 160 плюс восемь сабскоров, по той же арифметике, что публикуют большие тесты. Ссылкой можно поделиться.' },
  ],
  featuresTitle: 'Что вы получаете',
  features: [
    ['Адаптивная сложность', 'Трудный вопрос значит, что предыдущий вы ответили хорошо. Не нужно отвечать на сорок лёгких, чтобы найти свой уровень.'],
    ['Восемь сабскоров', 'Чтение, письмо, говорение и аудирование, плюс грамотность, понимание, разговор и продукция - понятно, над чем работать.'],
    ['Оценка моделью', 'Письменные и устные ответы уходят языковой модели с опубликованной рубрикой, а не счётчику ключевых слов.'],
    ['Камера включена, честно', 'Пока вы говорите, видна камера, а устные ответы записываются и принадлежат вам. Прокторинга нет, и каждый результат об этом говорит.'],
    ['Ссылка с кодом', 'Код верификации на сертификате, так что ссылку в резюме действительно можно проверить.'],
    ['Сколько угодно попыток', 'Каждый прогон бесплатный, а главная хранит лучший результат.'],
    ['Английский и русский', 'Регистрация, подготовка, ход теста, результат и настройки переключаются между двумя языками. Сами вопросы, разумеется, на английском.'],
    ['Данные - ваши', 'Экспорт всего в JSON и удаление аккаунта с одним подтверждением пароля.'],
  ],
  faqTitle: 'Вопросы',
  faq: [
    ['Это официальный сертификат?', 'Нет. Это практическая оценка с опубликованным методом. Ни один вуз её не принимает, и не должен.'],
    ['Почему бесплатно?', 'Потому что всё работает на одной машине и никто не платит за прокторинг. Платного уровня за этим нет.'],
    ['Нужна камера?', 'Для вопросов на говорение - да. Всё остальное работает и без неё.'],
    ['Что происходит с записями?', 'Они лежат на сервере, открыть их можете только вы, а удаление аккаунта удаляет и их.'],
    ['Насколько это близко к настоящему тесту?', 'Типы заданий и арифметика оценки повторяют публичный формат. Калибровку коммерческого теста снаружи не воспроизвести, и мы говорим это прямо, а не намекаем на обратное.'],
  ],
  faqMore: 'Больше в центре помощи - и там же можно написать нам.',
  ctaTitle: 'Пятнадцать минут. Без карты. Узнайте, где вы.',
  footer: 'lektor EDU - бесплатный тренировочный тест.',
  disclaimer: 'Не связано с Duolingo и не одобрено компанией.',
};

export function landingCopy(lang: Lang): LandingCopy {
  return lang === 'ru' ? RU : EN;
}