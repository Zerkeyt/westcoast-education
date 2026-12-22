
import { getOnDemandCourse, subscriptionPrice } from '../data/on-demand.js';
import { addMonths } from '../utils/dates.js';
import { addTransaction } from './transactions.js';

export function activeSubscription(state, customerId, date) {
  return state.subscriptions.find(
    (subscription) =>
      subscription.customerId === customerId &&
      subscription.status !== 'expired' &&
      subscription.periodEnd > date,
  );
}

export function ownsCourse(state, customerId, courseId) {
  return state.purchases.some(
    (purchase) => purchase.customerId === customerId && purchase.courseId === courseId,
  );
}

export function purchaseOnDemand(state, customer, courseId, date) {
  const course = getOnDemandCourse(courseId);
  if (!course) throw new Error('Kursen finns inte.');
  if (ownsCourse(state, customer.id, courseId)) throw new Error('Du äger redan den här kursen.');
  if (activeSubscription(state, customer.id, date))
    throw new Error('Kursen ingår redan i din aktiva prenumeration.');
  const purchase = {
    id: crypto.randomUUID(),
    courseId,
    customerId: customer.id,
    date,
    price: course.price,
  };
  state.purchases.push(purchase);
  addTransaction(
    state,
    {
      customerId: customer.id,
      reference: purchase.id,
      label: course.title,
      amount: course.price,
      type: 'purchase',
    },
    date,
  );
}

function chargeSubscription(state, subscription, date) {
  addTransaction(
    state,
    {
      customerId: subscription.customerId,
      reference: subscription.id,
      label: 'On-demand, månadsprenumeration',
      amount: subscriptionPrice,
      type: 'subscription',
    },
    date,
  );
}

export function subscribe(state, customer, date) {
  if (activeSubscription(state, customer.id, date))
    throw new Error('Du har redan en aktiv prenumeration.');
  const subscription = {
    id: crypto.randomUUID(),
    customerId: customer.id,
    startsOn: date,
    periodEnd: addMonths(date, 1),
    status: 'active',
  };
  state.subscriptions.push(subscription);
  chargeSubscription(state, subscription, date);
}

export function endSubscription(state, customer, date) {
  const subscription = activeSubscription(state, customer.id, date);
  if (!subscription || subscription.status !== 'active')
    throw new Error('Ingen löpande prenumeration hittades.');
  subscription.status = 'ending';
}

export function processSubscriptions(state, date) {
  let changed = false;

  for (const subscription of state.subscriptions) {
    if (subscription.status === 'expired' || subscription.periodEnd > date) continue;
    changed = true;
    if (subscription.status === 'ending') {
      subscription.status = 'expired';
      continue;
    }
    while (subscription.periodEnd <= date) {
      const renewalDate = subscription.periodEnd;
      subscription.periodEnd = addMonths(renewalDate, 1, Number(subscription.startsOn.slice(8)));
      chargeSubscription(state, subscription, renewalDate);
    }
  }

  return changed;
}
