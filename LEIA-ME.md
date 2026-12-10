# Como usar o Trégua

## No computador
Na pasta do projeto:

```powershell
npm start
```

O comando monta a pasta `dist/` e abre o servidor:
- site (landing): http://localhost:8420/
- app: http://localhost:8420/app/

Para conhecer o app com dados fictícios: **Mais > Modo médico > Ver exemplo**.

Para só montar a pasta `dist/`, sem abrir o servidor: `npm run construir`.

## Endereço publicado
GitHub Pages:
- site (landing): https://lnkit.github.io/tregua-app/
- app: https://lnkit.github.io/tregua-app/app/

**Publicar = fazer push na `main`.** O GitHub Actions (`.github/workflows/publicar.yml`) roda os testes, monta a pasta `dist/` e publica. Se um teste falhar, nada é publicado.

Antes de publicar uma versão nova do app, aumente a versão do cache em `app/sw.js` e o número `VERSAO` em `app/js/app.js`.

Configuração feita uma vez só: no GitHub, **Settings > Pages > Source = GitHub Actions**.

Quem instalou o app quando ele ficava na raiz (até a versão 6): o `site/sw.js` desliga a versão antiga guardada no celular, e a pessoa passa a ver a landing, com o botão para o app. Os registros continuam, porque o endereço base é o mesmo. Vale instalar o app de novo pelo novo endereço.

## No celular Android

### Opção A: ver rapidamente pelo Wi-Fi
1. Rode `npm start` e deixe o computador ligado.
2. Se o Windows perguntar, permita o acesso em rede privada.
3. No Chrome do celular, abra o endereço que aparece, como `http://192.168.0.10:8420/app/`.

Serve só para olhar. Por esse caminho o Android não permite instalar, usar sem internet, receber avisos nem ler o clima. Os dados também ficam presos àquele endereço. **Não comece o diário de verdade por aqui.**

### Opção B: instalar de verdade (recomendada)
1. Use o endereço publicado do app (acima) ou hospede a pasta `dist/` em outro serviço com https.
2. Abra o endereço do app (`/app/`) no Chrome do celular.
3. Menu ⋮ > **Instalar aplicativo**.

Depois disso funciona sem internet. O serviço guarda apenas o código do app: os registros de saúde ficam no celular.

**Faça a cópia de segurança toda semana** (Mais > Dados) e guarde o arquivo em lugar seguro.

## Para quem mexer no código
- `site/`: landing page (vai para a raiz do endereço)
- `app/`: o app (vai para `/app/`)
- `construir.mjs`: monta a pasta `dist/` juntando `site/` e `app/`
- `.github/workflows/publicar.yml`: publica no GitHub Pages a cada push na `main`
- `site/sw.js`: desliga o service worker antigo de quem tinha o app na raiz (versões até 6)
- `site/ir.js`: se a landing abrir pelo ícone instalado, vai direto para o app
- `site/fotos/`: ilustrações da landing (SVG, nas cores do app)
- `servidor.mjs`: servidor local que entrega a pasta `dist/`
- `app/js/catalogo.js`: listas de fatores, sintomas e remédios
- `app/js/perguntas.js`: investigação de saúde
- `app/js/cabeca.js`: mapa da cabeça
- `app/js/motor.js`: regras, gatilhos e assistente
- `app/js/relatorio.js`: relatório e planilha
- `app/js/dados.js`: armazenamento e importação
- `app/js/app.js`: telas
- `app/js/apoio.js`: links dos canais de promoções no WhatsApp e no Telegram
- Testes: `npm test`
- A cada publicação, aumente a versão na primeira linha de código do `app/sw.js`, para o celular receber a atualização.
