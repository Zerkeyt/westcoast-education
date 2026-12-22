
import { component, renderList } from '../utils/dom.js';

export function detailList(facts) {
  const list = component('detail-list-template');
  renderList(list, Object.entries(facts), ([label, value]) =>
    component('detail-row-template', { label, value }),
  );
  return list;
}
