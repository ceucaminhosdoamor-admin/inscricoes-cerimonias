# BRIEFING · Inscrições das cerimônias do Céu Caminhos do Amor
### Próxima rodada no Claude Code: revisar, endurecer e refinar tudo o que foi criado no Claude (chat)

> Versão de 17/12/2026. Escrito para uma sessão nova do Claude Code que **não viu nada** da conversa original.
> Leia este arquivo inteiro, depois o `CLAUDE.md` (memória permanente do projeto), e só então toque em qualquer arquivo.

---

## 0. Como você deve trabalhar nesta sessão

**Quem fala com você.** O Vítão (nome espiritual Tatanka), da equipe do Céu. Ele quer tratamento de "brother", com gírias, ele no papel de aprendiz humilde, mas com profissionalismo máximo. Respostas em português do Brasil, curtas, começando pelo resultado. Nunca invente dados.

**Às vezes quem opera é outra pessoa da equipe, sem conhecimento técnico** (veja a seção "Quem vai operar esta sessão" no `CLAUDE.md`). Nesse caso: um passo por vez, palavras simples, nada de instalar coisas sem perguntar, nunca pedir senhas na conversa.

**Regras de ouro**

1. **Não recrie nada do zero.** Tudo aqui funciona e foi testado. O trabalho é revisar, corrigir e refinar.
2. **Não mude textos, regras, estrutura ou funcionalidades sem perguntar.** A seção 3 lista o que está travado. Mudanças de design que não mexem em texto nem em fluxo podem ser feitas, mas mostre antes e depois.
3. **Uma frente por vez, em etapas pequenas.** Ao fim de cada etapa: rode os testes, tire prints de desktop (1280×800) e celular (390×844 e 320×640), compare com o antes e só depois siga.
4. **Toda mudança no `apps-script/Codigo.gs` passa por `node testes/teste.js`.** Hoje são 66 testes, e todos precisam passar. Toda regra nova ganha teste novo.
5. **Sem bibliotecas pesadas.** O site é HTML, CSS e JS puros, sem build, sem framework, sem CDN. A CSP do `site/netlify.toml` bloqueia scripts e estilos de fora. Se precisar de algo, justifique e pergunte.
6. **Privacidade acima de estética.** Nada de fotos de rituais com participantes reconhecíveis sem autorização. Nada de dados de saúde no digital. O site nunca devolve dados pessoais.
7. **Antes de cada commit ou entrega, liste o que mudou arquivo por arquivo.**

---

## 1. Contexto em um minuto

- **Céu Caminhos do Amor** é o Instituto Espiritual Xamânico Céu Caminhos do Amor: Rua Amazonas, s/nº, Coronel Freitas (SC), sem fins lucrativos. Os padrinhos são a **Madrinha Cleu** e o **Padrinho Beto**.
- As **cerimônias com consagração da ayahuasca** acontecem no primeiro sábado de cada mês, de fevereiro a dezembro, das 16h às 22h, com pernoite opcional e sem custo. Janeiro não tem cerimônia.
- Vêm de 80 a 120 pessoas por cerimônia, e a lotação informada é de 400. A contribuição é de **R$ 150,00, só em espécie, no dia**. Não existe pagamento antecipado.
- **O problema antigo:** a inscrição era um Google Forms, depois cada pessoa entrava num grupo de WhatsApp criado todo mês e, na semana, preenchia outro formulário de confirmação. A previsibilidade era zero: gente entrando e saindo do grupo, novos sem achar informação e a equipe respondendo WhatsApp sem parar.
- **A solução que já foi construída:**
  - um site estático no Netlify, com inscrição curta e confirmação de presença;
  - um Google Apps Script com uma planilha como banco, na conta `ceucaminhosdoamor@gmail.com`;
  - automações: aviso pronto para a Comunidade na segunda, lista do dia em PDF no sábado às 9h (prazo mudou em 18/12/2026), painel e backup semanal;
  - uma Comunidade fixa no WhatsApp no lugar do grupo mensal.
- **O ritual continua no papel:** a ficha de anamnese, a assinatura no verso a cada trabalho, o termo do menor, a pulseirinha e a conversa com os novos.

---

## 2. O que existe hoje (inventário completo)

### 2.1 Artefatos publicados no Claude (fora do repositório)

