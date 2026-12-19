# Briefing: inscrições das cerimônias do Céu Caminhos do Amor

Leia este arquivo inteiro antes de mexer em qualquer coisa. Ele resume o que foi decidido com o Vítão (Tatanka) em dezembro de 2026.

## Quem é o cliente

- **Céu Caminhos do Amor** (Instituto Espiritual Xamânico Céu Caminhos do Amor), Rua Amazonas, s/nº, Coronel Freitas, SC. Sem fins lucrativos. Padrinhos: Madrinha Cleu e Padrinho Beto.
- Cerimônias com a consagração da ayahuasca no **primeiro sábado do mês, de fevereiro a dezembro**, das 16h às 22h, com pernoite opcional sem custo. Janeiro não tem.
- Média de 80 a 120 pessoas por cerimônia; o espaço comporta 400.
- Contribuição de **R$ 150,00**, **só em espécie**, no dia. Nada de pagamento antecipado (decisão dos padrinhos).
- Quem fala com você: **Vítão**. Ele gosta de tratamento de "brother", com gírias, ele como aprendiz humilde, mas com profissionalismo máximo. Respostas curtas, práticas, sem inventar dados. Sempre em português do Brasil.

## Quem vai operar esta sessão

Quem abre o projeto pode ser a **Fernanda**, que está ajudando na implantação e **não tem conhecimento técnico**. Ela segue o "Manual de Instalação" (pasta `manual-de-instalacao/`) e cola mensagens prontas. Com ela:

- Um passo por vez. Espere ela responder "feito" antes do próximo.
- Palavras simples: diga onde clicar e o que ela vai ver na tela. Nada de jargão sem explicar.
- Ela trabalha no app do Claude (aba Code), logada na conta do Vítão. O Vítão acompanha pelo celular via Remote Control e pode entrar na conversa a qualquer momento.
- Não instale nada no computador dela (Node, Git, CLIs) sem perguntar e explicar por quê. A implantação inteira dá pra fazer sem instalar nada: colar o script no editor do Apps Script e arrastar a pasta `site` no Netlify.
- Nunca peça senhas ou códigos na conversa. Ela digita direto no Google ou no Netlify.
- Quando ela precisar copiar um arquivo (Codigo.gs, appsscript.json), mostre o conteúdo inteiro num bloco só.
- No fim de cada etapa, liste o que ficou pendente.

## O problema que este projeto resolve

Antes: Google Forms → número adicionado num grupo de WhatsApp criado todo mês → outro formulário de confirmação na semana. Resultado: previsibilidade zero (gente sai e entra do grupo), novos sem achar informação e a equipe respondendo WhatsApp o tempo todo.

## O que foi decidido (não mude sem falar com o Vítão)

1. **O digital cuida só da logística antes do dia. O ritual continua no papel.** A ficha de anamnese física, a assinatura no verso a cada trabalho (compromisso legal do Instituto), o termo do menor grampeado na ficha, a pulseirinha e as conversas com os novos ficam exatamente como são. Nunca proponha digitalizar a ficha de anamnese ou a assinatura.
2. **Inscrição curta, sem dados de saúde.** Campos: nome completo, data de nascimento, celular, já consagrou ayahuasca (sim/não), se sim: foi no Céu (sim/não), pretende pernoitar (sim/não/talvez). **Carona (opcional, aprovado pelo Vítão em 17/12/2026):** preciso / posso dar / já tenho como ir; quem precisa ou oferece informa a cidade de saída, marca a autorização para a equipe passar o WhatsApp e, se oferece, os lugares (1 a 4).

   **E-mail (opcional, aprovado pelo Vítão em 18/12/2026):** campo depois do celular, colunas R (E-mail) e S (Lembretes por e-mail) em Inscrições. Quem preenche recebe, às HORA_AVISO, o link de confirmação na segunda (c.segunda) e um lembrete na sexta se ainda estiver Aguardando; `enviarLembretesEmail_` marca 'seg'/'sex' na coluna S e respeita a cota do MailApp. A tela de sucesso também oferece "Me lembra de confirmar" (Google Agenda e .ics) na segunda às 9h.
