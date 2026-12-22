
import { getCourse, getCurrentCustomer, getEffectiveDate, bookCourse } from '../services/store.js';
import { customerFields } from '../components/customer-fields.js';
import { detailList } from '../components/detail-list.js';
import { formatPrice, formatDate } from '../utils/format.js';
import { bindForm } from '../utils/forms.js';
import { isCourseAvailable } from '../utils/course-rules.js';
import { find, setOptions, setText, showTemplate } from '../utils/dom.js';
import { pageUrl, navigate } from '../utils/navigation.js';

export function initBooking(refresh, notify) {
  const id = new URLSearchParams(location.search).get('id');
  const course = getCourse(id);
  if (!course) return showTemplate('not-found-template');
  if (!isCourseAvailable(course, getEffectiveDate()))
    return showTemplate('booking-unavailable-template');
  const customer = getCurrentCustomer();
  if (!customer) {
    showTemplate('booking-login-template', {
      message: `Logga in eller skapa ett konto för att boka ${course.title}.`,
    });
    find('#booking-login').href = pageUrl('account', { next: id });
    return;
  }
  find('#booking-form').prepend(customerFields(customer));
  setOptions(
    find('[name="format"]'),
    course.formats.map((value) => ({ label: value, value })),
  );
  setText(find('#main'), { title: course.title, price: formatPrice(course.price) });
  find('#booking-facts').replaceWith(
    detailList({
      Kursnummer: course.number,
      Start: formatDate(course.date),
      Längd: `${course.days} dagar`,
    }),
  );
  bindForm('#booking-form', ({ format, ...details }) => {
    bookCourse(id, format, details);
    navigate('account', { booked: '1' });
  });
}
