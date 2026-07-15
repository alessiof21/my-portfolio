// ============ ПЕРЕКЛЮЧАТЕЛЬ ТЕМЫ ============
(function () {
  const root = document.documentElement;
  const toggle = document.getElementById('themeToggle');

  // при первой загрузке: сохранённая тема -> системная тема -> светлая
  const saved = localStorage.getItem('theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const initial = saved || (prefersDark ? 'dark' : 'light');
  root.setAttribute('data-theme', initial);

  toggle.addEventListener('click', function () {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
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

// ============ ПЕРЕКЛЮЧАТЕЛЬ ЯЗЫКА (RU / EN) ============
(function () {
  const root = document.documentElement;
  const toggle = document.getElementById('langToggle');
  const nodes = document.querySelectorAll('[data-en]');

  const TITLES = {
    ru: 'Алексей Федоренко — Разработчик игр и геймдизайнер',
    en: 'Alexey Fedorenko — Game Developer & Game Designer',
  };

  // сохраняем исходный русский вариант каждого элемента один раз
  nodes.forEach(function (el) {
    el.dataset.ru = el.innerHTML;
  });

  function setLang(lang) {
    nodes.forEach(function (el) {
      el.innerHTML = lang === 'en' ? el.dataset.en : el.dataset.ru;
    });
    root.setAttribute('lang', lang);
    document.title = TITLES[lang] || TITLES.ru;
    // на кнопке показываем язык, на который переключимся
    toggle.textContent = lang === 'en' ? 'RU' : 'EN';
    localStorage.setItem('lang', lang);
  }

  const saved = localStorage.getItem('lang');
  setLang(saved === 'en' ? 'en' : 'ru');

  toggle.addEventListener('click', function () {
    const next = root.getAttribute('lang') === 'en' ? 'ru' : 'en';
    setLang(next);
  });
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