3. **Pulseira = quem nunca consagrou ayahuasca.** Ficha nova = primeira vez no Céu (nunca consagrou OU consagrou só em outro lugar).
4. **Idade:** mínimo 16. Com 16 e 17, aceita e avisa do termo (assinado e reconhecido em cartório pelos responsáveis, um deles acompanha). Base: Resolução CONAD nº 1, cap. 4, item 8.
5. **Confirmação:** na segunda da semana do trabalho a equipe posta UM aviso na Comunidade Céu Caminhos do Amor (WhatsApp, canal só de avisos) com o link `/confirmar`. Prazo: **sábado às 9h** (mudou em 18/12/2026; antes era quinta às 20h; chave `PRAZO_HORA` na aba Config). Inscrição feita a partir da segunda já conta como confirmada. Depois do prazo, inscrição e confirmação fecham ("fale com a equipe no privado").
6. **Lista do dia** sai sozinha no sábado às 9h, em PDF, por e-mail para a equipe.
7. **Grupo mensal do WhatsApp acaba**, entra a Comunidade fixa. (Aguardando ok dos padrinhos.)
8. **Pilha:** site estático no **Netlify** + **Google Apps Script** com uma **planilha Google** como banco, tudo na conta `ceucaminhosdoamor@gmail.com`. Custo zero. Vercel foi descartado: o plano grátis é só para uso pessoal e não comercial.
9. **Nível 2 (futuro, só se a Comunidade não der conta):** lembrete individual pelo WhatsApp via API oficial da Meta (Cloud API), com número dedicado, igual ao sistema que o Vítão fez para a Cleu Maria Terapias. Tem custo por mensagem.

## Estrutura

```
apps-script/Codigo.gs        backend: doGet (status), doPost (inscrever, confirmar), rotinaHoraria, lista PDF, painel, backup
apps-script/appsscript.json  manifesto (fuso America/Sao_Paulo, web app anônimo executando como o dono)
site/index.html              página principal + formulário de inscrição
site/confirmar.html          confirmação de presença (/confirmar)
site/app.js                  toda a lógica do site (sem dependências)
site/config.js               ÚNICO arquivo que a equipe edita: API, link da Comunidade, valor, contatos
site/styles.css              identidade do Céu
site/netlify.toml            cabeçalhos de segurança (CSP etc.) e /confirmar
testes/mock-google.js        simulação dos serviços do Google
testes/teste.js              94 testes do backend: node testes/teste.js
testes/servidor-local.js     roda o backend localmente para testar o site de ponta a ponta
docs/GUIA-INSTALACAO.md      passo a passo para o Vítão
docs/CHECKLIST-TESTE.md      teste com a equipe antes de lançar
manual-de-instalacao/        Manual de Instalação ilustrado (página HTML pública para quem instala)
BRIEFING.md                  plano detalhado de melhorias para a próxima sessão no Claude Code
```

## Banco de dados (planilha)

| Aba | Conteúdo |
|---|---|
| Agenda | Id, Data, Título, Abre inscrições, Aviso enviado, Lista enviada |
| Inscrições | uma linha por pessoa por cerimônia; Resposta = Aguardando / Vou / Não vou |
| Irmãos | cadastro único por celular (reconhece quem volta) |
| Painel | números da próxima cerimônia, reescrito pelo script |
| Config | chave/valor editável pela equipe |
| Log | erros e eventos, sem dados pessoais |
| Caronas | reescrita de hora em hora: sugestões de quem leva quem (1º mesma cidade, 2º mesma direção), quem ficou sem carona e quem oferece |
| Cidades | uma linha por cidade de saída; a equipe preenche a coluna Direção (cidades no mesmo caminho = mesma direção) |

