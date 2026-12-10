import * as M from './motor.js';
import * as K from './catalogo.js';
import { desenhar, VISTAS, nomeRegiao, TODAS } from './cabeca.js';
import { CAPITULOS, EXAMES, visiveis, imc, textoResposta } from './perguntas.js';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[c]);
export const fdia = s => M.data(s).toLocaleDateString('pt-BR');
export const fhora = t => new Date(t).toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' });
export const fdur = h => h == null ? '–' : h < 1 ? `${Math.max(1, Math.round(h*60))} min` : h < 48 ? `${Math.floor(h)} h${Math.round(h%1*60) ? ' ' + Math.floor(h%1*60) + ' min' : ''}` : `${(h/24).toFixed(1).replace('.', ',')} dias`;
const virgula = x => x.toFixed(1).replace('.', ',');
export const fn1 = x => x == null ? '–' : x.toFixed(1).replace('.', ',');
export const nivelDor = n => n >= 9 ? 5 : n >= 7 ? 4 : n >= 5 ? 3 : n >= 3 ? 2 : 1;
const nomes = (l, v) => (v || []).map(x => K.nomeDe(l, x)).join(', ');

export function grafico(R, de, ate) {
  const ds = M.entre(de, ate), L = 600, A = 130, w = (L - 30) / ds.length;
  let s = `<svg class="graf" viewBox="0 0 ${L} ${A + 26}" role="img" aria-label="Intensidade da dor por dia, de 0 a 10">`;
  for (const v of [0, 5, 10]) { const y = A - v * 12; s += `<line x1="28" x2="${L}" y1="${y}" y2="${y}" stroke="var(--linha)"/><text x="0" y="${y + 4}">${v}</text>`; }
  ds.forEach((d, i) => { const n = R.dd.get(d); if (!n) return; s += `<rect x="${(30 + i*w).toFixed(1)}" y="${A - n*12}" width="${Math.max(1.5, w - 2).toFixed(1)}" height="${n*12}" rx="${Math.min(3, w/3).toFixed(1)}" fill="var(--dor)" data-dica="${fdia(d)}: intensidade ${n}"><title>${fdia(d)}: intensidade ${n}</title></rect>`; });
  const marcas = [0, Math.floor(ds.length / 2), ds.length - 1];
  marcas.forEach((i, j) => { s += `<text x="${30 + i*w + (j === 2 ? w : 0)}" y="${A + 21}" text-anchor="${['start','middle','end'][j]}">${fdia(ds[i]).slice(0, 5)}</text>`; });
  return s + '</svg>';
}

