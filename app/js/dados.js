// Armazenamento: tudo fica no IndexedDB deste aparelho.
import { soma, dia, data } from './motor.js';
import { CLASSES } from './catalogo.js';
import { CAPITULOS, EXAMES } from './perguntas.js';
import { TODAS, derivar } from './cabeca.js';
export const vazio = () => ({ v:1, perfil:{}, dias:{}, crises:[], lembretes:[], feitos:{}, clima:{}, pacientes:[], cfg:{ tema:'auto' } });
const abrir = () => new Promise((ok, no) => { const r = indexedDB.open('tregua', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let bd;
export async function carregar() { bd = await abrir(); return new Promise((ok, no) => { const r = bd.transaction('kv').objectStore('kv').get('estado'); r.onsuccess = () => ok(r.result ? sanear(r.result) : vazio()); r.onerror = () => no(r.error); }); }
export function gravar(e) { return new Promise((ok, no) => { const t = bd.transaction('kv','readwrite'); t.objectStore('kv').put(JSON.parse(JSON.stringify(e)), 'estado'); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); }); }
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// Um arquivo importado nunca é confiável: só passam campos conhecidos, com o tipo certo.
const S = (x, n = 2000) => typeof x === 'string' ? x.slice(0, n) : undefined;
const N = (x, a, b) => typeof x === 'number' && isFinite(x) ? Math.min(b, Math.max(a, x)) : undefined;
const ID = x => typeof x === 'string' && /^[\w-]{1,40}$/.test(x);
const L = x => Array.isArray(x) ? [...new Set(x.filter(ID))].slice(0, 100) : [];
const B = x => x === true ? true : undefined;
const DIA = /^\d{4}-\d\d-\d\d$/;
const HOR = /^([01]\d|2[0-3]):[0-5]\d$/;
const T = x => N(x, 946684800000, 4102444800000);
const limpa = o => { for (const k in o) if (o[k] === undefined) delete o[k]; return o; };
const O = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
export function sanear(e, interno = true) {
  e = O(e); const r = vazio(), p = O(e.perfil);
  r.perfil = limpa({ desde:S(p.desde,80), diag:S(p.diag), hormonio:B(p.hormonio), gravidez:B(p.gravidez), altura:N(p.altura,50,250), peso:N(p.peso,10,400), paSis:N(p.paSis,50,300), paDia:N(p.paDia,30,200), pulou:L(p.pulou), inicio:T(p.inicio), aceite:T(p.aceite), exames:{}, remedios:[] });
  for (const q of CAPITULOS.flatMap(c => c.q)) { const v = p[q.id]; if (v == null) continue;
    const x = q.tipo === 'texto' ? S(v,500) : q.tipo === 'num' ? N(+v,q.min,q.max) : q.tipo === 'sim' ? (typeof v === 'boolean' ? v : undefined) : q.tipo === 'varios' ? L(v).filter(k => q.op.some(o => o[0] === k)) : q.numero ? N(+v,0,31) : q.tipo === 'um' ? (q.op.some(o => o[0] === v) ? v : undefined) : undefined;
    if (x !== undefined) r.perfil[q.id] = x; }
  for (const [k] of EXAMES) { const x = O(p.exames)[k]; if (x && ['normal','alterado','aguardo'].includes(x.r)) r.perfil.exames[k] = limpa({ r:x.r, v:S(x.v,120), d:/^\d{4}-\d\d$/.test(x.d) ? x.d : undefined }); }
  r.perfil.remedios = (Array.isArray(p.remedios) ? p.remedios : []).slice(0, 12).map(m => ({ nome:S(m?.nome,80) || 'Remédio', classe:Object.hasOwn(CLASSES, m?.classe) ? m.classe : 'outro', dose:S(m?.dose,60) || '' }));
  for (const [d, x] of Object.entries(O(e.dias)).slice(0, 8000)) if (DIA.test(d) && x && !isNaN(data(d))) r.dias[d] = limpa({ fatores:Array.isArray(x.fatores) ? L(x.fatores) : undefined, vistos:Array.isArray(x.vistos) ? L(x.vistos) : undefined, sinais:L(x.sinais), sono:N(x.sono,0,24), qualSono:N(x.qualSono,1,5), estresse:N(x.estresse,0,10), agua:N(x.agua,0,40), comida:N(x.comida,1,3), mov:N(x.mov,0,2), menstruou:B(x.menstruou), notas:S(x.notas) });
  for (const c of (Array.isArray(e.crises) ? e.crises : []).slice(0, 8000)) {
    const i = T(c?.inicio); if (!i) continue; const fim = T(c.fim);
    const mapa = {}; for (const k of TODAS) if ([1,2].includes(O(c.mapa)[k])) mapa[k] = c.mapa[k];
    r.crises.push(limpa({ id:ID(c.id) ? c.id : uid(), inicio:i, fim:fim && fim > i ? fim : null, ate:T(c.ate), fimAuto:fim && fim > i && [1,2].includes(c.fimAuto) ? c.fimAuto : undefined, intensidade:N(c.intensidade,0,10) ?? 5, mapa, local:L(c.local), lado:ID(c.lado) ? c.lado : undefined, qualidade:L(c.qualidade), sintomas:L(c.sintomas), aura:L(c.aura), auraMin:N(c.auraMin,0,600), piora:typeof c.piora === 'boolean' ? c.piora : undefined, impacto:['0','1','2','3'].includes(c.impacto) ? c.impacto : undefined, alarmes:L(c.alarmes), alivios:L(c.alivios), suspeita:S(c.suspeita,300), notas:S(c.notas),
      meds:(Array.isArray(c.meds) ? c.meds : []).slice(0, 50).map(m => limpa({ id:ID(m?.id) ? m.id : uid(), nome:S(m?.nome,80) || 'Remédio', dose:S(m?.dose,60), classe:Object.hasOwn(CLASSES, m?.classe) ? m.classe : 'outro', hora:T(m?.hora) ?? i, efeito:[0,1,2].includes(m?.efeito) ? m.efeito : undefined })) }));
  }
  for (const c of r.crises) if (Object.keys(c.mapa).length) derivar(c);
  r.crises.sort((a, b) => b.inicio - a.inicio);
  for (const l of (Array.isArray(e.lembretes) ? e.lembretes : []).slice(0, 60)) if (l && HOR.test(l.hora)) r.lembretes.push({ id:ID(l.id) ? l.id : uid(), texto:S(l.texto,120) || 'Lembrete', hora:l.hora, ativo:l.ativo !== false });
  for (const [d, x] of Object.entries(O(e.feitos))) if (DIA.test(d)) r.feitos[d] = L(x);
  for (const [d, x] of Object.entries(O(e.clima))) if (DIA.test(d) && x) r.clima[d] = limpa({ pressao:N(x.pressao,300,1100), tmax:N(x.tmax,-60,60), umidade:N(x.umidade,0,100) });
  if (interno) { const c = O(e.cfg); r.cfg = limpa({ tema:['auto','claro','escuro'].includes(c.tema) ? c.tema : 'auto', clima:B(c.clima), lat:N(c.lat,-90,90), lon:N(c.lon,-180,180), climaEm:S(c.climaEm,10), backupEm:T(c.backupEm), avisado:O(c.avisado) });
    r.pacientes = (Array.isArray(e.pacientes) ? e.pacientes : []).slice(0, 300).map(p => ({ id:ID(p?.id) ? p.id : uid(), exemplo:B(p?.exemplo), em:T(p?.em) ?? Date.now(), dados:sanear(p?.dados, false) })); }
  return r;
}
// Paciente fictício, para conhecer o app sem misturar com dados reais.
export function exemplo(agora = Date.now()) {
  let s = 4242; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, e = vazio(), hoje = dia(agora);
  e.perfil = { nome:'Paciente de exemplo (fictício)', nasc:1988, sexo:'F', altura:165, peso:68, ciclo:true, familia:true, diasMes:11, diasRem:6, desdeT:'mais', mudou:'igual', diagT:['nenhum'], neuro:'nunca', auraConhecida:true, contraceptivo:'diu_h', fase:'nao', dormeH:'6', horario:'fds', sonoRuim:['cansado','dentes'], refeicao:'sim', cafe:'3', alcool:'mes', fumo:'nao', telaH:'8', trabalho:'sentado', ativVezes:'1', ativ:['caminhada'], ativDor:'nao', condicoes:['bruxismo','rinite'], paSis:118, paDia:76, exames:{ ferritina:{ r:'alterado', v:'12', d:'2026-09' }, tsh:{ r:'normal', d:'2026-09' } } };
  let ant = false;
  for (let i = 90; i >= 1; i--) {
    const d = soma(hoje, -i), pulou = rnd() < .22, pouco = rnd() < .25, mens = i % 28 <= 3;
    e.dias[d] = { fatores:[...(pulou ? ['pulou_refeicao'] : []), ...['chocolate','tela','pescoco','luz','exercicio','cafe_mais','dentes'].filter(() => rnd() < .28)], sinais:rnd() < .2 ? ['bocejo'] : [], sono: pouco ? 5 : 7 + Math.round(rnd()*2)/2, qualSono: pouco ? 2 : 4, estresse:Math.floor(rnd()*9), agua:3 + Math.floor(rnd()*6), comida:1 + Math.floor(rnd()*3), mov:Math.floor(rnd()*3), ...(mens ? { menstruou:true } : {}) };
    const pr = .07 + (pulou || ant ? .3 : 0) + (pouco ? .4 : 0) + (mens ? .3 : 0); ant = pulou;
    if (rnd() < pr) {
      const t = data(d).getTime() + (Math.floor(rnd()*9) - 5) * 3600e3, forte = rnd() < .65, remedio = rnd() < .75;
      e.crises.push({ id:'ex'+i, inicio:t, fim:t + (forte ? 5 + rnd()*9 : 1.5 + rnd()*3) * 3600e3, intensidade: forte ? 6 + Math.floor(rnd()*4) : 3 + Math.floor(rnd()*2), mapa:forte ? (rnd() < .6 ? { tempora_e:1, olho_e:2, ...(rnd() < .4 ? { nuca_e:1 } : {}) } : { tempora_d:2, olho_d:1 }) : { testa_e:1, testa_d:1 }, qualidade:[forte ? 'pulsa' : 'aperta'], sintomas:forte ? ['nausea','luz','som'] : [], aura:forte && rnd() < .15 ? ['visual'] : [], piora:forte, impacto:forte ? (rnd() < .4 ? '3' : '2') : '1', alarmes:[], alivios:['escuro'], meds: remedio ? [{ id:'m'+i, nome:rnd() < .5 ? 'Neosaldina' : 'Dipirona', classe:rnd() < .5 ? 'combinado' : 'simples', hora:t + 3600e3, efeito:Math.floor(rnd()*3) }] : [] });
      const m = e.crises.at(-1).meds[0]; if (m) m.classe = m.nome === 'Dipirona' ? 'simples' : 'combinado';
    }
  }
  return sanear(e, false);
}
export function ics(lembretes) {
  const es = t => t.replace(/([\;,])/g, '\\$1').replace(/\r?\n/g, '\\n'), h = dia(Date.now()).replace(/-/g, '');
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Tregua//PT-BR', ...lembretes.filter(l => l.ativo).flatMap(l => ['BEGIN:VEVENT',`UID:${l.id}@tregua`,`DTSTAMP:${h}T000000Z`,`DTSTART:${h}T${l.hora.replace(':','')}00`,'DURATION:PT5M','RRULE:FREQ=DAILY',`SUMMARY:${es(l.texto)}`,'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0M',`DESCRIPTION:${es(l.texto)}`,'END:VALARM','END:VEVENT']),'END:VCALENDAR',''].join('\r\n');
}
