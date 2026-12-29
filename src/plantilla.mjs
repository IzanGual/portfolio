// The pages. Plain functions that return HTML: nothing here runs in the browser.
import { DOMINIO, persona, textos } from '../contenido/sitio.mjs';
import { curriculo } from './curriculo.mjs';
import { proyectos } from './fichas.mjs';
import { pieza, dibujo, fondo, marca, colores, repartir } from './motivos.mjs';

repartir(proyectos);

const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
// Each sentence in its own piece, so that it can start its own line.
export const porFrases = (s) => s.split(/(?<=\.) /).map((x) => `<span>${esc(x)}</span>`).join(' ');
const porSlug = (slug) => proyectos.find((p) => p.slug === slug);
// A project with no English text keeps its Spanish page, also from the English side.
const suIdioma = (p, lang) => (p[lang] ? lang : 'es');
const texto = (p, lang) => p[suIdioma(p, lang)];
const conQue = (p, lang) => p[lang]?.con ?? p.es.con;
export const urlProyecto = (p, lang) => `${textos[suIdioma(p, lang)].base}${p.slug}/`;
const activos = (p) => p.enlaces.filter((e) => e.activo);

// Runs before anything is painted: the chosen theme, and whether this is the first page of the visit
// (only then do the tiles turn into place).
export const guionCabeza = `try{var t=localStorage.getItem("tema");if(t)document.querySelector('meta[name="color-scheme"]').content=t;if(!sessionStorage.getItem("visto")){sessionStorage.setItem("visto","1");document.documentElement.classList.add("primera")}}catch(e){}`;

const icono = {
  sol: '<circle cx="12" cy="12" r="5"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  luna: '<path d="M20.5 14.6A9 9 0 0 1 9.4 3.5a9 9 0 1 0 11.1 11.1Z"/>',
  proyectos: '<path d="M3 3h8v8H3ZM13 13h8v8h-8Z"/><path d="M13 11a8 8 0 0 1 8-8v8ZM3 21a8 8 0 0 1 8-8v8Z"/>',
  experiencia: '<path fill-rule="evenodd" d="M8 3h8v3h5v6H3V6h5Zm2 2v1h4V5ZM3 14h7v2h4v-2h7v7H3Z"/>',
  sobre: '<circle cx="12" cy="7.5" r="4.5"/><path d="M3 21a9 7 0 0 1 18 0Z"/>',
  contacto: '<path d="M3 4h18v13h-9l-5 4v-4H3Z"/>',
  atras: '<path d="M15.5 4 7 12l8.5 8" fill="none" stroke="currentColor" stroke-width="2.6"/>',
  delante: '<path d="M8.5 4 17 12l-8.5 8" fill="none" stroke="currentColor" stroke-width="2.6"/>',
  bajar: '<path d="M12 3v12M6 10l6 6 6-6M4 21h16" fill="none" stroke="currentColor" stroke-width="2.4"/>',
  fuera: '<path d="M8 5h11v11M19 5 5 19" fill="none" stroke="currentColor" stroke-width="2.4"/>',
};
const svg = (nombre, clase = 'icono') => `<svg class="${clase}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${icono[nombre]}</svg>`;

// One small drawing per working rule, in the same language as the tiles.
const reglas = [
  // Many made, and the one that gets used.
  `<rect width="100" height="100" fill="${colores.antimonio}"/>${Array.from({ length: 9 }, (_, i) => [15 + (i % 3) * 27, 15 + Math.floor(i / 3) * 27]).map(([x, y], i) => (i === 4 ? `<circle cx="50" cy="50" r="17" fill="${colores.cobalto}"/>` : `<rect x="${x - 3}" y="${y - 3}" width="22" height="22" fill="${colores.blanco}"/>`)).join('')}`,
  `<rect width="100" height="100" fill="${colores.cobalto}"/><circle cx="50" cy="50" r="30" fill="${colores.antimonio}"/>`,
  `<rect width="100" height="100" fill="${colores.hierro}"/><rect x="28" y="10" width="44" height="80" rx="7" fill="${colores.blanco}"/><path d="M72 46v37a7 7 0 0 1-7 7H28a44 44 0 0 1 44-44Z" fill="${colores.manganeso}"/>`,
  `<rect width="100" height="100" fill="${colores.cobre}"/><path d="M22 78V50a28 28 0 0 1 56 0V22" fill="none" stroke="${colores.blanco}" stroke-width="10"/><circle cx="22" cy="78" r="12" fill="${colores.antimonio}"/><circle cx="78" cy="22" r="12" fill="${colores.antimonio}"/>`,
];

const estado = (p, lang) => `<span class="estado estado--${p.estado}">${textos[lang].estados[p.estado]}</span>`;

// A wall is always a whole rectangle. Where there is no project yet, the tiles are still to be fired.
const COLUMNAS = { 1: 3, 2: 3, 3: 3, 4: 4, 5: 5, 6: 3, 9: 3 };
const crudas = (n) => `<li class="crudas crudas--${n}" aria-hidden="true"><svg viewBox="0 0 ${n * 100} 170" preserveAspectRatio="xMidYMid slice"><defs><pattern id="crudo" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M0 50A50 50 0 0 1 50 0H0ZM50 100a50 50 0 0 1 50-50v50Z"/></pattern></defs><rect width="${n * 100}" height="170" fill="url(#crudo)"/></svg></li>`;

