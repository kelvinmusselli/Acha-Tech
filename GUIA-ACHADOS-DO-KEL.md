# Achados do Kel — ativação segura

**Canal exclusivo:** https://t.me/achadosdokel

A automação usa o código do Acha-Tech, com catálogo Shopee, links de afiliado e publicação programada no Telegram.

## 1. Cadastre os Secrets do GitHub

Acesse: https://github.com/kelvinmusselli/Acha-Tech/settings/secrets/actions

Em **New repository secret**, salve os valores diretamente no GitHub (nunca no código ou no chat):

| Nome | Valor |
|---|---|
| `SHOPEE_APP_ID` | App ID da Open API de afiliados |
| `SHOPEE_SECRET` | App Secret da mesma aplicação Shopee |
| `TELEGRAM_BOT_TOKEN` | Token obtido no BotFather |
| `TELEGRAM_OWNER_ID` | Seu ID numérico de usuário no Telegram, consultável por um bot informativo confiável ou pela API do Telegram |
| `DASHBOARD_PASSWORD` | Senha forte exclusiva para criptografar os dados e abrir o painel |

**Atenção:** os Secrets da Vercel não são copiados para o GitHub. A variável de segredo Shopee neste projeto chama-se `SHOPEE_SECRET`, não `SHOPEE_APP_SECRET`.

O robô não publica enquanto os três Secrets de segurança `DASHBOARD_PASSWORD`, `TELEGRAM_BOT_TOKEN` e `TELEGRAM_OWNER_ID` não estiverem configurados. Sem as duas credenciais da Shopee, o bot entra em modo manual e não busca produtos sozinho.

## 2. Configure o Telegram

- Adicione seu bot como **administrador** do canal público `@achadosdokel`.
- Ative a permissão **Postar mensagens**.
- Envie `/start` em uma conversa privada com seu bot. Depois use `/status` para conferir.

A cada rodada, o código consulta o canal `@achadosdokel` e confere se o bot é administrador e pode publicar. Não publica em outros grupos ou canais.

## 3. Primeiro teste

Acesse: https://github.com/kelvinmusselli/Acha-Tech/actions/workflows/acha-tech.yml

Ative os workflows caso o GitHub solicite. Selecione **Run workflow**, execute, e confira os logs. Uma execução verde, sozinha, não garante que a Shopee e o Telegram foram validados: abra o passo **Rodada** e confira o diagnóstico e se há produtos no catálogo. Faça primeiro o teste com o bot administrador e os segredos cadastrados.

## 4. Painel

Depois que o workflow criar o branch `gh-pages`, ative **Settings > Pages > Deploy from a branch > gh-pages > /(root)**. O endereço esperado é https://kelvinmusselli.github.io/Acha-Tech/, desde que Pages esteja habilitado.

## 5. Regras configuradas

- Brasil: `America/Sao_Paulo`.
- Janela: 08:00–23:00, com execução programada a cada 15 minutos.
- Um post por rodada; intervalo mínimo de 30 minutos; até 30 posts por dia.
- Desconto mínimo 20%, comissão mínima 5%, nota mínima 4,5 e vendas mínimas 50.
- Faixa de preço: R$ 20 a R$ 1.000,00.
- Não repetir o mesmo produto em menos de 7 dias.
- Suspender após 3 falhas consecutivas.
- Publicidade identificada com `#publi`.

Os intervalos reais podem ser maiores por atrasos de agendamento do GitHub Actions ou ausência de produtos que atendam aos filtros. Confirme os termos atuais da Shopee e do Telegram para o uso planejado.

## Diagnóstico de erros

- **SHOPEE_APP_ID / SHOPEE_SECRET**: confirme as credenciais e o acesso à Open API.
- **TELEGRAM_OWNER_ID**: insira seu ID numérico pessoal, não o nome do canal.
- **O bot precisa ser administrador**: confirme que o username do canal é `@achadosdokel` e a permissão de postar.
- **Catálogo vazio**: confirme credenciais, limites da API e filtros; não publique produtos com preços incertos.

Não compartilhe tokens, senhas ou App Secret por mensagens.
