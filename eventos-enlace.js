// El botón «Eventos» de la portada: sale cuando la sección abre (0372). Cerrada o sin respuesta, no se enseña.
(() => {
  const cfg = window.RU_LISTA;
  const enlace = document.querySelector('[data-eventos]');
  if (!cfg || !enlace) return;
  fetch(`${cfg.url}/rest/v1/rpc/rpc_eventos_web`, { method: 'POST', headers: { apikey: cfg.llave, 'content-type': 'application/json' }, body: JSON.stringify({ p_lista: false }) })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => { if (d?.abierta) enlace.hidden = false; })
    .catch(() => {});
})();
