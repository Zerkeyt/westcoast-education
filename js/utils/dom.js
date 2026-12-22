
export const find = (selector, root = document) => root.querySelector(selector);

export function setText(root, values) {
  for (const [name, value] of Object.entries(values)) {
    root.querySelectorAll(`[data-text="${name}"]`).forEach((element) => {
      element.textContent = value;
    });
  }
  return root;
}

export function cloneContent(id, values = {}) {
  const template = document.getElementById(id);
  if (!(template instanceof HTMLTemplateElement)) throw new Error(`HTML-mallen ${id} saknas.`);
  return setText(template.content.cloneNode(true), values);
}

export const component = (id, values = {}) => cloneContent(id, values).firstElementChild;

export function renderList(container, items, render) {
  const element = typeof container === 'string' ? find(container) : container;
  element.replaceChildren(...items.map((item, index) => render(item, index)));
}

export function setOptions(select, items, placeholder) {
  const options = items.map(({ label, value }) => new Option(label, value));
  if (placeholder !== undefined) options.unshift(new Option(placeholder, ''));
  select.replaceChildren(...options);
}

export function showTemplate(id, values) {
  find('#main').replaceChildren(cloneContent(id, values));
}

export async function loadTemplates(path) {
  const response = await fetch(new URL(path, document.baseURI));
  if (!response.ok) throw new Error(`Kunde inte läsa ${path}.`);
  const source = new DOMParser().parseFromString(await response.text(), 'text/html');
  for (const template of source.querySelectorAll('template')) {
    document.body.append(document.importNode(template, true));
  }
}
