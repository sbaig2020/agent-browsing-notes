// Run in the page to get one short line per visible control, plus embedded frames.
// Set FILTER to some text to return only matching lines.
(() => {
  const FILTER = '';
  const clean = s => (s || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const lines = [...document.querySelectorAll('a[href],button,input,select,textarea,[role=button],[role=combobox],[contenteditable=true],iframe')]
    .filter(e => e.type !== 'hidden' && e.getClientRects().length)
    .map((e, i) => {
      const tag = e.tagName.toLowerCase();
      if (tag === 'iframe') return `${i} iframe ${e.src}`;
      const label = clean(e.labels?.[0]?.innerText || e.getAttribute('aria-label') || e.innerText || e.placeholder || e.name);
      let value = '';
      if (tag === 'select') value = e.selectedOptions[0]?.text;
      else if (e.type === 'checkbox' || e.type === 'radio') value = e.checked ? 'checked' : '';
      else if ((tag === 'input' || tag === 'textarea') && e.type !== 'password') value = e.value;
      return `${i} ${e.type && tag === 'input' ? e.type : tag} ${label}${value ? ' = ' + clean(value) : ''}`;
    })
    .filter(l => l.toLowerCase().includes(FILTER.toLowerCase()));
  return lines.join('\n');
})()
