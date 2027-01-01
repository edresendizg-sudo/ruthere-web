// La ficha de UN evento: ruthere.app/e/?id=… Pide el evento a `rpc_evento_web` (0371 y 0372) y lo pinta.
// Lo compartido con la lista vive en `/eventos-comun.js`.
(() => {
  const { TIENDA, T, isoDe, partes, dia, mes, hora, urlDeFoto, colorSeguro, esOscuro, precio, chip, pedir: llamar, ponerTienda } = window.RU;
  const id = new URLSearchParams(location.search).get('id') || '';
  const idValido = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  const $ = (x) => document.getElementById(x);

  // El título en renglones cortos: la misma regla que la app (`eventos/tituloEnRenglones.ts`).
  function enRenglones(titulo) {
    const palabras = titulo.trim().split(/\s+/).filter(Boolean);
    const esNumero = (p) => /\d/.test(p);
    const letras = (p) => (p.match(/[\p{L}\p{N}]/gu) ?? []).length;
    const esCorta = (p) => !esNumero(p) && letras(p) <= 2;
    let ancho = 0;
    let pegado = 0;
    for (const p of palabras) {
      if (esNumero(p)) { pegado += p.length + 1; continue; }
      if (esCorta(p)) continue;
      ancho = Math.max(ancho, pegado + p.length);
      pegado = 0;
    }
    if (ancho === 0) return titulo;
    const lineas = [];
    let espera = [];
    for (const p of palabras) {
      if (esNumero(p)) { espera.push(p); continue; }
      if (esCorta(p)) {
        const ultima = lineas[lineas.length - 1];
        if (ultima !== undefined && espera.length === 0 && (letras(p) === 0 || ultima.length + 1 + p.length <= ancho)) {
          lineas[lineas.length - 1] = `${ultima} ${p}`;
        } else espera.push(p);
        continue;
      }
      lineas.push([...espera, p].join(' '));
      espera = [];
    }
    if (espera.length) {
      if (lineas.length) lineas[lineas.length - 1] += ` ${espera.join(' ')}`;
      else lineas.push(espera.join(' '));
    }
    return lineas.length > 5 ? titulo : lineas.join('\n');
  }

  let evento; // undefined: cargando · null: no está · false: no se pudo pedir · 'cerrada': aún no abre

  // Lo que no cabe a lo ancho de su ficha baja de cuerpo: nunca se parte un precio ni una palabra.
  function ajustar() {
    if (!evento || evento === 'cerrada') return;
    for (const [el, mayor] of [[$('donde-lugar'), $('donde-lugar').textContent.length > 22 ? 22 : 28], [$('precio-grande'), $('precio-grande').textContent.length > 12 ? 28 : 44]]) {
      let cuerpo = mayor;
      el.style.fontSize = `${cuerpo}px`;
      while (cuerpo > 16 && el.scrollWidth > el.clientWidth) el.style.fontSize = `${(cuerpo -= 2)}px`;
    }
  }

  function ver() {
    $('cargando').hidden = evento !== undefined;
    $('sin-red').hidden = evento !== false;
    $('nada').hidden = evento !== null;
    $('cerrada').hidden = evento !== 'cerrada';
    const hay = !!evento && evento !== 'cerrada';
    for (const el of document.querySelectorAll('[data-con-evento]')) el.hidden = !hay;
    ponerTienda();

    // Quien ya tiene la app y llegó al navegador la abre desde aquí (sólo iPhone: es la que hay).
    $('abrir-caja').hidden = !(idValido && /iPhone|iPad|iPod/.test(navigator.userAgent));
    if (idValido) $('abrir').href = `ruthere-eventos://evento/${id}`;

    if (!hay) return;
    const e = evento;

    const color = colorSeguro(e.color);
    $('cab').style.setProperty('--c', color);
    $('cab').classList.toggle('oscuro', esOscuro(color));
    const foto = urlDeFoto(e.portada);
    $('poster').src = foto;
    $('luz').src = foto;

    document.title = `${e.titulo} · rUthere?`;
    $('titulo').textContent = enRenglones(e.titulo);
    $('kicker').textContent = (e.temas || []).join(' · ');

    const publico = e.publico === 'familiar' ? T('Familiar', 'All ages') : e.publico === 'trece_mas' ? '13+' : T('Adultos', 'Adults');
    const chips = [chip(e.edad_minima ? `${publico} · ${e.edad_minima}+` : publico)];
    if (e.cancelado) chips.unshift(chip(T('Cancelado', 'Cancelled'), 'fuerte'));
    $('chips').replaceChildren(...chips);

    // CUÁNDO
    const inicio = new Date(e.inicio);
    const fin = e.fin ? new Date(e.fin) : null;
    const variosDias = !!fin && isoDe(fin) !== isoDe(inicio) && fin - inicio > 864e5;
    const a = partes(isoDe(inicio));
    const b = variosDias ? partes(isoDe(fin)) : null;
    $('cuando-arriba').textContent = !b ? `${dia(a.semana)} · ${mes(a.m)}`
      : a.m === b.m ? `${a.d}–${b.d} ${mes(a.m)}` : `${a.d} ${mes(a.m)}–${b.d} ${mes(b.m)}`;
    $('cuando-hora').textContent = e.hora_por_confirmar ? '' : hora(inicio);
    $('cuando-dia').textContent = a.d;

    // DÓNDE
    const lugar = e.lugar || e.ciudad || T('Por confirmar', 'To be confirmed');
    $('donde-ciudad').textContent = e.ciudad || T('Lugar', 'Place');
    $('donde-lugar').textContent = lugar;
    $('lugar-nombre').textContent = lugar;
    $('lugar-direccion').textContent = e.direccion || e.ciudad || '';
    const punto = e.lat != null && e.lng != null ? `${e.lat},${e.lng}` : [e.lugar, e.direccion, e.ciudad].filter(Boolean).join(', ');
    $('llegar').hidden = !punto;
    $('llegar').href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(punto)}`;

    $('publica-caja').hidden = !e.publica;
    $('publica-nombre').textContent = e.publica || '';
    $('publica-inicial').textContent = (e.publica || '').trim().charAt(0).toUpperCase();

    // BOLETO
    const p = precio(e);
    $('precio-arriba').textContent = p.arriba;
    $('precio-grande').textContent = p.grande;
    $('barra-precio').textContent = p.barra;
    $('barra-boton').hidden = !!e.cancelado;
    if (TIENDA) { $('barra-boton').href = TIENDA; $('barra-boton').textContent = T('Descargar la app', 'Download the app'); }

    $('resumen').textContent = e.resumen || '';
    const temas = [...new Set([...(e.temas || []), ...(e.extras || [])])];
    $('de-que-va').hidden = !temas.length;
    $('temas').replaceChildren(...temas.map((t) => chip(t)));
    ajustar();
  }

  async function pedir() {
    evento = undefined;
    ver();
    if (!idValido) { evento = null; return ver(); }
    const { datos } = await llamar('rpc_evento_web', { p_id: id });
    evento = datos === undefined ? false : datos?.cerrada ? 'cerrada' : datos;
    ver();
  }

  $('reintentar').addEventListener('click', pedir);
  $('compartir').addEventListener('click', async () => {
    const datos = { title: evento?.titulo, url: location.href };
    try {
      if (navigator.share) return await navigator.share(datos);
      await navigator.clipboard.writeText(location.href);
      $('copiado').textContent = T('Enlace copiado.', 'Link copied.');
    } catch { /* cerró la hoja de compartir: nada que decir */ }
  });
  document.addEventListener('ru:idioma', () => { $('copiado').textContent = ''; ver(); });
  // Con el recuadro de la descarga a la vista, la barra sobra y le tapa el botón.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([x]) => $('barra').classList.toggle('fuera', x.isIntersecting), { threshold: 0.15 }).observe($('descarga'));
  }
  // La letra llega después que el texto y cambia los anchos; girar el teléfono también.
  document.fonts?.ready.then(ajustar);
  document.fonts?.addEventListener?.('loadingdone', ajustar);
  addEventListener('resize', ajustar);
  pedir();
})();
