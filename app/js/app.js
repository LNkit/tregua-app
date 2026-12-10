import * as M0 from './motor.js';
import * as K from './catalogo.js';
import * as D from './dados.js';
import { cifrar, decifrar, disponivel } from './cripto.js';
import * as AP from './apoio.js'; // A já é o nome das ações
import { esc, fdia, fhora, fdur, grafico, relatorio as relatorio0, csv, nivelDor } from './relatorio.js';
import { desenhar as desenhar_, derivar, VISTAS, TODAS, nomeRegiao } from './cabeca.js';
import { CAPITULOS, EXAMES, visiveis, respondida, progresso, imc, textoResposta } from './perguntas.js';

// Cálculos pesados ficam guardados até o próximo salvamento ou a virada do dia.
let versao = 0; const memos = new WeakMap();
const memo = (nome, f) => (e, ...r) => { const d = M0.dia(Date.now()); let m = memos.get(e); if (!m || m.v !== versao || m.d !== d) memos.set(e, m = { v:versao, d, r:new Map() }); const k = nome + JSON.stringify(r); if (!m.r.has(k)) m.r.set(k, f(e, ...r)); return m.r.get(k); };
const M = { ...M0, resumo:memo('resumo', M0.resumo), suspeitas:memo('suspeitas', M0.suspeitas), gatilhos:memo('gatilhos', M0.gatilhos), dicas:memo('dicas', M0.dicas) };
const relatorio = memo('relatorio', relatorio0);
let E, ui = { mes:null, dias:90, conversa:[], importa:null, respirar:false };
// Instalação: no Android o navegador entrega um pedido que abre a janela de instalar com um toque.
// No iPhone não existe isso: só pelo menu Compartilhar do Safari, então o app mostra os passos.
let pedidoInst = null, instalou = false;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedidoInst = e; if (E) desenhar(); });
addEventListener('appinstalled', () => { pedidoInst = null; instalou = true; if (E) desenhar(); });
const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ehIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const $ = s => document.querySelector(s), hoje = () => M.dia(Date.now()), tela = $('#tela');
const rota = () => location.hash.replace(/^#\//, '').split('/');
const ir = r => { if (location.hash === '#/' + r) desenhar(); else location.hash = '#/' + r; };
let tAviso;
const aviso = t => { const a = $('#aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), 2800); };
let fila = Promise.resolve();
// Prepara Análise e Relatório quando o celular está parado, para abrirem na hora.
let tAquecer;
const aquecer = () => { clearTimeout(tAquecer); tAquecer = setTimeout(() => (window.requestIdleCallback || setTimeout)(() => { if (!E?.perfil?.aceite) return; M.suspeitas(E); M.dicas(E); M.gatilhos(E); relatorio(E, ui.dias); }, { timeout:3000 }), 1500); };
const salvar = () => { versao++; aquecer(); fila = fila.then(() => D.gravar(E)).catch(() => aviso('Não consegui salvar. Verifique o espaço do celular.')); return fila; };
const aberta = () => E.crises.find(c => !c.fim);
// Dor que ficou aberta de um dia para o outro sem confirmação é fechada à meia-noite e perguntada depois.
const pendente = () => !aberta() && E.crises.find(c => c.fimAuto === 1 && Date.now() - c.fim < 4*864e5);
function fecharVencidas() { const c = aberta(); if (!c) return; const u = M.dia(c.ate || c.inicio); if (u >= hoje()) return; c.fim = Math.max(c.inicio + 60e3, dataHora(u + 'T23:59')); c.fimAuto = 1; salvar(); }
const SEMANA = ['dom','seg','ter','qua','qui','sex','sáb'];
// Com vírgula no fim quando a data vem no meio da frase: "a dor de terça, 08/12, passou".
const fdiaFrase = d => fdiaSem(d) + (/,/.test(fdiaSem(d)) ? ',' : '');
const fdiaSem = d => d === hoje() ? 'hoje' : d === M.soma(hoje(), -1) ? 'ontem' : M.data(d).toLocaleDateString('pt-BR', { weekday:'long' }).replace('-feira', '') + ', ' + M.data(d).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' });
const reabrir = c => { c.fim = null; delete c.fimAuto; c.ate = Date.now(); ordenar(); salvar(); };
const local = t => { const d = new Date(t); return `${M.dia(t)}T${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; };
const virg = n => String(n).replace('.', ',');

// ---- peças
const ICO = {
  hoje:'<path d="M4 4h16v5H4zM4 13h16M4 17h16"/>', hist:'<path d="M4 6h16v14H4zM4 10h16M9 3v4M15 3v4"/>', analise:'<path d="M4 20h16M7 20v-6M12 20V6M17 20v-9"/>',
  rel:'<path d="M6 3h9l4 4v14H6zM9 11h7M9 15h7"/>', volta:'<path d="M15 5l-7 7 7 7"/>', pessoa:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>', fecha:'<path d="M6 6l12 12M18 6L6 18"/>' };
const ico = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`;
let MARCA = '<b>trégua</b>';
const cabeca = (t, volta) => `<header class="topo nimp">${volta != null ? `<a class="ico" href="#/${volta}" aria-label="Voltar">${ico('volta')}</a>` : MARCA}<a class="ico" href="#/mais" aria-label="Perfil e ajustes">${ico('pessoa')}</a></header>${t ? `<h1 class="nimp">${t}</h1>` : ''}`;
const chips = (a, lista, sel, extra = '') => `<div class="chips">${lista.map(([id, n]) => `<button class="chip ${extra}" data-a="${a}" data-v="${id}" aria-pressed="${[].concat(sel ?? []).map(String).includes(String(id))}">${n}</button>`).join('')}</div>`;
const linhas = (a, lista, sel, multi) => `<div class="linhas" role="group">${lista.map(([id, n, s]) => `<button class="linha ${multi ? 'multi' : ''}" data-a="${a}" data-v="${id}" aria-pressed="${[].concat(sel ?? []).map(String).includes(String(id))}"><span>${n}${s ? `<small>${s}</small>` : ''}</span><i></i></button>`).join('')}</div>`;
const item = (href, t, s, dir = '') => `<a class="item" href="#/${href}"><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span>${dir || '<em>›</em>'}</a>`;
// Link externo de parceiro: sai do app, sem mandar de onde veio.
const ext = (url, t, s, extra = '') => `<a class="item" href="${esc(url)}" target="_blank" rel="sponsored noopener noreferrer" referrerpolicy="no-referrer"><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span><em aria-hidden="true">↗</em>${extra}</a>`;
const nota = n => `<span class="nota i${nivelDor(n)}">${n}</span>`;
const emergencia = t => `<section class="alerta"><h2>${t}</h2><p>Este sinal pode precisar de atendimento imediato. O aplicativo não consegue avaliar isso.</p><a class="bt pri" href="tel:192">Ligar 192 (SAMU)</a></section>`;
const cartaoSus = s => `<div class="gat"><div class="cab"><span>${s.titulo}</span><span class="selo">${s.forca === 'consistente' ? 'consistente' : 'indício inicial'}</span></div><p class="sec">${s.porque}</p><p>${s.medico}</p></div>`;
// Tela de uma pergunta só: cabeçalho com progresso, corpo e rodapé fixo.
const passoTela = ({ voltar, i, n, t, dica, corpo, pri, sec }) => `<div class="passo-tela"><header class="topo"><a class="ico" href="#/${voltar}" aria-label="Voltar">${ico('volta')}</a><div class="prog" role="img" aria-label="Passo ${i} de ${n}">${[...Array(n).keys()].map(x => `<i class="${x < i ? 'on' : ''}"></i>`).join('')}</div></header><h1>${t}</h1>${dica ? `<p class="sec">${dica}</p>` : ''}${corpo}<footer>${sec ? `<button class="liso" data-a="${sec[0]}" ${sec[2] != null ? `data-v="${sec[2]}"` : ''}>${sec[1]}</button>` : '<span></span>'}${pri ? `<button class="pri" data-a="${pri[0]}" ${pri[2] != null ? `data-v="${pri[2]}"` : ''}>${pri[1]}</button>` : ''}</footer></div>`;
const PALAVRA = n => !n ? 'Arraste a persiana' : n <= 3 ? 'Fraca' : n <= 6 ? 'Moderada' : n <= 8 ? 'Forte' : n === 9 ? 'Muito forte' : 'A pior que consigo imaginar';
const persiana = n => `<div class="janela" id="persiana" role="slider" tabindex="0" aria-label="Força da dor" aria-valuemin="1" aria-valuemax="10" aria-valuenow="${n || 0}" aria-valuetext="${PALAVRA(n)}" style="--n:${n || 0};--o:${n >= 9 ? 34 : 2}px"><div class="ceu"></div><div class="pers">${'<i></i>'.repeat(10)}</div><div class="cordao"></div></div><div class="leitura"><b>${n || '–'}</b><span>${PALAVRA(n)}</span></div>`;
const ultima = c => E.crises.find(x => x !== c && x.inicio < c.inicio && (Object.keys(x.mapa || {}).length || x.sintomas?.length));

// ---- hoje
function tHoje(E) {
  const c = aberta(), h = hoje(), d = E.dias[h], on = M.soma(h, -1), R = M.resumo(E, M.soma(h, -29), h), u = M.usoRemedios(E.crises, M.soma(h, -29), h).filter(x => x.nivel !== 'ok');
  const imp = M.suspeitas(E).filter(s => ['frequente','alarme','estrogenio','pa','novo50'].includes(s.id)), hora = new Date().getHours();
  const pend = E.crises.flatMap(x => (x.meds || []).map(m => ({ x, m }))).find(({ m }) => m.efeito == null && Date.now() - m.hora > 2*3600e3 && Date.now() - m.hora < 36*3600e3);
  const pc = pendente(), d7 = M.entre(M.soma(h, -6), h), falta = d7.filter(x => !E.dias[x]?.fatores), alvo = falta.includes(h) ? h : falta.at(-1);
  const sete = M.entre(M.soma(h, -13), h), ult = E.crises.find(x => x.fim), livre = !R.dd.size ? null : M.distancia([...R.dd.keys()].sort().at(-1), h);
  const titulo = c ? `Com dor há ${fdur((Date.now() - c.inicio) / 3600e3)}` : livre == null ? `${hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite'}${E.perfil.nome ? ', ' + esc(E.perfil.nome.split(' ')[0]) : ''}` : livre === 0 ? 'Hoje teve dor' : livre === 1 ? '1 dia de trégua' : `${livre} dias de trégua`;
  const cap = CAPITULOS.map(x => [x, ...progresso(x, E.perfil)]).find(x => x[1] < x[2]);
  const lem = E.lembretes.filter(l => l.ativo).sort((a, b) => a.hora < b.hora ? -1 : 1), feitos = E.feitos[h] || [];
  return `<div class="hero"><header class="topo">${MARCA}<a class="ico" href="#/mais" aria-label="Perfil e ajustes">${ico('pessoa')}</a></header><h1>${titulo}</h1>
   <div class="quinze" role="img" aria-label="Dor nos últimos 14 dias">${sete.map(x => { const v = R.dd.get(x) || 0; return `<a href="#/dia/${x}" aria-label="${fdia(x)}: ${v ? 'dor ' + v : 'sem dor registrada'}"><span><i style="height:${v * 10}%"></i></span><small>${x === h ? 'hoje' : x.slice(8)}</small></a>`; }).join('')}</div>
   ${c ? `<div class="fila"><a class="bt claro" href="#/crise/${c.id}">Ver a crise</a><a class="bt claro forte" href="#/fim/${c.id}">A dor passou</a></div>` : `<a class="bt claro forte lar" href="#/nova">Estou com dor</a>`}</div>`
  + (pc ? `<section class="ambar"><h2>A dor de ${fdiaFrase(M.dia(pc.inicio))} ainda continua?</h2><p class="sec">Ela ficou registrada até a meia-noite, porque o app não sabia se tinha passado.</p><div class="fila"><button class="pri" data-a="continua" data-v="${pc.id}">Continua</button><a class="bt" href="#/fim/${pc.id}">Já passou</a></div></section>` : '')
  + (c && Date.now() - c.inicio > 72*3600e3 ? `<section class="ambar"><p>Dor por mais de 72 horas merece atendimento médico. Se já passou, informe quando.</p></section>` : '')
  + (pend ? `<section><h2>${esc(pend.m.nome)} ajudou?</h2><p class="sec">Tomado às ${fhora(pend.m.hora)}</p><div class="fila">${K.EFEITOS.map(([v, n]) => `<button data-a="efeito" data-c="${pend.x.id}" data-m="${pend.m.id}" data-v="${v}">${n}</button>`).join('')}</div></section>` : '')
  + cartaoInstalar()
  + `<section class="checkin"><div class="cab"><h2>Seus dias</h2><small>${falta.length ? (falta.length === 1 ? 'falta 1 check-in' : `faltam ${falta.length} check-ins`) : 'semana em dia'}</small></div>
   <div class="semana">${d7.map(x => { const ok = !!E.dias[x]?.fatores, dor = R.dd.get(x); return `<a href="#/dia/${x}${ok ? '' : '/1'}" class="${ok ? 'ok' : 'falta'}${x === h ? ' hj' : ''}" aria-label="${fdiaSem(x)}: ${ok ? 'check-in feito' : 'falta o check-in'}${dor ? ', teve dor' : ''}"><small>${x === h ? 'hoje' : SEMANA[M.data(x).getDay()]}</small><b>${x.slice(8)}</b><i>${ok ? '✓' : '+'}</i>${dor ? '<span class="pingo" aria-hidden="true"></span>' : ''}</a>`; }).join('')}</div>
   ${alvo ? `<a class="bt pri lar" href="#/dia/${alvo}/1">${alvo === h ? 'Fazer o check-in de hoje' : `Contar como foi ${fdiaSem(alvo).split(',')[0]}`}</a><p class="sec">Sono, comida, movimento, estresse e tempo: 1 minuto por dia. Vale também nos dias sem dor, é a comparação que revela os gatilhos.</p>` : '<p class="sec">Toque num dia para rever.</p>'}</section>
   <section class="lista">${cap ? item('saude/' + cap[0].id, cap[1] ? `Continuar: ${cap[0].nome.toLowerCase()}` : `Conte sobre: ${cap[0].nome.toLowerCase()}`, `${cap[0].tempo} para o relatório ficar completo`, `<em class="frac">${cap[1]}/${cap[2]}</em>`) : ''}</section>`
  + u.map(x => `<section class="ambar"><h2>${x.nivel === 'excesso' ? 'Remédio demais?' : 'Atenção ao remédio'}</h2><p>${x.dias} dias com ${M.NOMEGRUPO[x.grupo]} em 30. A partir de ${x.limite} por mês, o remédio pode alimentar a dor. Fale com seu médico e não pare de repente por conta própria.</p></section>`).join('')
  + (imp.length ? `<section><h2>Para contar ao médico</h2>${imp.slice(0, 3).map(cartaoSus).join('')}</section>` : '')
  + `<section><h2>Últimos 30 dias</h2><dl class="dados"><div><dt>dias com dor</dt><dd>${R.diasDor}</dd></div><div><dt>dias com remédio</dt><dd>${R.diasRemedio}</dd></div><div><dt>dias prejudicados</dt><dd>${R.perdidos}</dd></div></dl></section>`
  + (lem.length ? `<section><h2>Hábitos de hoje</h2>${lem.map(l => `<label class="marca"><input type="checkbox" data-f="feito" data-v="${l.id}" ${feitos.includes(l.id) ? 'checked' : ''}><span>${l.hora} ${esc(l.texto)}</span></label>`).join('')}</section>` : '')
  + (E.crises.length && Date.now() - (E.cfg.backupEm || 0) > 14*864e5 ? `<section><h2>Guarde uma cópia</h2><p class="sec">Os dados existem somente neste celular.</p><button data-a="backup">Salvar cópia</button></section>` : '');
}
// ---- registrar dor
const INICIO = [['0','Agora'],['60','Há 1 h'],['180','Há 3 h'],['acordar','Ao acordar'],['outro','Outro']];
function tNova() {
  const n = ui.nova ??= { i:0, quando:'0' }, ab = aberta(), pc = pendente();
  if (pc) return `<div class="passo-tela"><header class="topo"><a class="ico" href="#/hoje" aria-label="Voltar">${ico('volta')}</a></header><h1>É a mesma dor de ${fdiaSem(M.dia(pc.inicio))}?</h1><p class="sec">Se ela não parou desde então, é a mesma. Se passou e voltou, é uma dor nova.</p>${linhas('mesmaAnt', [['sim','Sim, ela não parou'],['nao','Não, é uma dor nova']], null)}</div>`;
  if (ab) return `<div class="passo-tela"><header class="topo"><a class="ico" href="#/hoje" aria-label="Voltar">${ico('volta')}</a></header><h1>É a mesma dor de ${M.dia(ab.inicio) === hoje() ? 'hoje às ' + fhora(ab.inicio) : fdia(M.dia(ab.inicio))}?</h1><p class="sec">Ela ainda está aberta. Não precisa lembrar a hora exata.</p>${linhas('mesma', [['sim','Sim, ainda é ela'], ...fins(ab).map(([v, t]) => [v, 'Não. Aquela passou ' + t])], null)}</div>`;
  return passoTela({ voltar:'hoje', i:1, n:5, t:'Qual a força da dor?', corpo:persiana(n.i) + `<h3>Começou</h3>${chips('nq', INICIO, n.quando)}${['outro','acordar'].includes(n.quando) ? `<input id="nh" type="datetime-local" aria-label="Início" value="${n.hora || local(Date.now())}" max="${local(Date.now())}">` : ''}`, pri:['criar','Continuar'] });
}
// Opções aproximadas de término, só as possíveis
function fins(c) {
  const h = hoje(), d0 = M.dia(c.inicio), ag = Date.now(), velho = d0 < M.soma(h, -1), sem = fdiaSem(d0).split(',')[0];
  const o = [[ag, 'agora'],[ag - 3600e3, 'há 1 hora'],[ag - 3*3600e3, 'há 3 horas'],[dataHora(h + 'T07:00'), velho ? 'hoje de madrugada' : 'durante a noite'],[dataHora(M.soma(h, -1) + 'T21:00'), 'ontem à noite'],
    [c.inicio + 3600e3, 'cerca de 1 h depois de começar'],[c.inicio + 4*3600e3, 'umas 4 h depois de começar'],[c.inicio + 12*3600e3, 'umas 12 h depois de começar'],
    ...(velho ? [[dataHora(d0 + 'T18:00'), `no fim da tarde de ${sem}`],[dataHora(d0 + 'T22:00'), `à noite de ${sem}`],[dataHora(M.soma(d0, 1) + 'T07:00'), `na madrugada depois de ${sem}`]] : [])];
  const usados = [];
  // Dor de dias atrás: poucas opções, da mais cedo para a mais tarde.
  const fora = velho ? ['há 1 hora', 'há 3 horas', 'cerca de 1 h depois de começar', 'umas 12 h depois de começar'] : [];
  return o.filter(([t, n]) => !fora.includes(n) && t > c.inicio + (n === 'agora' ? 0 : 10*60e3) && t <= ag + 1000).sort((a, b) => velho ? a[0] - b[0] : b[0] - a[0]).filter(([t]) => usados.every(u => Math.abs(u - t) > 40*60e3) && usados.push(t)).map(([t, n]) => [String(Math.round(t)), n]);
}
const SEQ = ['forca','alerta','onde','como','remedio'];
function tPasso(id, k, fluxo) {
  const c = E.crises.find(x => x.id === id); if (!c) return cabeca('Registro não encontrado', 'historico');
  const i = SEQ.indexOf(k), n = fluxo === 'n', prox = n ? (SEQ[i+1] ? `passo/${id}/${SEQ[i+1]}/n` : `crise/${id}`) : `crise/${id}`, voltar = n && i > 1 ? `passo/${id}/${SEQ[i-1]}/n` : n ? 'hoje' : `crise/${id}`;
  const base = { voltar, i:n ? i+1 : 1, n:n ? 5 : 1, pri:['ir', n ? (SEQ[i+1] ? 'Continuar' : 'Concluir') : 'Pronto', prox], sec:n && SEQ[i+1] ? ['ir','Depois completo', `crise/${id}`] : null }, u = ultima(c);
  if (k === 'forca') return passoTela({ ...base, t:'Força máxima da dor', corpo:persiana(c.intensidade) });
  if (k === 'alerta') { const urg = (c.alarmes || []).some(x => K.ALARMES.find(a => a[0] === x)?.[2]), dif = ui.dif || c.alarmes?.length;
    return passoTela({ ...base, pri:dif ? base.pri : null, t:'É a dor que você já conhece?', dica:'Súbita e explosiva, a pior da vida, com fraqueza, confusão, desmaio, perda de visão, febre ou depois de pancada é diferente.', corpo: dif ? (urg ? emergencia('Procure atendimento agora') : '') + linhas('cl:alarmes', K.ALARMES, c.alarmes, true) : linhas('dif', [['nao','Sim, é a de sempre'],['sim','Não, tem algo diferente']], null) }); }
  if (k === 'onde') { const v = ui.vista || 'frente', m = c.mapa || {};
    return passoTela({ ...base, t:'Onde dói?', dica:'Toque no lugar. Toque de novo se ali dói mais.', corpo:`<div class="abas-v" role="tablist">${VISTAS.map(([a, t]) => `<button role="tab" data-a="vista" data-v="${a}" aria-selected="${a === v}">${t}</button>`).join('')}</div>${desenhar_(v, x => m[x] === 2 ? 's2' : m[x] ? 's1' : '', true)}<div class="marcados">${Object.keys(m).length ? Object.keys(m).length === TODAS.length ? 'Cabeça toda' : Object.keys(m).sort((a, b) => m[b] - m[a]).map(x => `${m[x] === 2 ? '<b>' : ''}${nomeRegiao(x)}${m[x] === 2 ? '</b>' : ''}`).join(', ') : 'Nada marcado'}</div><div class="chips"><button class="chip" data-a="todaCab">Cabeça toda</button>${u && Object.keys(u.mapa || {}).length ? '<button class="chip" data-a="igual" data-v="mapa">Igual à última</button>' : ''}${Object.keys(m).length ? '<button class="chip" data-a="limpaMapa">Limpar</button>' : ''}</div>` }); }
  if (k === 'como') return passoTela({ ...base, t:'Como é essa dor?', corpo:(u ? '<button class="lar" data-a="igual" data-v="como">Igual à última vez</button>' : '') + '<h3>A dor</h3>' + chips('cl:qualidade', K.QUALIDADES, c.qualidade) + '<h3>Junto com ela</h3>' + chips('cl:sintomas', ui.maisSint || (c.sintomas || []).some(x => !K.SINTOMAS.slice(0, 7).some(s => s[0] === x)) ? K.SINTOMAS : K.SINTOMAS.slice(0, 7), c.sintomas) + (ui.maisSint ? '' : '<button class="liso" data-a="maisSint">Mais sintomas</button>') + '<h3>Antes dela</h3>' + chips('cl:aura', K.AURA, c.aura) + '<h3>Piora ao andar ou subir escada?</h3>' + chips('cb:piora', [['sim','Sim'],['nao','Não']], c.piora === true ? 'sim' : c.piora === false ? 'nao' : null) });
  if (k === 'remedio') { const meus = meusRemedios();
    return passoTela({ ...base, t:c.fim ? 'Tomou remédio?' : 'Tomou remédio agora?', dica:'Só registro. Use apenas o que seu médico orientou.', corpo:(c.meds || []).map(m => `<div class="tomado"><span><b>${esc(m.nome)}</b> ${esc(m.dose || '')}</span><input type="datetime-local" data-f="mhora" data-v="${m.id}" aria-label="Horário" value="${local(m.hora)}"><button class="ico" data-a="delmed" data-v="${m.id}" aria-label="Remover">${ico('fecha')}</button></div>`).join('') + (meus.length ? linhas('tomei', meus.map((m, x) => [x, esc(m.nome), esc([m.dose, K.CLASSES[m.classe]].filter(Boolean).join(', '))]), null) : '') + (ui.novoRem || !meus.length ? `<div class="form"><label for="mn">Nome do remédio</label><input id="mn" list="lm" autocomplete="off"><datalist id="lm">${K.REMEDIOS.map(r => `<option value="${r[0]}">`).join('')}</datalist><label for="md">Quanto tomou</label><input id="md" placeholder="Ex.: 1 comprimido"><label for="mc">Tipo</label><select id="mc"><option value="">Descobrir pelo nome</option>${Object.entries(K.CLASSES).map(([a, b]) => `<option value="${a}">${b}</option>`).join('')}</select><button class="lar" data-a="addmed">Adicionar</button></div>` : '<button class="liso" data-a="novoRem">Outro remédio</button>') }); }
  if (k === 'aura') return passoTela({ ...base, t:'O que veio antes da dor?', dica:'Se é a primeira vez, ou se a fraqueza ou a fala não voltam ao normal, procure atendimento.', corpo:linhas('cl:aura', K.AURA, c.aura, true) + (c.aura?.length ? `<label for="am">Durou quantos minutos?</label><input id="am" type="number" inputmode="numeric" min="0" max="600" data-f="auraMin" value="${c.auraMin ?? ''}">` : '') });
  if (k === 'alivio') return passoTela({ ...base, t:'O que aliviou?', corpo:linhas('cl:alivios', K.ALIVIOS, c.alivios, true) });
  if (k === 'impacto') return passoTela({ ...base, t:'Quanto atrapalhou seu dia?', corpo:linhas('cu:impacto', K.IMPACTO, c.impacto) });
  return passoTela({ ...base, t:'Horários e anotações', corpo:`<div class="form"><label for="ci">Começou</label><input id="ci" type="datetime-local" data-f="cini" value="${local(c.inicio)}"><label for="cf">Terminou</label><input id="cf" type="datetime-local" data-f="cfim" value="${c.fim ? local(c.fim) : ''}"><label for="cs">O que você acha que causou?</label><textarea id="cs" data-f="csus">${esc(c.suspeita || '')}</textarea><label for="cn">Anotações</label><textarea id="cn" data-f="cnot">${esc(c.notas || '')}</textarea></div>` });
}
function meusRemedios() { const m = new Map(); for (const r of E.perfil.remedios || []) m.set(r.nome.toLowerCase(), r); for (const x of E.crises.flatMap(c => c.meds || [])) if (!m.has(x.nome.toLowerCase())) m.set(x.nome.toLowerCase(), x); return [...m.values()].slice(0, 6); }
function tFim(id, k) {
  const c = E.crises.find(x => x.id === id); if (!c) return cabeca('Registro não encontrado', 'historico');
  if (k === 'impacto') return passoTela({ voltar:'crise/' + id, i:2, n:3, t:'Quanto atrapalhou?', corpo:linhas('fimImp', K.IMPACTO, c.impacto), sec:['ir','Pular', `fim/${id}/efeito`] });
  if (k === 'efeito') { const p = (c.meds || []); if (p.length) return passoTela({ voltar:`fim/${id}/impacto`, i:3, n:3, t:'O remédio ajudou?', corpo:p.map(m => `<h3>${esc(m.nome)}, ${fhora(m.hora)}</h3><div class="chips">${K.EFEITOS.map(([v, n]) => `<button class="chip" data-a="efeito" data-c="${id}" data-m="${m.id}" data-v="${v}" aria-pressed="${m.efeito === +v}">${n}</button>`).join('')}</div>`).join(''), pri:['ir','Concluir','hoje'] }); return passoTela({ voltar:`fim/${id}/impacto`, i:3, n:3, t:'O que aliviou?', corpo:linhas('cl:alivios', K.ALIVIOS, c.alivios, true), pri:['ir','Concluir','hoje'] }); }
  return passoTela({ voltar:c.fimAuto ? 'hoje' : 'crise/' + id, i:1, n:3, t:c.fimAuto ? `Quando a dor de ${fdiaFrase(M.dia(c.inicio))} passou?` : 'Quando a dor passou?', dica:'Aproximado já serve.', corpo:linhas('acabou', [...fins(c).map(([v, t]) => [v, t[0].toUpperCase() + t.slice(1)]), ...(c.fimAuto ? [['nl','Não lembro']] : [])], null), sec:['ir','Outro horário', `passo/${id}/extra`] });
}
function tCrise(id) {
  const c = E.crises.find(x => x.id === id); if (!c) return cabeca('Registro não encontrado', 'historico');
  if (ui.respirar && !c.fim) return `<div class="passo-tela"><header class="topo"><button class="ico" data-a="respirar" aria-label="Voltar">${ico('volta')}</button></header><h1 style="text-align:center">Acompanhe o círculo</h1><div class="resp"></div><p class="sec" style="text-align:center">Cresce: puxe o ar, 4 segundos.<br>Diminui: solte devagar, 6 segundos.</p></div>`;
  const urg = !c.fim && (c.alarmes || []).some(x => K.ALARMES.find(a => a[0] === x)?.[2]), m = c.mapa || {}, nm = (l, v) => (v || []).map(x => K.nomeDe(l, x)).join(', '), dI = M.dia(c.inicio), p = k => `passo/${id}/${k}`;
  return cabeca(c.fim ? `${fdia(dI)}, ${fhora(c.inicio)}` : 'Crise em andamento', c.fim ? 'historico' : 'hoje') + (urg ? emergencia('Procure atendimento agora') : '')
  + (!c.fim ? `<section><p>Escuro, silêncio, água aos poucos e compressa fria. Remédio, só o que seu médico orientou.</p><div class="fila"><button data-a="respirar">Respirar</button><a class="bt pri" href="#/fim/${id}">A dor passou</a></div></section>` : '')
  + `<a class="mini4" href="#/${p('onde')}" aria-label="Onde dói: editar">${VISTAS.map(([v]) => desenhar_(v, x => m[x] === 2 ? 's2' : m[x] ? 's1' : '')).join('')}</a>
  <section class="lista">${item(p('onde'), 'Onde dói', Object.keys(m).length === TODAS.length ? 'Cabeça toda' : Object.keys(m).map(nomeRegiao).join(', ') || nm(K.LOCAIS, c.local) || 'Não marcado')}${item(p('forca'), 'Força', PALAVRA(c.intensidade), nota(c.intensidade))}${item(p('como'), 'Como é', [nm(K.QUALIDADES, c.qualidade), nm(K.SINTOMAS, c.sintomas)].filter(Boolean).join('; ') || 'Não informado')}${item(p('aura'), 'Antes da dor', nm(K.AURA, c.aura) || 'Nada marcado')}${item(p('remedio'), 'Remédio', (c.meds || []).map(x => `${esc(x.nome)} às ${fhora(x.hora)}${x.efeito != null ? ` (${K.EFEITOS[x.efeito][1].toLowerCase()})` : ''}`).join(', ') || 'Nenhum')}${item(p('alivio'), 'O que aliviou', nm(K.ALIVIOS, c.alivios) || 'Não informado')}${item(p('impacto'), 'Impacto no dia', c.impacto != null ? K.nomeDe(K.IMPACTO, c.impacto) : 'Não informado')}${item(p('alerta'), 'Sinais de alerta', c.alarmes?.length ? c.alarmes.length + ' marcado(s)' : 'Nenhum')}${item(p('extra'), 'Horários e anotações', c.fim ? `Durou ${fdur(M.duracao(c))}` : 'Em andamento')}</section>
  <section class="lista"><h2>Dias antes da crise</h2>${[0,-1].map(n => { const d = M.soma(dI, n); return item(E.dias[d]?.fatores ? `dia/${d}` : `dia/${d}/1`, n ? 'Véspera' : 'Mesmo dia', E.dias[d]?.fatores ? 'Check-in feito' : 'Falta preencher', E.dias[d]?.fatores ? '<em class="ok">✓</em>' : ''); }).join('')}</section><button class="liso perigo" data-a="delcrise">Apagar este registro</button>`;
}
// ---- check-in em 3 telas
const SONO = [['4.5','Menos de 5 h'],['5.5','5 a 6 h'],['6.5','6 a 7 h'],['7.5','7 a 8 h'],['8.5','8 a 9 h'],['9.5','Mais de 9 h']];
// Fatores que aparecem no passo 2 do check-in (tempo, e motivo do estresse quando ele é alto).
const passo2 = x => [...K.TEMPO, ...(x.estresse >= 7 ? K.MOTIVOS : [])];
const vistosDia = d => [...new Set([...frequentes(), ...passo2(d)])];
function frequentes() { const n = {}; for (const d of Object.values(E.dias)) for (const f of d.fatores || []) n[f] = (n[f] || 0) + 1; return [...new Set([...Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 6), ...K.COMUNS])].slice(0, 14); }
function tDia(d, k) {
  if (!/^\d{4}-\d\d-\d\d$/.test(d) || isNaN(M.data(d)) || d > hoje()) d = hoje();
  const x = E.dias[d] || {}, cs = E.crises.filter(c => M.dia(c.inicio) === d), q = d === hoje() ? 'hoje' : d === M.soma(hoje(), -1) ? 'ontem' : 'em ' + fdia(d).slice(0, 5);
  if (k === '1') return passoTela({ voltar:'hoje', i:1, n:3, t:d === hoje() ? 'Como foi a noite?' : `Como foi a noite antes de ${q === 'ontem' ? 'ontem' : fdia(d).slice(0, 5)}?`, corpo:'<h3>Dormiu</h3>' + chips('dv:sono', SONO, x.sono) + '<h3>O sono foi</h3>' + chips('dv:qualSono', [['1','Péssimo'],['2','Ruim'],['3','Mais ou menos'],['4','Bom'],['5','Ótimo']], x.qualSono), pri:['ir','Continuar',`dia/${d}/2`], sec:['ir','Pular',`dia/${d}/2`] });
  const nome = id => [id, K.nomeDe(K.todosFatores, id)], a = E.perfil.sexo === 'F' ? 'a' : 'o';
  if (k === '2') return passoTela({ voltar:`dia/${d}/1`, i:2, n:3, t:`Como foi o dia${q === 'hoje' ? '' : ' ' + q}?`, dica:'Marque o que lembrar. Pode pular o resto.', corpo:'<h3>Cabeça e nervos</h3>' + chips('dv:estresse', [['1','Calmo'],['4','Normal'],['7','Puxado'],['9','Muito estressante']], x.estresse) + (x.estresse >= 7 ? '<h3>Por causa de</h3>' + chips('dl:fatores', K.MOTIVOS.map(nome), x.fatores) : '') + '<h3>Comida</h3>' + chips('dv:comida', [['3','Comi bem'],['2','Normal'],['1','Besteira ou pesada']], x.comida) + '<h3>Movimento</h3>' + chips('dv:mov', [['0',`Fiquei parad${a}`],['1','Andei, me mexi'],['2','Fiz exercício']], x.mov) + '<h3>Tempo lá fora</h3>' + chips('dl:fatores', K.TEMPO.map(nome), x.fatores) + '<h3>Água</h3>' + chips('dv:agua', [['2','Quase nada'],['5','Um pouco'],['8','Bastante']], x.agua) + (E.perfil.ciclo ? '<h3>Ciclo</h3>' + chips('dm', [['1','Estou menstruada']], x.menstruou ? '1' : '') : ''), pri:['ir','Continuar',`dia/${d}/3`], sec:['ir','Pular',`dia/${d}/3`] });
  if (k === '3') { const p2 = passo2(x), ids = new Set([...frequentes(), ...(x.fatores || [])].filter(id => !p2.includes(id)));
    return passoTela({ voltar:`dia/${d}/2`, i:3, n:3, t:'Algo fora do comum?', dica:'Marque só o que aconteceu.', corpo:(x.fatores?.some(z => !p2.includes(z)) ? '' : '<button class="lar" data-a="nada">Nada, dia comum</button>') + (ui.todosF ? K.FATORES.map(([g, l]) => `<h3>${g}</h3>${chips('dl:fatores', l, x.fatores)}`).join('') + '<h3>Sinais no corpo</h3><p class="sec">Podem ser o começo da crise. Não contam como gatilho.</p>' + chips('dl:sinais', K.SINAIS, x.sinais) + `<label for="dn">Anotações</label><textarea id="dn" data-f="dnot">${esc(x.notas || '')}</textarea>` : chips('dl:fatores', [...ids].map(nome), x.fatores) + '<button class="liso" data-a="todosF">Ver a lista completa</button>'), pri:x.fatores?.some(z => !p2.includes(z)) || ui.todosF ? ['fimdia','Concluir'] : null }); }
  const s = (l, v) => (v || []).map(z => K.nomeDe(l, z)).join(', ');
  return cabeca(q === 'hoje' ? 'Hoje' : q === 'ontem' ? 'Ontem' : fdia(d), 'historico') + `<section class="lista"><h2>Dor</h2>${cs.map(c => item('crise/' + c.id, 'Início às ' + fhora(c.inicio), c.fim ? fdur(M.duracao(c)) : 'em andamento', nota(c.intensidade))).join('') || '<p class="sec">Nenhuma crise começou neste dia.</p>'}<button data-a="dorDia" data-v="${d}">Registrar dor</button></section>
  <section class="lista"><h2>Check-in</h2>${item(`dia/${d}/1`, 'Noite', x.sono != null ? (SONO.find(z => +z[0] === x.sono)?.[1] || virg(x.sono) + ' h') : 'Não informado')}${item(`dia/${d}/2`, 'Dia', [x.estresse != null && 'estresse ' + x.estresse + ' de 10', x.comida != null && ['comeu besteira', 'comida normal', 'comeu bem'][x.comida - 1], x.mov != null && [`ficou parad${E.perfil.sexo === 'F' ? 'a' : 'o'}`, 'se mexeu', 'fez exercício'][x.mov], x.agua != null && x.agua + ' copos de água', x.menstruou && 'menstruada'].filter(Boolean).join(', ') || 'Não informado')}${item(`dia/${d}/3`, 'Fora do comum', x.fatores ? s(K.todosFatores, x.fatores) || 'Nada' : 'Não informado')}</section>`;
}
// ---- investigação de saúde
function tSaude(cid, qn) {
  const p = E.perfil;
  if (!cid) return cabeca('Sua saúde', 'mais') + `<p class="sec">Tudo é opcional e fica neste celular. Quanto mais completo, melhor o relatório.</p><section class="lista">${CAPITULOS.map(c => { const [a, b] = progresso(c, p); return item(a === b ? `saude/${c.id}/r` : 'saude/' + c.id, c.nome, a === b ? visiveis(c, p).map(q => textoResposta(q, p)).filter(Boolean).slice(0, 3).map(esc).join('; ') || 'Pulado' : c.tempo, a === b ? '<em class="ok">✓</em>' : `<em class="frac">${a}/${b}</em>`); }).join('')}</section><section class="lista"><h2>Meus remédios de crise</h2>${(p.remedios || []).map((m, i) => `<div class="tomado"><span><b>${esc(m.nome)}</b> ${esc(m.dose)}</span><button class="ico" data-a="delMeu" data-v="${i}" aria-label="Remover">${ico('fecha')}</button></div>`).join('') || '<p class="sec">Ficam a um toque na hora da dor.</p>'}<div class="form"><label for="mn">Nome</label><input id="mn" list="lm" autocomplete="off"><datalist id="lm">${K.REMEDIOS.map(r => `<option value="${r[0]}">`).join('')}</datalist><label for="md">Dose habitual receitada</label><input id="md"><label for="mc">Tipo</label><select id="mc"><option value="">Descobrir pelo nome</option>${Object.entries(K.CLASSES).map(([a, b]) => `<option value="${a}">${b}</option>`).join('')}</select><button class="lar" data-a="addMeu">Adicionar</button></div></section>`;
  const c = CAPITULOS.find(x => x.id === cid); if (!c) return tSaude();
  const vs = visiveis(c, p);
  if (qn === 'r') return cabeca(c.nome, 'saude') + `<section class="lista">${vs.map((q, i) => item(`saude/${cid}/${i}`, q.t, q.tipo === 'corpo' ? [p.altura && p.altura + ' cm', p.peso && virg(p.peso) + ' kg', imc(p) && 'IMC ' + virg(imc(p).toFixed(1))].filter(Boolean).join(', ') || 'Não informado' : q.tipo === 'pressao' ? (p.paSis ? `${p.paSis} por ${p.paDia}` : 'Não informado') : q.tipo === 'exames' ? Object.keys(p.exames || {}).length + ' informado(s)' : esc(textoResposta(q, p)) || 'Não informado')).join('')}</section>`;
  let i = qn == null || qn === '' ? vs.findIndex(q => !respondida(q, p) && !(p.pulou || []).includes(q.id)) : Math.min(+qn || 0, vs.length - 1);
  if (i < 0) i = 0; if (qn == null || qn === '') history.replaceState(null, '', `#/saude/${cid}/${i}`); ui.sq = [cid, i]; const q = vs[i], v = p[q.id];
  const prox = `saude/${cid}/` + (i + 1 < vs.length ? i + 1 : 'fim'), b = { voltar:i ? `saude/${cid}/${i-1}` : 'saude', i:i+1, n:vs.length, t:q.t, dica:q.dica, sec:['pular','Pular'], pri:null };
  if (q.tipo === 'um') return passoTela({ ...b, corpo:linhas('resp', q.op, v), pri:respondida(q, p) ? ['sq','Continuar'] : null });
  if (q.tipo === 'sim') return passoTela({ ...b, corpo:linhas('resp', [['sim','Sim'],['nao','Não']], v === true ? 'sim' : v === false ? 'nao' : null), pri:respondida(q, p) ? ['sq','Continuar'] : null });
  if (q.tipo === 'varios') return passoTela({ ...b, corpo:linhas('resp', q.op, v, true), pri:['sq','Continuar'], sec:v?.length ? null : b.sec });
  if (q.tipo === 'corpo') return passoTela({ ...b, corpo:`<div class="duplo"><div><label for="qa">Altura (cm)</label><input id="qa" inputmode="numeric" maxlength="3" value="${p.altura ?? ''}" placeholder="165"></div><div><label for="qb">Peso (kg)</label><input id="qb" inputmode="decimal" maxlength="5" value="${p.peso != null ? virg(p.peso) : ''}" placeholder="68"></div></div>`, pri:['sq','Continuar'] });
  if (q.tipo === 'pressao') return passoTela({ ...b, corpo:`<div class="duplo"><div><label for="qa">Máxima</label><input id="qa" inputmode="numeric" maxlength="3" value="${p.paSis ?? ''}" placeholder="120"></div><div><label for="qb">Mínima</label><input id="qb" inputmode="numeric" maxlength="3" value="${p.paDia ?? ''}" placeholder="80"></div></div>`, pri:['sq','Continuar'] });
  if (q.tipo === 'exames') return passoTela({ ...b, corpo:EXAMES.map(([k, n]) => { const x = p.exames?.[k]; return `<div class="exame"><div class="cab"><span>${n}</span><div class="seg">${[['normal','Normal'],['alterado','Alterado']].map(([r, t]) => `<button data-a="exame" data-k="${k}" data-v="${r}" aria-pressed="${x?.r === r}">${t}</button>`).join('')}</div></div>${x ? `<div class="duplo"><input data-f="exd" data-v="${k}" type="month" aria-label="Mês de ${n}" value="${x.d || ''}"><input data-f="exv" data-v="${k}" maxlength="120" aria-label="Resultado de ${n}" placeholder="Resultado (opcional)" value="${esc(x.v || '')}"></div>` : ''}</div>`; }).join(''), pri:['sq','Concluir'] });
  return passoTela({ ...b, corpo:`<input id="qa" ${q.tipo === 'num' ? `inputmode="numeric" maxlength="4"` : 'maxlength="300" autocomplete="off"'} aria-label="${q.t}" value="${esc(v ?? '')}">`, pri:['sq','Continuar'] });
}
const tSaudeFim = cid => { const i = CAPITULOS.findIndex(c => c.id === cid), pr = CAPITULOS.slice(i + 1).find(c => progresso(c, E.perfil)[0] < progresso(c, E.perfil)[1]); return `<div class="passo-tela"><header class="topo"><span></span></header><h1>${CAPITULOS[i].nome}: pronto</h1><p class="sec">Dá para mudar quando quiser em Sua saúde.</p><footer><a class="bt liso" href="#/hoje">Parar por aqui</a>${pr ? `<a class="bt pri" href="#/saude/${pr.id}">Próximo: ${pr.nome}</a>` : '<a class="bt pri" href="#/hoje">Ir para o início</a>'}</footer></div>`; };
function tHist() {
  ui.mes ??= hoje().slice(0, 7); const [a, m] = ui.mes.split('-').map(Number), dd = M.diasDeDor(E.crises), n = new Date(a, m, 0).getDate(), p = new Date(a, m-1, 1).getDay();
  const cs = E.crises.filter(c => M.dia(c.inicio).startsWith(ui.mes));
  return cabeca('Histórico') + `<section><div class="cab mes"><button class="ico" data-a="mes" data-v="-1" aria-label="Mês anterior">‹</button><h2>${new Date(a, m-1, 1).toLocaleDateString('pt-BR', { month:'long', year:'numeric' })}</h2><button class="ico" data-a="mes" data-v="1" aria-label="Próximo mês" ${ui.mes >= hoje().slice(0, 7) ? 'disabled style="visibility:hidden"' : ''}>›</button></div>
  <div class="cal">${['D','S','T','Q','Q','S','S'].map(x => `<span class="sem">${x}</span>`).join('')}${'<span></span>'.repeat(p)}${[...Array(n).keys()].map(i => { const d = `${ui.mes}-${String(i+1).padStart(2,'0')}`, v = dd.get(d); return `<button data-a="abreDia" data-v="${d}" ${d > hoje() ? 'disabled' : ''} class="${v ? 'i' + nivelDor(v) : E.dias[d]?.fatores ? 'reg' : ''} ${d === hoje() ? 'hoje' : ''}" aria-label="${fdia(d)}${v ? ', dor ' + v : ''}">${i+1}</button>`; }).join('')}</div>
  <div class="leg"><span><i class="reg"></i>sem dor</span>${['1–2','3–4','5–6','7–8','9–10'].map((t, i) => `<span><i class="i${i+1}"></i>${t}</span>`).join('')}</div></section>
  <section class="lista">${cs.map(c => item('crise/' + c.id, `${fdia(M.dia(c.inicio)).slice(0, 5)}, ${fhora(c.inicio)}`, `${c.fim ? fdur(M.duracao(c)) : 'em andamento'}${c.meds?.length ? ', ' + esc(c.meds.map(m => m.nome).join(', ')) : ''}`, nota(c.intensidade))).join('') || '<p class="sec">Nenhuma crise registrada neste mês.</p>'}</section>`;
}

function blocoGat(e) {
  const g = M.gatilhos(e), f = g.itens.filter(i => ['forte','possivel'].includes(i.nivel)).sort((a, b) => a.p - b.p), pc = x => Math.round(x*100) + '%';
  const neutros = g.itens.filter(i => i.nivel === 'semsinal');
  return `<section><h2>Possíveis gatilhos</h2>${!g.pronto ? `<p>Preciso de 14 dias aproveitáveis. Você tem ${g.totalDias}: ${g.diasCom} com dor e ${g.diasSem} sem dor.</p><p class="sec">Antes disso, qualquer resultado seria chute.</p>` : `<p class="sec">${g.totalDias} dias comparados. ${g.modoForte ? 'Como a dor é muito frequente, comparo dias com dor forte (7+).' : 'Percentual de dias em que uma crise começou.'}${g.diasSem < 10 && !g.modoForte ? ' Há poucos dias sem dor registrados, então leia com cautela.' : ''}</p>${f.map(i => `<div class="gat"><div class="cab"><span>${i.nome}</span><span class="selo">${i.dif < 0 ? 'possível aliado' : i.nivel === 'forte' ? 'sinal forte' : 'sinal possível'}</span></div><div class="barra"><span>com</span><i style="width:${i.r1*100}%"></i><b>${pc(i.r1)}</b></div><div class="barra"><span>sem</span><i class="sem" style="width:${i.r0*100}%"></i><b>${pc(i.r0)}</b></div></div>`).join('') || '<p>Nenhum fator se destacou com segurança até agora.</p>'}${neutros.length ? `<details><summary>Sem sinal até agora<small>${neutros.length}</small></summary><p class="sec">${neutros.map(i => i.nome).join(', ')}.</p></details>` : ''}<p class="sec">Aparecer junto não prova que causa. Não corte alimentos ou remédios só por isto.</p>`}</section>`;
}
function tAnalise() {
  const s = M.suspeitas(E), d = M.dicas(E), de = M.soma(hoje(), -29);
  return cabeca('Análise') + `<section><h2>Pergunte sobre seus registros</h2>${ui.conversa.length ? `<div class="conv">${ui.conversa.map(x => `<div class="fala ${x.eu ? 'eu' : ''}">${esc(x.t)}</div>`).join('')}</div>` : '<p class="sec">O assistente funciona sem internet e só lê o que está neste celular. Não faz diagnóstico nem indica remédio.</p>'}${chips('perg', [['Quais meus gatilhos?','Meus gatilhos'],['Como estou neste mês?','Meu mês'],['O que levar ao médico?','Para o médico'],['Dicas para melhorar hábitos','Dicas']])}<label for="pq" class="sec">Ou escreva</label><div class="fila"><input id="pq" autocomplete="off" style="flex:3"><button class="pri" data-a="perguntar">Enviar</button></div></section>
  ${blocoGat(E)}
  <section><h2>Padrões para conversar com o médico</h2>${s.map(cartaoSus).join('') || '<p class="sec">Nada se destacou. Quanto mais completo o registro da crise, melhor.</p>'}<p class="sec" style="margin-top:10px">São suspeitas para orientar a consulta, não um diagnóstico.</p></section>
  ${d.length ? `<section><h2>Dicas</h2>${d.map(x => `<p>${x}</p>`).join('')}</section>` : ''}
  <section><h2>Intensidade, 30 dias</h2>${grafico(M.resumo(E, de, hoje()), de, hoje())}<p class="sec" id="dica">Toque em uma barra para ver o dia.</p></section>`;
}
const periodo = () => `<div class="fila nimp" style="margin-bottom:12px">${[30,90,180].map(n => `<button class="chip" data-a="per" data-v="${n}" aria-pressed="${ui.dias === n}">${n} dias</button>`).join('')}</div>`;
const tRel = () => cabeca('Relatório') + periodo() + `<div class="fila nimp" style="margin-bottom:12px"><button class="pri" data-a="imprimir">Salvar em PDF</button><button data-a="enviar">Enviar ao médico</button></div><p class="sec nimp">“Enviar” gera um arquivo protegido por senha, que o médico abre no Modo médico. Passe a senha por outro caminho, como telefone ou pessoalmente.</p>${relatorio(E, ui.dias)}`;
const COMPART = '<svg class="compart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const cartaoInstalar = () => instalado() || instalou || localStorage.getItem('tregua-sem-instalar') || !(pedidoInst || ehIOS()) ? ''
  : `<section class="instalar"><h2>Instale o Trégua no celular</h2><p class="sec">Ele passa a abrir direto da tela inicial, como qualquer app, e funciona sem internet.</p><div class="fila">${pedidoInst ? '<button class="pri" data-a="instalar">Instalar</button>' : '<a class="bt pri" href="#/instalar">Ver como</a>'}<button data-a="semInstalar">Agora não</button></div></section>`;
function tInstalar() {
  const corpo = instalou ? '<p><b>Pronto.</b> O ícone do Trégua está indo para a tela inicial. Daqui em diante, abra o app por ele.</p>'
    : instalado() ? '<p>O Trégua já está instalado neste celular. Abra pelo ícone na tela inicial.</p>'
    : pedidoInst ? '<p>Toque no botão e confirme. O ícone do Trégua aparece na tela inicial, e o app passa a abrir direto, sem passar pelo site.</p><button class="pri lar" data-a="instalar">Instalar o Trégua</button>'
    : ehIOS() ? `<p>No iPhone, a Apple não deixa um site se instalar sozinho. São 3 toques no Safari:</p><ol class="passos"><li>Toque em <b>Compartilhar</b> ${COMPART}, o quadrado com uma seta para cima, na barra do Safari.</li><li>Role a lista e toque em <b>Adicionar à Tela de Início</b>.</li><li>Toque em <b>Adicionar</b>, no canto de cima.</li></ol><p class="sec">Depois, abra o Trégua pelo ícone na tela inicial.</p>`
    : '<p>Dá para instalar pelo menu do navegador:</p><ol class="passos"><li>Toque no menu de <b>três pontinhos</b>, no canto de cima.</li><li>Escolha <b>Instalar aplicativo</b> ou <b>Adicionar à tela inicial</b>.</li></ol><p class="sec">No Android, o Chrome instala com um toque.</p>';
  return cabeca('Instalar no celular', 'mais') + `<section>${corpo}</section>`;
}
const tMais = () => cabeca('Perfil e ajustes', 'hoje') + `<section class="lista">${item('saude', 'Sua saúde', 'Corpo, rotina, condições, exames e remédios')}${item('lembretes', 'Lembretes', 'Água, sono, refeições, preventivo')}${item('medico', 'Modo médico', 'Acompanhar vários pacientes')}${item('dados', 'Dados e aparência', 'Cópia, clima, tema')}${instalado() ? '' : item('instalar', 'Instalar no celular', 'Abrir direto da tela inicial')}${item('apoie', 'Apoie o Trégua', 'Gratuito e sem anúncios no seu diário')}${item('sobre', 'Sobre e privacidade', 'Limites do aplicativo')}</section>`;

const SUG = [['07:00','Acordar no mesmo horário'],['08:00','Café da manhã'],['10:00','Copo de água'],['12:30','Almoçar sem pular'],['15:00','Água e pausa das telas'],['16:30','Lanche leve'],['18:00','Caminhada ou alongamento do pescoço'],['21:00','Check-in do dia'],['22:00','Diminuir luz e telas'],['08:30','Remédio preventivo (se o médico receitou)']];
const tLem = () => cabeca('Lembretes', 'mais') + `<section>${E.lembretes.length ? [...E.lembretes].sort((a, b) => a.hora < b.hora ? -1 : 1).map(l => `<div style="display:flex;align-items:center"><label class="marca" style="flex:1"><input type="checkbox" data-f="lat" data-v="${l.id}" ${l.ativo ? 'checked' : ''}><span>${l.hora} · ${esc(l.texto)}</span></label><button class="ico perigo" data-a="dellem" data-v="${l.id}" aria-label="Remover">×</button></div>`).join('') : '<p class="sec">Escolha uma sugestão ou crie o seu.</p>'}<label for="lt">Lembrete</label><input id="lt" maxlength="120"><label for="lh">Horário</label><input id="lh" type="time" value="08:00"><button class="pri lar" style="margin-top:12px" data-a="addlem">Adicionar</button></section>
  <section><h2>Sugestões</h2>${chips('sug', SUG.filter(s => !E.lembretes.some(l => l.texto === s[1])).map(s => [s.join('|'), `${s[0]} ${s[1]}`]), [])}</section>
  <section><h2>Receber no celular</h2><p class="sec">Com o Trégua aberto, ele avisa na hora. Para avisos com o aplicativo fechado, envie os lembretes para a agenda do celular.</p><div class="fila"><button data-a="notif">Permitir avisos</button><button data-a="ics" ${E.lembretes.length ? '' : 'disabled'}>Enviar para a agenda</button></div></section>`;
const tMed = id => {
  const p = E.pacientes.find(x => x.id === id);
  if (p) return cabeca(esc(p.dados.perfil.nome || 'Paciente'), 'medico') + `<p class="sec nimp">Dados recebidos em ${fdia(M.dia(p.em))}.${p.exemplo ? ' Pessoa fictícia.' : ''}</p>` + periodo() + `<button class="lar nimp" style="margin-bottom:12px" data-a="imprimir">Salvar em PDF</button>${relatorio(p.dados, ui.dias)}<button class="liso perigo nimp" data-a="delpac" data-v="${p.id}">Remover paciente deste aparelho</button>`;
  return cabeca('Modo médico', 'mais') + `<section><p>Importe o arquivo que o paciente enviou e veja o relatório dele. Um novo envio da mesma pessoa atualiza os dados.</p><div class="fila"><button class="pri" data-a="importar" data-v="paciente">Importar paciente</button><button data-a="exemplo">Ver exemplo</button></div></section>${E.pacientes.map(x => { const r = M.resumo(x.dados, M.soma(hoje(), -29), hoje()), a = M.suspeitas(x.dados).filter(s => ['alarme','excesso','frequente','estrogenio'].includes(s.id)).length; return `<a class="bt item" href="#/medico/${x.id}"><span class="nota i${nivelDor(r.diasDor/3)}">${r.diasDor}</span><span><b>${esc(x.dados.perfil.nome || 'Paciente')}</b><br><small>dias com dor em 30${a ? ` · ${a} ponto(s) de atenção` : ''}</small></span></a>`; }).join('')}<p class="sec">Os dados importados ficam neste aparelho. É um apoio, não um prontuário.</p>`;
};
const tDados = () => cabeca('Dados e aparência', 'mais') + `<section><h2>Cópia de segurança</h2><p class="sec">${E.cfg.backupEm ? 'Última cópia: ' + fdia(M.dia(E.cfg.backupEm)) + '.' : 'Você ainda não fez uma cópia.'} Se o celular for perdido ou os dados do navegador forem limpos, só a cópia recupera. O arquivo é protegido por uma senha que você cria.</p><div class="fila"><button class="pri" data-a="backup">Salvar cópia</button><button data-a="importar" data-v="restaurar">Restaurar</button><button data-a="csv">Planilha (CSV)</button></div></section>
  <section><h2>Clima</h2><p class="sec">Pressão do ar, calor e umidade podem participar das crises. Ao ativar, o aplicativo envia sua posição aproximada (cerca de 10 km) ao serviço gratuito Open-Meteo. Nenhum dado de saúde é enviado.</p><label class="marca"><input type="checkbox" data-f="clima" ${E.cfg.clima ? 'checked' : ''}><span>Analisar clima${E.cfg.climaEm ? ' (atualizado em ' + fdia(E.cfg.climaEm) + ')' : ''}</span></label></section>
  <section><h2>Aparência</h2>${chips('tema', [['auto','Como o celular'],['claro','Claro'],['escuro','Escuro']], E.cfg.tema)}<p class="sec" style="margin-top:8px">Durante uma crise, a tela escurece sozinha.</p></section><section><h2>Apagar</h2><button class="perigo" data-a="apagar">Apagar todos os dados</button></section>`;
const tSenha = tipo => passoTela({ voltar:tipo === 'copia' ? 'dados' : 'relatorio', i:1, n:1, t:tipo === 'copia' ? 'Senha da cópia' : 'Senha do arquivo para o médico', dica:tipo === 'copia' ? 'Sem ela, ninguém abre a cópia, nem você. Anote em lugar seguro.' : 'Passe a senha ao médico por outro caminho (telefone ou pessoalmente), nunca junto com o arquivo.', corpo:`<div class="form"><label for="s1">Senha (8 ou mais caracteres)</label><input id="s1" type="password" autocomplete="new-password" minlength="8"><label for="s2">Repita a senha</label><input id="s2" type="password" autocomplete="new-password"></div>`, pri:['gerar', 'Gerar arquivo', tipo] });
const tAbrir = () => ui.pendente ? passoTela({ voltar:ui.importa === 'restaurar' ? 'dados' : 'medico', i:1, n:1, t:'Senha do arquivo', dica:ui.pendente.tipo === 'copia' ? 'A senha criada quando a cópia foi salva.' : 'A senha que o paciente passou.', corpo:'<div class="form"><label for="s1">Senha</label><input id="s1" type="password" autocomplete="current-password"></div>', pri:['abrirArq', 'Abrir'] }) : cabeca('Nenhum arquivo aberto', 'mais');
function velocidade() {
  const inst = matchMedia('(display-mode: standalone)').matches ? 'app instalado' : 'navegador', off = navigator.serviceWorker?.controller ? 'funciona sem internet' : 'sem modo offline';
  const so = (navigator.userAgent.match(/Android [\d.]+/) || [''])[0], cr = (navigator.userAgent.match(/Chrome\/(\d+)/) || [])[1], hw = [navigator.hardwareConcurrency && navigator.hardwareConcurrency + ' núcleos', navigator.deviceMemory && navigator.deviceMemory + ' GB'].filter(Boolean).join(', ');
  const v = VEL.filter(x => x.tela !== 'sobre'), med = v.length && Math.round(v.reduce((s, x) => s + x.total, 0) / v.length), pior = v.length && Math.max(...v.map(x => x.total));
  return `<section><h2>Velocidade</h2><p class="sec">Versão ${VERSAO} · ${inst} · ${off}${so ? ' · ' + so : ''}${cr ? ' · Chrome ' + cr : ''}${hw ? ' · ' + hw : ''}</p>${v.length ? `<p>Últimos ${v.length} toques: média de ${med} ms, o mais lento ${pior} ms. Até 100 ms parece instantâneo.</p><p class="sec">${v.slice(-12).map(x => `${esc(x.tela)} ${x.total} ms (app ${x.des})`).join(' · ')}</p>` : '<p class="sec">Use o app por alguns minutos e volte aqui. Os tempos de resposta dos últimos toques aparecem nesta parte.</p>'}</section>`;
}
// Apoie o Trégua: a mesma lista para todo mundo, sem usar nenhum dado de saúde (PLANO-APOIE.md, seção 3).
function tApoie() {
  const canais = AP.CANAIS.filter(c => c.url);
  return cabeca('Apoie o Trégua', 'mais') + `<section><h2>O Trégua é gratuito</h2><p>Não tem conta, não tem anúncio no seu diário e não coleta seus dados. Tudo o que você registra fica <b>somente neste aparelho</b> e funciona sem internet.</p><p>Para continuar assim, o Trégua tem canais de promoções no WhatsApp e no Telegram. Se você entrar e comprar por lá, o Trégua recebe uma comissão da loja, e <b>você não paga nada a mais por isso</b>.</p></section>`
  + (!canais.length ? '<section><p class="sec">Em breve, os canais de promoções aparecem aqui.</p></section>'
    : `<section class="lista"><h2>Promoções no seu celular</h2><p class="sec">Entre no canal para receber promoções. É opcional e você sai quando quiser.</p><p class="publi"><b>Publicidade.</b> As ofertas dos canais são de lojas parceiras, com links de afiliados: o Trégua recebe uma comissão se você comprar. São itens de conforto e rotina, nunca remédio ou tratamento, e nenhum substitui o seu médico.</p>${navigator.onLine ? '' : '<p class="sec">Sem internet agora. Os links abrem quando você estiver conectado.</p>'}${canais.map(c => ext(c.url, esc(c.nome))).join('')}</section>`);
}
const tSobre = () => cabeca('Sobre e privacidade', 'mais') + `<section><h2>O que o Trégua faz</h2><p>Organiza seus registros, procura associações com possíveis gatilhos e prepara um relatório para a consulta.</p><h2>O que ele não faz</h2><p>Não diagnostica, não indica remédio ou dose e não substitui o médico. As suspeitas usam uma versão simplificada da classificação internacional de cefaleias (ICHD-3).</p></section><section><h2>Seus dados</h2><p>Ficam neste aparelho. Não há conta nem rastreamento. Só o clima, se você ativar, usa a internet.</p><h2>Ofertas</h2><p>Na tela "Apoie o Trégua" há links para canais de promoções no WhatsApp e no Telegram. As ofertas desses canais são publicidade de lojas parceiras. Ao tocar num deles, você sai do Trégua e vai para o WhatsApp ou o Telegram, que têm a própria política de privacidade. O Trégua nunca envia seus registros para ninguém.</p></section>${velocidade()}${emergencia('Quando não esperar')}<section><p>Ligue 192 se a dor for súbita e explosiva, a pior da vida, ou vier com fraqueza, confusão, desmaio, convulsão, perda de visão, febre com nuca rígida, ou depois de bater a cabeça. Em sofrimento emocional, ligue 188 (CVV).</p></section><section class="lista">${item('apoie', 'Apoie o Trégua', 'Gratuito e sem anúncios no seu diário')}</section>`;
const tBoas = () => `<div class="hero boas"><img src="icones/simbolo.svg" alt="" width="72" height="72"><h1>Trégua</h1><p>O diário da dor de cabeça que não cansa.</p></div><section><p>Ele <b>não faz diagnóstico</b> e não substitui atendimento. Em dor súbita e explosiva, fraqueza, confusão, desmaio ou febre com nuca rígida, ligue 192.</p><p>Seus registros ficam somente neste aparelho. Você pode apagar tudo quando quiser.</p></section><button class="pri lar" data-a="aceitar">Começar</button>`;

const ABAS = [['hoje','Hoje','hoje'],['historico','Histórico','hist'],['nova','',''],['analise','Análise','analise'],['relatorio','Relatório','rel']];
let rotaAnt = '', navAnt = '';
// Mantenha igual ao número em sw.js.
const VERSAO = 8;
// Tempos de resposta dos últimos toques, para a tela Sobre (fica só na memória).
const VEL = []; let ultDes = 0, atualizar = false;
try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.name === 'click') { VEL.push({ tela:rota()[0] || 'hoje', total:Math.round(e.duration), des:ultDes }); if (VEL.length > 30) VEL.shift(); } }).observe({ type:'event', durationThreshold:16 }); } catch {}
// Atualiza a tela aproveitando o que já está nela: só muda texto, atributos e itens diferentes.
function morph(de, para) {
  const a = [...de.childNodes], b = [...para.childNodes];
  b.forEach((n, i) => {
    const o = a[i];
    if (!o) return de.appendChild(n);
    if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || (n.nodeType === 1 && o.id !== n.id)) return de.replaceChild(n, o);
    if (n.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
    for (const { name } of [...o.attributes]) if (!n.hasAttribute(name)) o.removeAttribute(name);
    for (const { name, value } of n.attributes) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
    const campo = /^(INPUT|TEXTAREA|SELECT)$/.test(o.nodeName), livre = o !== document.activeElement;
    if (o.nodeName !== 'INPUT' && o.nodeName !== 'TEXTAREA') morph(o, n);
    if (campo && livre) { if (o.type === 'checkbox' || o.type === 'radio') o.checked = n.checked; else if (o.value !== n.value) o.value = n.value; }
  });
  for (let i = a.length - 1; i >= b.length; i--) a[i].remove();
}
function desenhar() {
  const t0 = performance.now(); desenhar_real(); ultDes = Math.round(performance.now() - t0);
}
function desenhar_real() {
  const [r, a, b, c] = rota();
  if (atualizar && ['', 'hoje', 'historico', 'analise', 'relatorio', 'mais', undefined].includes(r)) { atualizar = false; location.reload(); return; }
  if (E.perfil.aceite) fecharVencidas();
  const f = { hoje:() => tHoje(E), nova:tNova, passo:() => tPasso(a, b, c), fim:() => tFim(a, b), crise:() => tCrise(a), dia:() => tDia(a || hoje(), b), historico:tHist, analise:tAnalise, relatorio:tRel, mais:tMais, saude:() => b === 'fim' ? tSaudeFim(a) : tSaude(a, b), lembretes:tLem, medico:() => tMed(a), dados:tDados, senha:() => tSenha(a), abrir:tAbrir, apoie:tApoie, instalar:tInstalar, sobre:tSobre }[r || 'hoje'] || (() => tHoje(E));
  const chave = location.hash, y = scrollY, nova = chave !== rotaAnt;
  if (nova) { ui.respirar = ui.maisSint = ui.todosF = ui.novoRem = ui.dif = false; ui.vista = 'frente'; if (r !== 'nova') ui.nova = null; }
  const boas = !E.perfil.aceite, html = boas ? tBoas() : f();
  if (nova) tela.innerHTML = html; else { const n = document.createElement('div'); n.innerHTML = html; morph(tela, n); }
  const foco = boas || !!$('.passo-tela'); $('#abas').style.display = foco ? 'none' : ''; document.body.classList.toggle('foco', foco && !boas);
  const ativa = { dia:'hoje', crise:'historico' }[r] || r || 'hoje';
  const nav = ABAS.map(([id, n, i]) => id === 'nova' ? `<a class="mais-dor" href="#/nova" aria-label="Registrar dor"><b>+</b></a>` : `<a href="#/${id}" ${ativa === id ? 'aria-current="page"' : ''}>${ico(i)}${n}</a>`).join('');
  if (nav !== navAnt) { $('#abas').innerHTML = nav; navAnt = nav; }
  const cl = document.documentElement, tema = E.cfg.tema === 'auto' ? undefined : E.cfg.tema; if (cl.dataset.tema !== tema) tema ? cl.dataset.tema = tema : cl.removeAttribute('data-tema');
  cl.classList.toggle('crise', !boas && (['nova','fim'].includes(r) || (!!aberta() && ['', 'hoje', 'crise', 'passo', undefined].includes(r))));
  if (nova) { scrollTo(0, 0); rotaAnt = location.hash; } else if (scrollY !== y) scrollTo(0, y);
  ligarPersiana();
}
// Persiana: arrastar, tocar ou usar as setas do teclado.
function ligarPersiana() {
  const j = $('#persiana'); if (!j) return;
  const por = n => { n = Math.max(1, Math.min(10, n)); if (n === +j.getAttribute('aria-valuenow')) return; if (rota()[0] === 'nova') ui.nova.i = n; else criseAtual().intensidade = n; j.style.setProperty('--n', n); j.style.setProperty('--o', (n >= 9 ? 34 : 2) + 'px'); j.setAttribute('aria-valuenow', n); j.setAttribute('aria-valuetext', PALAVRA(n)); $('.leitura b').textContent = n; $('.leitura span').textContent = PALAVRA(n); };
  const de = e => { const r = j.getBoundingClientRect(); por(Math.ceil((e.clientY - r.top) / r.height * 10)); };
  let on = false;
  j.onpointerdown = e => { on = true; j.classList.add('arr'); try { j.setPointerCapture(e.pointerId); } catch {} de(e); }; j.onpointermove = e => on && de(e);
  j.onpointerup = j.onpointercancel = () => { on = false; j.classList.remove('arr'); if (rota()[0] !== 'nova') salvar(); };
  j.onkeydown = e => { const d = { ArrowDown:1, ArrowRight:1, ArrowUp:-1, ArrowLeft:-1 }[e.key]; if (!d) return; e.preventDefault(); por((+j.getAttribute('aria-valuenow') || 0) + d); if (rota()[0] !== 'nova') salvar(); };
}

