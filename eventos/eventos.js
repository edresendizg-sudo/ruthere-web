// La lista de eventos en la web, con los mismos controles y las mismas reglas que «GO!» en la app
// (`eventos/CarteleraEventos.tsx`) para quien no tiene cuenta. Pide la lista a `rpc_eventos_web` (0372); cerrada, no llega nada.
(() => {
  const { T, isoDe, partes, dia, mes, mesLargo, hora, urlDeFoto, colorSeguro, esOscuro, precio, chip, pedir, ponerTienda } = window.RU;
  const $ = (x) => document.getElementById(x);
  const hoy = () => isoDe(new Date());

  let respuesta; // undefined: cargando · false: no se pudo pedir · { abierta, categorias, eventos }
  const f = { cat: '', pago: 'todo', q: '', modo: 'todas', ancla: hoy(), panel: null, aviso: null };

  // ── Fechas (de calendario, en La Laguna) ──────────────────────────────
  const dos = (n) => String(n).padStart(2, '0');
  const deUtc = (a, m, d) => new Date(Date.UTC(a, m - 1, d)).toISOString().slice(0, 10);
  const sumar = (iso, dias) => { const p = partes(iso); return deUtc(p.a, p.m, p.d + dias); };
  const lunesDe = (iso) => sumar(iso, -((partes(iso).semana + 6) % 7));
  function rango() {
    if (f.modo === 'todas') return null;
    if (f.modo === 'dia') return [f.ancla, f.ancla];
    if (f.modo === 'semana') return [lunesDe(f.ancla), sumar(lunesDe(f.ancla), 6)];
    const p = partes(f.ancla);
    return [`${p.a}-${dos(p.m)}-01`, deUtc(p.a, p.m + 1, 0)];
  }
  function periodo() {
    if (f.modo === 'todas') return T('Todas las fechas', 'All dates');
    const p = partes(f.ancla);
    if (f.modo === 'dia') return `${dia(p.semana)} ${p.d} ${mes(p.m)}${f.ancla === hoy() ? ` · ${T('Hoy', 'Today')}` : ''}`;
    if (f.modo === 'semana') {
      const [a, b] = rango().map(partes);
      return `${a.d}${a.m !== b.m ? ` ${mes(a.m)}` : ''} – ${b.d} ${mes(b.m)}`;
    }
    return `${mesLargo(p.m)} ${p.a}`;
  }
  const esActual = () => { const r = rango(); return !!r && hoy() >= r[0] && hoy() <= r[1]; };

  // ── Qué sale (las reglas de la app) ───────────────────────────────────
  function sigueEnPie(e) {
    const base = new Date(e.fin ?? e.inicio).getTime();
    if (!Number.isFinite(base)) return true;
    const margen = e.hora_por_confirmar ? 30 : e.fin ? 0 : 6;
    return base + margen * 3600000 >= Date.now();
  }
  const sinAcentos = (x) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function filtrados() {
    const r = rango();
    const busca = sinAcentos(f.q.trim());
    return respuesta.eventos.filter((e) => {
      if (!sigueEnPie(e)) return false;
      if (r) { const d = isoDe(new Date(e.inicio)); if (d < r[0] || d > r[1]) return false; }
      const categorias = e.categorias ?? [];
      if (f.cat && !categorias.some((c) => c.id === f.cat)) return false;
      if (busca && !sinAcentos([e.titulo, e.lugar, ...categorias.map((c) => c.nombre), ...(e.palabras ?? []), ...(e.subs ?? [])].filter(Boolean).join(' ')).includes(busca)) return false;
      return true;
    });
  }
  const pagoVa = (e) => f.pago === 'todo' || (f.pago === 'gratis' ? e.es_gratis && !e.precio_pendiente : !e.es_gratis);

  // ── La tarjeta ────────────────────────────────────────────────────────
  const nodo = (etiqueta, clase, texto) => {
    const n = document.createElement(etiqueta);
    if (clase) n.className = clase;
    if (texto != null) n.textContent = texto;
    return n;
  };
  const imagen = (src) => { const i = nodo('img'); i.alt = ''; i.loading = 'lazy'; i.src = src; return i; };
  function tarjeta(e) {
    const color = colorSeguro(e.categorias?.[0]?.color);
    const inicio = new Date(e.inicio);
    const a = partes(isoDe(inicio));
    let cuando = `${dia(a.semana)} ${a.d}${e.hora_por_confirmar ? '' : ` · ${hora(inicio)}`}`;
    if (e.fin && e.destino) { const b = partes(isoDe(new Date(e.fin))); cuando = `${a.d} – ${b.d} ${mes(b.m)}`; }
    const foto = urlDeFoto(e.portada);

    const t = nodo('a', esOscuro(color) ? 'tarjeta oscuro' : 'tarjeta');
    t.href = `/e/?id=${encodeURIComponent(e.id)}`;
    t.style.setProperty('--c', color);
    const luz = nodo('span', 'luz');
    luz.setAttribute('aria-hidden', 'true');
    luz.append(imagen(foto));
    const textos = nodo('span', 't-textos');
    textos.append(nodo('span', 't-kicker', [e.categorias?.[0]?.nombre, cuando].filter(Boolean).join(' · ').toUpperCase()), nodo('span', 't-titulo', e.titulo));
    if (e.lugar) textos.append(nodo('span', 't-lugar', e.lugar));
    const pastillas = nodo('span', 't-pastillas');
    if (e.destino) pastillas.append(chip(e.destino));
    pastillas.append(chip(precio(e).barra));
    if (e.fuente) pastillas.append(chip(T('Curado por rUthere?', 'Picked by rUthere?')));
    textos.append(pastillas);
    const lente = nodo('span', 'lente');
    lente.append(imagen(foto));
    t.append(luz, textos, lente);
    return t;
  }

  // ── Pintar ────────────────────────────────────────────────────────────
  const marcar = (caja, valor) => { for (const b of caja.querySelectorAll('button[data-v]')) b.setAttribute('aria-pressed', String(b.dataset.v === valor)); };

  function ver() {
    const abierta = !!respuesta?.abierta;
    $('cargando').hidden = respuesta !== undefined;
    $('sin-red').hidden = respuesta !== false;
    $('cerrada').hidden = !respuesta || abierta;
    $('abierta').hidden = !abierta;
    ponerTienda();
    if (!abierta) return;

    for (const b of document.querySelectorAll('[data-panel]')) {
      const on = f.panel === b.dataset.panel;
      b.classList.toggle('on', on);
      b.setAttribute('aria-expanded', String(on));
      $(`panel-${b.dataset.panel}`).hidden = !on;
    }
    $('en-la-app').hidden = !f.aviso;
    $('en-la-app-texto').textContent = f.aviso === 'twins'
      ? T('Para ver eventos twin o de tu crew necesitas una cuenta: con tus gustos sabemos qué te llega. Es en la app.', 'Twin events need an account: your taste tells us what’s for you. It’s in the app.')
      : T('Para ver los planes de tus twins necesitas una cuenta: con tus gustos sabemos cuáles te llegan. Es en la app.', 'Your twins’ plans need an account: your taste tells us which ones are for you. It’s in the app.');

    // Categorías
    const chips = [{ id: '', nombre: T('Todas', 'All'), color: null }, ...respuesta.categorias].map((c) => {
      const b = nodo('button');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(f.cat === c.id));
      const punto = nodo('i');
      if (c.color) punto.style.setProperty('--c', colorSeguro(c.color));
      b.append(punto, document.createTextNode(c.nombre));
      b.addEventListener('click', () => { f.cat = c.id; ver(); });
      return b;
    });
    const riel = $('categorias');
    const corrido = riel.scrollLeft;
    riel.replaceChildren(...chips);
    riel.scrollLeft = corrido;

    // Filtros y fechas
    marcar($('pago'), f.pago);
    marcar($('modo'), f.modo);
    $('volver-hoy').hidden = f.modo === 'todas' || esActual();
    $('fila-periodo').hidden = f.modo === 'todas';
    $('periodo').textContent = periodo();
    $('tira').hidden = f.modo !== 'dia';
    if (f.modo === 'dia') {
      const conEvento = new Set(respuesta.eventos.filter(sigueEnPie).map((e) => isoDe(new Date(e.inicio))));
      $('tira').replaceChildren(...[0, 1, 2, 3, 4, 5, 6].map((i) => {
        const iso = sumar(lunesDe(f.ancla), i);
        const p = partes(iso);
        const b = nodo('button', iso === f.ancla || iso === hoy() ? 'marcado' : '');
        b.type = 'button';
        b.setAttribute('aria-pressed', String(iso === f.ancla));
        b.append(nodo('span', '', iso === hoy() ? T('Hoy', 'Today') : dia(p.semana)), nodo('b', '', p.d), nodo('i', conEvento.has(iso) ? 'hay' : ''));
        b.addEventListener('click', () => { f.ancla = iso; ver(); });
        return b;
      }));
    }

    // Lista
    const lista = filtrados().filter(pagoVa);
    const palabra = f.modo === 'todas' ? T('PRÓXIMOS', 'UPCOMING')
      : esActual() ? (f.modo === 'dia' ? T('HOY', 'TODAY') : f.modo === 'semana' ? T('ESTA SEMANA', 'THIS WEEK') : T('ESTE MES', 'THIS MONTH'))
        : periodo().toUpperCase();
    const categoria = respuesta.categorias.find((c) => c.id === f.cat)?.nombre;
    $('conteo').textContent = `${lista.length} ${lista.length === 1 ? T('EVENTO', 'EVENT') : T('EVENTOS', 'EVENTS')} ${palabra}${categoria ? ` · ${categoria.toUpperCase()}` : ''}`;
    $('lista').replaceChildren(...lista.map(tarjeta));
    $('vacio').hidden = lista.length > 0;
    $('ver-mas').textContent = f.modo === 'dia' ? T('Ver la semana', 'See the week') : T('Ver el mes', 'See the month');
  }

  // ── Controles ─────────────────────────────────────────────────────────
  for (const b of document.querySelectorAll('[data-panel]')) {
    b.addEventListener('click', () => {
      // Al cerrar la búsqueda se borra: si no, la lista se queda filtrada sin que se vea por qué.
      if (f.panel === 'buscar') { f.q = ''; $('q').value = ''; }
      f.panel = f.panel === b.dataset.panel ? null : b.dataset.panel;
      f.aviso = null;
      ver();
      if (f.panel === 'buscar') $('q').focus();
    });
  }
  // Planes y Twins piden cuenta, igual que en la app.
  for (const b of document.querySelectorAll('[data-go]')) {
    b.addEventListener('click', () => {
      f.aviso = b.dataset.go === 'twins' || b.dataset.go === 'planes' ? b.dataset.go : null;
      ver();
    });
  }
  for (const b of $('pago').querySelectorAll('button')) b.addEventListener('click', () => { f.pago = b.dataset.v; ver(); });
  for (const b of $('modo').querySelectorAll('button')) b.addEventListener('click', () => { f.modo = b.dataset.v; f.ancla = hoy(); ver(); });
  const mover = (k) => {
    const p = partes(f.ancla);
    f.ancla = f.modo === 'mes' ? deUtc(p.a, p.m + k, 1) : sumar(f.ancla, f.modo === 'semana' ? 7 * k : k);
    ver();
  };
  $('antes').addEventListener('click', () => mover(-1));
  $('despues').addEventListener('click', () => mover(1));
  $('volver-hoy').addEventListener('click', () => { f.ancla = hoy(); ver(); });
  $('q').addEventListener('input', () => { f.q = $('q').value; ver(); });
  $('ver-todos').addEventListener('click', () => { Object.assign(f, { cat: '', pago: 'todo', q: '', modo: 'todas' }); $('q').value = ''; ver(); });
  $('ver-mas').addEventListener('click', () => { f.modo = f.modo === 'dia' ? 'semana' : 'mes'; ver(); });

  async function cargar() {
    respuesta = undefined;
    ver();
    const { datos } = await pedir('rpc_eventos_web', {});
    respuesta = datos ?? false;
    ver();
  }
  $('reintentar').addEventListener('click', cargar);
  document.addEventListener('ru:idioma', ver);
  cargar();
})();
