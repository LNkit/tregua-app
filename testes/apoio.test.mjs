import test from 'node:test';
import assert from 'node:assert/strict';
import * as AP from '../app/js/apoio.js';

const { CANAIS, DOMINIOS } = AP, links = CANAIS.filter(c => c.url);
const semAcento = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const PROIBIDOS = ['remédio','remedio','comprimido','analgésico','analgesico','dipirona','paracetamol','ibuprofeno','naproxeno','aspirina','triptano','sumatriptano','ergotamina','relaxante','suplemento','magnésio','magnesio','riboflavina','melatonina','cura','trata','alivia','elimina','acaba com'];
// Procura o termo no começo de uma palavra: pega "tratamento" e "aliviar", mas não "segura".
const proibido = t => PROIBIDOS.find(p => new RegExp(`(^|[^a-z])${semAcento(p)}`).test(semAcento(t)));

test('o app só tem os canais, sem links de afiliados', () => { assert.deepEqual(Object.keys(AP).sort(), ['CANAIS', 'DOMINIOS']); assert.deepEqual(CANAIS.map(c => c.id).sort(), ['telegram', 'whatsapp']); });
test('canais só em https e em domínios permitidos', () => {
  for (const { url } of links) {
    assert.ok(url.startsWith('https://'), `não é https: ${url}`);
    const host = new URL(url).hostname;
    assert.ok(DOMINIOS.some(d => host === d || host.endsWith('.' + d)), `domínio fora da lista: ${host}`);
  }
});
test('nomes dos canais sem remédio nem promessa de tratamento', () => { for (const c of CANAIS) assert.equal(proibido(c.nome), undefined, `termo proibido em: ${c.nome}`); });
test('nenhum link repetido', () => { const u = links.map(x => x.url); assert.equal(new Set(u).size, u.length); });
test('a verificação de termos pega promessa disfarçada', () => { assert.ok(proibido('Alivia a dor')); assert.ok(proibido('Tratamento natural')); assert.ok(proibido('Com MAGNÉSIO')); assert.equal(proibido('Bolsa térmica segura'), undefined); });
