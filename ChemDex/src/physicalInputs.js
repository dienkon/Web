export function bindPhysicalInputs(prefix, names, solve, action) {
  const fields = Object.fromEntries(names.map(name => [name, document.getElementById(prefix + '-' + name)]));
  const status = document.getElementById(prefix + '-result');
  const button = action && document.querySelector('[data-action="' + action + '"]');
  const form = Object.values(fields)[0].form;
  const controller = new AbortController();
  const signal = controller.signal;
  const computed = new Map();
  const clear = target => {
    status.textContent = '';
    status.classList.add('hidden');
    for (const [field, previous] of computed) {
      if (field !== target && field.value === previous) field.value = '';
    }
    computed.clear();
  };
  const show = message => {
    status.textContent = message;
    status.classList.remove('hidden');
  };
  const calculate = target => {
    const data = {};
    let edited;
    for (const [key, field] of Object.entries(fields)) {
      if (target === field) edited = key;
      if (field.validity.badInput) return show('Nhập một số hữu hạn.');
      if (field.value !== '') data[key] = Number(field.value);
    }
    const result = solve(data, edited);
    if (result.error) return show(result.error);
    if (result.E !== undefined) return show('E = ' + result.E.toPrecision(5) + ' V');
    if (result.K !== undefined) {
      const mode = document.querySelector('input[name="cbType"]:checked').value;
      return show((mode === 'kc' ? 'Kc' : 'Kp') + ' = ' + result.K.toPrecision(5));
    }
    for (const [key, value] of Object.entries(result)) {
      const field = fields[key];
      if (field !== target) {
        field.value = value.toPrecision(5);
        computed.set(field, field.value);
      }
    }
    if (prefix === 'nd') {
      const g = result.g ?? data.g;
      if (Number.isFinite(g)) show(g === 0 ? 'ΔG = 0. Hệ ở cân bằng.' :
        g < 0 ? 'ΔG < 0. Chiều thuận tự phát về nhiệt động học.' : 'ΔG > 0. Chiều thuận không tự phát.');
    }
  };
  for (const field of Object.values(fields)) {
    field.addEventListener('input', event => {
      // A preset has already replaced every field, including the old result.
      if (!event.isTrusted) computed.clear();
      clear(field);
      if (!button && field.value !== '') calculate(field);
    }, { signal });
    if (!form && button) field.addEventListener('keydown', event => {
      if (event.key === 'Enter') { event.preventDefault(); button.click(); }
    }, { signal });
  }
  if (button) button.addEventListener('click', () => calculate(null), { signal });
  if (form) form.addEventListener('submit', event => {
    event.preventDefault();
    if (button) calculate(null);
  }, { signal });
  if (prefix === 'cb') for (const radio of document.querySelectorAll('input[name="cbType"]'))
    radio.addEventListener('change', () => clear(null), { signal });
  return () => controller.abort();
}