O Claude Code não consegue publicar nem editar esses artefatos. Se algum deles precisar mudar, entregue o HTML pronto e avise o Vítão para republicar pelo chat.

| O quê | Link | Visibilidade | Fonte no repositório |
|---|---|---|---|
| Manual de Instalação (antes "Manual da Fer") | https://claude.ai/artifact/Ewmwpy6QZFB6CkBeABFaHy | **Público** (a pessoa que instala usa) | `manual-de-instalacao/index.html` |
| Prévia do site (modo demonstração) | https://claude.ai/artifact/KE8BvXiept21Ntoa9RL42r | Privado | `site/` com `API` vazio + meta `claude:search` |
| Agenda Céu 2027 (botões para salvar no Google, Outlook e Apple) | https://claude.ai/artifact/7HsXT7enGiLk176NGhxL5e | Privado | não está no repositório |
| Prévia do novo fluxo (canvas com 5 telas) | https://claude.ai/artifact/4awDgfmqabjbPpWKhBD6xh | Privado | não está no repositório (desatualizado em relação ao site) |
| Vídeo do fluxo (58 s, vertical) | entregue como arquivo no chat | — | não está no repositório |

### 2.2 Árvore do repositório

```
ceu-cerimonias/
├── BRIEFING.md                  ← este arquivo
├── CLAUDE.md                    ← memória permanente: decisões, segurança, identidade, pendências
├── README.md
├── apps-script/
│   ├── Codigo.gs                ← backend inteiro (665 linhas)
│   └── appsscript.json          ← fuso America/Sao_Paulo, V8, web app anônimo executando como o dono
├── site/                        ← o que vai para o Netlify (arrastar ESTA pasta)
│   ├── index.html               ← página principal + inscrição
│   ├── confirmar.html           ← confirmação de presença (/confirmar via redirect 200)
│   ├── app.js                   ← toda a lógica do site (254 linhas, sem dependências)
│   ├── config.js                ← ÚNICO arquivo que a equipe edita (API, Comunidade, valor, contatos, agenda de reserva)
│   ├── styles.css               ← design system em tokens OKLCH (182 linhas)
│   ├── netlify.toml             ← CSP e cabeçalhos de segurança, redirect /confirmar
│   ├── fonts/                   ← RumbleBrave.woff2 (oficial), Cinzel 700, Jost 400/500/600 (OFL) + LEIA-ME.txt
│   └── img/                     ← fogo-800/1400/2000.webp, padrinhos-700/1200.webp, logo-160/320.webp, logo.png, favicon.png, og.jpg
├── manual-de-instalacao/
│   ├── index.html               ← Manual de Instalação (página única, Google Fonts Abril Fatface + Jost como reserva)
│   └── fonts/RumbleBrave.woff2
├── docs/
│   ├── GUIA-INSTALACAO.md       ← passo a passo técnico (planilha, script, Netlify)
│   └── CHECKLIST-TESTE.md       ← teste com a equipe antes de divulgar
└── testes/
    ├── mock-google.js           ← simulação de SpreadsheetApp, CacheService, LockService, MailApp, DriveApp, etc.
    ├── teste.js                 ← 66 testes do backend
    └── servidor-local.js        ← roda o Codigo.gs como API HTTP local para testar o site de ponta a ponta
```

### 2.3 Fluxo de ponta a ponta (como funciona hoje)

1. **Dia seguinte à cerimônia anterior:** abre a inscrição da próxima. A data vem da coluna "Abre inscrições" da aba Agenda. Vazia, vale o dia seguinte à cerimônia anterior. A primeira, Abertura de Portais, abre em 11/01/2027.
2. **A pessoa acessa o site** pelo link da bio do Instagram. O site chama `GET ?acao=status`, que devolve a próxima cerimônia, as janelas, a agenda e o valor, **sem nenhum dado pessoal** e com cache de 5 minutos.
3. **Inscrição** (`POST acao=inscrever`): nome completo, nascimento, celular, já consagrou (sim/não), se sim foi no Céu (sim/não), pernoite (sim/não/talvez).
   - Validação no site e de novo no servidor.
   - Idade mínima de 16. Com 16 e 17, a inscrição é aceita com aviso do termo.
   - Inscrição repetida do mesmo celular atualiza a linha e dá a mesma resposta, sem revelar nada.
   - Inscrição feita a partir da segunda da semana já entra como "Vou".
