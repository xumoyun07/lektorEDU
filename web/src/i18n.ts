export type Lang = 'en' | 'ru';

type Entry = { en: string; ru: string };

/**
 * Flat dictionary, one entry per string, no nesting and no library. The
 * candidate-facing loop is translated; the admin screens stay in English
 * because only the owner reads them.
 */
const MESSAGES: Record<string, Entry> = {
  'auth.title': { en: 'Find your English level', ru: 'Узнайте свой уровень английского' },
  'auth.sub': {
    en: '25 adaptive questions, a score from 10 to 160 with eight subscores. Free, unlimited, and honest about what it is: practice, not a proctored certificate.',
    ru: '25 адаптивных вопросов, оценка от 10 до 160 и восемь сабскоров. Бесплатно, без ограничений и честно: это практика, а не сертификационный экзамен с прокторингом.',
  },
  'auth.signup': { en: 'Create account', ru: 'Создать аккаунт' },
  'auth.login': { en: 'Sign in', ru: 'Войти' },
  'auth.name': { en: 'Name', ru: 'Имя' },
  'auth.email': { en: 'Email', ru: 'Почта' },
  'auth.password': { en: 'Password', ru: 'Пароль' },
  'auth.hint': { en: 'At least 8 characters.', ru: 'Не короче 8 символов.' },
  'auth.submitSignup': { en: 'Create account and start', ru: 'Создать аккаунт и начать' },
  'auth.submitLogin': { en: 'Sign in', ru: 'Войти' },
  'auth.working': { en: 'Working...', ru: 'Секунду...' },
  'auth.forgot': { en: 'Forgot your password?', ru: 'Забыли пароль?' },
  'auth.emailTaken': { en: 'That email already has an account. Sign in instead.', ru: 'На эту почту уже есть аккаунт. Войдите.' },
  'auth.wrong': { en: 'Email or password is wrong.', ru: 'Почта или пароль неверные.' },
  'auth.slow': { en: 'Too many tries. Wait a minute and try again.', ru: 'Слишком много попыток. Подождите минуту.' },
  'auth.generic': { en: 'Something went wrong. Try again.', ru: 'Что-то пошло не так. Попробуйте снова.' },
  'auth.disclaimer': { en: 'Not affiliated with, endorsed by, or connected to Duolingo.', ru: 'Не связано с Duolingo и не одобрено компанией.' },

  'home.hello': { en: 'Hello', ru: 'Привет' },
  'home.sub': { en: 'A practice run is 25 adaptive questions and takes 15 to 20 minutes.', ru: 'Один прогон - 25 адаптивных вопросов, 15-20 минут.' },
  'home.best': { en: 'Best so far', ru: 'Лучший результат' },
  'home.verifyTitle': { en: 'Confirm your email.', ru: 'Подтвердите почту.' },
  'home.verifyBody': {
    en: 'Nothing is blocked without it, but a verified address is how you would recover the account.',
    ru: 'Без этого всё работает, но подтверждённый адрес нужен, чтобы восстановить аккаунт.',
  },
  'home.verifySend': { en: 'Send the link', ru: 'Отправить ссылку' },
  'home.verifyAgain': { en: 'Send it again', ru: 'Отправить ещё раз' },
  'home.verifyNow': { en: 'No mail provider here, so:', ru: 'Почтового провайдера здесь нет, поэтому:' },
  'home.verifyConfirm': { en: 'confirm this address now', ru: 'подтвердить адрес сейчас' },
  'home.noticeTitle': { en: 'This is practice, not a certificate.', ru: 'Это практика, а не сертификат.' },
  'home.noticeBody': {
    en: 'While you speak, the camera preview is visible and your spoken answers are recorded so you can review them. Nothing is proctored, nothing is sent anywhere, and there is no penalty for stopping halfway.',
    ru: 'Пока вы говорите, видна камера, а устные ответы записываются, чтобы вы могли их пересмотреть. Прокторинга нет, никуда ничего не отправляется, и за остановку на середине ничего не будет.',
  },
  'home.start': { en: 'Start a practice run', ru: 'Начать прогон' },
  'home.free': { en: 'Free and unlimited.', ru: 'Бесплатно и без ограничений.' },
  'home.runs': { en: 'Your runs', ru: 'Ваши прогоны' },
  'home.loading': { en: 'Loading...', ru: 'Загрузка...' },
  'home.empty': { en: 'No runs yet. The first one takes 15 minutes.', ru: 'Прогонов пока нет. Первый займёт 15 минут.' },
  'home.answered': { en: 'answered', ru: 'отвечено' },
  'home.scored': { en: 'scored', ru: 'оценён' },
  'home.inProgress': { en: 'in progress', ru: 'в процессе' },
  'home.loadError': { en: 'Could not load your attempts.', ru: 'Не удалось загрузить прогоны.' },

  'setup.title': { en: 'Before you start', ru: 'Перед началом' },
  'setup.sub': {
    en: '25 questions, 15 to 20 minutes. The difficulty follows your answers, so a hard question means the last one went well.',
    ru: '25 вопросов, 15-20 минут. Сложность подстраивается под ответы: трудный вопрос значит, что предыдущий вы ответили хорошо.',
  },
  'setup.rules': { en: 'How to sit it', ru: 'Как проходить' },
  'setup.r1': { en: 'Stay in the frame: your face, eyes and mouth visible the whole time.', ru: 'Будьте в кадре: лицо, глаза и рот видны всё время.' },
  'setup.r2': { en: 'No headphones, no second screen, no notes, no other person in the room.', ru: 'Без наушников, второго экрана, шпаргалок и других людей в комнате.' },
  'setup.r3': { en: 'Do not look answers up. This is a measure of you, and only you read it.', ru: 'Не ищите ответы. Это измерение для вас, и видите его только вы.' },
  'setup.r4': { en: 'You can stop at any point. Nothing is penalised and nothing is lost.', ru: 'Можно остановиться в любой момент. За это ничего не будет, результат не потеряется.' },
  'setup.gear': { en: 'Check your gear', ru: 'Проверьте оборудование' },
  'setup.check': { en: 'Check camera and microphone', ru: 'Проверить камеру и микрофон' },
  'setup.checking': { en: 'Checking...', ru: 'Проверяем...' },
  'setup.again': { en: 'Check again', ru: 'Проверить снова' },
  'setup.denied': { en: 'The browser blocked the camera or the microphone. Allow them in the address bar, then check again.', ru: 'Браузер заблокировал камеру или микрофон. Разрешите их в адресной строке и проверьте снова.' },
  'setup.hint': { en: 'Speaking questions record your answer. Nothing leaves this machine except the run itself.', ru: 'В вопросах на говорение ответ записывается. Кроме самого прогона с этой машины ничего не уходит.' },
  'setup.agree': { en: 'I have read the rules and I am taking this run on my own, without help and without looking things up.', ru: 'Я прочитал правила и прохожу этот прогон сам, без подсказок и поиска ответов.' },
  'setup.start': { en: 'Start the run', ru: 'Начать' },
  'setup.starting': { en: 'Starting...', ru: 'Начинаем...' },
  'setup.note': { en: '25 questions. You can leave and come back.', ru: '25 вопросов. Можно уйти и вернуться.' },
  'setup.error': { en: 'Could not start the run. Is the API up?', ru: 'Не удалось начать прогон. API запущен?' },

  'attempt.question': { en: 'Question', ru: 'Вопрос' },
  'attempt.of': { en: 'of', ru: 'из' },
  'attempt.left': { en: 'minutes left', ru: 'минут осталось' },
  'attempt.next': { en: 'Next question', ru: 'Дальше' },
  'attempt.saving': { en: 'Saving...', ru: 'Сохраняем...' },
  'attempt.loading': { en: 'Loading your run...', ru: 'Загружаем прогон...' },
  'attempt.note': {
    en: 'Answers save one at a time. If you close the tab, reopen this run from the home screen and it continues where you stopped.',
    ru: 'Ответы сохраняются по одному. Если закрыть вкладку, откройте прогон с главной и он продолжится с того же места.',
  },

  'nav.runs': { en: 'Your runs', ru: 'Прогоны' },
  'nav.newRun': { en: 'New run', ru: 'Новый прогон' },
  'nav.help': { en: 'Help', ru: 'Помощь' },
  'nav.settings': { en: 'Settings', ru: 'Настройки' },
  'nav.admin': { en: 'Admin', ru: 'Админка' },
  'nav.signOut': { en: 'Sign out', ru: 'Выйти' },
  'nav.footer': { en: 'practice estimate, not a certificate', ru: 'тренировочная оценка, не сертификат' },

  'result.estimate': { en: 'Your estimate', ru: 'Ваша оценка' },
  'result.outOf': { en: 'out of 160 - estimate', ru: 'из 160 - оценка' },
  'result.answered': { en: 'questions answered', ru: 'вопросов отвечено' },
  'result.of': { en: 'of', ru: 'из' },
  'result.disclosure': {
    en: 'This run was self-administered. The camera preview was on while you spoke and your spoken answers were recorded. This is not a proctored certification, and no institution should treat it as one. It is a measure of where you are today.',
    ru: 'Этот прогон пройден самостоятельно. Пока вы говорили, была видна камера, а устные ответы записаны. Это не сертификация с прокторингом, и ни один вуз не должен считать её таковой. Это оценка вашего уровня на сегодня.',
  },
  'result.breakdown': { en: 'Where the score comes from', ru: 'Из чего складывается оценка' },
  'result.integrated': { en: 'Integrated subscores', ru: 'Интегральные сабскоры' },
  'result.arithmetic': {
    en: 'The overall score is the mean of the four individual subscores, rounded to the nearest five. Each integrated subscore is the mean of the two skills it combines, the same arithmetic the reference test publishes.',
    ru: 'Итоговая оценка - среднее четырёх индивидуальных сабскоров, округлённое до ближайших пяти. Каждый интегральный сабскор - среднее двух навыков, которые он объединяет: та же арифметика, что публикует эталонный тест.',
  },
  'result.shareTitle': { en: 'Share it', ru: 'Поделиться' },
  'result.createLink': { en: 'Create a public link', ru: 'Создать публичную ссылку' },
  'result.linkHint': { en: 'Shows the score and the disclosure. Never your answers.', ru: 'Показывает оценку и дисклеймер. Ответы - никогда.' },
  'result.copy': { en: 'Copy link', ru: 'Копировать ссылку' },
  'result.copied': { en: 'Link ready and copied.', ru: 'Ссылка готова и скопирована.' },
  'result.certificate': { en: 'Certificate', ru: 'Сертификат' },
  'result.certHint': { en: 'A printable page; your browser turns it into a PDF.', ru: 'Страница для печати; браузер превратит её в PDF.' },
  'result.every': { en: 'Every answer', ru: 'Каждый ответ' },
  'result.back': { en: 'Back to your runs', ru: 'К моим прогонам' },
  'result.scoring': { en: 'Scoring your answers', ru: 'Оцениваем ответы' },
  'result.almost': { en: 'Almost there', ru: 'Почти готово' },
  'result.scoringBody': { en: 'The written and spoken answers go to the model one by one. This takes a few seconds.', ru: 'Письменные и устные ответы уходят в модель по одному. Это займёт несколько секунд.' },
  'result.notReady': { en: 'This result is not ready yet.', ru: 'Результат ещё не готов.' },
  'skill.reading': { en: 'Reading', ru: 'Чтение' },
  'skill.writing': { en: 'Writing', ru: 'Письмо' },
  'skill.speaking': { en: 'Speaking', ru: 'Говорение' },
  'skill.listening': { en: 'Listening', ru: 'Аудирование' },
  'skill.literacy': { en: 'Literacy (read + write)', ru: 'Грамотность (чтение + письмо)' },
  'skill.comprehension': { en: 'Comprehension (read + listen)', ru: 'Понимание (чтение + аудирование)' },
  'skill.conversation': { en: 'Conversation (speak + listen)', ru: 'Разговор (говорение + аудирование)' },
  'skill.production': { en: 'Production (write + speak)', ru: 'Продукция (письмо + говорение)' },

  'settings.title': { en: 'Settings', ru: 'Настройки' },
  'settings.verified': { en: 'verified', ru: 'почта подтверждена' },
  'settings.unverified': { en: 'not verified yet', ru: 'почта не подтверждена' },
  'settings.name': { en: 'Name', ru: 'Имя' },
  'settings.country': { en: 'Country code', ru: 'Код страны' },
  'settings.language': { en: 'Interface language', ru: 'Язык интерфейса' },
  'settings.save': { en: 'Save profile', ru: 'Сохранить профиль' },
  'settings.saved': { en: 'Profile saved.', ru: 'Профиль сохранён.' },
  'settings.saveError': { en: 'Could not save. Check the fields.', ru: 'Не удалось сохранить. Проверьте поля.' },
  'settings.password': { en: 'Password', ru: 'Пароль' },
  'settings.current': { en: 'Current password', ru: 'Текущий пароль' },
  'settings.new': { en: 'New password', ru: 'Новый пароль' },
  'settings.change': { en: 'Change password', ru: 'Сменить пароль' },
  'settings.changeNote': { en: 'Signs out every device, this one included.', ru: 'Выход со всех устройств, включая это.' },
  'settings.wrongCurrent': { en: 'The current password is wrong.', ru: 'Текущий пароль неверный.' },
  'settings.data': { en: 'Your data', ru: 'Ваши данные' },
  'settings.dataBody': { en: 'Everything we hold: the account, every run, every answer, every shared link.', ru: 'Всё, что мы храним: аккаунт, каждый прогон, каждый ответ, каждая ссылка.' },
  'settings.download': { en: 'Download JSON', ru: 'Скачать JSON' },
  'settings.deleteTitle': { en: 'Delete the account', ru: 'Удалить аккаунт' },
  'settings.deleteBody': { en: 'This deletes the account, every run, every recording and every public link. There is no undo and no backup copy we can restore.', ru: 'Удаляет аккаунт, все прогоны, все записи и все публичные ссылки. Отменить нельзя, резервной копии для восстановления нет.' },
  'settings.delete': { en: 'Delete my account', ru: 'Удалить аккаунт' },
  'settings.forever': { en: 'Delete forever', ru: 'Удалить навсегда' },
  'settings.keep': { en: 'Keep it', ru: 'Оставить' },
  'settings.deleteWrong': { en: 'That password is wrong, so nothing was deleted.', ru: 'Пароль неверный, ничего не удалено.' },
};

export function translate(key: string, lang: Lang): string {
  const entry = MESSAGES[key];
  if (!entry) return key;
  return entry[lang] ?? entry.en;
}

export function hasTranslation(key: string): boolean {
  return Boolean(MESSAGES[key]);
}