Inscrições ganhou 4 colunas no fim: Carona, Cidade de saída, Lugares no carro, Pode passar o contato. O quadro de caronas vai por e-mail toda segunda às HORA_AVISO, enquanto a inscrição está aberta, para EMAILS_CARONA (vazio = EMAILS_EQUIPE). A lista do dia continua sem celulares.

**Lembrança no aparelho (aprovado em 17/12/2026):** depois de uma inscrição ou confirmação com sucesso, o site guarda em `localStorage` (`ceu-inscricao`) nome, nascimento, celular e cidade de saída, e preenche da próxima vez com a faixa "Que bom te ver de novo" + "Não é você? Limpar". "Já consagrou" só volta marcado se foi "Sim, no Céu". Pernoite e carona nunca são lembrados.

Celular é gravado só com dígitos (11), datas como texto `aaaa-mm-dd`. Fuso fixo -03:00 (Brasil sem horário de verão).

## Regras de segurança (obrigatórias)

- O site **nunca recebe dados pessoais de volta**. `doGet ?acao=status` só devolve agenda, valor e janelas.
- Inscrição repetida do mesmo celular só atualiza a linha e responde igual (não revela se alguém já estava inscrito).
- Confirmar exige celular + data de nascimento iguais aos da inscrição.
- Ninguém é travado por errar a própria data (busca segue com o limite antigo de 8 em 10 min). Em vez de bloquear, o painel mostra em Pendências "Conferir com a pessoa" quando um celular soma 6 erros de data em 6 h ou quando uma nova inscrição troca a data de nascimento (Propriedade ALERTAS, 14 dias). Decisão do Vítão em 19/12/2026. O toque em "Entrar no grupo" responde sempre igual. Envio acima de 8 KB é recusado.
- Campo-isca `empresa`, tempo mínimo de 3 s, 1 envio por celular a cada 20 s, 40 envios por minuto no total.
- Textos que começam com `= + - @` são gravados com apóstrofo (sem fórmula). O nome não aceita `< > { } [ ] \ / = @ # $ % ^ * _ | ~` \`.
- Saídas do script em HTML passam por `esc_()`. No site, conteúdo dinâmico só com `textContent`.
- CSP no `netlify.toml`: scripts só do próprio site; conexões só com `script.google.com` e `script.googleusercontent.com`. Nada de CDN, nada de script inline.
- Planilha compartilhada só com a equipe. Conta do Céu com verificação em duas etapas.
- Plano B: o Google Forms antigo fica guardado para trocar o link da bio se algo falhar.

## Identidade visual

- Paleta oficial: `#473631` (terra), `#f2a032` (laranja), `#d2d6b9` (sálvia), `#efdf8b` (palha), `#faca2f` (sol), `#029aa9` (turquesa). Chão do site: `#eceee0`. Turquesa para texto: `#01707b` (contraste).
- Fonte oficial: **Rumble Brave** (títulos), já em `site/fonts/RumbleBrave.woff2` (convertida do .otf enviado pelo Vítão); se faltar, cai em Cinzel. Texto: Jost. As duas são auto-hospedadas (SIL OFL).
- Logomarca: sol e lua com rostos e nuvens (arquivo IMG_1978.png do Vítão), já no projeto em `site/img/logo.png`, `logo-160.webp` e `logo-320.webp`.
- Kit de marca no Canva: "Paleta Céu".
- Tom: acolhedor, simples, sem emoji. Fechamento "Aho Mitakuye Oyasin".

## Design do site (refinamento de dezembro de 2026)