4. **Segunda da semana do trabalho, às 9h** (`rotinaHoraria`): um e-mail chega para `EMAILS_EQUIPE` com o texto pronto para postar no canal de avisos da Comunidade, incluindo o link `/confirmar`.
5. **Confirmação** (`POST acao=confirmar`): celular + data de nascimento precisam bater com a inscrição. A resposta é "Vou" ou "Não vou" e pode ser trocada até o prazo.
6. **Sábado às 9h (antes: quinta às 20h):** fecham inscrição e confirmação. A lista do dia sai em PDF (HTML → PDF pelo `Utilities.getAs`) e vai por e-mail, com os totais: confirmados, 1ª vez no Céu (ficha nova), nunca consagraram (pulseira), pernoite, menores (termo), sem resposta e "não vou".
7. **De hora em hora:** o painel é atualizado. **Domingo:** backup da planilha numa pasta do Drive, guardando as 8 últimas cópias.
8. **Sábado:** nada de digital. A ficha, a assinatura, a pulseira e a conversa acontecem como sempre.

### 2.4 Funções do `Codigo.gs` (mapa rápido)

| Grupo | Funções |
|---|---|
| Instalação e menu | `onOpen`, `instalar` (cria as abas, a Config, a Agenda 2027 e o gatilho horário; pode rodar de novo sem duplicar) |
| Web app | `doGet` (só `acao=status`), `doPost` (`inscrever` / `confirmar`, com JSON inválido tratado) |
| Datas | `agora_`, `instante_` (fuso fixo -03:00), `diaIso_`, `somaDias_`, `normalizaDia_`, `diaTexto_`, `diaCurto_`, `agenda_`, `proxima_`, `status_` |
| Validação e segurança | `limpaTexto_`, `seguro_` (anti-fórmula), `soDigitos_`, `normalizaCelular_` (11 dígitos, aceita 55), `normalizaNascimento_`, `idadeEm_`, `simNao_`, `pernoite_`, `barreiras_` (campo-isca, tempo ≥ 3 s, 1 envio por celular a cada 20 s, 40 envios/min no total) |
| Regras | `inscrever_`, `registraIrmao_`, `confirmar_` |
| Rotinas | `rotinaHoraria`, `marcaAgenda_`, `textoAviso_`, `enviarAviso_`, `enviarAvisoAgora`, `inscritosDe_`, `contagem_`, `esc_`, `htmlLista_`, `pdfLista_`, `enviarLista_`, `enviarListaAgora`, `atualizarPainel`, `fazerBackup` |
| Utilidades | `planilha_`, `aba_`, `criarAba_`, `ler_`, `config_` (com cache em memória `_cfg`), `log_` (sem dados pessoais, limitado a 2000 linhas), `json_` |

**Abas da planilha:** Agenda · Inscrições · Irmãos · Painel · Config · Log (colunas exatas no `CLAUDE.md`).

---

## 3. Decisões travadas (só mude com ok explícito do Vítão)

1. O digital cuida só da logística antes do dia. **A ficha de anamnese, a assinatura e o termo continuam em papel.** Nunca proponha digitalizar isso.
2. A inscrição tem **exatamente os 6 campos** da seção 2.3. Nada de saúde ou medicação no digital.
3. A **pulseira** é para quem nunca consagrou ayahuasca. A **ficha nova** é para quem vem ao Céu pela primeira vez.
4. A idade mínima é 16, e com 16 e 17 é preciso o termo (Resolução CONAD nº 1, cap. 4, item 8).
5. A confirmação vai até **sábado às 9h** (antes: quinta às 20h). Inscrição feita na semana já conta como confirmada. Depois do prazo, tudo fecha.
6. A contribuição é **R$ 150,00 em espécie**, sem pagamento antecipado.
7. A pilha é **Netlify + Apps Script + planilha**, com custo zero. O Vercel foi descartado porque o plano grátis é só para uso pessoal e não comercial.
8. A Comunidade fixa no WhatsApp substitui o grupo mensal (falta o ok final dos padrinhos).
9. O Nível 2 (lembrete individual via Meta Cloud API) só entra se a Comunidade não der conta, e com pedido explícito.
10. Os textos do site foram aprovados. Qualquer mudança de texto é proposta, nunca aplicada direto.

---

## 4. Design system atual (o que já foi refinado)

