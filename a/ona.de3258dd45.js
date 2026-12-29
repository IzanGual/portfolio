// The portfolio's Ona: a chat with a few questions a day and, when there are none left, no AI or no
// connection, a search that takes you to the right part. The conversation lives only in this tab.
import { crear } from '/a/buscar.d250c88e07.js';

const DATOS = {"es":"/a/ona-es.fcbdcfec15.json","en":"/a/ona-en.015c25b702.json"};
const lang = document.documentElement.lang === 'en' ? 'en' : 'es';
const { t, dibujo, partes } = await (await fetch(DATOS[lang])).json();
const buscar = crear(partes);
const deParte = new Map(partes.map((p) => [p.id, p.html]));
const BASICAS = ['proyectos', 'experiencia', 'contacto'];
const MEMORIA = `ona-${lang}`;

const nodo = (html) => { const m = document.createElement('template'); m.innerHTML = html; return m.content.firstElementChild; };
const ventana = nodo(`<dialog class="ona" closedby="any" aria-labelledby="t-ona">
<header><span class="dibujo">${dibujo}</span><div><h2 id="t-ona">Ona</h2><p>${t.sub}</p></div><form method="dialog"><button class="mando" aria-label="${t.cerrar}"><svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" fill="none" stroke="currentColor" stroke-width="2.6"/></svg></button></form></header>
<div class="charla" tabindex="-1"><div class="turnos" role="log"></div></div>
<form class="escribir">
<p class="cuenta" hidden><span aria-hidden="true"></span><b></b></p>
<div><label class="oculto" for="ona-campo"></label><textarea id="ona-campo" rows="1" maxlength="300" enterkeyhint="send" autocomplete="off"></textarea><button class="boton" type="submit">${t.enviar}</button></div>
<p class="aviso"></p>
</form>
</dialog>`);
document.body.append(ventana);
const de = (s) => ventana.querySelector(s);
const [charla, turnos, formulario, campo, cuenta] = ['.charla', '.turnos', '.escribir', 'textarea', '.cuenta'].map(de);

// ---------------------------------------------------------------- What is on screen
let dichos = [];
try { dichos = JSON.parse(sessionStorage.getItem(MEMORIA)) ?? []; } catch { /* storage blocked or old: start again */ }
let quedan = null; // null: not asked yet. 0: search only.
let tope = 5;
let ocupada = false;

function pintar({ de: quien, texto, piezas = [], ejemplos }) {
  const li = document.createElement('div');
  li.className = `turno turno--${quien}`;
  if (quien === 'tu') { const s = document.createElement('span'); s.className = 'oculto'; s.textContent = `${t.tu}: `; li.append(s); }
  for (const parrafo of texto.split(/\n+/)) { const p = document.createElement('p'); p.textContent = parrafo; li.append(p); }
  const visibles = piezas.filter((id) => deParte.has(id));
  if (visibles.length) li.append(nodo(`<div class="cosas">${visibles.map((id) => deParte.get(id)).join('')}</div>`));
  if (ejemplos) {
    const ul = nodo('<ul class="ejemplos" role="list"></ul>');
    for (const x of t.ejemplos) { const b = nodo('<li><button type="button"></button></li>'); b.firstChild.textContent = x; b.firstChild.onclick = () => preguntar(x); ul.append(b); }
    li.append(ul);
  }
  turnos.append(li);
  return li;
}
function decir(dicho, guardar = true) {
  const li = pintar(dicho);
  if (guardar) { dichos.push(dicho); try { sessionStorage.setItem(MEMORIA, JSON.stringify(dichos.slice(-30))); } catch { /* it still works */ } }
  // The start of a long answer matters more than its end.
  charla.scrollTo({ top: Math.min(li.offsetTop - 60, charla.scrollHeight), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  return li;
}
function contar() {
  const conIa = quedan > 0;
  cuenta.hidden = quedan === null || (!conIa && !dichos.some((d) => d.ia));
  cuenta.firstElementChild.innerHTML = Array.from({ length: tope }, (_, i) => `<i${i < quedan ? '' : ' class="gastada"'}></i>`).join('');
  cuenta.lastElementChild.textContent = (t.quedan[quedan] ?? t.quedan[2]).replace('#', quedan);
  campo.placeholder = conIa || quedan === null ? t.campo : t.campoBuscar;
  de('label').textContent = campo.placeholder;
  de('.aviso').textContent = conIa || quedan === null ? t.aviso : t.avisoLocal;
}

// ---------------------------------------------------------------- Answers
const cuanto = (ms) => (AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined);
async function servidor(cuerpo) {
  const r = await fetch('/ona.php', cuerpo
    ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo), signal: cuanto(28000) }
    : { cache: 'no-store', signal: cuanto(6000) });
  // A server with no PHP answers with a page or with the file itself.
  if (!r.headers.get('content-type')?.startsWith('application/json')) throw new Error('no answers here');
  return r.json();
}
const sinIa = (pregunta, frase = t.buscabas) => {
  const piezas = buscar(pregunta);
  return piezas.length ? { de: 'ona', texto: frase, piezas } : { de: 'ona', texto: t.nada, piezas: BASICAS };
};

