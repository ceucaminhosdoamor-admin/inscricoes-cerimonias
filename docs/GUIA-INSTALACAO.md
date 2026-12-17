# Guia de instalação: inscrições das cerimônias do Céu

Leva uns 30 minutos. Faça tudo **logado na conta ceucaminhosdoamor@gmail.com**.

## Antes de começar

- [ ] Verificação em duas etapas ligada na conta do Céu (myaccount.google.com > Segurança).
- [ ] Link de convite da Comunidade Céu Caminhos do Amor no WhatsApp em mãos.

## Parte 1: a planilha e o script (Google)

1. No Google Drive da conta do Céu, crie uma planilha em branco chamada **Céu · Inscrições das cerimônias**.
2. Na planilha, abra **Extensões > Apps Script**.
3. Apague o que estiver no arquivo `Código.gs` e cole todo o conteúdo de `apps-script/Codigo.gs`.
4. Clique na engrenagem (**Configurações do projeto**), marque **Mostrar o arquivo de manifesto "appsscript.json"** e cole nele o conteúdo de `apps-script/appsscript.json`.
5. Salve. No topo, escolha a função **instalar** e clique em **Executar**. O Google vai pedir autorização: aceite com a conta do Céu. (Aparece um aviso de "app não verificado": clique em Avançado > Acessar. É o script de vocês mesmos.)
6. Volte para a planilha e confira as abas: Agenda, Inscrições, Irmãos, Painel, Config e Log. Aparece também o menu **Céu** no topo.
7. Na aba **Config**, preencha:
   - `EMAILS_EQUIPE`: os e-mails que recebem o aviso da segunda e a lista da quinta, separados por vírgula.
   - `VALOR_CONTRIBUICAO`: já vem como `R$ 150,00`. Mude aqui se o valor mudar.
   - `SITE_URL`: deixe como está até a Parte 2.
8. Na aba **Agenda**, confira as datas. A coluna "Abre inscrições" da primeira (Abertura de Portais) está em 10/01/2027 (domingo). As outras abrem sozinhas no dia seguinte à cerimônia anterior.
9. No Apps Script: **Implantar > Nova implantação** > tipo **App da Web**.
   - Executar como: **Eu** (a conta do Céu)
   - Quem pode acessar: **Qualquer pessoa**
   - Implantar. Copie a **URL do app da Web** (termina em `/exec`).

> "Qualquer pessoa" significa que o site consegue enviar inscrições. Ninguém consegue ler a planilha por esse link: o script só recebe dados e nunca devolve dados de ninguém.

## Parte 2: o site (Netlify)

1. Abra `site/config.js` e preencha:
   - `API`: a URL `/exec` da Parte 1.
   - `COMUNIDADE`: o link de convite da Comunidade.
   - `VALOR`: já vem como `R$ 150,00`. Se mudar, mude aqui e na aba Config.
   - `CONTATOS`: confira os nomes e números.
2. A logo e a fonte oficial (Rumble Brave) já estão no projeto. Não precisa colocar nada.
3. Em app.netlify.com: **Add new site > Deploy manually** e arraste a pasta `site` inteira.
4. Em **Site configuration > Change site name**, use algo como `ceucaminhosdoamor`. O endereço fica `https://ceucaminhosdoamor.netlify.app`.
5. Volte na aba **Config** da planilha e coloque esse endereço em `SITE_URL`.

## Parte 3: teste com a equipe (antes de divulgar)

Siga `docs/CHECKLIST-TESTE.md`. Só troque o link da bio depois de passar em tudo.

## Parte 4: divulgar

- Link da bio do Instagram: o endereço do site.
- Fixe o mesmo link na descrição da Comunidade Céu Caminhos do Amor.
- **Guarde o Google Forms antigo.** Ele é o plano B: se algo falhar, troque o link da bio por ele.

## Como fica o dia a dia

| Quando | O que acontece sozinho | O que a equipe faz |
|---|---|---|
| Dia seguinte à cerimônia | Abre a inscrição da próxima | Nada |
| Segunda da semana do trabalho, 9h | Chega um e-mail com o texto do aviso pronto | Copia e posta no canal de avisos da Comunidade |
| Até quinta, 20h | Confirmações caem na planilha; o Painel se atualiza de hora em hora | Acompanha pelo Painel, se quiser |
| Quinta, 20h | Fecha inscrições e confirmações; chega no e-mail a lista do dia em PDF | Imprime a lista |
| Sábado | Nada | Ficha, assinatura, pulseira e conversa com os novos, como sempre |
| Todo domingo | Backup da planilha numa pasta do Drive | Nada |

O menu **Céu** na planilha tem atalhos para gerar a lista, mandar o aviso ou fazer backup na hora.

## Se mudar o código do script

Depois de colar uma versão nova: **Implantar > Gerenciar implantações > lápis > Versão: Nova versão > Implantar**. Assim a URL `/exec` continua a mesma e o site não precisa mudar.

## Segurança, em resumo

- Só a equipe tem acesso à planilha. Nunca compartilhe com "qualquer pessoa com o link".
- Verificação em duas etapas na conta do Céu.
- A inscrição não pede nada de saúde. O que é sensível continua na ficha de papel.
- O site tem proteções contra robôs (campo-isca, tempo mínimo, limite por celular e por minuto).
- Para confirmar presença, celular e data de nascimento precisam bater com a inscrição.