**Referência de clima:** as artes do próprio Céu no Canva ("13 anos de Céu": céu cósmico azul-turquesa, sol dourado, nascer do sol pêssego; "Avô Fogo": fogo e noite). O Instagram @ceucaminhosdoamor bloqueia leitura automática, então peça prints se precisar.

**Proibido:** preto puro `#000`, azul puro `#00f`, degradê roxo de IA, kit de cartões brancos iguais, rótulos em caixa alta, emojis como ícone.

### 4.1 Tokens (topo do `site/styles.css`)

| Token | OKLCH | Hex aprox. | Uso |
|---|---|---|---|
| `--papel` | 0.975 0.014 85 | #fbf6ec | fundo geral |
| `--papel-2` | 0.945 0.022 85 | #f4ecdd | faixas, fundo de ícones |
| `--ceu-claro` | 0.88 0.065 228 | #abe1fa | textos de apoio sobre a noite |
| `--ceu` | 0.72 0.12 222 | #33b5da | decoração e foco (não usar em texto sobre o papel) |
| `--ceu-fundo` | 0.52 0.09 222 | #16748e | links e ícones (4,97:1 no papel) |
| `--noite` | 0.30 0.055 235 | #0b3245 | véu do topo, bloco de dúvidas, botão escuro |
| `--noite-2` | 0.22 0.045 240 | #031d2d | sombra da noite |
| `--floresta` | 0.42 0.075 155 | #26593b | bloco "Primeira vez no Céu?" |
| `--sol` | 0.86 0.165 92 | #f8cc2f | botão principal, títulos sobre o escuro |
| `--sol-claro` | 0.93 0.09 95 | — | destaques suaves |
| `--fogo` | 0.75 0.15 62 | #f09638 | brilho do botão, pontual |
| `--terra` | 0.35 0.03 40 | #49352f | texto (10,6:1 no papel) |
| `--terra-suave` | 0.50 0.03 45 | #725e55 | texto de apoio (5,6:1) |
| `--linha` | 0.88 0.02 85 | — | bordas e divisórias |

Paleta oficial do Céu (de onde vieram terra, fogo e turquesa): `#473631 #f2a032 #d2d6b9 #efdf8b #faca2f #029aa9`.

### 4.2 Tipografia, espaço e forma

- **Títulos:** Rumble Brave (arquivo oficial enviado pelo Vítão; a licença comercial está pendente, seção 9). H1 `clamp(3.4rem, 10vw, 7rem)`, H2 `clamp(2.4rem, 5vw, 3.4rem)`. A reserva é a Cinzel.
- **Texto:** Jost 400 a 18 px, com ênfase em 600. As fontes são auto-hospedadas.
- **Espaço:** escala de 8 em 8 (`--e1` a `--e7`, até 96 px). As seções ficam a 64 px no celular e a 96 px no desktop.
- **Raios concêntricos:** cartão 32 → bloco 20 → campo 12 → pílula 999.
- **Bordas** translúcidas, **sombras** quentes e suaves (`--sombra-1`, `--sombra-2`). Vidro com blur só no botão flutuante.

### 4.3 Componentes e comportamento

- **Topo:** foto da fogueira (recortada para não mostrar participantes), véu azul-noite com um escurecimento radial atrás do texto, logo sol e lua e 100dvh no celular.
- **Desktop ≥ 980 px:** duas colunas (`.colunas`), com informações à esquerda e inscrição à direita. A inscrição fica fixa ao rolar só em telas com 1000 px de altura ou mais; numa tela baixa o botão de enviar ficaria escondido.
- **Celular:** o botão flutuante "Quero participar" (`#flutua`) aparece depois do topo e some quando o formulário está na tela ou quando a inscrição está fechada.
- **Movimento:** a logo e o título "nascem" ao carregar, as seções `.surge` aparecem ao rolar e o botão mostra "Enviando…" com animação de carregando. Tudo fica desligado com `prefers-reduced-motion`.
- **Dúvidas:** foto dos padrinhos no rio e contatos como botões de WhatsApp (ícone de balão genérico, não o logo do WhatsApp).
- **Prévia de link:** `img/og.jpg` 1200×630, com `og:image` absoluto em `https://ceucaminhosdoamor.netlify.app/img/og.jpg`.

---

## 5. Como rodar e testar

