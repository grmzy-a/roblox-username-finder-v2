# Roblox Username Finder

## Estrutura
- `public/index.html`: site completo (HTML, CSS e JavaScript).
- `netlify/functions/check-username.js`: função de servidor que consulta a validação pública de username do Roblox.
- `netlify.toml`: publica somente `public/` e mantém as funções em `netlify/functions/`.

## Publicação
1. Envie a pasta `public` para a raiz do repositório.
2. Envie `netlify/functions/check-username.js`, mantendo exatamente o caminho.
3. Substitua o `netlify.toml` existente por este.
4. No Netlify, mantenha a branch `main`, deixe o build command vazio e publique o diretório `public` (o `netlify.toml` já configura isso).
5. Faça um novo deploy.

## Teste
Abra `https://SEU-SITE/.netlify/functions/check-username` com GET: deve responder 405, porque a função aceita POST. A interface chama a função com POST automaticamente.

## Observações importantes
- A ferramenta não pede senha, cookie ou autenticação Roblox.
- O código só classifica como disponível quando o endpoint devolve `code: 0`; `code: 1` é ocupado. Outros códigos e falhas são tratados como erros, nunca como disponíveis.
- Roblox pode alterar endpoints, regras de validação ou limites. Nenhum cliente independente consegue prometer disponibilidade permanente da API.
- Não faça muitas consultas em sequência. O site aplica um intervalo entre consultas e respeita respostas de limite (HTTP 429).