// Quantas crises atingiram cada região. A cor compara com o total de crises com mapa marcado.
export function mapaCalor(cs) {
  const com = cs.filter(c => Object.keys(c.mapa || {}).length), N = com.length; if (!N) return '<p>Nenhuma crise com o mapa da cabeça marcado.</p>';
  const n = {}, forte = {}; for (const c of com) for (const [k, v] of Object.entries(c.mapa)) { n[k] = (n[k] || 0) + 1; if (v === 2) forte[k] = (forte[k] || 0) + 1; }
  const cl = k => !n[k] ? '' : 'h' + Math.min(5, Math.ceil(n[k] / N * 5)), pc = x => Math.round(x / N * 100) + '%';
  const l = { esq:0, dir:0, ambos:0 }; for (const c of com) if (c.lado in l) l[c.lado]++;
  const top = Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 6);
  return `<div class="calor">${VISTAS.map(([v, t]) => `<figure>${desenhar(v, cl, false, t)}<figcaption>${t}</figcaption></figure>`).join('')}</div><div class="leg">${['até 20%','21–40%','41–60%','61–80%','mais de 80%'].map((t, i) => `<span><i class="d${i+1}"></i>${t}</span>`).join('')} das ${N} crises com mapa</div><div class="rolar"><table><thead><tr><th>Região</th><th>Crises</th><th>Ponto mais forte</th></tr></thead><tbody>${top.map(k => `<tr><td>${nomeRegiao(k)}</td><td>${n[k]} (${pc(n[k])})</td><td>${forte[k] || 0}</td></tr>`).join('')}</tbody></table></div><p>Lado: só esquerdo ${pc(l.esq)}, só direito ${pc(l.dir)}, os dois ${pc(l.ambos)}. ${N < 5 ? 'Ainda há poucas crises para falar em região típica.' : `Região mais comum: <b>${top.filter(k => n[k] === n[top[0]]).map(k => nomeRegiao(k).toLowerCase()).join(', ')}</b>.`}</p>`;
}
function saude(p) {
  const i = imc(p);
  return CAPITULOS.filter(c => c.id !== 'exames').map(c => { const l = visiveis(c, p).filter(q => q.id !== 'nome' && q.id !== 'ciclo').map(q => q.tipo === 'corpo' ? (p.altura || p.peso ? ['Altura e peso', [p.altura && p.altura + ' cm', p.peso && String(p.peso).replace('.', ',') + ' kg', i && 'IMC ' + i.toFixed(1).replace('.', ',')].filter(Boolean).join(', ')] : null) : textoResposta(q, p) ? [q.t, textoResposta(q, p)] : null).filter(Boolean); return l.length ? `<h3>${c.nome}</h3><table class="pr"><tbody>${l.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table>` : ''; }).join('')
   + [['Dor desde', p.desde], ['Diagnóstico (texto)', p.diag]].filter(x => x[1]).map(x => `<p>${x[0]}: ${esc(x[1])}</p>`).join('')
   + (p.paSis ? `<p>Última pressão informada: ${p.paSis} por ${p.paDia}.</p>` : '') + (Object.keys(p.exames || {}).length ? `<h3>Exames informados</h3><table><thead><tr><th>Exame</th><th>Situação</th><th>Resultado</th><th>Data</th></tr></thead><tbody>${EXAMES.filter(([k]) => p.exames[k]).map(([k, n]) => `<tr><td>${n}</td><td>${{ normal:'normal', alterado:'<b>alterado</b>', aguardo:'aguardando' }[p.exames[k].r]}</td><td>${esc(p.exames[k].v || '')}</td><td>${esc((p.exames[k].d || '').split('-').reverse().join('/'))}</td></tr>`).join('')}</tbody></table>` : '');
}
export function relatorio(e, n) {
  const ate = M.dia(Date.now()), de = M.soma(ate, -(n - 1)), R = M.resumo(e, de, ate), p = e.perfil, g = M.gatilhos(e), sus = M.suspeitas(e);
  const u = M.usoRemedios(e.crises, M.soma(ate, -29), ate), ef = M.eficacia(R.crises), T = R.crises.length;
  const freq = (k, lista) => { const c = R.conta(k); return c.length ? c.slice(0, 6).map(([x, q]) => `${esc(K.nomeDe(lista, x))} (${q})`).join(', ') : 'sem registro'; };
  const dest = g.itens.filter(i => ['forte','possivel'].includes(i.nivel)).sort((a, b) => a.p - b.p).slice(0, 8), pc = x => Math.round(x*100) + '%';
  const idade = p.nasc ? new Date().getFullYear() - p.nasc : null;
  const tab = (cab, lin) => `<div class="rolar"><table><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${lin.map(l => `<tr>${l.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  return `<article class="rel">
  <h1>Relatório de cefaleia</h1><p>${esc(p.nome || 'Paciente')}${idade ? `, cerca de ${idade} anos` : ''}. Período: ${fdia(de)} a ${fdia(ate)} (${n} dias).</p>
  <p><small>Dados informados pela própria pessoa no Trégua. Não é diagnóstico nem substitui avaliação clínica. Dias com check-in: ${R.checkins} de ${n}; dias sem registro podem subestimar a dor.${R.abertas ? ` ${R.abertas} crise(s) ainda sem horário de término.` : ''}</small></p>
  <h2>Resumo</h2><div class="nums"><div><b>${R.diasDor}</b><span>dias com dor</span></div><div><b>${R.fortes}</b><span>dias com dor forte (7+)</span></div><div><b>${R.diasRemedio}</b><span>dias com remédio</span></div><div><b>${T}</b><span>crises iniciadas</span></div><div><b>${R.durMed == null ? '–' : R.durMed < 1 ? Math.round(R.durMed*60) + ' min' : virgula(R.durMed) + ' h'}</b><span>duração mediana</span></div><div><b>${R.perdidos}</b><span>dias com forte impacto</span></div></div>
  <h2>Intensidade por dia</h2>${grafico(R, de, ate)}
  <h2>Onde dói</h2>${mapaCalor(R.crises)}
  <h2>Como são as crises</h2><ul><li>Intensidade média: ${fn1(R.mediaInt)} de 10</li><li>Tipo: ${freq('qualidade', K.QUALIDADES)}</li><li>Sintomas: ${freq('sintomas', K.SINTOMAS)}</li><li>Aura: ${freq('aura', K.AURA)}</li><li>Período do dia: ${Object.entries(R.per).map(([k, v]) => `${k} (${v})`).join(', ') || 'sem registro'}</li><li>Sinais de alerta: ${freq('alarmes', K.ALARMES)}</li></ul>
  <h2>Remédios para crise</h2>${u.length ? `<ul>${u.map(x => `<li>${M.NOMEGRUPO[x.grupo]}: ${x.dias} ${x.dias === 1 ? "dia" : "dias"} nos últimos 30${x.nivel === 'excesso' ? ` <b>(acima da referência de ${x.limite})</b>` : ` (referência: ${x.limite})`}</li>`).join('')}</ul>` : '<p>Nenhum uso registrado nos últimos 30 dias.</p>'}
  ${ef.length ? tab(['Remédio','Usos','Passou','Ajudou pouco','Não ajudou'], ef.map(x => [esc(x.nome), x.usos, x.ef[2], x.ef[1], x.ef[0]])) : ''}
  <h2>Padrões a avaliar</h2>${sus.length ? `<ul>${sus.map(s => `<li><b>${s.titulo}</b> (${s.forca === 'consistente' ? 'consistente' : 'indício inicial'}). ${s.porque}</li>`).join('')}</ul>` : '<p>Sem padrão destacado com os dados atuais.</p>'}
  <h2>Possíveis gatilhos</h2><p><small>Associação em ${g.totalDias} dias analisados (todo o histórico), teste exato de Fisher com correção para múltiplos fatores. ${g.modoForte ? 'Como a dor é muito frequente, a comparação usa dias com crise de intensidade 7+.' : ''} Associação não prova causa.</small></p>
  ${dest.length ? tab(['Fator','Com o fator','Sem o fator','Sinal'], dest.map(i => [esc(i.nome), `${pc(i.r1)} (${i.a}/${i.n1})`, `${pc(i.r0)} (${i.c}/${i.n0})`, (i.nivel === 'forte' ? 'forte' : 'possível') + (i.dif < 0 ? ', protetor' : '')])) : '<p>Nenhum fator se destacou, ou ainda há poucos dados.</p>'}
  <h2>Saúde e rotina</h2>${saude(p) || '<p>Não preenchido.</p>'}
  <h2>Crises do período</h2>${T ? tab(['Início','Duração','Int.','Características','Remédios'], R.crises.slice(0, 200).map(c => [`${fdia(M.dia(c.inicio))} ${fhora(c.inicio)}`, c.fim ? fdur(M.duracao(c)) : 'em aberto', c.intensidade, esc([Object.keys(c.mapa || {}).length === TODAS.length ? 'cabeça toda' : Object.keys(c.mapa || {}).length ? Object.keys(c.mapa).map(nomeRegiao).join(', ').toLowerCase() : nomes(K.LOCAIS, c.local), nomes(K.QUALIDADES, c.qualidade), nomes(K.SINTOMAS, c.sintomas), c.aura?.length ? 'aura: ' + nomes(K.AURA, c.aura) : '', c.suspeita && 'suspeita: ' + c.suspeita, c.notas].filter(Boolean).join('; ')), esc((c.meds || []).map(m => `${m.nome}${m.dose ? ' ' + m.dose : ''} ${fhora(m.hora)}${m.efeito != null ? ' (' + K.EFEITOS[m.efeito][1].toLowerCase() + ')' : ''}`).join('; '))])) : '<p>Nenhuma crise no período.</p>'}
  </article>`;
}
export function csv(e) {
  const q = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  return '﻿' + [['Início','Fim','Intensidade','Local','Lado','Tipo','Sintomas','Aura','Remédios','Notas'], ...e.crises.map(c => [new Date(c.inicio).toLocaleString('pt-BR'), c.fim ? new Date(c.fim).toLocaleString('pt-BR') : '', c.intensidade, nomes(K.LOCAIS, c.local), c.lado ? K.nomeDe(K.LADOS, c.lado) : '', nomes(K.QUALIDADES, c.qualidade), nomes(K.SINTOMAS, c.sintomas), nomes(K.AURA, c.aura), (c.meds || []).map(m => m.nome + (m.dose ? ' ' + m.dose : '')).join(', '), c.notas])].map(l => l.map(q).join(';')).join('\r\n');
}
