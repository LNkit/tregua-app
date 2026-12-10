// Listas usadas pelo app. Para incluir um novo fator, basta acrescentar uma linha.
export const FATORES = [
  ['Alimentação', [
    ['pulou_refeicao','Pulou refeição'],['jejum','Muitas horas sem comer'],['alcool','Bebida alcoólica'],['vinho','Vinho tinto'],
    ['cafe_mais','Mais café que o normal'],['sem_cafe','Ficou sem o café de sempre'],['energetico','Energético'],['chocolate','Chocolate'],
    ['queijo','Queijo curado'],['embutido','Embutidos (salsicha, presunto)'],['glutamato','Industrializado / tempero pronto'],
    ['adocante','Adoçante / refrigerante zero'],['citrico','Frutas cítricas'],['gordura','Fritura ou comida pesada'],['gelado','Alimento muito gelado'],['acucar','Muito açúcar']]],
  ['Sono e rotina', [
    ['dormiu_tarde','Dormiu mais tarde'],['acordou_noite','Acordou várias vezes'],['cochilo','Cochilo longo'],['ronco','Roncou / sono sufocado'],
    ['rotina','Mudança de rotina'],['viagem','Viagem'],['tela','Muitas horas de tela'],['plantao','Trabalho noturno']]],
  ['Emoções', [
    ['trabalho','Estresse no trabalho'],['familia','Problema em casa / família'],['dinheiro','Preocupação com dinheiro'],['ansiedade','Ansiedade'],['discussao','Discussão / aborrecimento'],['tristeza','Tristeza'],['sobrecarga','Sobrecarga'],['choro','Chorou']]],
  ['Ambiente', [
    ['luz','Luz forte / sol'],['luz_piscando','Luz piscando / faróis'],['barulho','Barulho'],['cheiro','Perfume ou cheiro forte'],['fumaca','Fumaça / cigarro'],
    ['ar_cond','Ar-condicionado']]],
  ['Tempo lá fora', [
    ['calor','Calor forte'],['frio','Frio'],['tempo_muda','Tempo virando / frente fria'],['abafado','Abafado / úmido'],['ar_seco','Ar seco'],['chuva','Chuva / tempestade']]],
  ['Corpo', [
    ['pescoco','Tensão no pescoço / ombros'],['dentes','Apertou ou rangeu os dentes'],['postura','Má postura'],['vista','Vista cansada'],
    ['esforco','Esforço físico intenso'],['exercicio','Exercício leve ou moderado'],['sexo','Atividade sexual'],['gripe','Gripe, sinusite ou rinite'],
    ['intestino','Intestino preso / má digestão'],['cabelo','Cabelo preso / boné / capacete'],['sem_preventivo','Esqueceu o preventivo'],['remedio_novo','Remédio novo ou trocado']]],
];
// Sinais que costumam ser o COMEÇO da crise, e não a causa dela. Não entram na conta de gatilhos.
export const SINAIS = [['bocejo','Bocejos repetidos'],['desejo','Vontade de doce / certo alimento'],['irritado','Irritabilidade'],['cansaco','Cansaço fora do normal'],['nuca','Nuca rígida'],['xixi','Urinou mais'],['concentrar','Dificuldade de concentração'],['sensivel','Sensível a luz ou som']];
export const LOCAIS = [['testa','Testa'],['olho','Atrás do olho'],['tempora','Têmpora (lateral)'],['topo','Alto da cabeça'],['lateral','Lateral'],['tras','Parte de trás'],['nuca','Nuca e pescoço'],['orelha','Ouvido'],['nariz','Raiz do nariz'],['face','Rosto / seios da face'],['mandibula','Mandíbula'],['toda','Cabeça toda']];
export const LADOS = [['esq','Esquerdo'],['dir','Direito'],['ambos','Os dois'],['alterna','Muda de lado']];
export const QUALIDADES = [['pulsa','Lateja / pulsa'],['aperta','Aperta / pesa'],['pontada','Pontada / fisgada'],['queima','Queima'],['choque','Choque']];
export const SINTOMAS = [['nausea','Enjoo'],['vomito','Vômito'],['luz','Luz incomoda'],['som','Som incomoda'],['cheiro','Cheiro incomoda'],['tontura','Tontura'],['pescoco','Dor no pescoço'],['couro','Couro cabeludo dolorido'],['inquieto','Agitação, não consegue parar'],['lacrimeja','Olho vermelho / lacrimejando'],['nariz','Nariz entupido ou escorrendo'],['palpebra','Pálpebra caída / inchada']];
export const AURA = [['visual','Brilhos, ziguezagues, manchas'],['formiga','Formigamento'],['fala','Dificuldade para falar'],['outra','Outra alteração']];
export const IMPACTO = [['0','Fiz tudo'],['1','Fiz com dificuldade'],['2','Deixei coisas de lado'],['3','Fiquei de cama']];
// Terceiro item true: orientar emergência. Os demais: consulta com brevidade.
export const ALARMES = [
  ['trovao','Começou de repente e chegou ao máximo em até 1 minuto',true],['pior','É a pior dor da minha vida',true],
  ['neuro','Fraqueza, boca torta, confusão, desmaio ou fala enrolada',true],['visao','Perda de visão',true],['febre','Febre com nuca rígida ou sonolência',true],
  ['trauma','Bati a cabeça recentemente',true],['convulsao','Convulsão',true],['gravida','Estou grávida ou tive bebê há pouco, e a dor é nova ou forte',true],
  ['imune','Tenho câncer, HIV ou baixa imunidade, e a dor é nova',false],['idade50','Tenho mais de 50 anos e é um tipo novo de dor',false],
  ['muda','A dor está mudando ou piorando a cada semana',false],['esforco','Surge ao tossir, fazer força ou mudar de posição',false]];
