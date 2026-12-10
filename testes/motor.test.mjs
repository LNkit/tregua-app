import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../app/js/motor.js';
const AG = new Date('2026-11-30T20:00:00').getTime(), H = 3600e3;
const E = (o = {}) => ({ perfil:{}, dias:{}, crises:[], clima:{}, ...o });
const cr = (d, o = {}) => ({ id:d, inicio:new Date(d+'T10:00').getTime(), fim:new Date(d+'T18:00').getTime(), intensidade:7, meds:[], ...o });
const enx = { lado:'esq', qualidade:['pulsa'], sintomas:['nausea','luz','som'], piora:true };
const semente = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

test('fisher bate com valor conhecido', () => assert.ok(Math.abs(m.fisher(3,1,1,3) - 0.4857) < 1e-3));
test('dia atravessa meia-noite e mês', () => { const c = { inicio:new Date('2026-10-31T22:00').getTime(), fim:new Date('2026-11-01T03:00').getTime(), intensidade:5 }; assert.deepEqual([...m.diasDeDor([c]).keys()], ['2026-10-31','2026-11-01']); });
test('terminar à meia-noite não conta o dia seguinte', () => { const c = { inicio:new Date('2026-10-31T22:00').getTime(), fim:new Date('2026-11-01T00:00').getTime(), intensidade:5 }; assert.equal(m.diasDeDor([c]).size, 1); });
test('classifica enxaqueca, tensional e salvas', () => {
  assert.equal(m.classificar(cr('2026-11-01', enx)).enxaqueca, 2);
  const t = m.classificar(cr('2026-11-01', { lado:'ambos', qualidade:['aperta'], intensidade:4, piora:false, sintomas:[] }));
  assert.equal(t.tensional, 2); assert.equal(t.enxaqueca, 0);
  const i = new Date('2026-11-01T02:00').getTime();
  assert.equal(m.classificar({ inicio:i, fim:i+H, intensidade:10, lado:'dir', local:['olho'], sintomas:['lacrimeja'], qualidade:['pontada'] }).salvas, 2);
  assert.equal(m.classificar(cr('2026-11-01')), null);
});
test('limites de remédio: 10 triptano, 15 simples, 10 mistura', () => {
  const f = (n, c, i0 = 0) => Array.from({ length:n }, (_, i) => { const d = m.soma('2026-11-01', i+i0); return cr(d, { meds:[{ nome:'x', classe:c, hora:new Date(d+'T11:00').getTime() }] }); });
  const u = (cs, g) => m.usoRemedios(cs, '2026-11-01', '2026-11-30').find(x => x.grupo === g)?.nivel;
  assert.equal(u(f(9,'triptano'),'triptano'),'atencao'); assert.equal(u(f(10,'triptano'),'triptano'),'excesso');
  assert.equal(u(f(14,'simples'),'simples'),'atencao'); assert.equal(u(f(15,'aine'),'simples'),'excesso');
  assert.equal(u([...f(5,'triptano'),...f(5,'simples',5)],'mistura'),'excesso');
  assert.equal(u([...f(5,'aine'),...f(5,'simples',5)],'mistura'),undefined);
});
test('encontra gatilho plantado e ignora ruído', () => {
  const e = E(), rnd = semente(7); let prev = false;
  for (let i = 0; i < 100; i++) {
    const d = m.soma('2026-08-20', i), x = rnd() < .3;
    e.dias[d] = { fatores:[...(x ? ['pulou_refeicao'] : []), ...(rnd() < .4 ? ['chocolate'] : [])], sono:7, estresse:3, agua:6, qualSono:4 };
    if ((x || prev) ? rnd() < .8 : rnd() < .08) e.crises.push(cr(d));
    prev = x;
  }
  const g = m.gatilhos(e, AG), z = id => g.itens.find(i => i.id === id);
  assert.equal(z('pulou_refeicao').nivel,'forte'); assert.notEqual(z('chocolate').nivel,'forte'); assert.equal(z('calor').nivel,'poucos');
});
test('ruído puro raramente gera sinal forte', () => {
  const rnd = semente(11); let falsos = 0;
  for (let k = 0; k < 20; k++) {
    const e = E();
    for (let i = 0; i < 90; i++) { const d = m.soma('2026-08-20', i); e.dias[d] = { fatores:['luz','calor','alcool','tela','ansiedade'].filter(() => rnd() < .3), sono:5+Math.floor(rnd()*5), estresse:Math.floor(rnd()*11), agua:Math.floor(rnd()*9) }; if (rnd() < .35) e.crises.push(cr(d)); }
    if (m.gatilhos(e, AG).itens.some(i => i.nivel === 'forte')) falsos++;
  }
  assert.ok(falsos <= 4, String(falsos));
});
test('dor quase diária usa dor forte como alvo', () => {
  const e = E();
  for (let i = 0; i < 40; i++) { const d = m.soma('2026-10-15', i), x = i % 4 === 0; e.dias[d] = { fatores:[], sono: x ? 4 : 8 }; e.crises.push(cr(d, { intensidade: x ? 9 : 4 })); }
  const g = m.gatilhos(e, AG); assert.ok(g.modoForte); assert.equal(g.itens.find(i => i.id === 'sono_pouco').nivel,'forte');
});
test('menstrual e frequência', () => {
  const e = E();
  for (const d of ['2026-09-05','2026-10-03','2026-11-01']) { e.dias[d] = { menstruou:true, fatores:[] }; e.dias[m.soma(d,1)] = { menstruou:true, fatores:[] }; e.crises.push(cr(d, enx)); }
  assert.equal(m.suspeitas(e, AG).find(x => x.id === 'menstrual').forca,'consistente');
  assert.ok(m.suspeitas(E({ perfil:{ diasMes:25 } }), AG).some(x => x.id === 'frequente'));
});
test('aura com anticoncepcional alerta', () => assert.ok(m.suspeitas(E({ perfil:{ hormonio:true }, crises:[cr('2026-11-01', { aura:['visual'] })] }), AG).some(x => x.id === 'estrogenio')));
test('assistente: emergência e nunca dose', () => { assert.match(m.responder('é a pior dor da minha vida', E()),/192/); assert.match(m.responder('qual dose de dipirona?', E()),/Não indico/); assert.match(m.responder('quero me matar', E()),/188/); });
test('vazio não quebra', () => { const e = E(); m.suspeitas(e); m.gatilhos(e); m.dicas(e); m.resumo(e,'2026-11-01','2026-11-30'); for (const p of ['gatilho','medico','sono','ciclo','resumo','dica','xyz']) assert.ok(m.responder(p, e)); });