function muro(lista, lang) {
  const grande = lista === proyectos ? (proyectos.find((p) => p.destacado) ?? proyectos[0]) : null;
  const orden = grande ? [grande, ...lista.filter((p) => p !== grande)] : lista;
  const columnas = grande ? 4 : (COLUMNAS[lista.length] ?? 4);
  // The large one takes four cells; if there are too few to go beside it, two rows are still two rows.
  const celdas = grande ? Math.max(8, lista.length + 3) : lista.length;
  const faltan = (grande ? Math.max(0, 8 - (lista.length + 3)) : 0) + ((columnas - (celdas % columnas)) % columnas);
  const sola = (grande ? lista.length - 1 : lista.length) % 2 === 1;
  return `<ul class="muro muro--${columnas}${grande ? ' muro--casa' : ''}" role="list">
${orden.map((p, i) => {
    const suyo = suIdioma(p, lang) === lang ? '' : ' lang="es"';
    return `<li class="pieza${p === grande ? ' pieza--grande' : ''}${sola && i === orden.length - 1 ? ' pieza--sola' : ''}" data-pieza="${p.slug}">
<span class="dibujo">${pieza(p.slug)}</span>
<div class="placa"><h3><a href="${urlProyecto(p, lang)}"${suyo && ' hreflang="es"'}>${esc(p.nombre)}</a></h3><p${suyo}>${esc(texto(p, lang).frase)}</p>${p === grande ? `<p class="mas"${suyo}>${esc(texto(p, lang).descripcion)}</p>` : ''}${estado(p, lang)}</div>
</li>`;
  }).join('\n')}
${faltan ? crudas(faltan) : ''}</ul>`;
}

// ---------------------------------------------------------------- Structured data

// ---------------------------------------------------------------- Reaching him

const cifras = (telefono) => telefono.replace(/\D/g, '');
export const urlWhatsapp = (lang) => `https://wa.me/${cifras(persona.telefono)}?text=${encodeURIComponent(textos[lang].saludo)}`;
// While there is nothing to download it stays in its place, switched off: a link that leads nowhere, and says so.
const botonCv = (lang, clase = 'boton boton--linea') => (curriculo.publicar
  ? `<a class="${clase}" href="${textos[lang].cv.fichero}" download>${svg('bajar')}${textos[lang].cv.boton}</a>`
  : `<a class="boton boton--espera" role="link" aria-disabled="true">${textos[lang].cv.pronto}</a>`);
const enSuIdioma = (e) => (e.lang ? ` lang="${e.lang}"` : '');
const paraEscribir = (lang) => {
  const t = textos[lang];
  return [
    persona.telefono && [urlWhatsapp(lang), t.porWhatsapp], persona.correo && [`mailto:${persona.correo}`, t.porCorreo], [persona.linkedin, t.porLinkedin],
  ].filter(Boolean).map(([url, n], i) => `<a class="boton${i ? ' boton--linea' : ''}" href="${esc(url)}">${n}</a>`).join('');
};

const ID_PERSONA = `${DOMINIO}/#izan`;

function datosPersona(lang, activo) {
  const t = textos[lang];
  const { puesto, experiencia } = curriculo[lang];
  const hoy = experiencia.find((e) => e.sigue);
  return {
    '@type': 'Person', '@id': ID_PERSONA, name: persona.nombre, alternateName: persona.nombreCompleto,
    url: `${DOMINIO}/`, image: `${DOMINIO}${activo.foto}`, jobTitle: puesto,
    description: t.entrada, homeLocation: { '@type': 'Place', name: 'Castellón, España' },
    knowsLanguage: ['es', 'ca-valencia', 'en'], knowsAbout: t.con[0][1],
    ...(hoy && { worksFor: { '@type': 'Organization', name: hoy.donde }, hasOccupation: { '@type': 'Occupation', name: hoy.titulo } }),
    alumniOf: ['IES El Caminàs', 'IES Vall d’Alba'].map((name) => ({ '@type': 'EducationalOrganization', name })),
    sameAs: [persona.github, persona.linkedin], ...(persona.correo && { email: `mailto:${persona.correo}` }), ...(persona.telefono && { telephone: persona.telefono }),
  };
}

function datosCasa(lang, activo) {
  const t = textos[lang];
  const url = DOMINIO + t.inicio;
  return [
    { '@type': 'ProfilePage', '@id': `${url}#pagina`, url, name: t.titulo, description: t.descripcion, inLanguage: lang, mainEntity: { '@id': ID_PERSONA }, isPartOf: { '@id': `${DOMINIO}/#web` } },
    { '@type': 'WebSite', '@id': `${DOMINIO}/#web`, url: `${DOMINIO}/`, name: persona.nombre, inLanguage: ['es', 'en'], publisher: { '@id': ID_PERSONA } },
    datosPersona(lang, activo),
    {
      '@type': 'ItemList', name: t.proyectosTitulo, numberOfItems: proyectos.length,
      itemListElement: proyectos.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.nombre, url: DOMINIO + urlProyecto(p, lang) })),
    },
  ];
}

