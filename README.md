# Meu Treino

App pessoal de academia (web app instalável no iPhone).

- **Treinos:** fichas A, B e C, com exercício, séries, repetições, carga (opcional) e observação.
- **Calendário:** toque no dia e marque o treino feito; o mês mostra quantos de cada.
- **Avaliações:** composição corporal (dobras pelo protocolo de Faulkner, com % de gordura editável) e perimetria, com comparação com a avaliação anterior.
- **Backup:** exportar e importar um arquivo `.json`. Os dados ficam só no aparelho.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `index.html`, `estilo.css` | página e visual |
| `app.js` | telas e botões |
| `logica.js` | regras e cálculos (testados) |
| `sw.js` | guarda o app para funcionar sem internet |
| `manifest.webmanifest`, `icone-*.png` | nome e ícone na tela de início |
| `testes/teste_logica.mjs` | testes: `node --test testes/teste_logica.mjs` |

## Publicar no GitHub Pages (grátis)

1. Crie uma conta em github.com.
2. Crie um repositório novo e **público** chamado `meu-treino` (o Pages gratuito exige público; não há dados pessoais nos arquivos, eles ficam só no celular).
3. Na página do repositório: **Add file → Upload files**, arraste todos os arquivos desta pasta (pode deixar de fora `testes`, `package.json` e este LEIA-ME) e clique em **Commit changes**.
4. **Settings → Pages →** em "Branch" escolha `main` e `/ (root)` → **Save**.
5. Em 1 ou 2 minutos o endereço aparece ali: `https://SEU-USUARIO.github.io/meu-treino/`.

## Instalar no iPhone

1. Abra o endereço no **Safari** (precisa ser o Safari).
2. Toque em **Compartilhar** (quadrado com a seta) → **Adicionar à Tela de Início** → **Adicionar**.
3. Abra sempre pelo ícone. Atenção: os dados do ícone e os do Safari são separados.

## Atualizar o app depois

Suba os arquivos alterados de novo (passo 3). A versão nova aparece na **segunda** vez que abrir o app.