const alterna = (l, v) => l?.includes(v) ? l.filter(x => x !== v) : [...(l || []), v];
const criseAtual = () => E.crises.find(c => c.id === rota()[1]);
const diaAtual = () => { const d = rota()[1] || hoje(); return E.dias[d] ??= {}; };
const ordenar = () => E.crises.sort((a, b) => b.inicio - a.inicio);
function proxima() { const [cid, i] = ui.sq, n = visiveis(CAPITULOS.find(c => c.id === cid), E.perfil).length; ir(`saude/${cid}/${i + 1 < n ? i + 1 : 'fim'}`); }
function lerRemedio() {
  const nome = $('#mn').value.trim().slice(0, 80), lc = nome.toLowerCase(); if (!nome) return aviso('Informe o nome do remédio.');
  const con = [...K.REMEDIOS].sort((a, b) => b[0].length - a[0].length).find(r => lc.startsWith(r[0].toLowerCase())), us = E.crises.flatMap(x => x.meds || []).find(m => m.nome.toLowerCase() === lc);
  const classe = $('#mc').value || us?.classe || con?.[1]; if (!classe) return aviso('Não conheço esse nome. Escolha o tipo (está na caixa ou na bula).');
  return { nome, classe, dose:$('#md').value.trim().slice(0, 60) };
}
const dataHora = v => { const t = new Date(v).getTime(); return isNaN(t) ? null : t; };
const baixar = (nome, txt, tipo) => { const u = URL.createObjectURL(new Blob([txt], { type:tipo })), a = document.createElement('a'); a.href = u; a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(u), 10000); };
const pacote = completo => JSON.stringify({ app:'tregua', tipo:completo ? 'copia' : 'paciente', dados:completo ? E : { perfil:E.perfil, dias:E.dias, crises:E.crises, clima:E.clima } });