function datosProyecto(p, lang, activo) {
  const t = textos[lang];
  const url = DOMINIO + urlProyecto(p, lang);
  const sitio = activos(p).find((e) => !e.codigo);
  const codigo = activos(p).filter((e) => e.codigo);
  const persona_ = { '@type': 'Person', '@id': ID_PERSONA, name: persona.nombre, url: `${DOMINIO}/` };
  return [
    {
      '@type': p.web ? 'WebApplication' : 'SoftwareApplication', '@id': `${url}#app`, name: p.nombre, url: sitio?.url ?? url, mainEntityOfPage: url,
      description: p[lang].descripcion, abstract: p[lang].que[0] ?? p[lang].problema, ...(p.categoria && { applicationCategory: p.categoria }), operatingSystem: p.web ? 'Web, Android, iOS, Windows, macOS' : 'Android',
      inLanguage: 'es', author: persona_, creator: persona_, ...(p.anio && { dateCreated: p.anio }), ...(p[lang].funciones.length && { featureList: p[lang].funciones }), image: `${DOMINIO}/og/${activo.tarjeta(`${lang}-${p.slug}`, lang)}.png`,
      ...(p.capturas && { screenshot: p.capturas.map((c) => `${DOMINIO}${activo.captura(c.fichero, 'grande')}`) }),
      ...(p.parte && { isPartOf: { '@type': 'WebApplication', name: porSlug(p.parte).nombre, url: DOMINIO + urlProyecto(porSlug(p.parte), lang) } }),
      ...(p.gratis && { isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' } }),
    },
    ...codigo.map((e) => ({ '@type': 'SoftwareSourceCode', name: `${p.nombre}: ${e[lang]}`, codeRepository: e.url, author: { '@id': ID_PERSONA }, targetProduct: { '@id': `${url}#app` } })),
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: persona.nombre, item: DOMINIO + t.inicio },
        { '@type': 'ListItem', position: 2, name: p.nombre, item: url },
      ],
    },
  ];
}

// ---------------------------------------------------------------- Shell

