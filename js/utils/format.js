
const priceFormatter = new Intl.NumberFormat('sv-SE', {
  style: 'currency',
  currency: 'SEK',
  maximumFractionDigits: 0,
});
const dateFormatter = new Intl.DateTimeFormat('sv-SE', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export const formatPrice = (value) => priceFormatter.format(value);
export const formatDate = (value) => dateFormatter.format(new Date(`${value}T12:00:00`));
