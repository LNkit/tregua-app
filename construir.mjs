// Monta a pasta dist/, que é o que vai para a hospedagem: a landing (site/) na raiz e o app em /app/.
import fs from 'node:fs/promises'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const base = path.dirname(fileURLToPath(import.meta.url)), dist = path.join(base, 'dist');

await fs.rm(dist, { recursive:true, force:true });
await fs.mkdir(dist, { recursive:true });
for (const [de, para] of [['site', dist], ['app', path.join(dist, 'app')]]) {
  try { await fs.cp(path.join(base, de), para, { recursive:true }); }
  catch (e) { console.error(`\nA montagem falhou ao copiar a pasta ${de}/: ${e.code === 'ENOENT' ? 'ela não existe' : e.message}.`); process.exit(1); }
}

const faltam = [];
for (const f of ['index.html', 'app/index.html']) try { await fs.access(path.join(dist, f)); } catch { faltam.push('dist/' + f); }
if (faltam.length) { console.error(`\nA montagem falhou. Faltou: ${faltam.join(', ')}.\nConfira se as pastas site/ e app/ têm um index.html.`); process.exit(1); }
console.log('Pronto: dist/ montada com o site na raiz e o app em /app/.');
