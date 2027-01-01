// Lo que comparten la lista (/eventos/) y la ficha (/e/): fechas en hora de La Laguna, precios, fotos y la llamada a la base.
// La URL y la llave publicable vienen de `lista-config.js`. Todo lo que escribió alguien entra como TEXTO, nunca como HTML.
window.RU = (() => {
  // Al salir la app: el enlace de la tienda. Con él, «Avísame» se vuelve «Descargar».
  const TIENDA = null;
  const ZONA = 'America/Monterrey';
  const cfg = window.RU_LISTA;
  const T = (es, en) => (document.documentElement.lang === 'en' ? en : es);

  const DIAS = [['Dom', 'Sun'], ['Lun', 'Mon'], ['Mar', 'Tue'], ['Mié', 'Wed'], ['Jue', 'Thu'], ['Vie', 'Fri'], ['Sáb', 'Sat']];
  const MESES = [['ene', 'Jan'], ['feb', 'Feb'], ['mar', 'Mar'], ['abr', 'Apr'], ['may', 'May'], ['jun', 'Jun'], ['jul', 'Jul'], ['ago', 'Aug'], ['sep', 'Sep'], ['oct', 'Oct'], ['nov', 'Nov'], ['dic', 'Dec']];
  const MESES_LARGOS = [['Enero', 'January'], ['Febrero', 'February'], ['Marzo', 'March'], ['Abril', 'April'], ['Mayo', 'May'], ['Junio', 'June'], ['Julio', 'July'], ['Agosto', 'August'], ['Septiembre', 'September'], ['Octubre', 'October'], ['Noviembre', 'November'], ['Diciembre', 'December']];

  // El día de calendario en La Laguna («2027-01-09»), y sus partes.
  const isoDe = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  const partes = (iso) => {
    const [a, m, d] = iso.split('-').map(Number);
    return { a, m, d, semana: new Date(Date.UTC(a, m - 1, d)).getUTCDay() };
  };
  const dia = (semana) => T(...DIAS[semana]);
  const mes = (m) => T(...MESES[m - 1]);
  const mesLargo = (m) => T(...MESES_LARGOS[m - 1]);
  const hora = (d) => new Intl.DateTimeFormat('es-MX', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);

  const pesos = (c) => `$${(c / 100).toLocaleString('es-MX', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

  function urlDeFoto(ruta) {
    if (!ruta) return '/assets/poster-generico.webp';
    if (/^https:\/\//i.test(ruta)) return ruta;
    return `${cfg.url}/storage/v1/object/public/publico/${ruta.split('/').map(encodeURIComponent).join('/')}`;
  }

  const colorSeguro = (c) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : '#CFE3D8');
  // Texto oscuro o claro según el color de la categoría (la misma cuenta que la app).
  const esOscuro = (hex) => {
    const n = parseInt(hex.slice(1, 7), 16);
    return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255 < 0.3;
  };

  /** Lo que cuesta, en tres formas: el rótulo de la ficha, la cifra grande y el renglón completo. */
  function precio(e) {
    const solo = (texto) => ({ arriba: T('BOLETO', 'TICKET'), grande: texto, barra: texto });
    if (e.cancelado) return solo(T('Cancelado', 'Cancelled'));
    if (e.precio_pendiente) return solo(T('Precio pendiente', 'Price to come'));
    if (e.es_gratis) return solo(T('Gratis', 'Free'));
    if (e.agotado) return solo(T('Agotado', 'Sold out'));
    if (e.precio_centavos == null) return solo(e.precio_nota || T('En taquilla', 'At the door'));
    const p = pesos(e.precio_centavos);
    const conDesde = e.desde ? T(`Desde ${p}`, `From ${p}`) : p;
    const arriba = e.desde ? T('DESDE', 'FROM') : T('BOLETO', 'TICKET');
    if (e.boletera) return { arriba, grande: p, barra: T(`En ${e.boletera} · ${conDesde}`, `At ${e.boletera} · ${conDesde}`) };
    if (e.vende_aqui) return { arriba, grande: p, barra: conDesde };
    return { arriba: T('EN TAQUILLA', 'AT THE DOOR'), grande: p, barra: T(`En taquilla · ${conDesde}`, `At the door · ${conDesde}`) };
  }

  const chip = (texto, clase) => {
    const s = document.createElement('span');
    s.textContent = texto;
    if (clase) s.className = clase;
    return s;
  };

  /** `datos` en `undefined` quiere decir que no se pudo preguntar. */
  async function pedir(funcion, cuerpo) {
    try {
      const r = await fetch(`${cfg.url}/rest/v1/rpc/${funcion}`, {
        method: 'POST',
        headers: { apikey: cfg.llave, 'content-type': 'application/json' },
        body: JSON.stringify(cuerpo ?? {}),
      });
      return r.ok ? { datos: await r.json() } : { datos: undefined };
    } catch {
      return { datos: undefined };
    }
  }

  function ponerTienda() {
    for (const el of document.querySelectorAll('[data-con-tienda]')) { el.hidden = !TIENDA; if (TIENDA) el.href = TIENDA; }
    for (const el of document.querySelectorAll('[data-sin-tienda]')) el.hidden = !!TIENDA;
  }

  return { TIENDA, T, isoDe, partes, dia, mes, mesLargo, hora, pesos, urlDeFoto, colorSeguro, esOscuro, precio, chip, pedir, ponerTienda };
})();
