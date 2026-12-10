// Mapa da cabeça. A esquerda da pessoa fica sempre à esquerda da tela (frente = espelho).
export const REGIOES = { topo:'Alto da cabeça', testa:'Testa', tempora:'Têmpora', olho:'Olho', nariz:'Raiz do nariz', face:'Maçã do rosto', mandibula:'Mandíbula', orelha:'Ouvido', lateral:'Lateral', tras:'Parte de trás', nuca:'Nuca e pescoço' };
export const VISTAS = [['frente','Frente'],['esq','Lado esquerdo'],['dir','Lado direito'],['tras','Trás']];
export const TODAS = Object.keys(REGIOES).flatMap(r => [r + '_e', r + '_d']);
export const nomeRegiao = id => { const [r, l] = id.split('_'); return `${REGIOES[r] || r} ${l === 'e' ? 'esquerda' : 'direita'}`.replace(/(Olho|Alto da cabeça|Ouvido) (esquerd|direit)a/, '$1 $2o').replace('Alto da cabeça esquerdo', 'Alto da cabeça, à esquerda').replace('Alto da cabeça direito', 'Alto da cabeça, à direita').replace('Parte de trás esquerda', 'Parte de trás, à esquerda').replace('Parte de trás direita', 'Parte de trás, à direita').replace('Raiz do nariz esquerda', 'Raiz do nariz, à esquerda').replace('Raiz do nariz direita', 'Raiz do nariz, à direita').replace('Maçã do rosto esquerda','Maçã do rosto esquerda').replace('Nuca e pescoço esquerda','Nuca e pescoço, à esquerda').replace('Nuca e pescoço direita','Nuca e pescoço, à direita'); };

const CONT = {
  frente:'M150 20C88 20 58 66 58 130C58 152 61 170 66 190C74 236 100 284 130 301C142 307 158 307 170 301C200 284 226 236 234 190C239 170 242 152 242 130C242 66 212 20 150 20Z',
  lado:'M168 20C110 18 70 50 62 100C60 116 63 124 58 136C53 148 44 160 40 170C38 177 44 181 53 182C53 188 49 192 50 197C46 201 48 206 53 209C50 214 54 218 56 223C56 234 52 242 63 249C80 256 104 254 118 252C122 268 120 300 112 346L208 346C204 310 206 286 222 262C246 236 262 196 260 140C258 70 222 22 168 20Z',
  tras:'M150 20C90 20 60 66 60 132C60 190 84 232 112 252C114 290 106 320 92 346H208C194 320 186 290 188 252C216 232 240 190 240 132C240 66 210 20 150 20Z' };
const R = {
  frente:{ topo:'M150 0H0V72Q95 52 150 56Z', testa:'M150 56Q112 53 86 62Q79 92 81 124Q112 108 138 122L150 124Z', tempora:'M86 62Q79 92 81 124Q79 148 81 166L0 180V80Z', olho:'M81 124Q112 108 138 122L138 158Q110 178 81 166Z', nariz:'M150 124L138 122V158Q136 185 126 206Q138 214 150 214Z', face:'M81 166Q110 178 138 158Q136 185 126 206Q118 222 108 228L0 234V180Z', mandibula:'M0 234L108 228Q118 222 126 206Q138 214 150 214V330H0Z' },
  lado:{ topo:'M0 0H300V90Q252 80 240 78Q160 34 92 62L0 62Z', testa:'M0 62H92Q108 58 124 57Q112 90 112 122L0 128Z', olho:'M71 125L112 122V160L76 163Z', nariz:'M0 128L71 125L76 163Q75 178 72 190H0Z', face:'M72 190Q75 178 76 163L112 160L140 162V214H0V190Z', mandibula:'M0 214H140V205Q152 212 160 206H168Q160 244 119 254L0 272Z', tempora:'M124 57Q156 51 178 57Q172 96 170 130L140 136V162L112 160V122Q112 90 124 57Z', orelha:'M140 136L170 130L184 140Q188 178 168 206H160Q152 212 140 205Z', lateral:'M178 57Q212 62 240 78Q237 110 228 146L184 140L170 130Q172 96 178 57Z', tras:'M240 78Q252 80 300 90V234H216Q191 214 182 189Q188 165 184 140L228 146Q237 110 240 78Z', nuca:'M168 206Q177 200 182 189Q191 214 216 234H300V360H80L119 254Q160 244 168 206Z' },
  tras:{ topo:'M150 0H0V78Q90 58 150 62Z', lateral:'M0 78Q90 58 150 62V144Q100 148 0 154Z', tras:'M0 154Q100 148 150 144V224Q110 230 0 240Z', nuca:'M0 240Q110 230 150 224V360H0Z' } };