```bash
# backend: 66 testes, tudo precisa passar
node testes/teste.js

# site sozinho (modo prévia, API vazio)
cd site && python3 -m http.server 8091      # http://localhost:8091

# ponta a ponta: backend local + site apontando para ele
node testes/servidor-local.js 8787 2027-01-15T10:00:00-03:00   # data simulada
cp -r site /tmp/e2e && sed -i "s#API: ''#API: 'http://localhost:8787/exec'#" /tmp/e2e/config.js
cd /tmp/e2e && python3 -m http.server 8092
# GET http://localhost:8787/planilha mostra a aba Inscrições simulada
```

**Prints padrão de cada etapa:** use Playwright e sirva por **http**, não por `file://` (por `file://` o preload da fonte falha por CORS). Tamanhos: 1280×800, 390×844 e 320×640, em página inteira e primeira tela. Antes do print de página inteira, force `loading="eager"` nas imagens e adicione `.visto` às `.surge`.

**Checklist de qualidade de cada etapa**

- [ ] `node testes/teste.js` com 0 falhas
- [ ] Sem erros no console, sem rolagem horizontal (`scrollWidth === innerWidth`) em 320, 390 e 1280
- [ ] Contraste AA (rode `npx @axe-core/cli http://localhost:8091` ou similar; não deixe dependência no projeto)
- [ ] Lighthouse mobile ≥ 95 em Performance, Acessibilidade e Boas práticas
- [ ] Teclado: Tab passa por tudo na ordem, foco visível, o botão flutuante não rouba foco quando escondido
- [ ] Inscrição, recusa (idade, celular inválido) e confirmação funcionando contra o servidor local

---

## 6. Plano de melhorias

Legenda: **P0** = antes de lançar (fevereiro/2027) · **P1** = logo depois · **P2** = quando der.
**Ok?** = precisa de aprovação do Vítão antes de implementar.

### Frente A · Implantação, versionamento e operação

| # | Item | Detalhe | Critério de aceite | Prioridade | Ok? |
|---|---|---|---|---|---|
| A1 | **Repositório Git** | `git init`, `.gitignore` (node_modules, .DS_Store, /tmp), primeiro commit com o estado atual. Repo privado no GitHub em nome do Céu ou do Vítão. | Histórico limpo e README atualizado | P0 | Sim (conta do GitHub) |
| A2 | **Deploy contínuo no Netlify** | Ligar o site do Netlify ao repo, com publish directory `site`, no lugar de arrastar a pasta. Atualizar o Manual de Instalação e o `GUIA-INSTALACAO.md` com o novo caminho. | Um push na `main` publica o site sozinho | P0 | Sim |
| A3 | **clasp para o Apps Script** | `apps-script/.clasp.json` com o scriptId. Documentar `clasp push` + nova versão da implantação, mantendo a mesma URL `/exec`. | Script atualizado sem copiar e colar | P1 | Sim |
| A4 | **Teste real na conta do Céu** | Os testes de hoje usam mocks. Validar de verdade: (a) `fetch` POST `text/plain` → redirect para `script.googleusercontent.com` com CORS ok; (b) o PDF do `Utilities.getAs` renderiza o CSS da lista (o conversor ignora parte do CSS, como border-radius e border-spacing); (c) `MailApp` com anexo; (d) gatilho horário. | Checklist `docs/CHECKLIST-TESTE.md` todo marcado | P0 | Não |
| A5 | **PDF da lista à prova de falha** | Se o PDF vier feio, trocar o HTML por tabela com bordas simples e fonte Arial, ou gerar a partir de um Google Doc modelo. Testar impressão A4. | PDF legível impresso em A4 | P0 | Não |
| A6 | **Alerta de erro** | Quando `log_('erro', …)` registrar 3 ou mais erros numa hora, mandar um e-mail para `EMAILS_EQUIPE` (no máximo 1 por hora). | Teste com mock do MailApp | P1 | Não |
| A7 | **og:image com o domínio real** | Confirmar o endereço final do Netlify e ajustar o `og:image`. Testar a prévia colando o link no WhatsApp. | Prévia com foto no WhatsApp | P0 | Não |
| A8 | **Cota de e-mail** | Conta Gmail comum: 100 destinatários/dia no MailApp. Documentar e checar com `MailApp.getRemainingDailyQuota()` antes de enviar. | Log quando a cota estiver baixa | P2 | Não |

