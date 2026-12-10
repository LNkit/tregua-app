// Apoio ao Trégua: canais de promoções no WhatsApp e no Telegram.
// Só dados. Canal com url vazia não aparece. Edite aqui e publique (aumente a versão no sw.js).
// O app não mostra links de afiliados: as ofertas ficam só dentro dos canais.
// REGRAS para as mensagens dos canais: nada de remédio, suplemento ou promessa de tratamento,
// e toda oferta identificada como publicidade. Ver PLANO-APOIE.md, seção 3.

export const CANAIS = [
  { id:'whatsapp', nome:'Canal de promoções no WhatsApp', url:'' }, // TODO(dono): https://whatsapp.com/channel/...
  { id:'telegram', nome:'Canal de promoções no Telegram', url:'' }, // TODO(dono): https://t.me/...
];

// Domínios aceitos nos links (o teste confere). Acrescente só domínios oficiais.
export const DOMINIOS = ['whatsapp.com', 't.me'];
