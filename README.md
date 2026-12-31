# Retoca May

Editor de fotos para celular, grátis e sem marca d'água. Funciona no navegador, e as fotos são processadas no próprio aparelho.

## O que tem

- **Embelezar:** Inteligente (ajuste automático), Automaquiagem, Aprimorar, pele, traços faciais, formato do rosto, expressão, correção de rosto, maquiagem, Make viral, manchas, dentes, olhos, cor do cabelo
- **Corpo:** alongar, barriga, quadril e busto (com o fundo protegido), braços, músculo, tatuagem
- Em fotos com mais gente, toque num rosto para editar só aquela pessoa
- **Editar:** cortar, luz e cor, borracha, fundo, texto, figurinhas, desenho, mosaico, molduras
- **Filtros** e **efeitos de luz**

## Colocar no ar (GitHub Pages)

1. No repositório, abra **Settings > Pages**.
2. Em **Source**, escolha **Deploy from a branch**.
3. Escolha **main** e **/ (root)** e clique em **Save**.

Não há etapa de build. No celular, abra o endereço e use "Adicionar à tela inicial".

## Arquivos

| Arquivo | Função |
|---|---|
| `app.js` | Tela, histórico e salvamento |
| `tools.js` | Ferramentas |
| `beauty.js` | Automaquiagem, traços, expressão, correção, músculo, tatuagem e aprimorar |
| `face.js` | Detecção de rosto, corpo e cabelo |
| `gl.js` | Efeitos de imagem |
| `inpaint.js` | Borracha e manchas |
| `sw.js` | Uso sem internet |
| `vendor/`, `models/` | MediaPipe, do Google (licença Apache 2.0) |