### Frente B · Sistema (Apps Script)

| # | Item | Detalhe | Critério de aceite | Prioridade | Ok? |
|---|---|---|---|---|---|
| B1 | **Artigo do título no site** | Bug de texto: `app.js` usa uma regra (`artigo()`) para escrever "Para a/o [título]". Sai errado em vários: "Para o Águas de Março", "Para o Flores de Pachamama", "Para o Animais de Poder". Proposta: nova coluna "Artigo" na aba Agenda (a, o, as, os), devolvida no `status`, com o reserva no `config.js`. | Todos os 11 títulos com artigo correto e teste novo | **P0** | Sim (mexe em texto) |
| B2 | **Fim da agenda 2027** | Depois de 04/12/2027, `proxima_` devolve null e o site mostra "Novas datas em breve". Documentar como cadastrar 2028 só na aba Agenda e testar a virada (dez/2027 → fev/2028). | Teste da virada passando | P1 | Não |
| B3 | **Cache do status** | O `status` fica 5 min em cache: perto do prazo, o site pode mostrar a inscrição aberta por até 5 min (o servidor recusa certo, mas a pessoa preenche à toa). Proposta: limitar o cache para expirar no próximo marco (abertura, segunda 00h, prazo). | Teste: 1 min depois do prazo o status já diz encerrado | P1 | Não |
| B4 | **Proteger a planilha** | Proteger as abas Agenda (colunas automáticas), Inscrições, Irmãos e Log contra edição acidental. Só a Config fica livre. Dá pra fazer no `instalar()` com `protect()`. | Editar uma célula protegida mostra aviso | P1 | Sim |
| B5 | **Painel mais legível** | Formatar a aba Painel: título grande, números em destaque, cores da paleta, e a próxima cerimônia na primeira linha. Nada de gráfico complexo. | Print do painel aprovado | P2 | Sim |
| B6 | **Retenção de dados (LGPD)** | Definir quanto tempo guardar inscrições (sugestão: 24 meses) e criar a rotina anual que apaga ou anonimiza linhas antigas da aba Inscrições. A aba Irmãos guarda só o último registro. | Teste da rotina com datas simuladas | P1 | **Sim (decisão dos padrinhos)** |
| B7 | **Normalização do nome** | Hoje o nome é gravado como digitado ("MARIANA alves"). Proposta: só na lista impressa, mostrar com iniciais maiúsculas (sem mudar o dado). | Lista com nomes padronizados | P2 | Sim |
| B8 | **Testes extras** | Virada de ano; duas inscrições simultâneas (lock); cache do status; DDD inválido (ex.: 00); nascimento no futuro; nome com acentos e apóstrofo ("D'Ávila"); confirmação 1 s antes e 1 s depois do prazo. | Testes passando, total ≥ 80 | P1 | Não |
| B9 | **Rotina mais resistente** | Se o gatilho falhar uma hora, a próxima execução precisa recuperar (hoje já recupera aviso e lista). Documentar e testar "gatilho atrasado 3 h". | Teste passando | P2 | Não |

### Frente C · Site

