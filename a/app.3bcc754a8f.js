// Theme: follows the system until the person asks for the opposite; asking again goes back to it.
const meta = document.querySelector('meta[name="color-scheme"]');
const oscuroDelSistema = matchMedia('(prefers-color-scheme: dark)');
const guardar = (v) => {
  try { if (v) localStorage.setItem('tema', v); else localStorage.removeItem('tema'); } catch { /* storage blocked: it still changes now */ }
};
const aplicar = (v) => { meta.content = v ?? 'light dark'; pintarBarra(); };
const actual = () => (['light', 'dark'].includes(meta.content) ? meta.content : oscuroDelSistema.matches ? 'dark' : 'light');

function pintarBarra() {
  const color = getComputedStyle(document.documentElement).backgroundColor;
  for (const m of document.querySelectorAll('meta[name="theme-color"]')) m.content = color;
}

document.querySelector('[data-tema]')?.addEventListener('click', () => {
  const nuevo = actual() === 'dark' ? 'light' : 'dark';
  const valor = (nuevo === 'dark') === oscuroDelSistema.matches ? null : nuevo;
  guardar(valor);
  aplicar(valor);
});
addEventListener('storage', (e) => { if (e.key === 'tema') aplicar(e.newValue); });
oscuroDelSistema.addEventListener('change', pintarBarra);
pintarBarra();

// Bottom bar on phones: mark the section on screen.
const enlaces = new Map([...document.querySelectorAll('.barra a[href^="#"]')].map((a) => [a.hash.slice(1), a]));
if (enlaces.size) {
  const ojo = new IntersectionObserver((entradas) => {
    for (const { target, isIntersecting } of entradas) {
      if (!isIntersecting) continue;
      for (const [id, a] of enlaces) a.toggleAttribute('data-aqui', id === target.id);
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  for (const id of enlaces.keys()) ojo.observe(document.getElementById(id));
}

// Ona is loaded the first time somebody wants to talk to her.
for (const b of document.querySelectorAll('[data-ona]')) {
  b.addEventListener('click', async () => {
    try { (await import('/a/ona.13914d8df8.js')).abrir(b.dataset.ona); } catch { location.hash = '#contacto'; }
  });
}

if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('/sw.js');
