// Keeps one open issue with what is missing, assigned to the owner so that it reaches his phone.
// It closes itself when there is nothing left. Only runs on GitHub Actions.
import { readFileSync } from 'node:fs';

const TITULO = 'Proyectos por completar';
const { GITHUB_TOKEN: llave, GITHUB_REPOSITORY: repo, GITHUB_REPOSITORY_OWNER: dueno } = process.env;
const lista = readFileSync(process.argv[2], 'utf8').trim();
const cuerpo = lista && `${lista}\n\nEsta lista se escribe sola y se cierra cuando no falta nada. Cómo se rellena una ficha: [instrucciones](https://github.com/${repo}#añadir-un-proyecto).`;
const api = async (ruta, method = 'GET', body) => {
  const r = await fetch(`https://api.github.com/repos/${repo}/issues${ruta}`, {
    method, body: body && JSON.stringify(body), headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${llave}` },
  });
  if (!r.ok) throw new Error(`GitHub answers ${r.status} to ${method} ${ruta}`);
  return r.json();
};

const abierta = (await api('?state=open&creator=github-actions%5Bbot%5D&per_page=100')).find((i) => i.title === TITULO);
if (!cuerpo) {
  if (abierta) await api(`/${abierta.number}`, 'PATCH', { state: 'closed', state_reason: 'completed' });
} else if (!abierta) await api('', 'POST', { title: TITULO, body: cuerpo, assignees: [dueno] });
else if (abierta.body.trim() !== cuerpo) {
  await api(`/${abierta.number}`, 'PATCH', { body: cuerpo });
  await api(`/${abierta.number}/comments`, 'POST', { body: 'La lista de arriba ha cambiado.' });
}