| # | Item | Detalhe | Critério de aceite | Prioridade | Ok? |
|---|---|---|---|---|---|
| C1 | **`<noscript>` com plano B** | Sem JavaScript, o formulário não envia. Mostrar um aviso com o link do Google Forms antigo (o plano B) e os contatos. | Site com JS desligado mostra o caminho | P0 | Sim (texto) |
| C2 | **Proteção contra duplo envio** | O botão já desabilita, mas um toque duplo rápido no celular deve ser ignorado e o "Enviando…" precisa aparecer na hora. Teste com Playwright. | 1 envio por toque duplo | P1 | Não |
| C3 | **Erro de rede mais claro** | Quando o `fetch` falhar, manter os dados preenchidos (hoje já mantém) e oferecer "Tentar de novo" + "Falar no WhatsApp". | Fluxo testado com servidor desligado | P1 | Sim (texto) |
| C4 | **Agenda com nome do mês** | Mostrar "06 fev" ou "Fevereiro · 06" e a próxima em destaque com o sol. Opcional: botão "Salvar na minha agenda" em cada linha, reaproveitando a lógica do artefato Agenda Céu 2027 (links Google, Outlook e .ics). | Sem rolagem horizontal em 320 px | P1 | Sim |
| C5 | **Foto do topo mais luminosa** | A fogueira é de celular e escura. Pedir ao Vítão uma foto de dia (espaço, natureza ou céu). Gerar WebP 800/1400/2000, recorte sem participantes e `object-position` ajustado para o celular. | Contraste do H1 ≥ 4,5:1 sobre a foto (medir) | P1 | Sim (foto) |
| C6 | **Página de privacidade** | Página simples (`privacidade.html`): quais dados, para quê, por quanto tempo (B6), quem acessa e como pedir para apagar. Link discreto embaixo do botão de inscrição. | Revisada pelo Vítão e, se possível, por um advogado | P1 | **Sim (texto)** |
| C7 | **Indexação no Google** | Decidir se o site deve aparecer em buscas. Se não: `<meta name="robots" content="noindex">` em todas as páginas (o `confirmar.html` já tem). Se sim: `robots.txt`, `sitemap.xml` e dados estruturados `Event` da próxima cerimônia. | Decisão registrada no `CLAUDE.md` | P1 | **Sim** |
| C8 | **Página 404** | `404.html` no padrão visual, com link para a página principal. | Netlify serve a 404 personalizada | P2 | Não |
| C9 | **Checagem em 320 px** | Revisar o destaque da agenda (`margin: 4px -16px` pode encostar na borda), os botões de 3 opções ("Sim / Não / Talvez") e o botão flutuante com `env(safe-area-inset-bottom)` no iPhone. | Prints em 320×640 sem corte | P0 | Não |
| C10 | **Desempenho** | Hoje a foto do topo pesa cerca de 83 KB no celular. Medir o LCP, conferir que só a imagem do topo tem `fetchpriority="high"` e que o preload da fonte não atrasa nada. Pensar em `font-display: optional` para a Rumble Brave no celular. | LCP < 2,5 s em 4G simulado | P1 | Não |
| C11 | **Placeholder com contraste** | `::placeholder` está com transparência. Garantir 4,5:1 ou deixar claro que é só exemplo. | axe sem alertas | P2 | Não |
| C12 | **Coerência das duas páginas** | O `confirmar.html` herdou o topo curto. Conferir espaçamentos, a ordem dos botões e o estado "prazo encerrado" com o servidor local. | Prints aprovados | P1 | Não |

### Frente D · Manual de Instalação (`manual-de-instalacao/index.html`)

Contexto: página única para uma pessoa **sem conhecimento técnico** instalar tudo num **Mac**, com o Claude (aba Code do app) guiando e o Vítão acompanhando pelo celular via Remote Control. O nome mudou de "Manual da Fer" para **"Manual de Instalação"**, e o texto agora fala com quem instala de forma neutra.

| # | Item | Detalhe | Critério de aceite | Prioridade | Ok? |
|---|---|---|---|---|---|
| D1 | **Manter a chave do progresso** | O manual guarda os itens marcados em `localStorage` com a chave `manual-fer`. **Não renomeie a chave**, senão quem já marcou perde o progresso. | Itens marcados continuam depois da atualização | P0 | Não |
| D2 | **Atualizar para o deploy pelo GitHub** | Se A2 for aprovado, o passo 6 (arrastar a pasta `site`) muda. Reescrever o passo 6 e as dicas, e conferir as mensagens prontas 2 e 3. | Passo a passo testado do zero | P0 (se A2) | Sim |
| D3 | **Barra de progresso** | Mostrar "3 de 7 etapas" no topo, a partir das caixas marcadas, só com CSS e JS locais. | Funciona com 0 e com tudo marcado | P2 | Sim |
| D4 | **Versão para imprimir** | `@media print`: cartões sem sombra, quebras de página entre etapas, mensagens prontas legíveis, sem o mapa do topo. | PDF de impressão limpo | P2 | Não |
| D5 | **Glossário curto** | Termos que aparecem: Apps Script, implantação, URL /exec, Netlify, deploy, Remote Control. Uma linha cada, sem jargão. | Aprovado pelo Vítão | P2 | Sim (texto) |
| D6 | **Ilustrações fiéis** | As telas são ilustrações em SVG. Se o Vítão mandar prints reais (aba Code, Apps Script, Netlify), substituir e otimizar em WebP. | Prints sem dados pessoais | P2 | Sim |
| D7 | **Acessibilidade** | Caixas de marcar com 44 px, contraste AA, `aria-label` nas ilustrações (já tem), ordem de foco. | axe sem alertas | P1 | Não |
| D8 | **Publicação** | O manual público mora num artefato do Claude. Para republicar, entregue o HTML final e peça ao Vítão para mandar pelo chat. Alternativa a discutir: hospedar como site separado no Netlify (nunca dentro do site público do Céu). | Decisão registrada | P2 | Sim |