function documento({ lang, titulo, descripcion, ruta, rutas, og, datos, cuerpo, clase, activo, barra, indexar = true }) {
  const t = textos[lang];
  const otro = lang === 'es' ? 'en' : 'es';
  const enCasa = clase === 'casa';
  const ancla = (id) => `${enCasa ? '' : t.inicio}#${id}`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<meta http-equiv="Content-Security-Policy" content="${activo.csp}">
<script>${guionCabeza}</script>
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descripcion)}">
${indexar ? `<link rel="canonical" href="${DOMINIO}${ruta}">
<link rel="alternate" hreflang="es" href="${DOMINIO}${rutas.es}">
${rutas.en ? `<link rel="alternate" hreflang="en" href="${DOMINIO}${rutas.en}">\n` : ''}<link rel="alternate" hreflang="x-default" href="${DOMINIO}${rutas.es}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<meta name="author" content="${persona.nombreCompleto}">
<meta property="og:type" content="${enCasa ? 'profile' : 'website'}">
<meta property="og:site_name" content="${persona.nombre}">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descripcion)}">
<meta property="og:url" content="${DOMINIO}${ruta}">
<meta property="og:locale" content="${t.locale}">
<meta property="og:locale:alternate" content="${textos[otro].locale}">
<meta property="og:image" content="${DOMINIO}/og/${activo.tarjeta(og, lang)}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(titulo)}">
<meta name="twitter:card" content="summary_large_image">` : '<meta name="robots" content="noindex">'}
<meta name="theme-color" content="#f4f7fa" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#15111c" media="(prefers-color-scheme: dark)">
<link rel="preload" href="${activo.fuente}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${activo.estilos}">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/iconos/marca.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/iconos/apple.png">
<link rel="manifest" href="${lang === 'es' ? '/manifest.webmanifest' : '/en/manifest.webmanifest'}">
<script type="module" src="${activo.guion}"></script>
<script type="speculationrules">${activo.adelantar}</script>
${datos ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': datos }).replaceAll('<', '\\u003c')}</script>` : ''}
</head>
<body class="${clase}">
<a class="saltar" href="#contenido">${t.saltar}</a>
<header class="cabeza">
<a class="yo" href="${t.inicio}"${enCasa ? ' aria-current="page"' : ''}><svg viewBox="0 0 100 100" aria-hidden="true">${marca}</svg>${persona.nombre}</a>
<nav class="menu" aria-label="${t.navNombre}"><ul role="list">${Object.entries(t.nav).map(([id, n]) => `<li><a href="${ancla(id)}">${n}</a></li>`).join('')}</ul></nav>
<div class="mandos">
<button class="mando mando--ona" type="button" data-ona><span class="dibujo">${pieza('ona')}</span><span class="nombre">${t.ona.boton}</span></button>
<a class="mando" href="${rutas[otro] ?? textos[otro].inicio}" lang="${otro}" hreflang="${otro}" aria-label="${t.otroIdioma.corto}, ${t.otroIdioma.largo}">${t.otroIdioma.corto}</a>
<button class="mando" type="button" data-tema aria-label="${t.tema}">${svg('sol', 'icono sol')}${svg('luna', 'icono luna')}</button>
</div>
</header>
<main id="contenido" tabindex="-1">
${cuerpo}
</main>
<footer class="pie">
<p>${t.pie} ${t.pieDibujo}</p>
<ul role="list"><li><a href="${persona.linkedin}">LinkedIn</a></li><li><a href="${persona.github}">GitHub</a></li><li><a href="${persona.github}/portfolio">${t.codigoWeb}</a></li></ul>
</footer>
${barra ?? ''}
</body>
</html>
`;
}

// ---------------------------------------------------------------- Pages

export function casa(lang, activo) {
  const t = textos[lang];
  const suyo = curriculo[lang];
  const cuerpo = `<section class="portada" id="proyectos">
<div class="intro">
<h1>${porFrases(t.h1)}</h1>
<p>${esc(t.entrada)}</p>
<p class="acciones"><a class="boton" href="#contacto">${t.hablar}</a>${botonCv(lang)}</p>
</div>
<div class="proyectos">
<h2 class="oculto">${t.proyectosTitulo}</h2>
${muro(proyectos, lang)}
</div>
</section>
<section class="pregunta" aria-labelledby="t-pregunta">
<span class="dibujo">${pieza('ona')}</span>
<div>
<h2 id="t-pregunta">${t.ona.titulo}</h2>
<p>${esc(t.ona.texto)}</p>
<ul role="list">${t.ona.ejemplos.map((x) => `<li><button type="button" data-ona="${esc(x)}">${esc(x)}</button></li>`).join('')}</ul>
</div>
</section>
<section class="experiencia" id="experiencia" aria-labelledby="t-experiencia">
<div class="resumen">
<h2 id="t-experiencia">${t.experienciaTitulo}</h2>
<p class="acciones">${botonCv(lang, 'boton')}</p>
</div>
<ol class="empleos" role="list">
${suyo.experiencia.map((e) => `<li><span class="cuando">${esc(e.cuando)}</span><div${enSuIdioma(e)}><h3>${esc(e.titulo).replace(/full-stack/i, '<span class="junto">$&</span>')}</h3><p class="donde">${esc(e.donde)}${e.sigue ? `<span class="estado estado--marcha">${t.ahora}</span>` : ''}</p><p>${esc(e.texto)}</p></div></li>`).join('\n')}
</ol>
<div class="estudios" id="estudios">
<h3>${t.estudiosTitulo}</h3>
<ol role="list">
${suyo.estudios.map((e) => `<li><span class="cuando">${esc(e.cuando)}</span><div${enSuIdioma(e)}><strong>${esc(e.titulo)}</strong><p>${esc(`${e.donde}. ${e.texto}`)}</p></div></li>`).join('\n')}
</ol>
</div>
</section>
<section class="trabajo" id="trabajo" aria-labelledby="t-trabajo">
<h2 id="t-trabajo">${t.trabajoTitulo}</h2>
<p class="entrada">${esc(t.trabajoEntrada)}</p>
<ul class="reglas" role="list">
${t.trabajo.map(([a, b], i) => `<li><svg viewBox="0 0 100 100" aria-hidden="true">${reglas[i]}</svg><div><h3>${esc(a)}</h3><p>${esc(b)}</p></div></li>`).join('\n')}
</ul>
</section>
<section class="sobre" id="sobre" aria-labelledby="t-sobre">
<div class="quien">
<h2 id="t-sobre">${t.sobreTitulo}</h2>
<img src="${activo.foto}" width="200" height="200" alt="${esc(t.fotoAlt)}" loading="lazy" decoding="async">
${t.sobre.map((x) => `<p>${esc(x)}</p>`).join('\n')}
<p>${esc(suyo.idiomas)}</p>
</div>
<div class="con" id="con">
<h3>${t.conTitulo}</h3>
${t.con.map(([a, l]) => `<h4>${a}</h4>\n<ul class="fichas" role="list">${l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`).join('\n')}
</div>
</section>
<section class="contacto" id="contacto" aria-labelledby="t-contacto">
<div>
<h2 id="t-contacto">${t.contactoTitulo}</h2>
<p>${esc(t.contacto)}</p>
<p class="acciones">${paraEscribir(lang)}${curriculo.publicar ? botonCv(lang) : ''}</p>
${persona.telefono ? `<p class="llamar"><a href="tel:+${cifras(persona.telefono)}">${persona.telefono}</a></p>` : ''}
</div>
</section>`;
  const barra = `<nav class="barra" aria-label="${t.navNombre}"><ul role="list">${Object.entries(t.navCorta).map(([id, n]) => `<li><a href="#${id}">${svg(id)}<span>${n}</span></a></li>`).join('')}</ul></nav>`;
  return documento({
    lang, titulo: t.titulo, descripcion: t.descripcion, ruta: t.inicio, rutas: { es: '/', en: '/en/' }, og: `${lang}-inicio-web`,
    datos: datosCasa(lang, activo), cuerpo, clase: 'casa', activo, barra,
  });
}

// The frieze: the project's own tile laid again and again, each one a quarter turn from the last, the
// way real tiles are laid so that a small drawing makes a large one.
const LARGO = 22;
const cenefa = (slug) => `<div class="cenefa" data-pieza="${slug}" aria-hidden="true"><span class="dibujo">${pieza(slug)}</span><svg class="resto" viewBox="0 0 ${LARGO * 104} 100"><defs><g id="m"><rect width="100" height="100" fill="${fondo(slug)}"/>${dibujo(slug)}</g></defs>${Array.from({ length: LARGO }, (_, i) => `<use href="#m" transform="translate(${i * 104} 0) rotate(${((i + 1) % 4) * 90} 50 50)"/>`).join('')}</svg></div>`;

// The longest title that search results show whole.
function titular(nombre, frase) {
  const largo = `${nombre}: ${frase.charAt(0).toLowerCase()}${frase.slice(1)}`;
  return [`${largo} · ${persona.nombre}`, largo, `${nombre} · ${persona.nombre}`].find((t) => t.length <= 70) ?? nombre.slice(0, 70);
}

export function proyecto(p, lang, activo) {
  const t = textos[lang];
  const f = t.ficha;
  const x = p[lang];
  const i = proyectos.indexOf(p);
  const antes = proyectos.at(i - 1);
  const luego = proyectos[(i + 1) % proyectos.length];
  const piezas = proyectos.filter((q) => q.parte === p.slug);
  const enlaces = activos(p);
  const fuera = (e, n) => `<a class="boton${n ? ' boton--linea' : ''}" href="${esc(e.url)}">${esc(e[lang])}${svg('fuera')}</a>`;
  const cuerpo = `<article>
${cenefa(p.slug)}
<div class="hoja">
<header class="titulo">
<p class="miga"><a href="${t.inicio}#proyectos">${svg('atras')}${f.proyectos}</a></p>
<h1>${esc(p.nombre)}</h1>
<p class="frase">${esc(x.frase)}</p>
<p class="datos">${estado(p, lang)}${p.anio ? `<span>${p.anio}</span>` : ''}${p.parte ? `<span>${f.forma} <a href="${urlProyecto(porSlug(p.parte), lang)}">${esc(porSlug(p.parte).nombre)}</a></span>` : ''}</p>
${enlaces.length || p.slug === 'ona' ? `<p class="acciones">${enlaces.map(fuera).join('')}${p.slug === 'ona' ? `<button class="boton${enlaces.length ? ' boton--linea' : ''}" type="button" data-ona>${t.ona.boton}</button>` : ''}</p>` : ''}
</header>
<div class="texto">
${x.que.length ? `<section><h2>${f.que}</h2>${x.que.map((y) => `<p>${esc(y)}</p>`).join('')}</section>` : ''}
${p.capturas ? `<figure class="capturas"><div>${p.capturas.map((c) => {
    const m = activo.medida(c.fichero);
    const ancha = m.chica > m.alto;
    return `<img${ancha ? ' class="ancha"' : ''} src="${activo.captura(c.fichero, 'grande')}" srcset="${activo.captura(c.fichero, 'chica')} ${m.chica}w, ${activo.captura(c.fichero, 'grande')} ${m.grande}w" sizes="${ancha ? '(min-width: 62rem) 40rem, 92vw' : '(min-width: 62rem) 17rem, 44vw'}" width="${m.chica}" height="${m.alto}" alt="${esc(c[lang])}" decoding="async">`;
  }).join('')}</div>${x.pie ? `<figcaption>${esc(x.pie)}</figcaption>` : ''}</figure>` : ''}
<section><h2>${f.problema}</h2><p>${esc(x.problema)}</p></section>
${x.funciones.length ? `<section><h2>${f.funciones}</h2><ul class="lista">${x.funciones.map((y) => `<li>${esc(y)}</li>`).join('')}</ul></section>` : ''}
<section><h2>${f.yo}</h2><p>${esc(x.yo)}</p></section>
<section><h2>${f.con}</h2><ul class="fichas" role="list">${conQue(p, lang).map((y) => `<li>${esc(y)}</li>`).join('')}</ul></section>
${x.situacion ? `<section><h2>${f.estado}</h2><p>${esc(x.situacion)}</p></section>` : ''}
</div>
</div>
</article>
${piezas.length ? `<section class="piezas" aria-labelledby="t-piezas"><h2 id="t-piezas">${f.piezas} ${esc(p.nombre)}</h2>${muro(piezas, lang)}</section>` : ''}
<nav class="vecinos" aria-label="${f.nav}">
<a href="${urlProyecto(antes, lang)}" rel="prev"><span class="dibujo">${pieza(antes.slug)}</span><span><small>${f.anterior}</small><strong>${esc(antes.nombre)}</strong></span></a>
<a href="${urlProyecto(luego, lang)}" rel="next"><span><small>${f.siguiente}</small><strong>${esc(luego.nombre)}</strong></span><span class="dibujo">${pieza(luego.slug)}</span></a>
</nav>`;
  const barra = `<nav class="barra barra--ficha" aria-label="${f.nav}"><ul role="list"><li><a href="${urlProyecto(antes, lang)}">${svg('atras')}<span>${esc(antes.nombre)}</span></a></li><li><a href="${t.inicio}#proyectos">${svg('proyectos')}<span>${t.navCorta.proyectos}</span></a></li><li><a href="${urlProyecto(luego, lang)}">${svg('delante')}<span>${esc(luego.nombre)}</span></a></li></ul></nav>`;
  return documento({
    lang, titulo: titular(p.nombre, x.frase), descripcion: x.descripcion, ruta: urlProyecto(p, lang),
    rutas: { es: urlProyecto(p, 'es'), en: p.en && urlProyecto(p, 'en') }, og: `${lang}-${p.slug}`,
    datos: datosProyecto(p, lang, activo), cuerpo, clase: 'proyecto', activo, barra,
  });
}

// «Not found» and «offline»: the wall with one tile missing.
export function suelta(cual, lang, activo) {
  const t = textos[lang];
  const x = t[cual];
  const hueco = Array.from({ length: 9 }, (_, i) => (i === 4 ? null : proyectos[(i + 3) % proyectos.length].slug));
  const cuerpo = `<section class="suelta">
<div class="hueco" aria-hidden="true">${hueco.map((h) => (h ? `<span class="dibujo">${pieza(h)}</span>` : '<span class="falta"></span>')).join('')}</div>
<div><h1>${x.titulo}</h1><p>${x.texto}</p><p class="acciones"><a class="boton" href="${t.inicio}">${x.boton}</a></p>${cual === 'noEncontrada' && lang === 'es' ? `<p lang="en">${textos.en.noEncontrada.titulo}. <a href="/en/">${textos.en.noEncontrada.boton}</a></p>` : ''}</div>
</section>`;
  return documento({
    lang, titulo: `${x.titulo} · ${persona.nombre}`, descripcion: x.texto, ruta: t.inicio, rutas: { es: '/', en: '/en/' },
    cuerpo, clase: 'aparte', activo, indexar: false,
  });
}

// ---------------------------------------------------------------- What the portfolio's Ona can show

// Extra words people use for each part. The projects bring their own, from their texts.
const CLAVES = {
  proyectos: 'proyectos apps aplicaciones porfolio portfolio portafolio programas webs lista creado ejemplos projects applications list made built examples',
  experiencia: 'experiencia profesional trabajado trabajos empleo empleos empresa empresas puesto laboral trayectoria actualmente experience worked jobs job company companies career currently employer',
  estudios: 'estudios estudiado estudiar formacion titulo titulacion carrera universidad grado instituto curso cursos fp daw smr nota notas master certificados studies studied education degree university course courses school grades',
  cv: 'cv curriculum vitae resume pdf descargar bajar download',
  contacto: 'contacto contactar hablar escribir escribirle llamar llamarle telefono movil numero whatsapp wasap guasap correo email mail mensaje linkedin contratar contratarlo presupuesto precio cobra cuesta disponible disponibilidad entrevista equipo freelance colaborar contact reach write call phone number message hire hiring price available interview team',
  trabajo: 'trabaja ia inteligencia artificial claude chatgpt copilot metodo reglas proceso calidad works ai artificial intelligence method rules process quality',
  con: 'tecnologias tecnologia lenguaje lenguajes programacion programar herramientas stack technologies technology languages programming tools skills',
  ona: 'eres tu asistente bot robot chat assistant',
  sobre: 'persona biografia edad vive ciudad deporte pertiga aficiones idiomas ingles valenciano foto age lives city sport vault hobbies spoken english photo',
};

export function paraOna(lang, activo) {
  const t = textos[lang];
  const { experiencia, estudios, idiomas } = curriculo[lang];
  const o = t.ona;
  const a = (id) => `${t.inicio}#${id}`;
  const cosa = (url, dibujo_, titulo, texto_, mas = '', atributos = '') => `<a class="cosa" href="${url}"${atributos}>${dibujo_}<span><strong>${esc(titulo)}</strong><span>${esc(texto_)}</span>${mas}</span></a>`;
  const lista = (filas, id, boton) => `<div class="cosa cosa--lista"><ul role="list">${filas.map(([x, y]) => `<li><strong>${esc(x)}</strong><span>${esc(y)}</span></li>`).join('')}</ul><a class="boton boton--linea" href="${a(id)}">${boton}</a></div>`;
  const partes = [
    { id: 'proyectos', nombre: t.proyectosTitulo, texto: '', html: `<div class="cosa cosa--lista"><div class="murito" aria-hidden="true">${proyectos.slice(0, 12).map((p) => `<span class="dibujo">${pieza(p.slug)}</span>`).join('')}</div><a class="boton boton--linea" href="${a('proyectos')}">${o.verProyectos.replace('#', proyectos.length)}</a></div>` },
    { id: 'experiencia', nombre: t.experienciaTitulo, texto: experiencia.map((e) => `${e.titulo} ${e.donde} ${e.texto}`).join(' '), html: lista(experiencia.filter((e) => !e.otro).slice(0, 3).map((e) => [e.titulo, `${e.donde}. ${e.cuando}`]), 'experiencia', o.verExperiencia) },
    { id: 'estudios', nombre: t.estudiosTitulo, texto: estudios.map((e) => `${e.titulo} ${e.donde} ${e.texto}`).join(' '), html: lista(estudios.slice(0, 3).map((e) => [e.titulo, e.cuando]), 'estudios', o.verEstudios) },
    { id: 'cv', nombre: t.cv.titulo, texto: '', html: curriculo.publicar ? cosa(t.cv.fichero, svg('bajar'), ...o.cv, '', ' download') : cosa(a('experiencia'), svg('experiencia'), ...o.cvPronto) },
    { id: 'contacto', nombre: t.contactoTitulo, texto: '', html: `<div class="cosa cosa--lista"><strong>${o.contacto}</strong><p class="acciones">${paraEscribir(lang)}</p></div>` },
    { id: 'trabajo', nombre: '', texto: t.trabajo.flat().join(' '), html: cosa(a('trabajo'), `<span class="dibujo"><svg viewBox="0 0 100 100" aria-hidden="true">${reglas[0]}</svg></span>`, ...o.trabajo) },
    { id: 'con', nombre: '', mas: t.con.flatMap(([, l]) => l).join(' '), texto: '', html: `<div class="cosa cosa--lista"><ul class="fichas" role="list">${t.con[0][1].slice(0, 8).map((x) => `<li>${esc(x)}</li>`).join('')}</ul><a class="boton boton--linea" href="${a('con')}">${o.con}</a></div>` },
    { id: 'sobre', nombre: '', texto: `${t.sobre.join(' ')} ${idiomas}`, html: cosa(a('sobre'), `<img src="${activo.foto}" width="64" height="64" alt="">`, ...o.sobre) },
  ].map(({ mas = '', ...p }) => ({ ...p, claves: `${CLAVES[p.id]} ${mas}` }));
  return [...partes, ...proyectos.map((p) => {
    const x = texto(p, lang);
    return { id: p.slug, nombre: p.nombre, claves: CLAVES[p.slug] ?? '', frase: `${x.frase} ${x.descripcion}`, texto: [...x.que, x.problema, ...x.funciones].join(' '), html: cosa(urlProyecto(p, lang), `<span class="dibujo">${pieza(p.slug)}</span>`, p.nombre, x.frase, estado(p, lang)) };
  })];
}

