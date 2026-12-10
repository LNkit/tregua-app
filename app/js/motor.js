// Motor de análise do Trégua: funções puras, sem rede. Roda no aparelho e nos testes.
import { todosFatores } from './catalogo.js';
import { imc, EXAMES } from './perguntas.js';
const H = 3600e3;
export const dia = ms => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
export const data = s => new Date(s + 'T12:00:00');
export const soma = (s, n) => { const d = data(s); d.setDate(d.getDate() + n); return dia(d.getTime()); };
export const entre = (a, b) => { const r = []; for (let d = a; d <= b && r.length < 4000; d = soma(d, 1)) r.push(d); return r; };
export const distancia = (a, b) => Math.round((data(b) - data(a)) / 86400e3);

// Map dia -> intensidade máxima. Crise em aberto conta até agora.
export function diasDeDor(crises, agora = Date.now()) {
  const m = new Map();
  for (const c of crises) {
    const f = Math.max(c.inicio, (c.fim ?? agora) - 1);
    for (const d of entre(dia(c.inicio), dia(f))) m.set(d, Math.max(m.get(d) || 0, c.intensidade));
  }
  return m;
}

const GRUPO = { simples:'simples', aine:'simples', combinado:'combinado', triptano:'triptano', ergot:'ergot', opioide:'opioide' };
export const NOMEGRUPO = { simples:'analgésicos simples e anti-inflamatórios', combinado:'combinações com cafeína ou relaxante', triptano:'triptanos', ergot:'ergotamina', opioide:'opioides', mistura:'remédios de tipos diferentes' };
// Referência: ICHD-3, 8.2 (15 dias/mês para analgésicos simples, 10 para os demais e para misturas).
export function usoRemedios(crises, de, ate) {
  const g = {}, todos = new Set();
  for (const c of crises) for (const m of c.meds || []) {
    const k = GRUPO[m.classe], d = dia(m.hora);
    if (!k || d < de || d > ate) continue;
    (g[k] ??= new Set()).add(d); todos.add(d);
  }
  const r = Object.entries(g).map(([k, s]) => ({ grupo:k, dias:s.size, limite:k === 'simples' ? 15 : 10 }));
  if (r.length > 1) r.push({ grupo:'mistura', dias:todos.size, limite:10 });
  return r.map(x => ({ ...x, nivel: x.dias >= x.limite ? 'excesso' : x.dias >= x.limite * .7 ? 'atencao' : 'ok' }));
}
// Dor fechada sozinha à meia-noite não tem duração conhecida.
export const duracao = c => c.fim && !c.fimAuto ? (c.fim - c.inicio) / H : null;

// ---- Padrões inspirados na ICHD-3 (simplificados). Nunca são um diagnóstico.
export function classificar(c) {
  const s = new Set(c.sintomas || []), q = new Set(c.qualidade || []), d = duracao(c);
  if (!q.size && !s.size && !c.lado && c.piora == null) return null;
  const uni = ['esq','dir','alterna'].includes(c.lado), luz = s.has('luz'), som = s.has('som'), nau = s.has('nausea') || s.has('vomito');
  const em = [d != null && d >= 4 && d <= 72, [uni, q.has('pulsa'), c.intensidade >= 4, c.piora === true].filter(Boolean).length >= 2, nau || (luz && som)];
  const tn = [d != null && d >= .5 && d <= 168, [c.lado === 'ambos', q.has('aperta') && !q.has('pulsa'), c.intensidade <= 6, c.piora === false].filter(Boolean).length >= 2, !nau, !(luz && som)];
  const auto = ['lacrimeja','nariz','palpebra','inquieto'].some(x => s.has(x));
  const sl = [d != null && d >= .25 && d <= 3, uni && (c.local || []).some(x => x === 'olho' || x === 'tempora'), c.intensidade >= 7, auto];
  const n = a => a.filter(x => !x).length;
  return { enxaqueca: n(em) === 0 ? 2 : n(em) === 1 && em[2] ? 1 : 0, tensional: n(tn) === 0 ? 2 : 0, salvas: n(sl) === 0 ? 2 : 0, aura: (c.aura || []).length > 0 };
}

export function inicioMenstruacao(dias) {
  return Object.keys(dias).sort().filter(d => dias[d].menstruou && ![1,2,3,4,5].some(n => dias[soma(d, -n)]?.menstruou));
}