import { sanear } from '../app/js/dados.js';
import { derivar, TODAS, nomeRegiao } from '../app/js/cabeca.js';
test('mapa define lado e local', () => { const c = { mapa:{ olho_e:2, tempora_e:1 } }; derivar(c); assert.equal(c.lado,'esq'); assert.deepEqual(c.local,['olho','tempora']); c.mapa.testa_d = 1; derivar(c); assert.equal(c.lado,'ambos'); assert.equal(new Set(TODAS.map(nomeRegiao)).size, TODAS.length); });
test('fator não mostrado é desconhecido, não ausente', () => { const e = E(); for (let i = 0; i < 20; i++) e.dias[m.soma('2026-11-01', i)] = { fatores:[], vistos:['chocolate'] }; const g = m.gatilhos(e, AG); assert.equal(g.itens.find(i => i.id === 'chocolate').n0, 20); assert.equal(g.itens.find(i => i.id === 'calor').n0, 0); });
test('investigação gera pontos para a consulta', () => { const ids = p => m.suspeitas(E({ perfil:p }), AG).map(x => x.id); assert.ok(ids({ altura:160, peso:90, nasc:1980 }).includes('peso')); assert.ok(!ids({ altura:160, peso:90, nasc:1980, fase:'gravida' }).includes('peso')); assert.match(m.suspeitas(E({ perfil:{ paSis:190, paDia:100 } }), AG)[0].medico, /192/); assert.ok(ids({ sonoRuim:['ronco','cansado'] }).includes('apneia')); assert.ok(ids({ auraConhecida:true, contraceptivo:'combinado' }).includes('estrogenio')); assert.ok(!ids({ auraConhecida:true, contraceptivo:'diu_c' }).includes('estrogenio')); });
test('dados antigos e maliciosos são saneados', () => { const r = sanear({ perfil:{ nasc:'1990', diasMes:25, condicoes:['bruxismo','<x>'], exames:{ tsh:{ r:'alterado', v:'5' }, x:{ r:'normal' } } }, crises:[{ inicio:1.79e12, intensidade:7, lado:'esq', local:['tempora'], mapa:{ olho_e:9, '<i>':1 } }] }); assert.equal(r.perfil.nasc,1990); assert.equal(r.perfil.diasMes,25); assert.deepEqual(r.perfil.condicoes,['bruxismo']); assert.deepEqual(Object.keys(r.perfil.exames),['tsh']); assert.deepEqual(r.crises[0].mapa,{}); assert.equal(r.crises[0].lado,'esq'); });

