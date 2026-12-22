
import { formatPrice, formatDate } from '../utils/format.js';
import { component, cloneContent, find, renderList } from '../utils/dom.js';
import { pageUrl } from '../utils/navigation.js';

export function courseCard(course, { recorded = false, access = false } = {}) {
  const href = pageUrl(recorded ? 'learn' : 'course', { id: course.id });
  const label = recorded ? 'On-demand' : course.popular ? 'Populär kurs' : '';
  const card = component('course-card-template', {
    title: course.title,
    category: course.category,
    description: course.description,
    label,
    duration: recorded ? `${course.lessons.length} ljudlektioner` : `${course.days} dagar`,
  });
  find('.card-image', card).href = href;
  find('h3 a', card).href = href;
  find('img', card).src = course.image;
  if (!label) find('.image-label', card).remove();

  const bottom = cloneContent(
    recorded ? 'recorded-card-bottom-template' : 'scheduled-card-bottom-template',
    {
      price: access ? 'Ingår i ditt bibliotek' : formatPrice(course.price),
      date: recorded ? '' : formatDate(course.date),
      action: access ? 'Fortsätt lära ↗' : 'Prova en lektion ↗',
    },
  );
  if (recorded) {
    find('.card-formats', card).remove();
    find('a', bottom).href = href;
  } else {
    renderList(find('.card-formats', card), course.formats, (format) => {
      const badge = component('card-format-template');
      badge.textContent = format;
      return badge;
    });
  }
  find('.card-bottom', card).append(bottom);
  return card;
}