export function suspeitas(e, agora = Date.now()) {
  const r = [], cs = e.crises, cl = cs.map(classificar).filter(Boolean), t = cl.length, hoje = dia(agora), p = e.perfil || {};
  const add = (id, titulo, forca, porque, medico) => r.push({ id, titulo, forca, porque, medico });
  const conta = k => cl.filter(x => x[k] === 2).length;
  const en = conta('enxaqueca'), pr = cl.filter(x => x.enxaqueca === 1).length, te = conta('tensional'), sa = conta('salvas'), au = cs.filter(c => (c.aura || []).length).length;
  const al = cs.reduce((n, c) => n + (c.alarmes || []).length, 0);
  if (al) add('alarme','Sinais de alerta registrados','consistente',`${al} sinal(is) de alerta nos registros.`,'Mostre estes registros ao médico o quanto antes.');
  if ((au >= 1 || p.auraConhecida) && (p.hormonio || ['combinado','reposicao','naosei'].includes(p.contraceptivo))) add('estrogenio','Aura e uso de hormônio','consistente','Você informou as duas coisas. Alguns anticoncepcionais não são indicados para quem tem aura.','Fale com o ginecologista em breve e pergunte se o seu contém estrogênio.');
  if (p.gravidez || ['gravida','amamenta'].includes(p.fase)) add('gravidez','Gravidez ou amamentação','consistente','Muitos remédios para dor mudam de indicação nessa fase.','Confirme qualquer remédio com o obstetra. Dor nova ou forte na gravidez exige avaliação imediata.');
  saude(p, cs, add);
  const dd = diasDeDor(cs, agora), jan = i => entre(soma(hoje, -29 - 30*i), soma(hoje, -30*i)).filter(d => dd.has(d)).length;
  const prim = cs.length ? dia(Math.min(...cs.map(c => c.inicio))) : hoje, hist = distancia(prim, hoje), m0 = jan(0), est = +p.diasMes || 0;
  if (m0 >= 15 || est >= 15) {
    const cron = hist >= 85 && [0,1,2].every(i => jan(i) >= 15);
    add('frequente', cron ? 'Dor em 15 ou mais dias por mês há 3 meses' : 'Dor muito frequente', cron ? 'consistente' : 'inicial',
      m0 >= 15 ? `${m0} dias com dor nos últimos 30.` : `Você informou cerca de ${est} dias de dor por mês.`,
      'Dor nessa frequência merece consulta com neurologista e conversa sobre prevenção. Não espere completar o diário.');
  }
  const u = usoRemedios(cs, soma(hoje, -29), hoje).filter(x => x.nivel === 'excesso');
  if (u.length) {
    const per = u.some(x => [1,2].every(i => usoRemedios(cs, soma(hoje, -29 - 30*i), soma(hoje, -30*i)).some(y => y.grupo === x.grupo && y.nivel === 'excesso')));
    add('excesso','Uso frequente de remédio para dor', per ? 'consistente' : 'inicial', u.map(x => `${x.dias} ${x.dias === 1 ? "dia" : "dias"} com ${NOMEGRUPO[x.grupo]} em 30 (referência: ${x.limite})`).join('; ') + '.',
      'O próprio remédio pode manter a dor. Não pare de repente por conta própria: combine a retirada com o médico.');
  }
  if (en + pr >= 2) add('enxaqueca','Padrão parecido com enxaqueca', en >= 5 ? 'consistente' : 'inicial', `${en} de ${t} crises detalhadas reuniram as características usadas pela classificação internacional${pr ? `, e outras ${pr} ficaram perto` : ''}.`,'Perguntar se é enxaqueca e se vale um tratamento preventivo.');
  if (au >= 2) add('aura','Sinais de aura', au >= 4 ? 'consistente' : 'inicial', `${au} crises com alterações visuais, de sensibilidade ou de fala.`,'Descrever quanto tempo dura cada sinal. Na primeira vez, ou se for diferente do habitual, procure atendimento logo.');
  if (te >= 3) add('tensional','Padrão parecido com cefaleia tensional', te >= 10 ? 'consistente' : 'inicial', `${te} de ${t} crises detalhadas sem enjoo e com características como aperto, dor dos dois lados ou intensidade leve a moderada.`,'Conversar sobre tensão muscular, sono e estresse.');
  if (sa >= 1) add('salvas','Crises curtas e intensas em volta do olho', sa >= 5 ? 'consistente' : 'inicial', `${sa} crise(s) de 15 min a 3 h, de um lado só, com olho ou nariz reagindo.`,'Pedir avaliação de neurologista: cefaleia em salvas tem tratamento próprio.');
  const ini = inicioMenstruacao(e.dias);
  if (ini.length >= 3) {
    const ds = cs.map(c => dia(c.inicio)), n = ini.slice(-3).filter(i => ds.some(d => distancia(i, d) >= -2 && distancia(i, d) <= 2)).length;
    if (n >= 2 && m0 < 15) add('menstrual','Relação com a menstruação', n === 3 ? 'consistente' : 'inicial', `Crise perto do início da menstruação em ${n} dos últimos 3 ciclos.`,'Levar ao ginecologista e ao neurologista.');
  }
  const nPesc = cs.filter(c => (c.sintomas || []).includes('pescoco')).length;
  if (cs.length >= 5 && nPesc / cs.length >= .5) add('cervical','Pescoço envolvido na maioria das crises','inicial',`Dor no pescoço em ${nPesc} de ${cs.length} crises. Também é comum na própria enxaqueca.`,'Perguntar sobre avaliação cervical e fisioterapia.');
  const br = Object.values(e.dias).filter(d => (d.fatores || []).includes('dentes')).length;
  if (br >= 5 || (p.condicoes || []).includes('bruxismo')) add('bruxismo','Possível participação da mandíbula','inicial','Há registros de apertar ou ranger os dentes.','Considerar avaliação com dentista.');
  return r;
}

