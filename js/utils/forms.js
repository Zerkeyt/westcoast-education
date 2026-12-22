
export function readForm(form) {
  return Object.fromEntries(
    [...new FormData(form)].map(([name, value]) => [
      name,
      name === 'password' ? value : value.trim(),
    ]),
  );
}

export function bindFilters(selector, onChange) {
  const form = document.querySelector(selector);
  if (!form) return;

  const update = () => onChange(readForm(form));
  form.addEventListener('input', update);
  form.addEventListener('submit', (event) => event.preventDefault());
  update();
}

export function bindForm(selector, onSubmit) {
  const form = document.querySelector(selector);
  if (!form) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const errorMessage = form.querySelector('.form-error');
    errorMessage.textContent = '';

    try {
      onSubmit(readForm(form), form);
    } catch (error) {
      errorMessage.textContent = error.message;
    }
  });
}