const A = {
  ir:v => ir(v),
  aceitar() { E.perfil.aceite = Date.now(); salvar(); navigator.storage?.persist?.(); ir(location.hash === '#/instalar' ? 'instalar' : 'saude/voce'); },
  async instalar() { const p = pedidoInst; if (!p) return; p.prompt(); const r = await p.userChoice.catch(() => ({})); pedidoInst = null; if (r.outcome === 'accepted') instalou = true; desenhar(); },
  semInstalar() { localStorage.setItem('tregua-sem-instalar', '1'); },
  nq(v) { ui.nova.quando = v; if (v === 'acordar') ui.nova.hora = hoje() + 'T07:00'; if (v === 'outro') ui.nova.hora = null; },
  mesma(v) { const c = aberta(); if (v === 'sim') { c.ate = Date.now(); salvar(); return ir('crise/' + c.id); } c.fim = +v; salvar(); },
  mesmaAnt(v) { const c = pendente(); if (!c) return; if (v === 'sim') { reabrir(c); aviso('Certo, continua a mesma dor.'); return ir('crise/' + c.id); } c.fimAuto = 2; salvar(); },
  continua(id) { const c = E.crises.find(x => x.id === id); if (!c || aberta()) return; reabrir(c); aviso('Certo. Quando passar, toque em “A dor passou”.'); },
  criar() {
    const n = ui.nova; if (!n.i) return aviso('Baixe a persiana até a força da dor.');
    const t = ['outro','acordar'].includes(n.quando) ? dataHora($('#nh').value) : Date.now() - n.quando * 60e3;
    if (!t || t > Date.now() + 60e3) return aviso('Confira o horário de início.');
    const c = { id:D.uid(), inicio:t, fim:null, intensidade:n.i, mapa:{}, alarmes:[], meds:[] }; E.crises.push(c); ordenar(); salvar(); ir(`passo/${c.id}/alerta/n`);
  },
  dif(v) { if (v === 'sim') ui.dif = true; else { const r = rota(); criseAtual().alarmes = []; salvar(); ir(r[3] === 'n' ? `passo/${r[1]}/onde/n` : `crise/${r[1]}`); } },
  vista(v) { ui.vista = v; },
  regiao(v) { const c = criseAtual(), m = c.mapa ??= {}; m[v] = ((m[v] || 0) + 1) % 3; if (!m[v]) delete m[v]; derivar(c); salvar(); },
  todaCab() { const c = criseAtual(); c.mapa = Object.fromEntries(TODAS.map(k => [k, 1])); derivar(c); salvar(); },
  limpaMapa() { const c = criseAtual(); c.mapa = {}; derivar(c); salvar(); },
  igual(v) { const c = criseAtual(), u = ultima(c); if (!u) return; if (v === 'mapa') { c.mapa = { ...u.mapa }; derivar(c); } else { for (const k of ['qualidade','sintomas','aura']) c[k] = [...(u[k] || [])]; c.piora = u.piora; } salvar(); aviso('Copiado. Ajuste o que mudou.'); },
  maisSint() { ui.maisSint = true; }, novoRem() { ui.novoRem = true; }, todosF() { ui.todosF = true; },
  tomei(v) { const c = criseAtual(), m = meusRemedios()[v]; c.meds.push({ id:D.uid(), nome:m.nome, classe:m.classe, dose:m.dose || '', hora:c.fim ? c.inicio : Date.now() }); salvar(); aviso('Registrado. Ajuste a hora se precisar.'); },
  addmed() { const r = lerRemedio(); if (!r) return false; const c = criseAtual(); c.meds.push({ id:D.uid(), ...r, hora:c.fim ? c.inicio : Date.now() }); ui.novoRem = false; salvar(); },
  addMeu() { const r = lerRemedio(); if (!r) return false; (E.perfil.remedios ??= []).push(r); salvar(); },
  delMeu(v) { E.perfil.remedios.splice(+v, 1); salvar(); },
  delmed(v) { const c = criseAtual(); c.meds = c.meds.filter(m => m.id !== v); salvar(); },
  acabou(v) { const c = criseAtual(); if (v === 'nl') c.fimAuto = 2; else { c.fim = +v; delete c.fimAuto; } salvar(); ir(`fim/${c.id}/impacto`); },
  fimImp(v) { const c = criseAtual(); c.impacto = v; salvar(); ir(`fim/${c.id}/efeito`); },
  efeito(v, b) { const m = E.crises.find(c => c.id === b.dataset.c).meds.find(m => m.id === b.dataset.m); m.efeito = +v; salvar(); },
  respirar() { ui.respirar = !ui.respirar; },
  dorDia(d) { if (d === hoje()) return ir('nova'); const t = dataHora(d + 'T12:00'), c = { id:D.uid(), inicio:t, fim:t + 4*3600e3, intensidade:5, mapa:{}, alarmes:[], meds:[] }; E.crises.push(c); ordenar(); salvar(); aviso('Confira força e horários.'); ir('crise/' + c.id); },
  delcrise() { if (!confirm('Apagar este registro? Não dá para desfazer.')) return; E.crises = E.crises.filter(c => c.id !== rota()[1]); salvar(); ir('historico'); },
  dm() { const d = diaAtual(); d.menstruou = !d.menstruou; salvar(); },
  nada() { const d = diaAtual(), p2 = passo2(d); d.fatores = (d.fatores || []).filter(z => p2.includes(z)); d.vistos = ui.todosF ? undefined : vistosDia(d); salvar(); aviso('Check-in salvo.'); ir('hoje'); },
  fimdia() { const d = diaAtual(); d.fatores ??= []; d.vistos = ui.todosF ? undefined : vistosDia(d); salvar(); aviso('Check-in salvo.'); ir('hoje'); },
  mes(v) { const [a, m] = ui.mes.split('-').map(Number); ui.mes = M.dia(new Date(a, m - 1 + +v, 15).getTime()).slice(0, 7); },
  abreDia:d => ir('dia/' + d),
  resp(v) { const [cid, i] = ui.sq, q = visiveis(CAPITULOS.find(c => c.id === cid), E.perfil)[i], p = E.perfil;
    if (q.tipo === 'varios') { const nulo = ['nenhum','nenhuma','nada','bom']; p[q.id] = nulo.includes(v) ? alterna(p[q.id]?.includes(v) ? [v] : [], v) : alterna((p[q.id] || []).filter(x => !nulo.includes(x)), v); salvar(); return; }
    p[q.id] = q.tipo === 'sim' ? v === 'sim' : q.numero ? +v : v; salvar(); proxima(); },
  sq() { const [cid, i] = ui.sq, q = visiveis(CAPITULOS.find(c => c.id === cid), E.perfil)[i], p = E.perfil, n = id => { const v = $(id).value.trim().replace(',', '.'); return v === '' ? undefined : +v; };
    const ok = (v, a, b) => v === undefined || (v >= a && v <= b);
    if (q.tipo === 'corpo') { let a = n('#qa'), k = n('#qb'); if (a < 3) a = Math.round(a * 100); if (!ok(a, 50, 250) || !ok(k, 10, 400)) return aviso('Confira altura e peso.'), false; p.altura = a; p.peso = k; }
    else if (q.tipo === 'pressao') { let a = n('#qa'), k = n('#qb'); if (a && a < 30) a *= 10; if (k && k < 20) k *= 10; if ((a === undefined) !== (k === undefined) || !ok(a, 50, 300) || !ok(k, 30, 200) || k >= a) return aviso('Confira a pressão. Ex.: 120 e 80.'), false; p.paSis = a; p.paDia = k; }
    else if (q.tipo === 'num') { const a = n('#qa'); if (!ok(a, q.min, q.max)) return aviso('Confira o número.'), false; p[q.id] = a; }
    else if (q.tipo === 'texto') p[q.id] = $('#qa').value.trim();
    if (!respondida(q, p)) p.pulou = [...new Set([...(p.pulou || []), q.id])]; salvar(); proxima(); },
  pular() { const [cid, i] = ui.sq, q = visiveis(CAPITULOS.find(c => c.id === cid), E.perfil)[i]; E.perfil.pulou = [...new Set([...(E.perfil.pulou || []), q.id])]; salvar(); proxima(); },
  exame(v, b) { const x = E.perfil.exames ??= {}, k = b.dataset.k; if (x[k]?.r === v) delete x[k]; else x[k] = { ...x[k], r:v }; salvar(); desenhar(); return false; },
  perg(v) { ui.conversa = [...ui.conversa.slice(-4), { eu:1, t:v }, { t:M.responder(v, E) }]; },
  perguntar() { const v = $('#pq').value.trim(); if (v) A.perg(v.slice(0, 300)); },
  per(v) { ui.dias = +v; }, imprimir() { const t = document.title; document.title = 'Relatorio de cefaleia ' + hoje(); window.print(); document.title = t; return false; },
  enviar() { if (!disponivel()) return aviso('Use o app instalado (endereço https) para gerar arquivos protegidos.'), false; ir('senha/paciente'); },
  backup() { if (!disponivel()) return aviso('Use o app instalado (endereço https) para gerar arquivos protegidos.'), false; ir('senha/copia'); },
  async gerar(tipo) {
    const a = $('#s1').value, b = $('#s2').value;
    if (a.length < 8) return aviso('Use pelo menos 8 caracteres.'); if (a !== b) return aviso('As senhas não são iguais.');
    const txt = await cifrar(pacote(tipo === 'copia'), a, tipo), nome = `tregua-${tipo}-${hoje()}.json`;
    if (tipo === 'copia') { E.cfg.backupEm = Date.now(); salvar(); baixar(nome, txt, 'application/json'); aviso('Cópia protegida salva em Downloads.'); return ir('dados'); }
    const f = new File([txt], nome, { type:'application/json' });
    try { if (navigator.canShare?.({ files:[f] })) { await navigator.share({ files:[f], title:'Registros de cefaleia' }); return ir('relatorio'); } } catch (e) { if (e.name === 'AbortError') return; }
    baixar(nome, txt, 'application/json'); aviso('Arquivo protegido salvo em Downloads.'); ir('relatorio');
  },
  async abrirArq() {
    const j = ui.pendente; if (!j) return;
    try { const d = JSON.parse(await decifrar(j.cifra, $('#s1').value)); if (d.app !== 'tregua' || d.tipo !== j.tipo || !d.dados) throw new Error('formato'); ui.pendente = null; await aplicarArquivo(d.tipo, d.dados); }
    catch (e) { aviso(e.message === 'senha' ? 'Senha incorreta.' : 'Arquivo danificado.'); }
  },
  csv() { baixar(`tregua-${hoje()}.csv`, csv(E), 'text/csv'); },
  importar(v) { ui.importa = v; $('#arquivo').click(); return false; },
  exemplo() { let p = E.pacientes.find(x => x.exemplo); if (!p) { p = { id:D.uid(), em:Date.now(), dados:null, exemplo:true }; E.pacientes.push(p); } p.dados = D.exemplo(); salvar(); ir('medico/' + p.id); },
  delpac(v) { if (!confirm('Remover este paciente do aparelho?')) return; E.pacientes = E.pacientes.filter(p => p.id !== v); salvar(); ir('medico'); },
  addlem() { const t = $('#lt').value.trim(), h = $('#lh').value; if (!t || !h) return aviso('Preencha o lembrete e o horário.'), false; E.lembretes.push({ id:D.uid(), texto:t, hora:h, ativo:true }); salvar(); },
  sug(v) { const [h, t] = v.split('|'); E.lembretes.push({ id:D.uid(), texto:t, hora:h, ativo:true }); salvar(); }, dellem(v) { E.lembretes = E.lembretes.filter(l => l.id !== v); salvar(); },
  async notif() { if (!('Notification' in window) || !isSecureContext) return aviso('Avisos exigem o app instalado por endereço seguro. Use a agenda.'); aviso(await Notification.requestPermission() === 'granted' ? 'Avisos permitidos.' : 'Avisos não permitidos.'); },
  ics() { baixar('tregua-lembretes.ics', D.ics(E.lembretes), 'text/calendar'); aviso('Abra o arquivo baixado para adicionar à agenda.'); },
  tema(v) { E.cfg.tema = v; salvar(); },
  apagar() { if (!confirm('Apagar todos os registros, perfil e pacientes deste aparelho? Não dá para desfazer.')) return; E = D.vazio(); ui.conversa = []; salvar(); ir('hoje'); },
};
document.addEventListener('click', ev => {
  const r = ev.target.closest('[data-dica]'); if (r && $('#dica')) $('#dica').textContent = r.dataset.dica;
  const b = ev.target.closest('[data-a]'); if (!b) return;
  const [a, k] = b.dataset.a.split(':'), v = b.dataset.v; let x;
  if (a === 'cl') { const c = criseAtual(); c[k] = alterna(c[k], v); salvar(); }
  else if (a === 'cu') { const c = criseAtual(); c[k] = c[k] === v ? undefined : v; salvar(); }
  else if (a === 'cb') { const c = criseAtual(), n = v === 'sim'; c[k] = c[k] === n ? undefined : n; salvar(); }
  else if (a === 'dl') { const d = diaAtual(); d[k] = alterna(d[k], v); if (k === 'fatores' && !d.vistos) d.vistos = vistosDia(d); salvar(); }
  else if (a === 'dv') { const d = diaAtual(); d[k] = d[k] === +v ? undefined : +v; salvar(); }
  else if (a === 'd') { const d = diaAtual(); d[k] = d[k] == null ? (k === 'sono' ? 7 : 6) : Math.max(0, Math.min(k === 'sono' ? 16 : 30, d[k] + v * (k === 'sono' ? .5 : 1))); salvar(); }
  else x = A[a]?.(v, b);
  if (x !== false && !(x instanceof Promise)) redesenhar(b);
});
// Redesenha sem perder o foco do teclado
function redesenhar(b) { const s = b.dataset.a && `[data-a="${CSS.escape(b.dataset.a)}"]` + (b.dataset.v != null ? `[data-v="${CSS.escape(b.dataset.v)}"]` : ''); desenhar(); if (s) $(s)?.focus({ preventScroll:true }); }
document.addEventListener('change', async ev => {
  const i = ev.target, f = i.dataset?.f, v = i.value, c = criseAtual();
  if (i.id === 'arquivo') return importarArquivo(i);
  if (i.id === 'nh') { ui.nova.hora = v; return; }
  if (!f) return;
  if (f === 'exd') E.perfil.exames[i.dataset.v].d = v || undefined;
  else if (f === 'exv') E.perfil.exames[i.dataset.v].v = v.slice(0, 120);
  else if (f === 'mhora') { const t = dataHora(v), m = c.meds.find(m => m.id === i.dataset.v); if (!t || t > Date.now() + 60e3) { aviso('Confira o horário.'); return desenhar(); } m.hora = t; }
  else if (f === 'feito') E.feitos[hoje()] = alterna(E.feitos[hoje()], i.dataset.v);
  else if (f === 'lat') E.lembretes.find(l => l.id === i.dataset.v).ativo = i.checked;
  else if (f === 'auraMin') c.auraMin = v === '' ? undefined : Math.min(600, Math.max(0, +v || 0));
  else if (f === 'csus') c.suspeita = v.slice(0, 300);
  else if (f === 'cnot') c.notas = v.slice(0, 2000);
  else if (f === 'dnot') diaAtual().notas = v.slice(0, 2000);
  else if (f === 'cini' || f === 'cfim') {
    const t = v ? dataHora(v) : null, ini = f === 'cini' ? t : c.inicio, fim = f === 'cfim' ? t : c.fim;
    if (!ini || ini > Date.now() + 60e3 || (fim && (fim <= ini || fim > Date.now() + 60e3))) { aviso('Horário inválido: o término precisa vir depois do início e não pode ser no futuro.'); return desenhar(); }
    if (!fim && aberta() && aberta() !== c) { aviso('Já existe outra crise em andamento.'); return desenhar(); }
    c.inicio = ini; c.fim = fim; if (f === 'cfim') { delete c.fimAuto; if (!fim) c.ate = Date.now(); } E.crises.sort((a, b) => b.inicio - a.inicio);
  }
  else if (f === 'clima') { E.cfg.clima = i.checked; if (i.checked) await buscarClima(true); else { E.clima = {}; delete E.cfg.lat; delete E.cfg.lon; delete E.cfg.climaEm; } salvar(); return desenhar(); }
  salvar();
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('rg')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles:true })); } if (e.key === 'Enter' && ['s1','s2'].includes(e.target.id)) { e.preventDefault(); if (e.target.id === 's1' && $('#s2')) $('#s2').focus(); else $('footer .pri').click(); } if (e.key === 'Enter' && ['qa','qb'].includes(e.target.id)) { e.preventDefault(); if (e.target.id === 'qa' && $('#qb')) $('#qb').focus(); else $('[data-a=sq]').click(); } if (e.key === 'Enter' && e.target.id === 'pq') { A.perguntar(); desenhar(); $('#pq').focus(); } });

