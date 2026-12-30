// La lista de espera: anota SÓLO el correo, por `rpc_anotarme_en_la_lista` (0345). La URL y la llave publicable vienen de
// `lista-config.js`, que no está en el repositorio de la app.
(() => {
  const cfg = window.RU_LISTA;
  document.querySelectorAll('form[data-lista]').forEach((form) => {
    const estado = form.querySelector('.lista-estado');
    const boton = form.querySelector('button');
    const decir = (texto, mal) => { estado.textContent = texto; estado.classList.toggle('mal', !!mal); };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const correo = form.correo.value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) return decir('Escribe un correo válido.', true);
      if (!form.mayor.checked) return decir('Marca la casilla para anotarte.', true);
      const listo = () => { form.reset(); decir('¡Listo! Te avisamos cuando salga.'); };
      if (form.empresa.value) return listo(); // casilla trampa: la llenan los robots
      boton.disabled = true;
      decir('Anotando…');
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
          decir(/^(Escribe|Hay muchos)/.test(d.message ?? '') ? d.message : 'No se pudo anotar. Inténtalo otra vez.', true);
        }
      } catch {
        decir('No se pudo anotar. Revisa tu conexión e inténtalo otra vez.', true);
      }
      boton.disabled = false;
    });
  });
})();
