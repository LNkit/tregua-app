// Criptografia dos arquivos que saem do celular (cópia de segurança e arquivo para o médico).
// AES-GCM 256 com chave derivada da senha por PBKDF2-SHA256. Sem a senha, o arquivo não abre.
const ITER = 310000, enc = new TextEncoder(), dec = new TextDecoder();
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const deB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const disponivel = () => !!globalThis.crypto?.subtle;
async function chave(senha, sal, it) {
  const base = await crypto.subtle.importKey('raw', enc.encode(senha.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name:'PBKDF2', hash:'SHA-256', salt:sal, iterations:it }, base, { name:'AES-GCM', length:256 }, false, ['encrypt','decrypt']);
}
export async function cifrar(texto, senha, tipo) {
  const sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const dados = new Uint8Array(await crypto.subtle.encrypt({ name:'AES-GCM', iv }, await chave(senha, sal, ITER), enc.encode(texto)));
  return JSON.stringify({ app:'tregua', v:2, tipo, cifra:{ alg:'AES-GCM-256', kdf:'PBKDF2-SHA256', it:ITER, sal:b64(sal), iv:b64(iv), dados:b64(dados) } });
}
// Devolve o texto original ou lança Error('senha') se a senha estiver errada.
export async function decifrar(c, senha) {
  if (!c || typeof c.sal !== 'string' || typeof c.iv !== 'string' || typeof c.dados !== 'string') throw new Error('formato');
  const it = Number.isInteger(c.it) && c.it >= 100000 && c.it <= 5e6 ? c.it : ITER;
  try { return dec.decode(await crypto.subtle.decrypt({ name:'AES-GCM', iv:deB64(c.iv) }, await chave(senha, deB64(c.sal), it), deB64(c.dados))); }
  catch { throw new Error('senha'); }
}