async function preguntar(texto) {
  const pregunta = texto.trim();
  if (!pregunta || ocupada) return;
  ocupada = true;
  turnos.querySelector('.ejemplos')?.remove();
  decir({ de: 'tu', texto: pregunta });
  if (quedan === null) await saberCuantas;
  if (!quedan) { decir(sinIa(pregunta)); ocupada = false; return; }

  const espera = nodo(`<div class="turno turno--ona turno--espera"><p>${t.pensando}</p></div>`);
  turnos.append(espera);
  charla.scrollTop = charla.scrollHeight;
  const reloj = setTimeout(() => { espera.firstElementChild.textContent = t.lento; }, 8000);
  // The last two questions she answered, to understand «and that one?».
  const antes = dichos.flatMap((d, i) => (d.ia && dichos[i - 1]?.de === 'tu' ? [{ pregunta: dichos[i - 1].texto, respuesta: d.texto.slice(0, 500) }] : [])).slice(-2);
  let r;
  try { r = await servidor({ pregunta, antes }); } catch { r = { motivo: 'fallo' }; }
  clearTimeout(reloj);
  espera.remove();
  if (Number.isInteger(r.quedan)) quedan = r.quedan;
  if (r.texto) {
    decir({ de: 'ona', ia: true, texto: r.texto, piezas: r.piezas });
    if (!quedan) decir({ de: 'ona', texto: t.agotado, piezas: ['contacto', 'proyectos'] });
  } else if (r.motivo === 'agotado') decir({ de: 'ona', texto: t.agotado, piezas: ['contacto', 'proyectos'] });
  else decir(sinIa(pregunta, t.fallo));
  contar();
  ocupada = false;
}

const saberCuantas = servidor().then((r) => { quedan = r.quedan ?? 0; tope = r.tope ?? 5; }, () => { quedan = 0; }).then(() => {
  // The greeting says from the start what she can do right now.
  if (!dichos.length) decir({ de: 'ona', texto: quedan ? t.hola : t.holaSinIa, ejemplos: true }, false);
  contar();
});
for (const d of dichos) pintar(d);
contar();

// ---------------------------------------------------------------- Writing and closing
formulario.addEventListener('submit', (e) => {
  e.preventDefault();
  if (ocupada) return;
  const texto = campo.value;
  campo.value = '';
  preguntar(texto);
});
campo.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.shiftKey) return;
  e.preventDefault();
  // Enter that only confirms a character being composed (Safari reports it as key 229).
  if (e.isComposing || e.keyCode === 229) return;
  formulario.requestSubmit();
});
// A link inside takes you there: the window gets out of the way.
ventana.addEventListener('click', (e) => { const a = e.target.closest('a[href]'); if (a && !a.hasAttribute('download') && new URL(a.href).origin === location.origin) ventana.close(); });
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const fuera = (e) => { const r = ventana.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
  let desdeFuera = false;
  ventana.addEventListener('pointerdown', (e) => { desdeFuera = fuera(e); });
  ventana.addEventListener('pointerup', (e) => { if (desdeFuera && fuera(e)) ventana.close(); });
}
// The phone's keyboard covers the bottom of the page: stay above it.
const alTeclado = () => {
  const v = visualViewport;
  ventana.style.setProperty('--alto', `${Math.round(v.height)}px`);
  ventana.style.setProperty('--bajo', `${Math.max(0, Math.round(innerHeight - v.height - v.offsetTop))}px`);
};
if (window.visualViewport) for (const x of ['resize', 'scroll']) visualViewport.addEventListener(x, alTeclado);

export async function abrir(pregunta) {
  if (!ventana.open) ventana.showModal();
  if (window.visualViewport) alTeclado();
  charla.scrollTop = charla.scrollHeight;
  // On a phone the keyboard would cover the greeting: it comes up when the field is touched.
  if (matchMedia('(pointer: fine)').matches) campo.focus(); else charla.focus();
  if (pregunta) { await saberCuantas; preguntar(pregunta); }
}