// Pontos que vêm da investigação de saúde. São lembretes para a consulta.
function saude(p, cs, add) {
  const i = imc(p), tem = (k, v) => (p[k] || []).includes(v), idade = p.nasc ? new Date().getFullYear() - p.nasc : null;
  if (p.paSis >= 180 || p.paDia >= 120) add('pa','Pressão muito alta informada','consistente',`Você informou ${p.paSis} por ${p.paDia}.`,'Meça de novo após alguns minutos de repouso. Se continuar assim, ou se houver dor forte, visão alterada, falta de ar ou fraqueza, ligue 192.');
  else if (p.paSis >= 140 || p.paDia >= 90) add('pa','Pressão acima do esperado','inicial',`Você informou ${p.paSis} por ${p.paDia}.`,'Repetir a medida em outros dias e mostrar ao médico.');
  if (idade >= 50 && ['m3','a1'].includes(p.desdeT)) add('novo50','Dor que começou depois dos 50','consistente','Dor nova nessa idade pede avaliação.','Marcar consulta em breve.');
  if (['pior','novo'].includes(p.mudou)) add('mudou','A dor mudou nos últimos meses','consistente',p.mudou === 'novo' ? 'Você informou um tipo novo de dor.' : 'Você informou que está piorando.','Contar ao médico quando e como mudou. Se a piora for rápida, não espere.');
  if (p.ativDor === 'provoca' || cs.some(c => (c.alarmes || []).includes('esforco'))) add('esforco','Dor provocada por esforço','inicial','Você informou que esforço ou exercício provoca dor.','Pedir avaliação antes de manter exercícios intensos. Se for súbita e explosiva, ligue 192.');
  if (tem('sonoRuim','ronco') && (tem('sonoRuim','cansado') || tem('sonoRuim','dor') || i >= 30)) add('apneia','Sono que pode estar sufocando','inicial','Ronco junto de cansaço ao acordar, dor matinal ou peso elevado.','Perguntar sobre apneia do sono.');
  if (i >= 30 && idade >= 18 && p.fase !== "gravida") add('peso','Peso e dor de cabeça','inicial',`Índice de massa corporal de ${i.toFixed(1).replace('.', ',')}.`,'O peso pode estar ligado à frequência das crises. Se houver visão que escurece ou dor pior deitada, avise o médico logo.');
  if (p.cafe === '5') add('cafeina','Muita cafeína','inicial','Cinco ou mais xícaras por dia.','Conversar sobre reduzir aos poucos. Parar de uma vez pode provocar dor.');
  const al = EXAMES.filter(([k]) => p.exames?.[k]?.r === 'alterado').map(x => x[1]);
  if (al.length) add('exames','Exames informados como alterados','inicial',al.join(', ') + '.','Levar os laudos originais à consulta.');
  if (tem('humor','desanimo') || tem('humor','interesse') || tem('humor','ansiedade')) add('humor','Humor e ansiedade','inicial','Você informou sintomas frequentes nas últimas semanas.','Dor e humor se influenciam, e os dois têm tratamento. Vale contar ao médico. Em sofrimento intenso, ligue 188 (CVV).');
  if (+p.diasRem >= 11 && !cs.some(c => (c.meds || []).length)) add('remInf','Remédio para dor em muitos dias','inicial','Você informou 8 ou mais dias por mês.','Registrar cada uso aqui e falar com o médico. Não pare de repente por conta própria.');
}

