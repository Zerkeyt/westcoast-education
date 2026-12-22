
const pages = {
  home: 'index.html',
  courses: 'courses.html',
  course: 'course.html',
  about: 'about.html',
  account: 'account.html',
  booking: 'booking.html',
  admin: 'admin.html',
  'on-demand': 'on-demand.html',
  learn: 'learn.html',
  membership: 'membership.html',
  operations: 'operations.html',
  missing: '404.html',
};

export function pageUrl(page, parameters = {}) {
  const file = Object.hasOwn(pages, page) ? pages[page] : pages.missing;
  const path = file === pages.home ? file : `pages/${file}`;
  const query = new URLSearchParams(parameters).toString();
  return query ? `${path}?${query}` : path;
}

export function navigate(page, parameters) {
  location.href = new URL(pageUrl(page, parameters), document.baseURI).href;
}

export function legacyUrl(hash) {
  if (!hash.startsWith('#/')) return null;
  const [route, query] = hash.slice(2).split('?');
  const [page, id] = route.split('/');
  const parameters = Object.fromEntries(new URLSearchParams(query));
  if (id) parameters.id = id;
  return pageUrl(page || 'home', parameters);
}
