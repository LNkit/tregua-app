// Investigação de saúde: capítulos curtos, uma pergunta por tela, tudo opcional.
// tipos: um (escolha única, avança sozinho), varios, sim, texto, num, corpo, pressao, exames
import { CONDICOES } from './catalogo.js';
const F = p => p.sexo === 'F', DIAS = [['2','1 a 3 dias'],['6','4 a 7 dias'],['11','8 a 14 dias'],['20','15 a 24 dias'],['28','Quase todos os dias']];
export const CAPITULOS = [
  { id:'voce', nome:'Você', tempo:'30 s', q:[
    { id:'nome', tipo:'texto', t:'Como quer ser chamada ou chamado?', dica:'Aparece no relatório. Pode ser um apelido.' },
    { id:'sexo', tipo:'um', t:'Qual seu sexo biológico?', dica:'Hormônios influenciam a dor de cabeça.', op:[['F','Feminino'],['M','Masculino']] },
    { id:'nasc', tipo:'num', t:'Em que ano você nasceu?', min:1905, max:new Date().getFullYear(), un:'' },
    { id:'corpo', tipo:'corpo', t:'Altura e peso' } ]},
  { id:'dor', nome:'Sua dor', tempo:'1 min', q:[
    { id:'diasMes', tipo:'um', numero:true, t:'Em um mês comum, quantos dias você tem dor de cabeça?', dica:'Conte também os dias de dor fraca.', op:[['0','Nenhum'],...DIAS] },
    { id:'diasRem', tipo:'um', numero:true, t:'E em quantos dias toma remédio para dor?', op:[['0','Nenhum'],...DIAS] },
    { id:'desdeT', tipo:'um', t:'Há quanto tempo tem essas dores?', op:[['m3','Menos de 3 meses'],['a1','De 3 meses a 1 ano'],['a5','De 1 a 5 anos'],['mais','Mais de 5 anos'],['sempre','Desde criança ou adolescente']] },
    { id:'mudou', tipo:'um', t:'Nos últimos meses, a dor mudou?', op:[['igual','Continua igual'],['melhor','Melhorou'],['pior','Está piorando'],['novo','Virou um tipo novo de dor']] },
    { id:'diagT', tipo:'varios', t:'Algum médico já disse o que era?', op:[['enxaqueca','Enxaqueca'],['aura','Enxaqueca com aura'],['tensional','Dor tensional'],['salvas','Cefaleia em salvas'],['sinusite','Sinusite'],['outro','Outra causa'],['nenhum','Ainda não']] },
    { id:'neuro', tipo:'um', t:'Você tem neurologista?', op:[['acompanha','Sim, acompanho'],['ja','Já fui, não vou mais'],['nunca','Nunca fui']] },
    { id:'tentou', tipo:'varios', t:'Já usou algum preventivo?', dica:'Remédio tomado para evitar crises.', op:[['betabloq','Propranolol ou parecido'],['topiramato','Topiramato'],['amitriptilina','Amitriptilina ou nortriptilina'],['valproato','Valproato'],['candesartana','Candesartana'],['botox','Toxina botulínica'],['cgrp','Anticorpo anti-CGRP'],['outro','Outro'],['nenhum','Nunca usei']] },
    { id:'preventivo', tipo:'texto', t:'Usa algum preventivo hoje? Qual?', dica:'Deixe em branco se não usa.' },
    { id:'auraConhecida', tipo:'sim', t:'Antes da dor, já viu brilhos, manchas ou ziguezagues, ou sentiu formigamento?' },
    { id:'familia', tipo:'sim', t:'Pai, mãe, irmãos ou filhos têm enxaqueca?' } ]},
  { id:'rotina', nome:'Rotina', tempo:'1 min', q:[
    { id:'dormeH', tipo:'um', t:'Quantas horas costuma dormir?', op:[['5','Menos de 6'],['6','6 a 7'],['7','7 a 8'],['9','Mais de 8']] },
    { id:'horario', tipo:'um', t:'Dorme e acorda em horários parecidos?', op:[['sim','Quase sempre'],['fds','Só nos dias de semana'],['nao','Muda bastante'],['turno','Trabalho em turnos']] },
    { id:'sonoRuim', tipo:'varios', t:'Como é seu sono?', op:[['ronco','Ronco'],['cansado','Acordo sem descansar'],['insonia','Custo a dormir'],['acorda','Acordo durante a noite'],['dentes','Aperto os dentes'],['dor','Acordo com dor de cabeça'],['bom','Durmo bem']] },
    { id:'refeicao', tipo:'um', t:'Costuma pular refeições?', op:[['nao','Quase nunca'],['as','Às vezes'],['sim','Com frequência']] },
    { id:'cafe', tipo:'um', t:'Café, chá preto, mate ou cola por dia?', op:[['0','Nenhum'],['1','1 a 2 xícaras'],['3','3 a 4 xícaras'],['5','5 ou mais']] },
    { id:'alcool', tipo:'um', t:'Bebida alcoólica?', op:[['0','Não bebo'],['mes','Algumas vezes por mês'],['semana','Toda semana'],['dia','Quase todo dia']] },
    { id:'fumo', tipo:'um', t:'Fuma ou usa cigarro eletrônico?', op:[['nao','Não'],['ex','Parei'],['sim','Sim']] },
    { id:'telaH', tipo:'um', t:'Horas de tela por dia?', op:[['2','Até 3'],['5','4 a 7'],['8','8 ou mais']] },
    { id:'trabalho', tipo:'um', t:'Como é a maior parte do seu dia?', op:[['sentado','Sentada ou sentado'],['pe','Em pé'],['pesado','Esforço físico'],['casa','Cuidando da casa ou de alguém'],['misto','Misturado']] } ]},
  { id:'mov', nome:'Movimento', tempo:'20 s', q:[
    { id:'ativVezes', tipo:'um', t:'Quantas vezes por semana se exercita?', op:[['0','Nenhuma'],['1','1 a 2'],['3','3 a 4'],['5','5 ou mais']] },
    { id:'ativ', tipo:'varios', se:p => p.ativVezes && p.ativVezes !== '0', t:'O que você faz?', op:[['caminhada','Caminhada'],['corrida','Corrida'],['musculacao','Musculação'],['pilates','Pilates ou yoga'],['danca','Dança'],['bike','Bicicleta'],['natacao','Natação'],['luta','Luta'],['bola','Esporte com bola'],['outro','Outro']] },
    { id:'ativDor', tipo:'um', t:'Exercício muda sua dor?', op:[['nao','Não percebo'],['melhora','Melhora'],['piora','Piora a dor que já existe'],['provoca','Provoca dor']] } ]},
  { id:'saude', nome:'Saúde', tempo:'1 min', q:[
    { id:'condicoes', tipo:'varios', t:'Você tem ou já teve?', op:[...CONDICOES,['nenhuma','Nenhuma destas']] },
    { id:'humor', tipo:'varios', t:'Nas últimas duas semanas, sentiu com frequência:', op:[['desanimo','Desânimo ou tristeza'],['interesse','Pouca vontade de fazer as coisas'],['ansiedade','Ansiedade ou preocupação'],['irritacao','Irritação'],['nada','Nada disso']] },
    { id:'trauma', tipo:'sim', t:'Já teve pancada forte na cabeça, concussão ou cirurgia na cabeça?' },
    { id:'ciclo', tipo:'sim', se:F, t:'Quer acompanhar a menstruação no diário?', dica:'Ajuda a ver se as crises seguem o ciclo.' },
    { id:'contraceptivo', tipo:'um', se:F, t:'Usa anticoncepcional ou reposição hormonal?', op:[['nenhum','Não uso'],['combinado','Pílula, adesivo ou anel com estrogênio'],['progesterona','Só progesterona (minipílula, implante, injeção trimestral)'],['diu_h','DIU hormonal'],['diu_c','DIU de cobre'],['reposicao','Reposição hormonal'],['naosei','Uso, mas não sei o tipo']] },
    { id:'fase', tipo:'um', se:F, t:'Está em algum destes momentos?', op:[['nao','Nenhum'],['gravida','Grávida'],['amamenta','Amamentando'],['tentando','Tentando engravidar'],['peri','Perto da menopausa'],['meno','Na menopausa']] },
    { id:'outros', tipo:'texto', t:'Quais remédios toma todo dia?', dica:'Inclua vitaminas e fitoterápicos.' },
    { id:'alergias', tipo:'texto', t:'Tem alergia a algum remédio?' } ]},
  { id:'exames', nome:'Exames', tempo:'1 min', q:[
    { id:'pa', tipo:'pressao', t:'Qual foi sua última pressão?', dica:'Se mediu nos últimos meses.' },
    { id:'exames', tipo:'exames', t:'Exames recentes', dica:'Toque nos que você fez. O app guarda para o médico e não interpreta resultados.' } ]},
];
export const EXAMES = [['hemograma','Hemograma (anemia)'],['ferritina','Ferritina / ferro'],['b12','Vitamina B12'],['vitd','Vitamina D'],['tsh','Tireoide (TSH)'],['glicemia','Glicemia'],['colesterol','Colesterol'],['rim','Rins (creatinina)'],['figado','Fígado (TGO, TGP)'],['magnesio','Magnésio'],['pcr','Inflamação (PCR, VHS)'],['hormonios','Hormônios'],['rm','Ressonância da cabeça'],['tc','Tomografia da cabeça'],['cervical','Imagem do pescoço'],['eeg','Eletroencefalograma'],['sono','Exame do sono'],['olhos','Oftalmologista'],['coracao','Coração (eletro, eco)']];
export const visiveis = (c, p) => c.q.filter(q => !q.se || q.se(p));
export const respondida = (q, p) => q.tipo === 'corpo' ? !!(p.altura || p.peso) : q.tipo === 'pressao' ? !!p.paSis : q.tipo === 'exames' ? Object.keys(p.exames || {}).length > 0 : Array.isArray(p[q.id]) ? p[q.id].length > 0 : p[q.id] != null && p[q.id] !== '';
export const progresso = (c, p) => { const v = visiveis(c, p); return [v.filter(q => respondida(q, p) || (p.pulou || []).includes(q.id)).length, v.length]; };
export const imc = p => p.altura && p.peso ? p.peso / (p.altura / 100) ** 2 : null;
export const textoResposta = (q, p) => { const v = p[q.id]; if (v == null || v === '') return ''; if (q.tipo === 'sim') return v ? 'Sim' : 'Não'; if (q.op) return [].concat(v).map(x => (q.op.find(o => o[0] === String(x)) || [0, x])[1]).join(', '); return String(v); };
