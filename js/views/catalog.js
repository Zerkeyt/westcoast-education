
import { getCourses, getCourse, getEffectiveDate, getAvailableCourses } from '../services/store.js';
import { courseCard } from '../components/course-card.js';
import { detailList } from '../components/detail-list.js';
import { formatPrice, formatDate } from '../utils/format.js';
import { bindFilters } from '../utils/forms.js';
import { filterCourses } from '../utils/course-filter.js';
import { isCourseAvailable } from '../utils/course-rules.js';
import { component, find, renderList, setOptions, setText, showTemplate } from '../utils/dom.js';
import { pageUrl } from '../utils/navigation.js';

export function initHome() {
  const popular = getAvailableCourses().filter((course) => course.popular);
  if (popular.length) renderList('#popular-courses', popular, (course) => courseCard(course));
  else find('#popular-courses').append(component('empty-popular-template'));
}

export function initCatalog() {
  const categories = [...new Set(getCourses().map((course) => course.category))];
  setOptions(
    find('[name="category"]'),
    categories.map((value) => ({ label: value, value })),
    'Alla ämnen',
  );
  bindFilters('#filters', (filters) => {
    const courses = filterCourses(getAvailableCourses(), filters);
    find('#result-count').textContent = `${courses.length} kurser att upptäcka`;
    if (courses.length) renderList('#course-results', courses, (course) => courseCard(course));
    else find('#course-results').replaceChildren(component('empty-courses-template'));
  });
}

export function initCourse() {
  const course = getCourse(new URLSearchParams(location.search).get('id'));
  if (!course) return showTemplate('not-found-template');
  if (!isCourseAvailable(course, getEffectiveDate())) {
    return showTemplate('unavailable-course-template', {
      number: course.number,
      title: course.title,
      date: `Kursdatum: ${formatDate(course.date)}`,
      message:
        course.status === 'cancelled'
          ? 'Kursen är inställd. Bokade deltagare kan välja återbetalning eller ombokning under Mina kurser.'
          : 'Det här kurstillfället har redan startat.',
    });
  }
  setText(find('#main'), {
    categoryNumber: `${course.category} / ${course.number}`,
    title: course.title,
    description: course.description,
    initial: course.teacher.charAt(0),
    teacher: course.teacher,
    rating: `★ ${course.rating} / 5`,
    price: formatPrice(course.price),
  });
  find('.detail-image').src = course.image;
  find('.detail-image').alt = `Illustration för ${course.title}`;
  if (!course.rating) find('.rating').remove();
  renderList('.topic-list', course.topics, (topic) => {
    const item = component('topic-template');
    item.textContent = topic;
    return item;
  });
  find('#course-facts').replaceWith(
    detailList({
      Kursstart: formatDate(course.date),
      Omfattning: `${course.days} dagar`,
      Studieform: course.formats.join(' / '),
      Kursnummer: course.number,
    }),
  );
  find('#book-course').href = pageUrl('booking', { id: course.id });
}
