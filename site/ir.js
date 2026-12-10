// Se a landing abrir pelo ícone instalado (modo app), vai direto para o aplicativo.
// Acontece com quem instalou quando o app ficava na raiz (versões até 6).
// No navegador comum nada muda: a landing só aparece para quem abre o endereço inicial.
if (matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) location.replace('app/');