async function importarArquivo(i) {
  const f = i.files[0]; i.value = ''; if (!f) return;
  try {
    if (f.size > 40e6) throw 0; const j = JSON.parse(await f.text()); if (j.app !== 'tregua' || !(j.dados || j.cifra)) throw 0;
    if (ui.importa === 'restaurar' && j.tipo !== 'copia') return aviso('Este é um arquivo de paciente. Abra no Modo médico.');
    if (j.cifra) { if (!disponivel()) return aviso('Use o app instalado (endereço https) para abrir arquivos protegidos.'); ui.pendente = { tipo:j.tipo, cifra:j.cifra }; return ir('abrir'); }
    await aplicarArquivo(j.tipo, j.dados);
  } catch { aviso('Este arquivo não é do Trégua ou está danificado.'); }
}
async function aplicarArquivo(tipo, dados) {
  {
    if (ui.importa === 'restaurar') {
      if (!confirm('Substituir tudo o que está neste aparelho pela cópia?')) return;
      E = D.sanear(dados); await salvar(); aviso('Cópia restaurada.'); ir('hoje');
    } else {
      const d = D.sanear(dados, false); let p = E.pacientes.find(x => !x.exemplo && d.perfil.aceite && x.dados.perfil.aceite === d.perfil.aceite);
      if (p) Object.assign(p, { dados:d, em:Date.now() }); else E.pacientes.push(p = { id:D.uid(), em:Date.now(), dados:d });
      salvar(); ir('medico/' + p.id);
    }
  }
}
async function buscarClima(pedir) {
  try {
    if (pedir || E.cfg.lat == null) { const p = await new Promise((ok, no) => navigator.geolocation.getCurrentPosition(ok, no, { timeout:15000, maximumAge:36e5 })); E.cfg.lat = Math.round(p.coords.latitude*10)/10; E.cfg.lon = Math.round(p.coords.longitude*10)/10; }
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${E.cfg.lat}&longitude=${E.cfg.lon}&daily=surface_pressure_mean,temperature_2m_max,relative_humidity_2m_mean&past_days=${pedir ? 92 : 14}&forecast_days=1&timezone=auto`, { referrerPolicy:'no-referrer' }); if (!r.ok) throw 0;
    const j = (await r.json()).daily; j.time.forEach((d, i) => { E.clima[d] = { pressao:j.surface_pressure_mean[i] ?? undefined, tmax:j.temperature_2m_max[i] ?? undefined, umidade:j.relative_humidity_2m_mean[i] ?? undefined }; });
    E.cfg.climaEm = hoje(); salvar(); if (pedir) aviso('Clima dos últimos 3 meses carregado.');
  } catch { if (pedir) { E.cfg.clima = undefined; aviso('Não consegui. Precisa de internet, permissão de localização e endereço seguro.'); } }
}
async function verLembretes() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const n = new Date(), h = `${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}`, d = hoje(), av = E.cfg.avisado ??= {};
  for (const l of E.lembretes) if (l.ativo && l.hora === h && av[l.id] !== d && !(E.feitos[d] || []).includes(l.id)) { av[l.id] = d; salvar(); const s = await navigator.serviceWorker?.getRegistration(); s?.showNotification('Trégua', { body:l.texto, icon:'icones/icone-192.png', tag:l.id }); }
}
addEventListener('hashchange', desenhar);
let diaTela = hoje();
document.addEventListener('visibilitychange', () => { if (document.hidden) return; const ocup = document.activeElement?.matches('input,textarea,select'); if (!ocup && (diaTela !== hoje() || ['', 'hoje', undefined].includes(rota()[0]))) desenhar(); diaTela = hoje(); verLembretes(); });

(async () => {
  try { E = await D.carregar(); } catch { tela.innerHTML = '<h1>Não consegui abrir os dados</h1><p>Saia do modo anônimo ou libere espaço no celular e tente de novo.</p>'; return; }
  try { MARCA = (await (await fetch('icones/nome.svg')).text()).replace('<svg', '<svg class="nome" role="img" aria-label="Trégua"'); } catch {}
  desenhar(); aquecer(); setInterval(verLembretes, 20000); verLembretes();
  if (E.cfg.clima && E.cfg.climaEm !== hoje()) buscarClima();
  if ('serviceWorker' in navigator && isSecureContext && (location.hostname !== 'localhost' || location.search === '?sw')) {
    // Versão nova instalada: recarrega na próxima ida a uma aba principal, para não perder o que está sendo preenchido.
    if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { atualizar = true; });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
