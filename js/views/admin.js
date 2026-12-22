
import { getCourses, getBookings, getCustomer, addCourse } from '../services/store.js';
import { bookingStatuses } from '../data/statuses.js';
import { formatPrice } from '../utils/format.js';
import { bindForm } from '../utils/forms.js';
import { component, find, renderList, setOptions, setText } from '../utils/dom.js';

function participantRow(booking) {
  return component('participant-template', {
    ...(booking.details || getCustomer(booking.customerId)),
    status: `${booking.format} · ${bookingStatuses[booking.status]}`,
  });
}

function participantList(course, bookings) {
  const participants = bookings.filter((booking) => booking.courseId === course.id);
  const active = participants.filter((booking) => booking.status === 'booked').length;
  const card = component('admin-course-template', {
    numberDays: `${course.number} · ${course.days} DAGAR`,
    title: course.title,
    price: formatPrice(course.price),
    participants: `${active} aktiva bokningar`,
  });
  if (participants.length) {
    find('[data-empty]', card).remove();
    renderList(find('.participant-list', card), participants, participantRow);
  } else find('.participant-list', card).remove();
  return card;
}

export function initAdmin(refresh, notify) {
  const courses = getCourses();
  const bookings = getBookings();
  setText(find('#main'), {
    courseCount: courses.length,
    bookingCount: bookings.length,
    customerCount: new Set(bookings.map((booking) => booking.customerId)).size,
  });
  const filter = find('#admin-course-filter');
  setOptions(
    filter,
    courses.map((course) => ({ label: course.title, value: course.id })),
    'Alla kurser',
  );
  const renderParticipants = () =>
    renderList(
      '#admin-course-list',
      courses.filter((course) => !filter.value || course.id === filter.value),
      (course) => participantList(course, bookings),
    );
  filter.addEventListener('change', renderParticipants);
  renderParticipants();
  bindForm('#course-form', (details, form) => {
    const images = { Webbutveckling: 'web', Programmering: 'code', Design: 'design' };
    addCourse({
      ...details,
      days: Number(details.days),
      price: Number(details.price),
      teacherFee: Number(details.teacherFee),
      formats: new FormData(form).getAll('formats'),
      image: `assets/course-${images[details.category]}.svg`,
    });
    refresh();
    notify('Kursen är tillagd och visas nu i kursutbudet.');
  });
}