import { cifrar, decifrar } from '../app/js/cripto.js';
test('arquivo cifrado só abre com a senha certa', async () => {
  const t = await cifrar(JSON.stringify({ a:'ção', n:[1,2] }), 'senha forte 123', 'copia'), j = JSON.parse(t);
  assert.equal(j.tipo,'copia'); assert.ok(!t.includes('ção')); assert.equal(j.dados, undefined);
  assert.deepEqual(JSON.parse(await decifrar(j.cifra, 'senha forte 123')), { a:'ção', n:[1,2] });
  await assert.rejects(decifrar(j.cifra, 'errada'), /senha/);
  const x = { ...j.cifra, dados:j.cifra.dados.slice(0, -4) + 'AAAA' }; await assert.rejects(decifrar(x, 'senha forte 123'), /senha/);
});
test('dor fechada sozinha à meia-noite não tem duração inventada', () => { const c = cr('2026-11-20', { fimAuto:1 }); assert.equal(m.duracao(c), null); assert.equal(m.duracao(cr('2026-11-20')), 8); assert.equal(m.diasDeDor([c]).size, 1); });
test('comida e movimento entram na busca de gatilhos', () => {
  const dias = {}, crises = [];
  for (let i = 0; i < 40; i++) { const d = m.soma('2026-11-29', -i), ruim = i % 3 === 0; dias[d] = { fatores:[], comida:ruim ? 1 : 3, mov:ruim ? 0 : 2 }; if (ruim) crises.push(cr(d)); }
  const g = m.gatilhos(E({ dias, crises }), AG), id = x => g.itens.find(i => i.id === x);
  assert.ok(id('comida_ruim') && ['forte','possivel'].includes(id('comida_ruim').nivel)); assert.ok(id('parado'));
});
test('saneador guarda os campos novos de dia e de dor', () => { const r = sanear({ dias:{ '2026-11-01':{ comida:1, mov:0, fatores:['tempo_muda'] } }, crises:[{ inicio:1.79e12, fim:1.79e12 + 3600e3, ate:1.79e12, fimAuto:1 }, { inicio:1.78e12, fim:1.78e12 + 1, fimAuto:7 }] }); assert.equal(r.dias['2026-11-01'].comida, 1); assert.equal(r.dias['2026-11-01'].mov, 0); assert.deepEqual(r.dias['2026-11-01'].fatores, ['tempo_muda']); assert.equal(r.crises[0].fimAuto, 1); assert.equal(r.crises[0].ate, 1.79e12); assert.equal(r.crises[1].fimAuto, undefined); });
