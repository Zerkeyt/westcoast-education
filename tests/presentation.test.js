
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { initialCourses } from '../js/data/courses.js';
import { onDemandCourses } from '../js/data/on-demand.js';
import { formatPrice, formatDate } from '../js/utils/format.js';
import { filterCourses } from '../js/utils/course-filter.js';
import { isCourseAvailable } from '../js/utils/course-rules.js';
import { pageUrl, legacyUrl } from '../js/utils/navigation.js';

const readSource = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('Alla sidor har HTML-mallar och länkar till gemensam CSS och JavaScript', async () => {
  const pages = [
    'index',
    'courses',
    'course',
    'booking',
    'about',
    'account',
    'admin',
    'operations',
    'on-demand',
    'learn',
    'membership',
    '404',
  ];
  for (const page of pages) {
    const source = await readSource(page === 'index' ? 'index.html' : `pages/${page}.html`);
    assert.match(source, /id="page-template"/);
    assert.match(source, /href="css\/styles.css"/);
    assert.match(source, /src="js\/app.js"/);
    assert.match(source, /data-page=/);
    if (page !== 'index') assert.match(source, /<base href="\.\.\/"/);
  }
});

test('Samma tillgänglighetsregel gäller för listning, detaljsida och bokning', () => {
  const course = { date: '2030-02-01', status: 'scheduled' };
  assert.equal(isCourseAvailable(course, '2030-01-31'), true);
  assert.equal(isCourseAvailable(course, '2030-02-01'), false);
  assert.equal(isCourseAvailable({ ...course, status: 'cancelled' }, '2030-01-01'), false);
  assert.equal(isCourseAvailable(undefined, '2030-01-01'), false);
});

test('Gemensam filtrering hanterar söktext, ämne och studieform', () => {
  assert.equal(filterCourses(initialCourses, { query: '  WCE-101 ' })[0].id, 'web-101');
  assert.equal(filterCourses(onDemandCourses, { query: 'HTML' })[0].id, 'od-web');
  assert.ok(
    filterCourses(initialCourses, { category: 'Design', format: 'Klassrum' }).every(
      (course) => course.category === 'Design' && course.formats.includes('Klassrum'),
    ),
  );
  assert.equal(filterCourses(onDemandCourses, { format: 'Klassrum' }).length, 0);
  assert.equal(filterCourses(initialCourses, { query: 'saknad kurs' }).length, 0);
});

test('Gemensamma kort, kundfält och faktalistor ligger i HTML-filer', async () => {
  const source = await readSource('partials/components.html');
  for (const name of [
    'course-card',
    'customer-fields',
    'detail-list',
    'detail-row',
    'recorded-card-bottom',
    'scheduled-card-bottom',
  ]) {
    assert.ok(source.includes(`id="${name}-template"`));
  }
});

test('Sidnavigeringen kodar parametrar och bevarar äldre kurslänkar', () => {
  assert.equal(pageUrl('course', { id: 'web-101' }), 'pages/course.html?id=web-101');
  assert.equal(pageUrl('course', { id: 'test & kurs' }), 'pages/course.html?id=test+%26+kurs');
  assert.equal(legacyUrl('#/course/web-101'), 'pages/course.html?id=web-101');
  assert.equal(legacyUrl('#/account?next=web-101'), 'pages/account.html?next=web-101');
  assert.equal(legacyUrl('#main'), null);
  assert.equal(pageUrl('__proto__'), 'pages/404.html');
  assert.equal(pageUrl('home'), 'index.html');
});

test('Relativa sidlänkar och resurser fungerar även vid publicering i en undermapp', async () => {
  const root = new URL('https://example.test/education/');
  const pageBase = new URL('../', new URL('pages/admin.html', root));
  for (const base of [root, pageBase]) {
    assert.equal(new URL(pageUrl('home'), base).href, 'https://example.test/education/index.html');
    assert.equal(
      new URL(pageUrl('account'), base).href,
      'https://example.test/education/pages/account.html',
    );
    assert.equal(
      new URL('assets/lessons/html-structure.wav', base).href,
      'https://example.test/education/assets/lessons/html-structure.wav',
    );
  }
  const sources = [
    'index.html',
    'partials/layout.html',
    'partials/components.html',
    ...(await readdir(new URL('../pages/', import.meta.url))).map((name) => `pages/${name}`),
  ];
  for (const path of sources) {
    const source = await readSource(path);
    for (const match of source.matchAll(
      /(?:href|src)="((?:pages\/|index\.html|assets\/|css\/|js\/)[^"?#]*)/g,
    )) {
      assert.ok(await readSource(match[1]), `${path}: ${match[1]}`);
    }
  }
});

test('JavaScript innehåller inte HTML-strängar eller inline-styling', async () => {
  const directory = new URL('../js/', import.meta.url);
  for (const name of (await readdir(directory, { recursive: true })).filter((name) =>
    name.endsWith('.js'),
  )) {
    const source = await readFile(new URL(name.replaceAll('\\', '/'), directory), 'utf8');
    assert.doesNotMatch(source, /\.innerHTML\s*=|insertAdjacentHTML|\.style\./, name);
    assert.doesNotMatch(
      source,
      /<(?:section|article|div|form|label|button|audio|template)\b/,
      name,
    );
  }
});

test('Pris- och datumformatering behåller svenska värden', () => {
  assert.equal(
    formatPrice(0),
    new Intl.NumberFormat('sv-SE', {
      style: 'currency',
      currency: 'SEK',
      maximumFractionDigits: 0,
    }).format(0),
  );
  assert.equal(formatDate('2030-06-01'), '1 juni 2030');
});
