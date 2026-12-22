
export function addTransaction(state, details, date) {
  state.transactions.push({ id: crypto.randomUUID(), date, ...details });
}
