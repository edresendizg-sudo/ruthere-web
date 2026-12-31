// La lista de espera: anota SÓLO el correo, por `rpc_anotarme_en_la_lista` (0345). La URL y la llave publicable vienen de
// `lista-config.js`, que no está en el repositorio de la app.
(() => {
  const cfg = window.RU_LISTA;
  // El idioma lo pone `idioma.js` en <html lang>.
  const T = (es, en) => (document.documentElement.lang === 'en' ? en : es);
  // Los dos mensajes que la base contesta con palabras nuestras (0345).
  const DE_LA_BASE = {
    'Escribe un correo válido.': 'Enter a valid email.',
    'Hay muchos registros ahora mismo. Inténtalo en un minuto.': 'Lots of sign-ups right now. Try again in a minute.',
  };
  document.querySelectorAll('form[data-lista]').forEach((form) => {
    const estado = form.querySelector('.lista-estado');
    const boton = form.querySelector('button');
    const decir = (texto, mal) => { estado.textContent = texto; estado.classList.toggle('mal', !!mal); };
    document.addEventListener('ru:idioma', () => decir(''));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const correo = form.correo.value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) return decir(T('Escribe un correo válido.', 'Enter a valid email.'), true);
      if (!form.mayor.checked) return decir(T('Marca la casilla para anotarte.', 'Check the box to join.'), true);
      const listo = () => { form.reset(); decir(T('¡Listo! Te avisamos cuando salga.', 'Done! We’ll let you know when it launches.')); };
      if (form.empresa.value) return listo(); // casilla trampa: la llenan los robots
      boton.disabled = true;
      decir(T('Anotando…', 'Joining…'));
      try {
        const r = await fetch(`${cfg.url}/rest/v1/rpc/rpc_anotarme_en_la_lista`, {
          method: 'POST',
          headers: { apikey: cfg.llave, 'content-type': 'application/json' },
          body: JSON.stringify({ p_correo: correo }),
        });
        if (r.ok) listo();
        else {
          const d = await r.json().catch(() => ({}));
          // Sólo se enseñan nuestros mensajes; lo que diga la base por su cuenta, no.
          const nuestro = DE_LA_BASE[d.message] ? T(d.message, DE_LA_BASE[d.message]) : null;
          decir(nuestro ?? T('No se pudo anotar. Inténtalo otra vez.', 'We couldn’t add you. Please try again.'), true);
        }
      } catch {
        decir(T('No se pudo anotar. Revisa tu conexión e inténtalo otra vez.', 'We couldn’t add you. Check your connection and try again.'), true);
      }
      boton.disabled = false;
    });
  });
})();
