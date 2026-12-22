
import { initHome, initCatalog, initCourse } from './views/catalog.js';
import { initAccount } from './views/account.js';
import { initBooking } from './views/booking.js';
import { initAdmin } from './views/admin.js';
import { getCurrentCustomer, runAutomation } from './services/store.js';
import { initOnDemand, initLearning, initMembership } from './views/on-demand.js';
import { initOperations } from './views/operations.js';
import { cloneContent, find, loadTemplates, showTemplate } from './utils/dom.js';
import { legacyUrl, pageUrl, navigate } from './utils/navigation.js';
import { adminPages, getCurrentAdmin, logoutAdmin } from './services/admin-auth.js';

const main = find('#main');
const page = document.body.dataset.page;
const initializers = {
  home: initHome,
  courses: initCatalog,
  course: initCourse,
  account: initAccount,
  booking: initBooking,
  admin: initAdmin,
  'on-demand': initOnDemand,
  learn: initLearning,
  membership: initMembership,
  operations: initOperations,
};
let notificationTimer;

function notify(message) {
  const notification = find('#notification');
  notification.textContent = message;
  notification.hidden = false;
  clearTimeout(notificationTimer);
  notificationTimer = setTimeout(() => {
    notification.hidden = true;
  }, 6000);
}

function renderPage() {
  if (redirectAdminLogin()) return;
  runAutomation();
  showTemplate('page-template');
  if (Object.hasOwn(initializers, page)) initializers[page](renderPage, notify);
  const admin = getCurrentAdmin();
  find('#account-link').textContent = admin
    ? 'Administratör ↗'
    : getCurrentCustomer()
      ? 'Mina kurser ↗'
      : 'Logga in ↗';
  find('#account-link').href = pageUrl('account', admin ? { role: 'admin' } : {});
  document.querySelectorAll('[data-admin-logout]').forEach((button) => {
    button.addEventListener('click', () => {
      logoutAdmin();
      navigate('account', { role: 'admin' });
    });
  });
}

function redirectAdminLogin() {
  if (!adminPages.includes(page) || getCurrentAdmin()) return false;
  navigate('account', { role: 'admin', adminNext: page });
  return true;
}

function redirectLegacyLink() {
  const url = legacyUrl(location.hash);
  if (!url) return false;
  location.replace(new URL(url, document.baseURI).href);
  return true;
}

async function start() {
  if (redirectLegacyLink() || redirectAdminLogin()) return;
  await Promise.all(['partials/layout.html', 'partials/components.html'].map(loadTemplates));
  find('#header-slot').replaceWith(cloneContent('site-header-template'));
  find('#footer-slot').replaceWith(cloneContent('site-footer-template'));
  find('#copyright-year').textContent = new Date().getFullYear();
  document.querySelectorAll('[data-page-link]').forEach((link) => {
    if (link.dataset.pageLink === page) link.setAttribute('aria-current', 'page');
  });
  find('.skip-link').addEventListener('click', (event) => {
    event.preventDefault();
    main.focus();
    main.scrollIntoView();
  });
  window.addEventListener('storage-warning', () =>
    notify('Webbläsaren kunde inte spara. Dina ändringar finns kvar tills sidan laddas om.'),
  );
  window.addEventListener('hashchange', redirectLegacyLink);
  renderPage();
  setInterval(runAutomation, 60_000);
}

start().catch((error) => {
  main.textContent =
    'Sidan kunde inte laddas. Kontrollera att webbplatsen körs via en webbserver och försök igen.';
  console.error(error);
});
