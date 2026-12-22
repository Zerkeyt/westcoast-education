
import { formatDate, formatPrice } from '../utils/format.js';
import { component, renderList } from '../utils/dom.js';

export function transactionList(transactions, { showReference = false } = {}) {
  if (!transactions.length) return component('empty-transactions-template');
  const list = component('transaction-list-template');
  renderList(list, transactions, (transaction) => {
    const row = component('transaction-row-template', {
      label: transaction.label,
      details: `${formatDate(transaction.date)}${showReference ? ` · Referens ${transaction.reference}` : ''}`,
      amount: formatPrice(transaction.amount),
    });
    row.querySelector('div').append(row.querySelector('small'));
    return row;
  });
  return list;
}