export const CLASSES = {
  simples:'Analgésico simples', aine:'Anti-inflamatório', combinado:'Combinação (com cafeína ou relaxante)', triptano:'Triptano', ergot:'Ergotamina',
  opioide:'Opioide', gepante:'Gepante', enjoo:'Remédio para enjoo', outro:'Outro'};
export const REMEDIOS = [['Dipirona','simples'],['Paracetamol','simples'],['Aspirina (AAS)','aine'],['Ibuprofeno','aine'],['Naproxeno','aine'],['Cetoprofeno','aine'],['Diclofenaco','aine'],['Nimesulida','aine'],
  ['Neosaldina','combinado'],['Dorflex','combinado'],['Paracetamol + cafeína','combinado'],['Sumatriptana + naproxeno','triptano'],['Sumatriptana','triptano'],['Naratriptana','triptano'],['Rizatriptana','triptano'],['Zolmitriptana','triptano'],
  ['Ergotamina','ergot'],['Codeína','opioide'],['Tramadol','opioide'],['Rimegepanto','gepante'],['Metoclopramida','enjoo'],['Ondansetrona','enjoo'],['Domperidona','enjoo']];
export const EFEITOS = [['0','Não ajudou'],['1','Ajudou um pouco'],['2','Passou']];
export const ALIVIOS = [['escuro','Quarto escuro'],['dormir','Dormir'],['gelo','Compressa fria'],['quente','Compressa morna'],['agua','Beber água'],['comer','Comer algo'],['respirar','Respiração'],['massagem','Massagem / alongamento'],['banho','Banho']];
export const CONDICOES = [['pressao','Pressão alta'],['cardio','Doença do coração'],['asma','Asma'],['estomago','Gastrite ou úlcera'],['rins','Problema nos rins'],['figado','Problema no fígado'],['depressao','Depressão'],['ansiedade','Ansiedade'],['bruxismo','Bruxismo'],['apneia','Apneia do sono'],['tireoide','Tireoide'],['coluna','Problema na coluna'],['diabetes','Diabetes'],['anemia','Anemia'],['colesterol','Colesterol alto'],['rinite','Rinite ou sinusite'],['endometriose','Endometriose'],['ovario','Ovário policístico'],['fibromialgia','Fibromialgia'],['intestino','Intestino irritável'],['epilepsia','Epilepsia'],['avc','AVC ou AIT'],['trombose','Trombose'],['glaucoma','Glaucoma'],['autoimune','Doença autoimune'],['cancer','Câncer']];
// Atalhos do check-in: de onde veio o estresse e como estava o tempo.
export const MOTIVOS = ['trabalho','familia','dinheiro','sobrecarga','discussao'];
export const TEMPO = ['calor','frio','tempo_muda','abafado','ar_seco','chuva'];
export const COMUNS = ['pulou_refeicao','dormiu_tarde','alcool','cafe_mais','chocolate','tela','ansiedade','luz','cheiro','calor','pescoco','exercicio'];
export const nomeDe = (lista,id) => (lista.find(x=>x[0]===id)||[0,id])[1];
export const todosFatores = FATORES.flatMap(g=>g[1]);
