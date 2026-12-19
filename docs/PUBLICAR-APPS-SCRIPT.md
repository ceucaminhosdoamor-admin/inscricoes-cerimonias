# Publicar o Apps Script sozinho (uma configuração só)

Feito uma vez, todo push em `main` que mexe em `apps-script/` roda os testes e, se passarem, atualiza a MESMA implantação (o link /exec não muda).

1. Apps Script API ligada: https://script.google.com/home/usersettings → "Google Apps Script API" = Ativado (na conta do Céu).
2. Pegar o ID do script (Configurações do projeto → ID do script) e o ID da implantação (Implantar → Gerenciar implantações → ID da implantação do Web app).
3. Gerar a autorização (no computador, uma vez): `npx @google/clasp@2 login` e entrar com a conta do Céu. Isso cria o arquivo `~/.clasprc.json`.
4. No GitHub, repo → Settings → Secrets and variables → Actions → New repository secret:
   - `CLASPRC_JSON` = conteúdo inteiro do `~/.clasprc.json`
   - `APPS_SCRIPT_ID` = ID do script
   - `APPS_SCRIPT_DEPLOYMENT_ID` = ID da implantação
5. Se algum dia suspeitar de vazamento: myaccount.google.com → Segurança → Acesso de terceiros → remover o "clasp" e refazer o passo 3.

Segredos nunca vão para o chat nem para o código.
