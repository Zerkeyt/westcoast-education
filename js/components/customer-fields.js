
import { cloneContent } from '../utils/dom.js';

export function customerFields(customer = {}) {
  const fields = cloneContent('customer-fields-template');
  fields.querySelectorAll('[name]').forEach((field) => {
    field.value = customer[field.name] || '';
  });
  return fields;
}
