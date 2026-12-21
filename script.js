// Сайт остаётся доступным, если браузер запрещает локальное хранилище.
function readPreference(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function savePreference(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Выбор действует до перезагрузки страницы.
  }
}

// ============ ПЕРЕКЛЮЧАТЕЛЬ ТЕМЫ ============
(function () {
  const root = document.documentElement;
  const toggle = document.getElementById('themeToggle');

  // при первой загрузке: сохранённая тема -> системная тема -> светлая
  const saved = readPreference('theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const initial = saved || (prefersDark ? 'dark' : 'light');
  root.setAttribute('data-theme', initial);

  toggle.addEventListener('click', function () {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    savePreference('theme', next);
  });
})();

// ============ ПРИНУДИТЕЛЬНОЕ СКАЧИВАНИЕ ФАЙЛОВ ============
(function () {
  // на file:// принудительное скачивание не работает — оставляем обычное поведение
  if (!/^https?:$/i.test(location.protocol)) return;

  document.querySelectorAll('a[download]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      const url = link.getAttribute('href');
      const name = link.getAttribute('download') || 'file';
      e.preventDefault();
      fetch(url)
        .then(function (r) {
          if (!r.ok) throw new Error('not found');
          return r.blob();
        })
        .then(function (blob) {
          const objUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = objUrl;
          a.download = name;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(objUrl);
        })
        .catch(function () {
          // запасной путь: если что-то пошло не так — просто открываем
          window.location.href = url;
        });
    });
  });
})();

// ============ ПОДРОБНОСТИ ПРОЕКТА ============
(function () {
  const dialog = document.querySelector('.project-dialog');
  if (typeof dialog.showModal !== 'function') return;

  const grid = document.querySelector('.projects');
  const heading = dialog.querySelector('h2');
  const content = dialog.querySelector('.project-dialog__content');

  function openProject(project) {
    heading.textContent = project.querySelector('.project__title').textContent;
    const preview = document.createElement('div');
    const details = document.createElement('div');
    const picture = project.querySelector('.project__thumb picture').cloneNode(true);
    const source = picture.querySelector('source[sizes]');
    if (source) source.sizes = '(max-width: 720px) 94vw, 441px';
    const image = picture.querySelector('img');
    image.loading = 'eager';
    image.alt = '';
    preview.append(picture, project.querySelector('.chips').cloneNode(true));
    project.querySelectorAll('.project__desc, .project__role, .project__links, .project__availability')
      .forEach(function (part) { details.appendChild(part.cloneNode(true)); });
    content.replaceChildren(preview, details);
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  // Кнопки создаются до инициализации переводов.
  grid.querySelectorAll('.project').forEach(function (project, index) {
    const body = project.querySelector('.project__body');
    const title = project.querySelector('.project__title');
    const actions = document.createElement('div');
    const more = document.createElement('button');
    title.id = 'projectTitle' + index;
    more.id = 'projectMore' + index;
    more.type = 'button';
    more.className = 'project__more';
    more.textContent = 'Подробнее';
    more.dataset.en = 'Details';
    more.setAttribute('aria-haspopup', 'dialog');
    more.setAttribute('aria-labelledby', more.id + ' ' + title.id);
    more.addEventListener('click', function () { openProject(project); });

    actions.className = 'project__actions';
    actions.appendChild(more);
    const links = project.querySelector('.project__links');
    if (links) actions.appendChild(links);
    body.appendChild(actions);
  });
  grid.classList.add('projects--compact');

  dialog.addEventListener('click', function (event) {
    if (event.target === dialog) dialog.close();
  });
})();

// ============ КОПИРОВАНИЕ КОНТАКТОВ ============
(function () {
  const status = document.querySelector('.copy-status');
  let timeout;

  function notify(ru, en) {
    clearTimeout(timeout);
    status.textContent = document.documentElement.lang === 'en' ? en : ru;
    timeout = setTimeout(function () { status.textContent = ''; }, 3000);
  }

  const links = document.querySelectorAll('.hero__links a[href^="mailto:"], .hero__links a[href^="tel:"], .contact-row a');
  links.forEach(function (link) {
    const value = link.getAttribute('href').split(':')[1];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-button';
    button.innerHTML = `
      <svg class="icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <rect x="8" y="8" width="13" height="13" rx="2"/>
        <path d="M5 16H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1"/>
      </svg>`;
    const label = document.createElement('span');
    label.className = 'visually-hidden';
    label.textContent = 'Скопировать ' + value;
    label.dataset.en = 'Copy ' + value;
    button.appendChild(label);
    link.after(button);

    button.addEventListener('click', async function () {
      try {
        await navigator.clipboard.writeText(value);
        notify('Скопировано', 'Copied');
      } catch {
        window.getSelection()?.selectAllChildren(link);
        notify('Скопируйте выделенный текст вручную', 'Copy the selected text manually');
      }
    });
  });
})();

// ============ ПЕРЕКЛЮЧАТЕЛЬ ЯЗЫКА (RU / EN) ============
(function () {
  const root = document.documentElement;
  const toggle = document.getElementById('langToggle');
  const cv = document.getElementById('cvDownload');
  const studio = document.querySelector('.hero__studio');
  const nodes = document.querySelectorAll('[data-en]');

  const TITLES = {
    ru: 'Алексей Федоренко — Разработчик игр и геймдизайнер',
    en: 'Alexey Fedorenko — Game Developer & Game Designer',
  };

  function initialLanguage() {
    const saved = readPreference('lang');
    if (saved === 'ru' || saved === 'en') return saved;

    const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const locale of languages) {
      const language = locale?.toLowerCase().split('-')[0];
      if (language === 'ru' || language === 'en') return language;
    }
    return 'en';
  }

  // сохраняем исходный русский вариант каждого элемента один раз
  nodes.forEach(function (el) {
    el.dataset.ru = el.textContent;
  });

  function setLang(lang) {
    nodes.forEach(function (el) {
      el.textContent = lang === 'en' ? el.dataset.en : el.dataset.ru;
    });
    root.setAttribute('lang', lang);
    studio.href = lang === 'en' ? 'https://obraz-caravan.com/en/' : 'https://obraz-caravan.com/';
    cv.href = lang === 'en' ? 'assets/files/cv-en.pdf' : 'assets/files/cv.pdf';
    cv.download = 'Alexey_Fedorenko_CV_' + lang.toUpperCase() + '.pdf';
    toggle.setAttribute('aria-label', lang === 'en' ? 'Switch to Russian' : 'Переключить на английский');
    document.getElementById('themeToggle').setAttribute('aria-label', lang === 'en' ? 'Toggle theme' : 'Переключить тему');
    document.getElementById('navBurger').setAttribute('aria-label', lang === 'en' ? 'Menu' : 'Меню');
    document.getElementById('navLinks').setAttribute('aria-label', lang === 'en' ? 'Main navigation' : 'Основная навигация');
    document.title = TITLES[lang] || TITLES.ru;
    // на кнопке показываем язык, на который переключимся
    toggle.textContent = lang === 'en' ? 'RU' : 'EN';
  }

  setLang(initialLanguage());

  toggle.addEventListener('click', function () {
    const next = root.getAttribute('lang') === 'en' ? 'ru' : 'en';
    setLang(next);
    savePreference('lang', next);
  });
})();

