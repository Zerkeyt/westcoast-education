
import { onDemandCourses, getOnDemandCourse } from '../data/on-demand.js';
import { getCurrentCustomer, getPurchases, getSubscription, getTransactions, getAvailableCourses, getBookings, hasCourseAccess, cancelSubscription, settleCancellation } from '../services/store.js';
import { formatPrice, formatDate } from '../utils/format.js';
import { bindForm } from '../utils/forms.js';
import { transactionList } from '../components/transaction-list.js';
import { onDemandCard } from './on-demand.js';
import { component, find, renderList, setOptions } from '../utils/dom.js';
import { pageUrl } from '../utils/navigation.js';

export function cancellationControls(booking) {
  const bookedIds = new Set(
    getBookings()
      .filter((item) => item.customerId === booking.customerId && item.status === 'booked')
      .map((item) => item.courseId),
  );
  const options = getAvailableCourses()
    .filter((course) => !bookedIds.has(course.id))
    .flatMap((course) =>
      course.formats.map((format) => ({
        value: `${course.id}|${format}`,
        label: `${course.title} · ${format} · ${formatPrice(course.price)} (${formatPrice(course.price - booking.price)} i skillnad)`,
      })),
    );
  const controls = component('cancellation-template');
  find('form', controls).id = `settlement-${booking.id}`;
  find('form', controls).dataset.booking = booking.id;
  setOptions(find('select', controls), options, `Återbetala ${formatPrice(booking.price)}`);
  return controls;
}

function subscriptionSummary(subscription) {
  if (!subscription) return component('no-subscription-template');
  const ending = subscription.status === 'ending';
  const summary = component('subscription-summary-template', {
    title: ending ? 'Prenumerationen är uppsagd' : 'Din prenumeration är aktiv',
    description: `${ending ? 'Tillgång till' : 'Nästa förnyelse'}: ${formatDate(subscription.periodEnd)}. Separata kursköp behåller du även utan prenumeration.`,
  });
  if (ending) find('button', summary).remove();
  return summary;
}

function purchaseHistory(purchases) {
  if (!purchases.length) return component('empty-purchases-template');
  const list = component('purchase-list-template');
  renderList(list, purchases, (purchase) => {
    const item = component('purchase-template', {
      title: getOnDemandCourse(purchase.courseId).title,
      datePrice: `${formatDate(purchase.date)} · ${formatPrice(purchase.price)}`,
    });
    find('a', item).href = pageUrl('learn', { id: purchase.courseId });
    return item;
  });
  return list;
}

export function accountLibrary() {
  const id = getCurrentCustomer().id;
  const library = onDemandCourses.filter((course) => hasCourseAccess(course.id));
  find('#subscription-summary').replaceWith(subscriptionSummary(getSubscription()));
  if (library.length) renderList('#account-library', library, onDemandCard);
  else find('#account-library').append(component('empty-library-template'));
  find('#purchase-history').replaceWith(
    purchaseHistory(getPurchases().filter((item) => item.customerId === id)),
  );
  find('#account-transactions').replaceWith(
    transactionList(getTransactions().filter((item) => item.customerId === id)),
  );
}

export function bindAccountLibrary(refresh, notify) {
  find('#cancel-subscription')?.addEventListener('click', () => {
    try {
      cancelSubscription();
      refresh();
      notify('Prenumerationen är uppsagd. Du behåller tillgången perioden ut.');
    } catch (error) {
      notify(error.message);
    }
  });
  document.querySelectorAll('.settlement-form').forEach((form) => {
    bindForm(`#${form.id}`, ({ replacement }) => {
      const [id, format] = replacement.split('|');
      settleCancellation(form.dataset.booking, id, format);
      refresh();
      notify('Ditt val är registrerat. Du hittar uppgifterna under Mina kurser.');
    });
  });
}