const TR = {
  frente:'<path d="M60 140C46 136 42 152 48 168C52 182 60 190 66 188M240 140C254 136 258 152 252 168C248 182 240 190 234 188M118 296C118 320 112 336 96 346M182 296C182 320 188 336 204 346"/><path d="M88 128Q108 116 132 126M168 126Q192 116 212 128M92 148Q110 160 130 149M170 149Q190 160 208 148M145 188Q150 194 158 188M128 246Q150 254 172 246"/>',
  lado:'<path d="M74 128Q86 118 104 124M72 148Q84 157 98 149M58 210Q68 214 80 211M56 178Q62 180 64 174"/><path d="M148 150C154 138 176 138 176 158C176 174 164 178 164 190C164 202 150 202 149 190M154 160C158 150 168 152 166 162C164 170 158 172 160 178"/>',
  tras:'<path d="M60 140C46 136 42 152 50 172C54 184 62 188 68 184M240 140C254 136 258 152 250 172C246 184 238 188 232 184"/><path d="M150 66V120M120 250Q150 262 180 250"/>' };
let n = 0;
// classe(id) devolve a classe CSS da região; interativo cria alvos de toque.
export function desenhar(vista, classe, interativo = false, rotulo = '') {
  const t = vista === 'esq' || vista === 'dir' ? 'lado' : vista, id = 'cb' + (++n);
  const reg = (r, d, l, m) => { const k = `${r}_${l}`; return `<path d="${d}" ${m ? 'transform="matrix(-1 0 0 1 300 0)"' : ''} class="rg ${classe(k)}" ${interativo ? `data-a="regiao" data-v="${k}" role="button" tabindex="0" aria-label="${nomeRegiao(k)}" aria-pressed="${!!classe(k)}"` : ''}><title>${nomeRegiao(k)}</title></path>`; };
  let c = '';
  if (t === 'lado') for (const [r, d] of Object.entries(R.lado)) c += reg(r, d, vista === 'esq' ? 'e' : 'd', false);
  else for (const l of ['e','d']) for (const [r, d] of Object.entries(R[t])) c += reg(r, d, l, l === 'd');
  const esp = vista === 'dir' ? 'transform="matrix(-1 0 0 1 300 0)"' : '';
  return `<svg class="cabeca" viewBox="0 0 300 352" ${interativo ? 'role="group"' : 'role="img"'} aria-label="${rotulo || 'Cabeça, vista: ' + vista}"><clipPath id="${id}"><path d="${CONT[t]}"/></clipPath><g ${esp}><path class="base" d="${CONT[t]}"/><g clip-path="url(#${id})">${c}</g><path class="ct" d="${CONT[t]}"/><g class="tr">${TR[t]}</g></g>${t === 'lado' ? '' : '<text x="8" y="344">Esquerda</text><text x="292" y="344" text-anchor="end">Direita</text>'}</svg>`;
}
// Mantém os campos usados pelas regras clínicas em dia com o mapa.
export function derivar(c) {
  const k = Object.keys(c.mapa || {}); if (!k.length) { c.local = []; c.lado = undefined; return; }
  const e = k.some(x => x.endsWith('_e')), d = k.some(x => x.endsWith('_d'));
  c.lado = e && d ? 'ambos' : e ? 'esq' : 'dir'; c.local = [...new Set(k.map(x => x.split('_')[0]))];
}