// ---- Gatilhos: compara dias com e sem cada fator
const lf = [0];
const lfat = n => { for (let i = lf.length; i <= n; i++) lf[i] = lf[i-1] + Math.log(i); return lf[n]; };
export function fisher(a, b, c, d) {
  const r1 = a+b, r2 = c+d, c1 = a+c, n = r1+r2;
  const pr = x => Math.exp(lfat(r1) + lfat(r2) + lfat(c1) + lfat(n-c1) - lfat(n) - lfat(x) - lfat(r1-x) - lfat(c1-x) - lfat(r2-c1+x));
  const p0 = pr(a); let s = 0;
  for (let x = Math.max(0, c1-r2); x <= Math.min(r1, c1); x++) { const p = pr(x); if (p <= p0 * (1 + 1e-9)) s += p; }
  return Math.min(1, s);
}
const num = v => typeof v === 'number' ? v : null, cmp = (v, f) => v == null ? null : f(v);
function variaveis(e) {
  const D = e.dias, C = e.clima || {}, g = (d, k) => num(D[d]?.[k]), ini = inicioMenstruacao(D), v = [];
  const so = (id, nome, f) => v.push({ id, nome, f });
  // Comportamentos: vale o próprio dia ou a véspera.
  const jan = (id, nome, f) => so(id, nome, d => { const a = f(d), b = f(soma(d, -1)); return a === true || b === true ? true : a === null ? null : false; });
  for (const [id, nome] of todosFatores) jan(id, nome, d => !D[d]?.fatores ? null : D[d].fatores.includes(id) ? true : D[d].vistos && !D[d].vistos.includes(id) ? null : false);
  so('sono_pouco','Dormir menos de 6 horas', d => cmp(g(d,'sono'), x => x < 6));
  so('sono_muito','Dormir mais de 9 horas', d => cmp(g(d,'sono'), x => x > 9));
  so('sono_ruim','Sono de má qualidade', d => cmp(g(d,'qualSono'), x => x <= 2));
  so('sono_irreg','Sono 2 h diferente da noite anterior', d => { const a = g(d,'sono'), b = g(soma(d,-1),'sono'); return a == null || b == null ? null : Math.abs(a-b) >= 2; });
  jan('estresse','Estresse alto (7 ou mais)', d => cmp(g(d,'estresse'), x => x >= 7));
  so('estresse_queda','Relaxar depois de um dia estressante', d => { const a = g(soma(d,-1),'estresse'), b = g(d,'estresse'); return a == null || b == null ? null : a >= 7 && b <= 4; });
  jan('agua','Pouca água (menos de 4 copos)', d => cmp(g(d,'agua'), x => x < 4));
  jan('comida_ruim','Comer besteira ou comida pesada', d => cmp(g(d,'comida'), x => x <= 1));
  so('parado','Dia sem se mexer', d => cmp(g(d,'mov'), x => x === 0));
  so('fds','Fim de semana', d => [0,6].includes(data(d).getDay()));
  if (ini.length) so('menstrual','Período perto da menstruação', d => ini.some(i => distancia(i, d) >= -2 && distancia(i, d) <= 3));
  if (Object.keys(C).length) {
    so('pressao','Queda da pressão do ar', d => { const a = num(C[d]?.pressao), b = num(C[soma(d,-1)]?.pressao); return a == null || b == null ? null : a - b <= -3; });
    so('quente','Dia acima de 32 °C', d => cmp(num(C[d]?.tmax), x => x >= 32));
    so('seco','Ar seco (umidade abaixo de 40%)', d => cmp(num(C[d]?.umidade), x => x < 40));
  }
  return v;
}
export function gatilhos(e, agora = Date.now()) {
  const dd = diasDeDor(e.crises, agora), hoje = dia(agora), onset = new Map();
  for (const c of e.crises) { const d = dia(c.inicio); onset.set(d, Math.max(onset.get(d) || 0, c.intensidade)); }
  // Ignora dias em que a dor apenas continuou da véspera. O dia de hoje só entra se já teve dor.
  const base = Object.keys(e.dias).filter(d => (d < hoje || (d === hoje && onset.has(d))) && (!dd.has(d) || onset.has(d))).sort();
  const com = base.filter(d => onset.has(d)).length, modoForte = base.length >= 14 && com / base.length > .6;
  const alvo = d => modoForte ? (onset.get(d) || 0) >= 7 : onset.has(d);
  const itens = variaveis(e).map(v => {
    let a = 0, b = 0, c = 0, k = 0;
    for (const d of base) { const x = v.f(d); if (x === null) continue; const y = alvo(d); if (x) y ? a++ : b++; else y ? c++ : k++; }
    const n1 = a+b, n0 = c+k, r1 = n1 ? a/n1 : 0, r0 = n0 ? c/n0 : 0;
    return { id:v.id, nome:v.nome, n1, n0, a, c, r1, r0, dif:r1-r0, p: n1 >= 5 && n0 >= 5 ? fisher(a,b,c,k) : null };
  });
  // Benjamini-Hochberg: corrige o fato de testar muitos fatores ao mesmo tempo.
  const test = itens.filter(i => i.p != null).sort((x, y) => x.p - y.p); let q = 1;
  for (let i = test.length - 1; i >= 0; i--) { q = Math.min(q, test[i].p * test.length / (i+1)); test[i].q = q; }
  const pronto = base.length >= 14;
  for (const i of itens) i.nivel = i.p == null || !pronto ? 'poucos' : Math.abs(i.dif) >= .15 && i.q <= .1 ? 'forte' : Math.abs(i.dif) >= .15 && i.p <= .1 ? 'possivel' : 'semsinal';
  return { itens, totalDias:base.length, diasCom:com, diasSem:base.length-com, modoForte, pronto };
}

