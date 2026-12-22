
import { getCurrentCustomer, registerCustomer, loginCustomer, logoutCustomer, getBookings, getCourse } from '../services/store.js';
import { getOnDemandCourse } from '../data/on-demand.js';
import { bookingStatuses } from '../data/statuses.js';
import { customerFields } from '../components/customer-fields.js';
import { formatPrice, formatDate } from '../utils/format.js';
import { bindForm } from '../utils/forms.js';
import { accountLibrary, bindAccountLibrary, cancellationControls } from './account-library.js';
import { component, find, renderList, showTemplate } from '../utils/dom.js';
import { pageUrl, navigate } from '../utils/navigation.js';
import { adminPages, getCurrentAdmin, loginAdmin } from '../services/admin-auth.js';

function bookingRecord(booking) {
  const course = getCourse(booking.courseId);
  const card = component('booking-record-template', {
    formatNumber: `${booking.format} · ${course.number}`,
    title: course.title,
    dateDays: `${formatDate(course.date)} · ${course.days} dagar`,
    price: formatPrice(booking.price),
    status: bookingStatuses[booking.status],
  });
  find('img', card).src = course.image;
  find('h3 a', card).href = pageUrl('course', { id: course.id });
  if (booking.status === 'cancelled') card.append(cancellationControls(booking));
  return card;
}

function continueAfterSignIn(refresh) {
  const params = new URLSearchParams(location.search);
  if (getCourse(params.get('next'))) navigate('booking', { id: params.get('next') });
  else if (getOnDemandCourse(params.get('learn'))) navigate('learn', { id: params.get('learn') });
  else if (params.get('membership') === '1') navigate('membership');
  else refresh();
}

export function initAccount(refresh, notify) {
  const params = new URLSearchParams(location.search);
  const adminLogin = params.get('role') === 'admin';
  const admin = getCurrentAdmin();
  if (adminLogin && admin) {
    showTemplate('admin-account-template', { adminName: `Du är inloggad som ${admin.name}.` });
    return;
  }
  const customer = getCurrentCustomer();
  if (!customer || adminLogin) {
    find('#register-form').prepend(customerFields());
    const form = find('#login-form');
    const role = find('[name="role"]', form);
    const password = find('[name="password"]', form);
    role.value = adminLogin ? 'admin' : 'customer';
    const updateRole = () => {
      const isAdmin = role.value === 'admin';
      find('#admin-password-field').hidden = !isAdmin;
      password.disabled = !isAdmin;
      password.required = isAdmin;
      password.value = '';
      find('.form-error', form).textContent = '';
    };
    role.addEventListener('change', updateRole);
    updateRole();
    bindForm('#login-form', ({ email, password, role }) => {
      if (role === 'admin') {
        loginAdmin(email, password);
        const target = params.get('adminNext');
        navigate(adminPages.includes(target) ? target : 'admin');
      } else {
        loginCustomer(email);
        if (adminLogin) navigate('account');
        else continueAfterSignIn(refresh);
      }
    });
    bindForm('#register-form', (details) => {
      registerCustomer(details);
      if (adminLogin) navigate('account');
      else continueAfterSignIn(refresh);
    });
    return;
  }
  const bookings = getBookings().filter((booking) => booking.customerId === customer.id);
  showTemplate('account-template', {
    greeting: `Hej, ${customer.name}.`,
    bookings: `${bookings.length} bokningar`,
  });
  if (bookings.length) {
    const list = component('booking-list-template');
    renderList(list, bookings, bookingRecord);
    find('#account-bookings').replaceWith(list);
  } else find('#account-bookings').replaceWith(component('empty-bookings-template'));
  accountLibrary();
  bindAccountLibrary(refresh, notify);
  find('#logout').addEventListener('click', () => {
    logoutCustomer();
    refresh();
  });
  if (new URLSearchParams(location.search).has('booked')) {
    notify('Din bokning är klar! Du hittar kursen under Mina kurser.');
    history.replaceState(null, '', new URL(pageUrl('account'), document.baseURI));
  }
}