// ============ ФИЛЬТРЫ ПРОЕКТОВ ============
(function () {
  const filters = document.querySelector('.project-filters');
  const buttons = filters.querySelectorAll('[data-filter]');
  const projects = Array.from(document.querySelectorAll('.projects .project'));

  buttons.forEach(function (button) {
    const category = button.dataset.filter;
    function matches(project) {
      return category === 'all' || project.dataset.category === category;
    }

    const count = document.createElement('span');
    count.className = 'project-filters__count';
    count.textContent = projects.filter(matches).length;
    button.appendChild(count);

    button.addEventListener('click', function () {
      buttons.forEach(function (item) {
        item.setAttribute('aria-pressed', String(item === button));
      });
      projects.forEach(function (project) {
        project.hidden = !matches(project);
      });
    });
  });
  filters.hidden = false;
})();

// ============ МОБИЛЬНОЕ МЕНЮ ============
(function () {
  const burger = document.getElementById('navBurger');
  const links = document.getElementById('navLinks');

  function closeMenu() {
    burger.classList.remove('is-open');
    links.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
  }

  burger.addEventListener('click', function () {
    const open = links.classList.toggle('is-open');
    burger.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
  });

  // закрываем меню после клика по ссылке (на мобиле)
  links.querySelectorAll('.nav__link').forEach(function (link) {
    link.addEventListener('click', closeMenu);
  });
})();

// ============ ПОДСВЕТКА АКТИВНОГО РАЗДЕЛА В НАВЕ ============
(function () {
  const sections = document.querySelectorAll('main section[id]');
  const navLinks = document.querySelectorAll('.nav__link');

  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('id');
        navLinks.forEach(function (link) {
          link.classList.toggle('is-active', link.getAttribute('href') === '#' + id);
        });
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });

  sections.forEach(function (s) { observer.observe(s); });
})();

// ============ ГОД В ФУТЕРЕ ============
document.getElementById('year').textContent = new Date().getFullYear();