export function eficacia(crises) {
  const m = {};
  for (const c of crises) for (const x of c.meds || []) { const k = m[x.nome] ??= { nome:x.nome, classe:x.classe, usos:0, ef:[0,0,0] }; k.usos++; if (x.efeito != null) k.ef[x.efeito]++; }
  return Object.values(m).sort((a, b) => b.usos - a.usos);
}

export function resumo(e, de, ate, agora = Date.now()) {
  const dd = diasDeDor(e.crises, agora), cs = e.crises.filter(c => { const d = dia(c.inicio); return d >= de && d <= ate; }), dias = entre(de, ate), dor = dias.filter(d => dd.has(d));
  const du = cs.map(duracao).filter(x => x != null).sort((a, b) => a - b), meio = du.length >> 1;
  const conta = k => { const m = {}; for (const c of cs) for (const x of [].concat(c[k] ?? [])) m[x] = (m[x] || 0) + 1; return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const dmed = new Set(e.crises.flatMap(c => (c.meds || []).map(m => dia(m.hora))).filter(d => d >= de && d <= ate));
  const per = {};
  for (const c of cs) { const h = new Date(c.inicio).getHours(), k = h < 6 ? 'Madrugada' : h < 12 ? 'Manhã' : h < 18 ? 'Tarde' : 'Noite'; per[k] = (per[k] || 0) + 1; }
  return { dias:dias.length, diasDor:dor.length, fortes:dor.filter(d => dd.get(d) >= 7).length, crises:cs, mediaInt: cs.length ? cs.reduce((s, c) => s + c.intensidade, 0) / cs.length : null,
    durMed: du.length ? (du.length % 2 ? du[meio] : (du[meio-1] + du[meio]) / 2) : null, abertas:cs.filter(c => !c.fim).length, diasRemedio:dmed.size,
    perdidos:new Set(cs.filter(c => +c.impacto >= 2).map(c => dia(c.inicio))).size, checkins:dias.filter(d => e.dias[d]).length, conta, per, dd };
}

const DICA = { sono_pouco:'Sono curto apareceu ligado às suas crises. Tente antecipar a hora de deitar em 20 minutos por semana.', pulou_refeicao:'Ficar sem comer apareceu ligado às suas crises. Leve um lanche e evite longos intervalos.', jejum:'Longos períodos sem comer apareceram ligados às suas crises.', agua:'Dias com pouca água tiveram mais dor. Deixe uma garrafa à vista.', estresse:'Dias de estresse alto tiveram mais dor. Programe duas pausas de 5 minutos.', menstrual:'Os dias em torno da menstruação são mais sensíveis. Planeje esses dias mais leves e leve isso ao médico.', tela:'Muitas horas de tela apareceram ligadas às crises. Olhe longe por 20 segundos a cada 20 minutos.' };
export function dicas(e, agora = Date.now()) {
  const r = [], hoje = dia(agora), g = gatilhos(e, agora), ds = entre(soma(hoje, -13), hoje).map(d => e.dias[d]).filter(Boolean);
  const vals = k => ds.map(d => d[k]).filter(x => typeof x === 'number');
  const media = k => { const v = vals(k); return v.length >= 4 ? v.reduce((a, b) => a + b) / v.length : null; };
  const so = media('sono'), ag = media('agua'), es = media('estresse'), vs = vals('sono'), amp = vs.length >= 4 ? Math.max(...vs) - Math.min(...vs) : 0;
  for (const i of g.itens.filter(i => ['forte','possivel'].includes(i.nivel) && i.dif > 0).sort((a, b) => a.p - b.p).slice(0, 3)) r.push(DICA[i.id] || `“${i.nome}” apareceu mais em dias de dor. Vale observar por mais 3 semanas antes de cortar qualquer coisa.`);
  for (const i of g.itens.filter(i => i.nivel === 'forte' && i.dif < 0).slice(0, 1)) r.push(`“${i.nome}” apareceu mais em dias sem dor. Pode ser um aliado.`);
  if (so != null && so < 6.5) r.push(`Seu sono médio está em ${so.toFixed(1).replace('.', ',')} h. A maioria dos adultos precisa de 7 ou mais.`);
  if (amp >= 3) r.push('Suas horas de sono variam bastante. Acordar no mesmo horário, inclusive no fim de semana, costuma ajudar.');
  if (ag != null && ag < 5) r.push('Você tem registrado pouca água. Tente um copo a cada refeição e um entre elas.');
  if (es != null && es >= 6) r.push('Seu estresse está alto há dias. Respiração lenta e caminhada leve são bons começos.');
  if (!ds.length) r.push('Preencha o check-in também nos dias bons. É a comparação entre dias bons e ruins que revela os gatilhos.');
  return r;
}

// ---- Assistente: responde usando apenas os registros da pessoa
const semAcento = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export function responder(txt, e, agora = Date.now()) {
  const t = semAcento(txt), hoje = dia(agora), R = resumo(e, soma(hoje, -29), hoje, agora);
  if (/suicid|me matar|quero morrer|nao aguento mais viver/.test(t)) return 'Sinto muito que esteja passando por isso. Ligue agora para o CVV, 188 (gratuito, 24 h), ou para o 192 se houver risco imediato. Fique perto de alguém de confiança.';
  if (/pior dor|de repente|subita|desmai|convuls|fraqueza|boca torta|fala enrolad|nao (consigo |estou )?(enxerg|ver|vendo)|perd.*(visao|forca)|bati a cabeca|nuca (rigida|dura)|confus/.test(t)) return 'Isso pode ser sinal de algo que precisa de atendimento agora. Ligue 192 (SAMU) ou vá a um pronto-socorro. Não espere a dor passar.';
  if (/remedio|medicament|comprimido|dipirona|paracetamol|ibuprofeno|dose|dorflex|neosaldina|triptan/.test(t)) {
    const u = usoRemedios(e.crises, soma(hoje, -29), hoje), ef = eficacia(e.crises).slice(0, 3);
    return 'Não indico remédio nem dose: isso é com médico ou farmacêutico.\n' + (u.length ? 'Nos últimos 30 dias:\n' + u.map(x => `• ${NOMEGRUPO[x.grupo]}: ${x.dias} ${x.dias === 1 ? "dia" : "dias"} (referência de excesso: ${x.limite})`).join('\n') : 'Nenhum remédio para dor registrado nos últimos 30 dias.') + (ef.length ? '\nPelo seu registro:\n' + ef.map(x => `• ${x.nome}: ${x.usos} uso(s), passou em ${x.ef[2]}, ajudou um pouco em ${x.ef[1]}`).join('\n') : '');
  }
  if (/gatilho|causa|por que|porque|motivo|provoca/.test(t)) {
    const g = gatilhos(e, agora);
    if (!g.pronto) return `Ainda é cedo: tenho ${g.totalDias} de 14 dias aproveitáveis. Conte também os dias sem dor.`;
    const f = g.itens.filter(i => ['forte','possivel'].includes(i.nivel) && i.dif > 0).sort((a, b) => a.p - b.p).slice(0, 4);
    if (!f.length) return `Em ${g.totalDias} dias, nenhum fator se destacou com segurança. Isso também é informação: continue registrando.`;
    return 'O que mais apareceu junto com a dor:\n' + f.map(i => `• ${i.nome}: ${Math.round(i.r1*100)}% dos dias com ele tiveram ${g.modoForte ? 'dor forte' : 'início de dor'}, contra ${Math.round(i.r0*100)}% dos dias sem (${i.nivel === 'forte' ? 'sinal forte' : 'sinal possível'})`).join('\n') + '\nAparecer junto não prova que causa.';
  }
  if (/medico|consulta|neuro|procurar|grave|preocup/.test(t)) { const s = suspeitas(e, agora); return (s.length ? 'Pontos para levar à consulta:\n' + s.map(x => `• ${x.titulo}. ${x.medico}`).join('\n') : 'Nada se destacou ainda, mas dor que se repete sempre merece consulta.') + '\nO relatório pronto está na aba Relatório.'; }
  if (/sono|dorm/.test(t)) { const v = Object.keys(e.dias).filter(d => d >= soma(hoje, -29)).map(d => e.dias[d].sono).filter(x => typeof x === 'number'); return v.length ? `Sua média nos últimos 30 dias é de ${(v.reduce((a, b) => a + b) / v.length).toFixed(1).replace('.', ',')} h (${v.length} noites registradas, de ${Math.min(...v)} a ${Math.max(...v)} h). Regularidade costuma importar tanto quanto quantidade.` : 'Ainda não há noites registradas. O check-in diário leva menos de um minuto.'; }
  if (/menstru|ciclo|tpm/.test(t)) { const s = suspeitas(e, agora).find(x => x.id === 'menstrual'); return s ? `${s.porque} ${s.medico}` : inicioMenstruacao(e.dias).length < 3 ? 'Preciso de pelo menos 3 ciclos registrados para comparar. Marque a menstruação no check-in.' : 'Nos últimos 3 ciclos não deu para separar a menstruação dos outros dias com dor. Veja também a lista de gatilhos.'; }
  if (/agora|alivi|passar|crise|doendo|o que (eu )?fa/.test(t)) return 'Enquanto a dor está presente:\n• Vá para um lugar escuro e quieto\n• Beba água aos poucos; se não comeu, coma algo leve\n• Compressa fria na testa ou na nuca\n• Use apenas o remédio que seu médico orientou, e registre o horário\n• Deite e respire devagar (há um guia na tela da crise)\nSe a dor for diferente das outras, súbita ou vier com fraqueza, confusão ou febre, ligue 192.';
  if (/dica|habito|melhorar|prevenir|evitar/.test(t)) { const d = dicas(e, agora); return d.length ? d.map(x => '• ' + x).join('\n') : 'Seus registros estão equilibrados. Mantenha sono, refeições e água em horários regulares.'; }
  if (/quant|resumo|mes|frequen|como estou/.test(t)) return `Nos últimos 30 dias: ${R.diasDor} dias com dor, ${R.fortes} com dor forte, ${R.crises.length} crises, ${R.diasRemedio} dias com remédio e ${R.perdidos} dias em que a dor atrapalhou bastante.`;
  return 'Consigo responder sobre: como está o seu mês, gatilhos, sono, menstruação, remédios que usou, o que fazer durante a dor, dicas e o que levar ao médico. Tente perguntar de um desses jeitos.';
}