### Frente E · Documentação

| # | Item | Detalhe | Prioridade | Ok? |
|---|---|---|---|---|
| E1 | Unificar `docs/GUIA-INSTALACAO.md` e o Manual de Instalação: o guia é a versão técnica, o manual a versão ilustrada, e os dois descrevem os mesmos passos. Criar uma tabela de correspondência (passo do manual ↔ parte do guia). | P1 | Não |
| E2 | `docs/OPERACAO.md`: o dia a dia da equipe (o que chega por e-mail, quando, o que fazer, como usar o menu "Céu" na planilha, o que fazer se a lista não chegar). | P1 | Não |
| E3 | `docs/PLANO-B.md`: como voltar ao Google Forms em 2 minutos e quem tem acesso a quê. | P0 | Não |
| E4 | Atualizar o `CLAUDE.md` a cada decisão nova (seção "Pendências" e "O que foi decidido"). | sempre | Não |

---

## 7. Ordem sugerida de execução

1. **Sprint 0 (preparação):** A1, leitura completa, `node testes/teste.js`, prints "antes".
2. **Sprint 1 (P0 técnico):** B1 (com ok), C9, C1 (com ok), A7, E3, mais B8 em paralelo.
3. **Sprint 2 (implantação real):** A4, A5, A2 + D2 (com ok), D1.
4. **Sprint 3 (P1):** B3, B2, B4, C2, C3, C4, C10, C12, A6, E1, E2.
5. **Sprint 4 (LGPD e decisões):** B6 + C6 + C7, todos dependentes de decisão.
6. **Sprint 5 (P2):** o resto, conforme o Vítão priorizar.

---

## 8. Definição de pronto (vale para cada item)

- [ ] Implementado sem mudar texto, regra ou fluxo que não estava no item
- [ ] Testes passando (`node testes/teste.js`) e teste novo quando há regra nova
- [ ] Prints antes/depois em 1280, 390 e 320
- [ ] Sem erro no console e sem rolagem horizontal
- [ ] `CLAUDE.md` atualizado se uma decisão mudou
- [ ] Resumo para o Vítão: o que mudou, arquivo por arquivo, em linguagem simples

---

## 9. Perguntas em aberto para o Vítão (faça no início, todas num bloco só)

1. Os padrinhos já aprovaram trocar o grupo mensal pela Comunidade? Qual é o link de convite?
2. Quais e-mails entram em `EMAILS_EQUIPE`?
3. Qual é o endereço final do site no Netlify? (o `og:image` depende disso)
4. Repositório no GitHub: na conta de quem? Pode ligar o deploy automático no Netlify?
5. Retenção de dados: por quanto tempo guardar as inscrições? (sugestão: 24 meses)
6. O site deve aparecer no Google ou ficar fora das buscas?
7. A licença comercial da Rumble Brave (Alit Design) está ok? A versão grátis é só para uso pessoal.
8. Tem uma foto de dia (espaço, natureza ou céu), sem participantes reconhecíveis, para o topo?
9. A primeira inscrição abre mesmo em 11/01/2027?
10. Aprova a coluna "Artigo" na Agenda (B1) para corrigir "Para o Águas de Março"?

---

## 10. Mensagem para colar no Claude Code ao abrir esta pasta

```
Oi, Claude! Leia o BRIEFING.md e o CLAUDE.md inteiros antes de qualquer coisa.
Depois:
1. Rode node testes/teste.js e me diga o resultado.
2. Tire os prints "antes" (1280, 390 e 320) servindo a pasta site por http.
3. Me mande as perguntas da seção 9 num bloco só, com espaço "R:" pra eu responder.
4. Proponha o Sprint 0 e o Sprint 1 com os itens que NÃO dependem de resposta, e espere meu ok.
Regras: não recrie nada, não mude texto nem regra sem perguntar, uma etapa por vez, prints antes/depois a cada etapa.
```
