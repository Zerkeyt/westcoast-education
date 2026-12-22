
import { onDemandCourses, getOnDemandCourse, subscriptionPrice } from '../data/on-demand.js';
import { getCurrentCustomer, hasCourseAccess, getSubscription, getProgress, buyCourse, startSubscription, completeLesson } from '../services/store.js';
import { formatPrice } from '../utils/format.js';
import { bindForm, bindFilters } from '../utils/forms.js';
import { courseCard } from '../components/course-card.js';
import { filterCourses } from '../utils/course-filter.js';
import { component, cloneContent, find, renderList, setOptions, setText, showTemplate } from '../utils/dom.js';
import { pageUrl } from '../utils/navigation.js';

export const onDemandCard = (course) =>
  courseCard(course, { recorded: true, access: hasCourseAccess(course.id) });

export function initOnDemand() {
  const categories = [...new Set(onDemandCourses.map((course) => course.category))];
  setOptions(
    find('[name="category"]'),
    categories.map((value) => ({ label: value, value })),
    'Alla ämnen',
  );
  setText(find('#main'), {
    subscriptionPrice: `${formatPrice(subscriptionPrice)} per månad. Avsluta när du vill, behåll tillgången perioden ut.`,
  });
  find('#membership-link').textContent =
    `${getSubscription() ? 'Din prenumeration' : 'Upptäck prenumerationen'} ↗`;
  bindFilters('#on-demand-filter', (filters) => {
    const courses = filterCourses(onDemandCourses, filters);
    find('#on-demand-count').textContent = `${courses.length} inspelade kurser`;
    if (!courses.length)
      return find('#on-demand-results').replaceChildren(component('empty-recorded-template'));
    renderList(
      '#on-demand-results',
      [...new Set(courses.map((course) => course.category))],
      (category) => {
        const group = component('course-group-template', { category });
        renderList(
          find('.course-grid', group),
          courses.filter((course) => course.category === category),
          onDemandCard,
        );
        return group;
      },
    );
  });
}

function lessonContent(lesson, access, completed) {
  if (!access && !lesson.preview) return cloneContent('locked-lesson-template');
  // HTML-spelaren förklaras i pages/learn.html. Här kopplas bara ljudfilen och texten in.
  const content = cloneContent('lesson-content-template', lesson);
  find('audio', content).setAttribute('aria-label', lesson.title);
  find('source', content).src = lesson.audio;
  if (access) {
    const button = component('complete-lesson-template');
    button.dataset.lesson = lesson.id;
    button.disabled = completed;
    if (completed) button.textContent = '✓ Markerad som klar';
    content.append(button);
  }
  return content;
}

function purchaseActions(course, access) {
  const container = find('#purchase-actions');
  if (access) return container.replaceWith(component('owned-course-template'));
  if (getCurrentCustomer())
    container.append(
      component('purchase-form-template', { label: `Köp kurs · ${formatPrice(course.price)}` }),
    );
  else {
    const link = component('purchase-login-template');
    link.href = pageUrl('account', { learn: course.id });
    container.append(link);
  }
  container.append(
    component('purchase-subscription-template', {
      label: `Eller prenumerera för ${formatPrice(subscriptionPrice)}/mån ↗`,
    }),
  );
  container.replaceWith(...container.childNodes);
}

export function initLearning(refresh, notify) {
  const id = new URLSearchParams(location.search).get('id');
  const course = getOnDemandCourse(id);
  if (!course) return showTemplate('not-found-template');
  const access = hasCourseAccess(id);
  const progress = getProgress(id);
  setText(find('#main'), {
    category: `${course.category} / ON-DEMAND`,
    title: course.title,
    description: course.description,
    accessTitle: access ? 'Du har tillgång.' : formatPrice(course.price),
    accessDescription: access
      ? 'Alla lektioner är upplåsta. Lycka till med ditt lärande!'
      : 'Ett engångsköp ger tillgång till hela kursen i ditt kursbibliotek.',
  });
  if (access)
    find('#lesson-progress').textContent =
      `${progress.length} av ${course.lessons.length} lektioner markerade som klara`;
  else find('#lesson-progress').remove();
  renderList('.lessons', course.lessons, (lesson, index) => {
    const article = component('lesson-template', {
      label: `LEKTION ${index + 1} ${lesson.preview ? '/ GRATIS FÖRHANDSVISNING' : ''}`,
      title: lesson.title,
    });
    article.append(
      lessonContent(
        lesson,
        access,
        progress.some((item) => item.lessonId === lesson.id),
      ),
    );
    return article;
  });
  purchaseActions(course, access);
  bindForm('#purchase-form', () => {
    buyCourse(id);
    refresh();
    notify('Tack för ditt köp! Kursen finns nu i ditt bibliotek.');
  });
  document.querySelectorAll('.complete-lesson').forEach((button) => {
    button.addEventListener('click', () => {
      try {
        completeLesson(id, button.dataset.lesson);
        button.textContent = '✓ Markerad som klar';
        button.disabled = true;
        find('#lesson-progress').textContent =
          `${getProgress(id).length} av ${course.lessons.length} lektioner markerade som klara`;
        notify('Dina framsteg är sparade.');
      } catch (error) {
        notify(error.message);
      }
    });
  });
}

export function initMembership(refresh, notify) {
  setText(find('#main'), {
    price: formatPrice(subscriptionPrice),
    description: `Tillgång till samtliga on-demand-kurser för ${formatPrice(subscriptionPrice)} per månad.`,
  });
  const id = getSubscription()
    ? 'membership-manage-template'
    : getCurrentCustomer()
      ? 'membership-form-template'
      : 'membership-login-template';
  find('#membership-action').replaceWith(component(id));
  bindForm('#subscription-form', () => {
    startSubscription();
    refresh();
    notify('Din prenumeration är aktiv. Alla on-demand-kurser är upplåsta.');
  });
}