// ---------------------------------------------------------------- The CV: one printed page

export function cv(lang, fuente) {
  const t = textos[lang];
  const c = t.cv;
  const suyo = curriculo[lang];
  const datos = [[`${DOMINIO}${t.inicio}`, `izangual.de${lang === 'en' ? '/en' : ''}`], persona.telefono && [`tel:+${cifras(persona.telefono)}`, persona.telefono], persona.correo && [`mailto:${persona.correo}`, persona.correo], [persona.linkedin, 'linkedin.com/in/izan-gual-martinez'], [persona.github, 'github.com/IzanGual']].filter(Boolean);
  const fila = (cuando, titulo, donde, texto_ = '') => `<li><span class="cuando">${esc(cuando)}</span><div><h3>${esc(titulo)} <span>${esc(donde)}</span></h3>${texto_ && `<p>${esc(texto_)}</p>`}</div></li>`;
  const suelto = (que, html) => `<li><span class="cuando">${que}</span><p>${html}</p></li>`;
  // «Unho junta las apps…»: the name that opens the sentence is the title.
  const conNombre = (n, d) => (d.startsWith(`${n} `) ? `<b>${esc(n)}</b>${esc(d.slice(n.length))}` : `<b>${esc(n)}.</b> ${esc(d)}`);
  // What is already in use, not what is still being tested.
  const mios = proyectos.filter((p) => p.estado === 'marcha').slice(0, 5);
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${persona.nombreCompleto} · ${c.titulo}</title><meta name="author" content="${persona.nombreCompleto}"><style>
@font-face{font-family:A;src:url(${fuente});font-weight:200 800}
@page{size:A4;margin:0}
*{margin:0;box-sizing:border-box}
body{width:210mm;font:400 9.4pt/1.4 A;color:${colores.tinta};background:#fff}
a{color:inherit;text-decoration:none}
.friso{display:flex;height:11mm;overflow:hidden}.friso svg{display:block;flex:none;width:11mm;height:11mm}
main{padding:7.5mm 16mm 0}
header{display:grid;grid-template-columns:1fr auto;gap:0 10mm;align-items:end}
h1{font-size:25pt;line-height:1;font-weight:800;letter-spacing:-.025em}
.puesto{margin-top:1.8mm;font-size:12.5pt;color:${colores.cobalto};font-weight:600}
header ul{font-size:9.2pt;text-align:right;line-height:1.5}
.perfil{margin-top:4mm;font-size:10pt;text-wrap:pretty}
h2{margin:4.6mm 0 1.9mm;padding-top:2.3mm;border-top:.9mm solid ${colores.cobalto};font-size:12pt;line-height:1.1;font-weight:800;letter-spacing:-.01em}
ul{list-style:none;padding:0}
section>ul{display:grid;gap:1.7mm}
section>ul>li{display:grid;grid-template-columns:41mm 1fr;gap:4mm}
.cuando{color:#5a5366;font-size:9pt;line-height:1.46}
h3,.cuando{text-wrap:pretty}
h3{font-size:9.7pt;font-weight:700;line-height:1.36}h3 span{font-weight:400;color:#5a5366}h3 span::before{content:"· "}
p{hyphens:manual}
.final{margin-top:4.6mm;padding-top:2.6mm;border-top:.9mm solid ${colores.cobalto}}.final .cuando{color:inherit}
</style></head><body>
<div class="friso" aria-hidden="true">${Array.from({ length: 24 }, (_, i) => pieza(proyectos[i % proyectos.length].slug, i >= proyectos.length ? ` style="rotate:${(i % 4) * 90}deg"` : '')).join('')}</div>
<main>
<header><div><h1>${persona.nombreCompleto}</h1><p class="puesto">${esc(suyo.puesto)}</p></div><ul><li>${esc(suyo.lugar)}</li>${datos.map(([u, n]) => `<li><a href="${u}">${n}</a></li>`).join('')}</ul></header>
<p class="perfil">${esc(suyo.perfil)}</p>
<section><h2>${t.experienciaTitulo}</h2><ul>${suyo.experiencia.map((e) => fila(e.cuando, e.titulo, e.donde, e.texto)).join('')}</ul></section>
<section><h2>${c.proyectos}</h2><ul>${mios.map((p) => suelto(`${p.anio}, ${t.estados[p.estado].toLowerCase()}`, conNombre(p.nombre, texto(p, lang).descripcion))).join('')}${suelto('', esc(c.todos))}</ul></section>
<section><h2>${t.estudiosTitulo}</h2><ul>${suyo.estudios.map((e) => fila(e.cuando, e.titulo, e.donde, e.texto)).join('')}</ul></section>
<section class="final"><ul>${[['con', 'tecnologias'], ['idiomas', 'idiomas'], ['otros', 'otros']].filter(([, k]) => suyo[k]).map(([n, k]) => suelto(`<b>${c[n]}</b>`, esc(suyo[k]))).join('')}</ul></section>
</main></body></html>`;
}

// ---------------------------------------------------------------- For assistants

export function llms(completo) {
  const t = textos.es;
  const { experiencia, estudios, idiomas } = curriculo.es;
  const bloque = (p) => {
    const x = p.es;
    if (!completo) return `- [${p.nombre}](${DOMINIO}${urlProyecto(p, 'es')}): ${x.descripcion} Estado: ${t.estados[p.estado].toLowerCase()}.`;
    return [
      `## ${p.nombre}`, `${x.frase}. ${t.estados[p.estado]}${p.anio && `, ${p.anio}`}.${p.parte ? ` Forma parte de ${porSlug(p.parte).nombre}.` : ''}`, ...x.que,
      `### ${t.ficha.problema}`, x.problema, ...(x.funciones.length ? [`### ${t.ficha.funciones}`, x.funciones.map((f) => `- ${f}`).join('\n')] : []),
      `### ${t.ficha.yo}`, x.yo, `### ${t.ficha.con}`, `${p.es.con.join(', ')}.`, ...(x.situacion ? [`### ${t.ficha.estado}`, x.situacion] : []),
      `### Enlaces`, [`- Ficha: ${DOMINIO}${urlProyecto(p, 'es')}`, ...(p.en ? [`- In English: ${DOMINIO}${urlProyecto(p, 'en')}`] : []), ...activos(p).map((e) => `- ${e.es}: ${e.url}`)].join('\n'),
    ].join('\n\n');
  };
  return `${[
    `# ${persona.nombre}`,
    `> ${t.descripcion}`,
    `${t.entrada}\n\nNombre completo: ${persona.nombreCompleto}. LinkedIn: ${persona.linkedin}. GitHub: ${persona.github}.${persona.telefono ? ` WhatsApp: ${persona.telefono}.` : ''} CV: ${curriculo.publicar ? `${DOMINIO}${t.cv.fichero}` : 'todavía no se puede descargar.'}`,
    ...(completo ? [
      `## ${t.experienciaTitulo}`, experiencia.map((e) => `- ${e.cuando}: ${e.titulo}, ${e.donde}. ${e.texto}`).join('\n'),
      `## ${t.estudiosTitulo}`, estudios.map((e) => `- ${e.cuando}: ${e.titulo}, ${e.donde}. ${e.texto}`).join('\n'),
      `## ${t.trabajoTitulo}`, t.trabajoEntrada, t.trabajo.map(([a, b]) => `- ${a}. ${b}`).join('\n'),
      `## ${t.sobreTitulo}`, ...t.sobre, idiomas,
      `## ${t.conTitulo}`, t.con.map(([a, l]) => `- ${a}: ${l.join(', ')}.`).join('\n'),
      `# ${t.proyectosTitulo}`, ...proyectos.map(bloque),
    ] : [
      `## ${t.experienciaTitulo}`, experiencia.map((e) => `- ${e.cuando}: ${e.titulo}, ${e.donde}.`).join('\n'),
      `## ${t.proyectosTitulo}`, proyectos.map(bloque).join('\n'),
      '## Más', `- [Todo el contenido en un solo texto](${DOMINIO}/llms-full.txt)\n- [English version](${DOMINIO}/en/): ${textos.en.descripcion}`,
    ]),
  ].join('\n\n')}\n`;
}
