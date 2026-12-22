
import { getCourses, getBookings, getTransactions, getEffectiveDate, runAutomation } from '../services/store.js';
import { courseStatuses } from '../data/statuses.js';
import { transactionList } from '../components/transaction-list.js';
import { formatDate, formatPrice } from '../utils/format.js';
import { component, find, renderList, setText } from '../utils/dom.js';

function courseDecision(course, bookings) {
  const active = bookings.filter(
    (booking) => booking.courseId === course.id && booking.status === 'booked',
  ).length;
  return component('course-decision-template', {
    numberDate: `${course.number} / ${formatDate(course.date)}`,
    title: course.title,
    status: courseStatuses[course.status],
    participants: `Aktiva deltagare: ${active}`,
    checked: `21-dagarskontroll: ${course.enrollmentCheckedOn ? formatDate(course.enrollmentCheckedOn) : 'Inte utförd ännu'}`,
    teacher: `Lärare: ${course.teacher} · ${course.teacherEmail}`,
    fee: `Avtalat arvode: ${formatPrice(course.teacherFee)}${course.teacherCompensation ? ` · Att betala: ${formatPrice(course.teacherCompensation)}` : ''}`,
  });
}

export function initOperations(refresh, notify) {
  const courses = getCourses();
  const bookings = getBookings();
  setText(find('#main'), {
    date: formatDate(getEffectiveDate()),
    cancelled: courses.filter((course) => course.status === 'cancelled').length,
    pending: bookings.filter((booking) => booking.status === 'cancelled').length,
    compensation: formatPrice(
      courses.reduce((total, course) => total + (course.teacherCompensation || 0), 0),
    ),
  });
  renderList('.operations-courses', courses, (course) => courseDecision(course, bookings));
  find('#operation-transactions').replaceWith(
    transactionList(getTransactions(), { showReference: true }),
  );
  find('#run-automation').addEventListener('click', () => {
    runAutomation();
    refresh();
    notify('Kurskontrollen är uppdaterad.');
  });
}