- Tokens em OKLCH no topo de `site/styles.css`: papel (off-white quente), céu claro, céu, céu-fundo, noite, noite-2, floresta, sol, fogo, terra. Céu, sol e noite amostrados das artes do Céu no Canva; terra, fogo e turquesa da paleta oficial. Nada de preto puro, azul puro ou degradê roxo.
- Topo: foto da fogueira (`img/fogo-*.webp`), recortada para não mostrar participantes, com véu azul-noite; logo sol e lua (`img/logo-*.webp`). 100dvh no celular.
- Desktop: duas colunas (informações e inscrição); a inscrição fica fixa ao rolar só em telas com 1000 px de altura ou mais.
- Celular: botão flutuante "Quero participar" aparece depois do topo e some quando o formulário está na tela.
- Dúvidas: foto dos padrinhos no rio (`img/padrinhos-*.webp`), contatos como botões.
- Não usar fotos de rituais com participantes identificáveis (ex.: a roda com várias pessoas) sem autorização de cada um.
- Prévia de link: `img/og.jpg` (1200×630), apontada para https://ceucaminhosdoamor.netlify.app/img/og.jpg. Se o endereço do site for outro, troque no og:image do index.html.

## Agenda 2027

06/02 Abertura de Portais · 06/03 Águas de Março · 03/04 Força da Águia · 01/05 Flores de Pachamama · 05/06 Reencontro de Alma · 03/07 Animais de Poder · 07/08 O Som do Coração · 04/09 Flores do Amor · 02/10 Criança Interior · 06/11 Ancestralidade · 04/12 Celebração dos 15 anos do Céu.
A fonte oficial é a aba Agenda. `site/config.js` tem uma cópia só para o modo prévia.

## Pendências

- [ ] Ok dos padrinhos para trocar o grupo mensal pela Comunidade.
- [ ] Link de convite da Comunidade.
- [ ] Quem da equipe recebe os e-mails (EMAILS_EQUIPE).
- [ ] Data de abertura da primeira inscrição (Abertura de Portais: aberta desde 16/12/2026 por decisão do Vítão; as demais abrem sempre no domingo seguinte à cerimônia).
- [ ] Comunidade: por agora focada nas cerimônias; cursos e eventos entram de vez em quando no canal de Avisos (máx. 1 ou 2 posts por semana). Decidido com o Vítão em 17/12/2026.
- [ ] Domínio próprio (.com.br) é opcional, para depois.

## Como trabalhar neste projeto

- Rode `node testes/teste.js` antes e depois de qualquer mudança no `Codigo.gs`. Tudo tem que passar.
- Para testar o site de ponta a ponta: `node testes/servidor-local.js 8787 2027-01-15T10:00:00-03:00`, troque `API` em uma cópia do `config.js` para `http://localhost:8787/exec`, sirva a pasta `site` com `python3 -m http.server` e use Playwright.
- Com `API` vazio, o site roda em **modo prévia** (simula as respostas e avisa que nada é enviado).
- Publicar o site: Netlify (arrastar a pasta `site`, ou `netlify deploy --prod --dir site`).
- Publicar o script: colar no editor do Apps Script ou usar `clasp push`; depois **Gerenciar implantações > Nova versão** (a URL `/exec` não muda).
- Antes de mudar uma regra da seção "O que foi decidido", pergunte ao Vítão.

## Ideias para depois (não fazer sem pedido)

- Nível 2: lembrete individual no WhatsApp (Meta Cloud API).
- Inscrição para os eventos do domingo (Caminhar em Beleza, Rapé Conduzido, Cirandas) e para os Círculos do Sol e da Lua, reaproveitando a mesma base.
- Relatório anual: quantos novos por mês, retorno de quem veio pela primeira vez.

## Painel da equipe (17/12/2026)
- UMA implantação só (anônima, executa como o dono). O painel abre por `...exec?acao=painel&k=CHAVE`; a chave fica nas Propriedades do script (PAINEL_CHAVE). Menu Céu > "Mostrar o link do painel" / "Trocar a chave do painel".
- Tabela DIRECOES_REGIAO (Oeste SC) é rascunho; a aba Cidades manda mais.
