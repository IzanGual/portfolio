// Finds which part of the site a question is about, with no model and nothing leaving the device.
// Words are compared by their root, forgiving one wrong letter; the rarer a word is here, the more it says.
const VACIAS = new Set(`a al ante aqui asi aun con como cual cuales cuando cuanto cuanta cuantos de del desde donde el ella en era es esa ese eso esta estan estas este esto estoy fue ha hace hacer hacia han hecho hecha has hasta hay he hizo izan gual la las le les lo los mas me mi mis mucho muy ni no nos o os para pero por porque puedo puede pues que quien quiero querria se sea ser si sin sobre son soy su sus tal te tiene tienes tener todo todos tu tus un una uno unos unas va ver vez y ya yo algo saber decir dime cuentame cuenta gustaria favor gracias
about an and any are at be been can could did do does for from get give go had has have he her him his how i in is it its let like me my of on or please she should some so tell than thanks that the their them there these they this to us was we were what when where which who whom why will with would you your know want`.split(/\s+/));

const sinTildes = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const FINALES = /(?:aciones|acion|amientos|amiento|imientos|imiento|ando|iendo|ados|adas|idos|idas|ado|ada|ido|ida|ings?|eds?|ers?|es|ar|er|ir|an|en|as|os|a|e|o|s|y)$/;
const raiz = (p) => { const r = p.replace(FINALES, ''); return r.length >= 3 ? r : p; };
export const palabras = (texto) => sinTildes(texto).split(/[^a-z0-9+#]+/).filter((p) => p.length > 1 && !VACIAS.has(p)).map(raiz);

// One letter missing, added, changed or swapped with the next.
function casi(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [ra, rb] = [a.slice(i), b.slice(i)];
  return ra.slice(1) === rb.slice(1) || ra.slice(1) === rb || ra === rb.slice(1) || (ra[0] === rb[1] && ra[1] === rb[0] && ra.slice(2) === rb.slice(2));
}
const parecido = (a, b) => {
  if (a === b) return 1;
  const corta = Math.min(a.length, b.length);
  if (corta >= 4 && (a.startsWith(b) || b.startsWith(a))) return 0.8;
  return corta >= 5 && casi(a, b) ? 0.7 : 0;
};

// `partes`: { id, nombre, claves, frase, texto }. The name and the keywords weigh more than the running text.
export function crear(partes) {
  const fichas = partes.map(({ id, nombre, claves, frase, texto }) => {
    const pesos = new Map();
    for (const [t, peso] of [[texto, 1], [frase, 2], [claves, 3], [nombre, 4]]) for (const p of palabras(t ?? '')) pesos.set(p, Math.max(peso, pesos.get(p) ?? 0));
    return { id, pesos };
  });
  const en = new Map();
  for (const { pesos } of fichas) for (const p of pesos.keys()) en.set(p, (en.get(p) ?? 0) + 1);
  const rareza = (p) => Math.log(1 + fichas.length / en.get(p));

  return (pregunta) => {
    const pedidas = [...new Set(palabras(pregunta))];
    const notas = fichas.map(({ id, pesos }) => {
      let nota = 0;
      for (const q of pedidas) {
        let mejor = 0;
        for (const [p, peso] of pesos) { const s = parecido(q, p); if (s) mejor = Math.max(mejor, s * peso * rareza(p)); }
        nota += mejor;
      }
      return { id, nota };
    }).filter((x) => x.nota >= 3).sort((a, b) => b.nota - a.nota);
    return notas.filter((x, i) => i < 3 && x.nota >= notas[0].nota * 0.62).map((x) => x.id);
  };
}
