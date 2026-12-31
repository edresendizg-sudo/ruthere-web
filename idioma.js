// Idioma de la página. Manda `?lang=es|en`; luego lo que la persona eligió con ES | EN; si no, el idioma del navegador (empieza
// con «es» → español; cualquier otro → inglés). El español va escrito en el HTML; el inglés, en los `data-en*`.
(() => {
  const CLAVE = 'ru-idioma';
  const vale = (x) => (x === 'es' || x === 'en' ? x : null);
  const elegido = () => { try { return vale(localStorage.getItem(CLAVE)); } catch { return null; } };
  const ATRIBUTOS = [['data-en-placeholder', 'placeholder'], ['data-en-label', 'aria-label'], ['data-en-content', 'content'], ['data-en-alt', 'alt']];
  const originales = new Map();

  const poner = (idioma) => {
    const ingles = idioma === 'en';
    document.documentElement.lang = ingles ? 'en' : 'es-MX';
    for (const el of document.querySelectorAll('[data-en]')) {
      if (!originales.has(el)) originales.set(el, el.innerHTML);
      el.innerHTML = ingles ? el.dataset.en : originales.get(el);
    }
    for (const [dato, atributo] of ATRIBUTOS) {
      for (const el of document.querySelectorAll(`[${dato}]`)) {
        const guardado = `${dato}-es`;
        if (!el.hasAttribute(guardado)) el.setAttribute(guardado, el.getAttribute(atributo) ?? '');
        el.setAttribute(atributo, el.getAttribute(ingles ? dato : guardado));
      }
    }
    for (const b of document.querySelectorAll('[data-idioma]')) b.setAttribute('aria-pressed', String(b.dataset.idioma === idioma));
  };

  const delNavegador = (navigator.languages?.[0] || navigator.language || '').toLowerCase().startsWith('es') ? 'es' : 'en';
  poner(vale(new URLSearchParams(location.search).get('lang')) ?? elegido() ?? delNavegador);

  document.addEventListener('click', (e) => {
    const boton = e.target.closest?.('[data-idioma]');
    if (!boton) return;
    try { localStorage.setItem(CLAVE, boton.dataset.idioma); } catch { /* sin almacenamiento: vale por esta visita */ }
    // Quien elige con el interruptor manda sobre el `?lang=` con el que llegó.
    const url = new URL(location.href);
    if (url.searchParams.has('lang')) { url.searchParams.delete('lang'); history.replaceState(null, '', url); }
    poner(boton.dataset.idioma);
    document.dispatchEvent(new Event('ru:idioma'));
  });
})();
