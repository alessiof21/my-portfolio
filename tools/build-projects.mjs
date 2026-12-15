// Запуск из корня: node tools/build-projects.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { parse } from 'node:path';
import assert from 'node:assert/strict';

const root = new URL('../', import.meta.url);
const page = new URL('index.html', root);
const images = readdirSync(new URL('assets/img/', root));
const projects = JSON.parse(readFileSync(new URL('projects.json', root), 'utf8'));
assert(Array.isArray(projects) && projects.length, 'Пустой список проектов');

function escape(value) {
  assert(typeof value === 'string' && value.trim(), 'Ожидается непустая строка');
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function label(tag, value, attributes = '', suffix = '') {
  const { ru, en } = typeof value === 'string' ? { ru: value } : value;
  const translation = typeof value === 'string' ? '' : ` data-en="${escape(en)}${suffix}"`;
  return `<${tag}${attributes}${translation}>${escape(ru)}${suffix}</${tag}>`;
}

function picture({file, width, height, ratio}) {
  assert(/^[\w-]+\.(png|jpe?g|webp)$/i.test(file) && images.includes(file), `Не найдена обложка ${file}`);
  assert([width, height].every(n => Number.isInteger(n) && n > 0), `Проверь размеры ${file}`);
  assert(!ratio || ['4:3', '16:9'].includes(ratio), `Проверь пропорции ${file}`);
  const prefix = parse(file).name + '-';
  const variants = images.filter(name => name.startsWith(prefix) && /^\d+\.webp$/.test(name.slice(prefix.length)))
    .map(name => ({ name, width: parseInt(name.slice(prefix.length), 10) }))
    .sort((a, b) => a.width - b.width);
  const multi = variants.length > 1;
  const sizes = multi ? ' sizes="auto, (max-width: 663px) 100vw, (max-width: 987px) 50vw, 332px"' : '';
  const srcset = variants.map(v => 'assets/img/' + v.name + (multi ? ' ' + v.width + 'w' : '')).join(', ');
  const source = srcset ? `<source type="image/webp" srcset="${srcset}"${sizes} />\n                ` : '';
  return `<picture>
                ${source}<img src="assets/img/${file}" alt="" width="${width}" height="${height}" loading="lazy" decoding="async" />
              </picture>`;
}

function card(p) {
  assert(['commercial', 'indie', 'personal'].includes(p.category), 'Неизвестная категория');
  assert(Array.isArray(p.tags) && p.tags.length, 'Укажи технологии проекта');
  const links = (p.links || []).map(link => {
    assert(['https:', 'http:'].includes(new URL(link.url).protocol), 'Нужна веб-ссылка');
    return label('a', link.label, ` href="${escape(link.url)}" target="_blank" rel="noopener"`, ' ↗');
  });
  const extras = [];
  if (links.length) extras.push(`<div class="project__links">
                ${links.join('\n                ')}
              </div>`);
  if (p.availability) extras.push(label('p', p.availability, ' class="project__availability"'));
  return `          <article class="project" data-category="${p.category}">
            <div class="project__thumb${p.image.ratio === '4:3' ? ' project__thumb--standard' : ''}">
              ${label('span', p.status, ' class="project__badge"')}
              ${picture(p.image)}
            </div>
            <div class="project__body">
              ${label('h3', p.title, ' class="project__title"')}
              ${label('p', p.summary, ' class="project__summary"')}
              ${label('p', p.description, ' class="project__desc"')}
              <p class="project__role">
                <strong data-en="My contribution">Мой вклад</strong>
                ${label('span', p.role)}
              </p>
              <ul class="chips chips--sm">
                ${p.tags.map(tag => label('li', tag)).join('')}
              </ul>${extras.map(extra => '\n              ' + extra).join('')}
            </div>
          </article>`;
}

function countLabel(n, forms, en) {
  const form = new Intl.PluralRules('ru').select(n);
  return `<li><strong>${n}</strong> <span data-en="${en}">${forms[form]}</span></li>`;
}

const total = projects.length;
const branded = projects.filter(p => ['Beeline', 'Magnit'].includes(p.client)).length;
const indie = projects.filter(p => p.studio === 'CARAVAN GAMES').length;
const highlight = projects.find(p => p.highlight)?.highlight;
const featured = highlight
  ? `\n          <li><strong>${escape(String(highlight.value))}</strong> ${label('span', highlight.label)}</li>`
  : '';
const stats = `        <ul class="portfolio__stats">
          ${countLabel(total, {one:'проект в подборке', few:'проекта в подборке', many:'проектов в подборке'}, total === 1 ? 'featured project' : 'featured projects')}
          ${countLabel(branded, {one:'игра для Билайна и Магнита', few:'игры для Билайна и Магнита', many:'игр для Билайна и Магнита'}, (branded === 1 ? 'game' : 'games') + ' for Beeline and Magnit')}${featured}
          ${countLabel(indie, {one:'инди-игра CARAVAN GAMES', few:'инди-игры CARAVAN GAMES', many:'инди-игр CARAVAN GAMES'}, (indie === 1 ? 'indie game' : 'indie games') + ' with CARAVAN GAMES')}
        </ul>`;

const cards = projects.map((project, index) => {
  try {
    return card(project);
  } catch (error) {
    throw new Error(`Проект №${index + 1} — ${error.message}`, { cause: error });
  }
});

const original = readFileSync(page, 'utf8');
const eol = original.includes('\r\n') ? '\r\n' : '\n';
let html = original.replaceAll('\r\n', '\n');
function replaceBlock(name, content) {
  const start = `<!-- ${name}:start -->`;
  const end = `        <!-- ${name}:end -->`;
  const from = html.indexOf(start);
  const to = html.indexOf(end);
  assert(from >= 0 && to > from, `Не найдены границы блока ${name}`);
  html = html.slice(0, from + start.length) + '\n' + content + '\n' + html.slice(to);
}
replaceBlock('stats', stats);
replaceBlock('projects', `        <div class="projects">\n${cards.join('\n\n')}\n        </div>`);
const output = html.replaceAll('\n', eol);
if (process.argv.includes('--check')) {
  assert(output === original, 'Обнови index.html командой node tools/build-projects.mjs');
} else if (output !== original) {
  writeFileSync(page, output);
}
console.log(`Готово. Проектов в портфолио — ${total}.`);
