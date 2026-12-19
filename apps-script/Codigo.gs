/**
 * Céu Caminhos do Amor · Inscrições e confirmações das cerimônias
 * -----------------------------------------------------------------
 * Roda na conta Google do Céu. A planilha é o banco de dados.
 *
 * O que este script faz:
 *  - recebe inscrições e confirmações do site (doPost)
 *  - informa ao site qual é a próxima cerimônia (doGet ?acao=status), sem dados pessoais
 *  - toda hora (rotinaHoraria): atualiza o Painel, manda o aviso da segunda para a equipe,
 *    fecha a lista no sábado às 9h e envia o PDF por e-mail, e faz o backup semanal
 *
 * Regras de segurança:
 *  - o site nunca recebe dados de ninguém de volta
 *  - inscrição repetida do mesmo celular só atualiza a linha (mesma resposta, sem revelar nada)
 *  - confirmação exige celular + data de nascimento iguais aos da inscrição
 *  - honeypot, tempo mínimo de preenchimento, limite por celular e limite geral por minuto
 *  - textos que começam com = + - @ são gravados como texto (sem fórmula)
 */

var TZ = 'America/Sao_Paulo';
var OFFSET = '-03:00'; // Brasil sem horário de verão desde 2019

var ABAS = {
  AGENDA: 'Agenda',
  INSCRICOES: 'Inscrições',
  IRMAOS: 'Irmãos',
  PAINEL: 'Painel',
  CONFIG: 'Config',
  LOG: 'Log',
  CARONAS: 'Caronas',
  CIDADES: 'Cidades'
};

var CAB = {
  AGENDA: ['Id', 'Data', 'Título', 'Abre inscrições', 'Aviso enviado', 'Lista enviada'],
  INSCRICOES: ['Inscrito em', 'Cerimônia', 'Nome', 'Nascimento', 'Idade', 'Celular', 'Já consagrou', 'Consagrou no Céu', 'Pernoite', 'Resposta', 'Respondido em', 'Atualizado em', 'Carona', 'Cidade de saída', 'Lugares no carro', 'Pode passar o contato', 'Tocou em entrar no grupo', 'E-mail', 'Lembretes por e-mail'],
  IRMAOS: ['Celular', 'Nome', 'Nascimento', 'Primeira inscrição', 'Última inscrição', 'Nº de inscrições', 'Já consagrou'],
  CONFIG: ['Chave', 'Valor', 'Para que serve'],
  LOG: ['Quando', 'Tipo', 'Detalhe'],
  CIDADES: ['Cidade', 'Direção', 'Observação']
};

var CONFIG_PADRAO = [
  ['EMAILS_EQUIPE', 'ceucaminhosdoamor@gmail.com', 'Quem recebe o aviso da segunda e a lista do dia. Separe vários e-mails por vírgula.'],
  ['SITE_URL', 'https://ceucaminhosdoamor.netlify.app', 'Endereço do site, usado no texto do aviso.'],
  ['VALOR_CONTRIBUICAO', 'R$ 150,00', 'Valor de troca, como aparece no site. Ex.: R$ 150,00'],
  ['HORA_INICIO', '16:00', 'Horário de início das cerimônias.'],
  ['PRAZO_HORA', '09:00', 'Prazo de inscrição e confirmação: horário no sábado da cerimônia (sai a lista do dia nessa hora).'],
  ['HORA_AVISO', '9', 'Hora (0 a 23) em que o aviso da segunda é enviado para a equipe.'],
  ['IDADE_MINIMA', '16', 'Abaixo disso a inscrição é recusada.'],
  ['IDADE_TERMO', '18', 'Abaixo disso a pessoa precisa do termo assinado pelos responsáveis.'],
  ['PASTA_BACKUP', 'Backups Céu Inscrições', 'Pasta do Drive onde ficam as cópias semanais.'],
  ['BACKUPS_GUARDADOS', '8', 'Quantas cópias semanais manter.'],
  ['LINK_GRUPO', 'https://chat.whatsapp.com/DWF8UlRUFAPG60qy7mI3gd', 'Convite do grupo Cerimônias (vai nas mensagens prontas do painel).'],
  ['EMAILS_CARONA', '', 'Quem recebe o quadro de caronas toda segunda. Vazio = os mesmos de EMAILS_EQUIPE.']
];

// Datas de 2027: primeiro sábado de cada mês, fevereiro a dezembro.
var AGENDA_2027 = [
  ['2027-02', '2027-02-06', 'Abertura de Portais', '2026-12-16'],
  ['2027-03', '2027-03-06', 'Águas de Março', ''],
  ['2027-04', '2027-04-03', 'Força da Águia', ''],
  ['2027-05', '2027-05-01', 'Flores de Pachamama', ''],
  ['2027-06', '2027-06-05', 'Reencontro de Alma', ''],
  ['2027-07', '2027-07-03', 'Animais de Poder', ''],
  ['2027-08', '2027-08-07', 'O Som do Coração', ''],
  ['2027-09', '2027-09-04', 'Flores do Amor', ''],
  ['2027-10', '2027-10-02', 'Criança Interior', ''],
  ['2027-11', '2027-11-06', 'Ancestralidade', ''],
  ['2027-12', '2027-12-04', 'Celebração dos 15 anos do Céu', '']
];

/* =============================== Instalação =============================== */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Céu')
    .addItem('Instalar ou atualizar', 'instalar')
    .addSeparator()
    .addItem('Atualizar painel agora', 'atualizarPainel')
    .addItem('Enviar aviso da segunda agora', 'enviarAvisoAgora')
    .addItem('Gerar e enviar a lista do dia agora', 'enviarListaAgora')
    .addItem('Atualizar caronas agora', 'atualizarCaronas')
    .addItem('Enviar quadro de caronas agora', 'enviarCaronasAgora')
    .addItem('Fazer backup agora', 'fazerBackup')
    .addSeparator()
    .addItem('Mostrar o link do painel', 'mostrarLinkPainel')
    .addItem('Trocar a chave do painel (invalida o link antigo)', 'trocarChavePainel')
    .addToUi();
}

/** Cria as abas, a configuração, a agenda e o gatilho de hora em hora. Pode rodar de novo sem duplicar nada. */
function instalar() {
  var ss = planilha_();
  criarAba_(ss, ABAS.AGENDA, CAB.AGENDA);
  criarAba_(ss, ABAS.INSCRICOES, CAB.INSCRICOES);
  criarAba_(ss, ABAS.IRMAOS, CAB.IRMAOS);
  criarAba_(ss, ABAS.CONFIG, CAB.CONFIG);
  criarAba_(ss, ABAS.LOG, CAB.LOG);
  criarAba_(ss, ABAS.CIDADES, CAB.CIDADES);
  if (!ss.getSheetByName(ABAS.PAINEL)) ss.insertSheet(ABAS.PAINEL);
  if (!ss.getSheetByName(ABAS.CARONAS)) ss.insertSheet(ABAS.CARONAS);
  completaCabecalho_(ss.getSheetByName(ABAS.INSCRICOES), CAB.INSCRICOES);

  // Celular e datas sempre como texto, para o Sheets não converter.
  ss.getSheetByName(ABAS.INSCRICOES).getRange('D:D').setNumberFormat('@');
  ss.getSheetByName(ABAS.INSCRICOES).getRange('F:F').setNumberFormat('@');
  ss.getSheetByName(ABAS.IRMAOS).getRange('A:A').setNumberFormat('@');
  ss.getSheetByName(ABAS.IRMAOS).getRange('C:C').setNumberFormat('@');
  ss.getSheetByName(ABAS.AGENDA).getRange('A:D').setNumberFormat('@');
  ss.getSheetByName(ABAS.INSCRICOES).getRange('B:B').setNumberFormat('@');
  ss.getSheetByName(ABAS.CONFIG).getRange('B:B').setNumberFormat('@');

  var cfg = ss.getSheetByName(ABAS.CONFIG);
  var chaves = ler_(cfg).map(function (r) { return textoCelula_(r[0]); });
  CONFIG_PADRAO.forEach(function (linha) {
    if (chaves.indexOf(linha[0]) === -1) cfg.appendRow(linha);
  });

  var ag = ss.getSheetByName(ABAS.AGENDA);
  var ids = ler_(ag).map(function (r) { return idCelula_(r[0]); });
  AGENDA_2027.forEach(function (l) {
    if (ids.indexOf(l[0]) === -1) ag.appendRow([l[0], l[1], l[2], l[3], '', '']);
  });

  var vazia = ss.getSheetByName('Página1') || ss.getSheetByName('Sheet1');
  if (vazia && ss.getSheets().length > 1 && vazia.getLastRow() === 0) ss.deleteSheet(vazia);

  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'rotinaHoraria') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('rotinaHoraria').timeBased().everyHours(1).create();

  preencheAberturas_();
  chavePainel_();
  atualizarPainel();
  return 'Instalado. Agora publique como app da Web (Implantar > Nova implantação). Depois use o menu Céu > Mostrar o link do painel.';
}

/**
 * Deixa à vista na aba Agenda o dia em que cada inscrição abre.
 * Coluna D vazia = abre no dia seguinte à cerimônia anterior (sempre um domingo). Aqui o sistema escreve essa data.
 * O que já estiver escrito na coluna D nunca é mexido.
 */
function preencheAberturas_() {
  var aba = aba_(ABAS.AGENDA);
  if (!aba) return;
  var linhas = ler_(aba);
  agenda_().forEach(function (c) {
    var atual = linhas[c.linha - 2] && linhas[c.linha - 2][3];
    if (!String(atual || '').trim()) aba.getRange(c.linha, 4).setValue(c.abre);
  });
}

/* ================================ Web app ================================= */

function doGet(e) {
  var acao = e && e.parameter && e.parameter.acao;
  if (acao === 'status') return json_(status_());
  if (acao === 'painel') return painel_(e.parameter.k);
  if (acao === 'numeros') return json_(numeros_());
  return json_({ ok: true, msg: 'Céu Caminhos do Amor' });
}

function doPost(e) {
  var dados;
  var bruto = (e && e.postData && e.postData.contents) || '{}';
  if (bruto.length > 8000) return json_({ ok: false, msg: 'Envio grande demais. Atualize a página e tente de novo.' });
  try {
    dados = JSON.parse(bruto);
    if (!dados || typeof dados !== 'object' || Array.isArray(dados)) throw new Error('formato');
  } catch (err) {
    return json_({ ok: false, msg: 'Não conseguimos ler o envio. Atualize a página e tente de novo.' });
  }
  try {
    if (dados.acao === 'inscrever') return json_(inscrever_(dados));
    if (dados.acao === 'grupo') return json_(grupoToque_(dados));
    if (dados.acao === 'buscar') return json_(buscar_(dados));
    if (dados.acao === 'confirmar') return json_(confirmar_(dados));
    return json_({ ok: false, msg: 'Ação desconhecida.' });
  } catch (err) {
    log_('erro', String(err && err.message || err).slice(0, 300));
    return json_({ ok: false, msg: 'Algo deu errado do nosso lado. Tente de novo em alguns minutos ou fale com o Céu no privado.' });
  }
}

/* ============================ Painel da equipe ============================= */
/*
 * Página privada da equipe: ...exec?acao=painel&k=CHAVE
 * A CHAVE é longa, aleatória e fica só nas Propriedades do script. Sem a chave certa, nada aparece.
 * Quem tem o link vê o painel, então ele só vai para a equipe. Perdeu o controle do link?
 * Menu Céu > "Trocar a chave do painel" e o link antigo para de funcionar na hora.
 */

function chavePainel_(nova) {
  var props = PropertiesService.getScriptProperties();
  var k = props.getProperty('PAINEL_CHAVE');
  if (!k || nova) {
    k = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    props.setProperty('PAINEL_CHAVE', k);
  }
  return k;
}

function chaveConfere_(k) {
  var certa = chavePainel_();
  k = String(k || '');
  if (k.length !== certa.length) return false;
  var dif = 0;
  for (var i = 0; i < k.length; i++) dif |= k.charCodeAt(i) ^ certa.charCodeAt(i);
  return dif === 0;
}

/** Endereço da implantação pública (o mesmo que está em site/config.js). Se um dia mudar, troque aqui também. */
var URL_WEBAPP = 'https://script.google.com/macros/s/AKfycbzvdCoqDxxbFC8U8nF51lQn1eMLgQImJKyB7_0AbwE07nxvIwjKL5dhFn_uwVQaOmfN/exec';

function linkPainel_() {
  return URL_WEBAPP + '?acao=painel&k=' + chavePainel_();
}

function mostrarLinkPainel() {
  SpreadsheetApp.getUi().alert('Link do painel da equipe', 'Copie, abra no celular e salve nos favoritos. Só passe para quem é da equipe:\n\n' + linkPainel_(), SpreadsheetApp.getUi().ButtonSet.OK);
}

function trocarChavePainel() {
  chavePainel_(true);
  SpreadsheetApp.getUi().alert('Chave trocada', 'O link antigo não abre mais. Novo link:\n\n' + linkPainel_(), SpreadsheetApp.getUi().ButtonSet.OK);
}

function painel_(k) {
  var html;
  if (!chaveConfere_(k)) {
    var cachePainel = CacheService.getScriptCache();
    if (!cachePainel.get('painel-negado')) { cachePainel.put('painel-negado', '1', 600); log_('painel', 'acesso negado'); }
    html = paginaPainel_('Painel do Céu', '<p class="aviso">Esta página é só da equipe do Céu. Peça o link completo para quem cuida do sistema.</p>');
  } else {
    try { var pg = corpoPainel_(); html = paginaPainel_('Painel do Céu', pg.corpo, pg.script); }
    catch (err) {
      log_('erro', 'painel: ' + String(err && err.message || err).slice(0, 250));
      html = paginaPainel_('Painel do Céu', '<p class="aviso">Algo deu errado ao montar o painel. Tente de novo em instantes.</p>');
    }
  }
  return HtmlService.createHtmlOutput(html).setTitle('Painel do Céu').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

var LOGO_PAINEL = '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';

var CSS_PAINEL =
  ':root{--bg:#120e0a;--bg2:#1b1510;--linha:#33291d;--ouro:#e8b66a;--ouro2:#f6d59a;--texto:#f3e9d8;--mudo:#a99a82;--verde:#2f9e6a}' +
  '*{box-sizing:border-box}html{background:#120e0a}body{min-height:100vh;margin:0;background:radial-gradient(1200px 500px at 50% -120px,#2a1d10 0,var(--bg) 70%) fixed;color:var(--texto);font:16px/1.55 Jost,system-ui,-apple-system,Segoe UI,sans-serif;padding:0 16px 56px}' +
  '.wrap{max-width:920px;margin:0 auto}.topo{text-align:center;padding:22px 0 10px}.logo{width:64px;height:auto;display:block;margin:0 auto}' +
  '.marca{font:700 12px/1 Cinzel,Georgia,serif;letter-spacing:.3em;text-transform:uppercase;color:var(--mudo);margin:8px 0 12px}' +
  'h1{font:700 clamp(24px,6vw,36px)/1.15 Cinzel,Georgia,serif;margin:0;color:var(--ouro2)}.data{margin:6px 0 10px;font-size:17px}' +
  '.pilula{display:inline-block;background:#2b2116;border:1px solid var(--linha);color:var(--ouro);border-radius:999px;padding:4px 14px;font-size:14px}' +
  '.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:18px 0}' +
  '.card{background:linear-gradient(180deg,var(--bg2),#16110c);border:1px solid var(--linha);border-radius:14px;padding:12px;text-align:center}' +
  '.card b{display:block;font:700 32px/1.1 Cinzel,Georgia,serif;color:var(--ouro)}.card span{display:block;margin-top:3px;color:var(--mudo);font-size:12px;letter-spacing:.05em;text-transform:uppercase}' +
  '.card.grande{border-color:#5a4524}.card.grande b{color:#4fd08e;font-size:40px}' +
  '.abas{display:flex;gap:6px;background:var(--bg2);border:1px solid var(--linha);border-radius:14px;padding:5px;position:sticky;top:8px;z-index:5}' +
  '.abas button{flex:1;border:0;background:transparent;color:var(--mudo);font:600 15px Jost,sans-serif;padding:10px 6px;border-radius:10px;cursor:pointer}' +
  '.abas button.on{background:#2f2417;color:var(--ouro2)}.abas i{font-style:normal;background:#3a2c1a;border-radius:999px;padding:0 8px;margin-left:4px;font-size:12px}' +
  '.painel{display:none;margin-top:16px}.painel.on{display:block}.acoes{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px}' +
  '.btn{display:inline-flex;align-items:center;gap:8px;border:1px solid #5a4524;background:#2b2116;color:var(--ouro2);border-radius:12px;padding:10px 16px;font:600 15px Jost,sans-serif;text-decoration:none;cursor:pointer}.btn.forte{background:var(--ouro);color:#2a1a07;border-color:var(--ouro)}' +
  '.dica{color:var(--mudo);font-size:14px;margin:0 0 14px}table{width:100%;border-collapse:collapse;font-size:15px}th{font-size:11px;letter-spacing:.07em;text-transform:uppercase;color:var(--mudo);text-align:left;padding:0 8px 8px}' +
  'td{padding:10px 8px;border-top:1px solid var(--linha);vertical-align:middle}tr:nth-child(even) td{background:#ffffff05}td small{color:var(--mudo)}' +
  '.cx{width:22px;height:22px;border:2px solid #6b5a3e;border-radius:6px;display:inline-block}' +
  '.tag{display:inline-block;border-radius:8px;padding:1px 8px;font-size:12px;margin:1px 3px 1px 0;border:1px solid var(--linha);background:#2b2116;color:var(--ouro2)}' +
  '.tag.p{background:#33210f;border-color:#6b4a1c;color:#f4c27a}.tag.m{background:#3a1b16;border-color:#7a3426;color:#f0a090}.tag.n{background:#16301f;border-color:#2c6a45;color:#8fe0b4}' +
  'a.zap{display:inline-block;background:var(--verde);color:#fff;text-decoration:none;border-radius:999px;padding:3px 12px;font-size:13px;font-weight:600;white-space:nowrap}' +
  '.carro{background:var(--bg2);border:1px solid var(--linha);border-radius:16px;margin-bottom:12px;overflow:hidden}.carro .cab{display:flex;gap:12px;align-items:center;padding:14px 14px 10px}' +
  '.ico{font-size:26px}.cab h3{margin:0;font-size:17px}.cab small{color:var(--mudo)}.cab .lug{margin-left:auto;text-align:right}.vagas{display:flex;gap:4px;justify-content:flex-end;margin-bottom:2px}' +
  '.v{width:14px;height:14px;border-radius:4px;background:var(--verde)}.v.vz{background:#3a3226}.carro .pas{border-top:1px solid var(--linha);padding:10px 14px;display:flex;align-items:center;gap:10px}.pas .n{flex:1}.pas.mot{background:#ffffff06}.msgs{display:flex;flex-direction:column;gap:6px;align-items:flex-end}' +
  '.sec{font:700 13px Cinzel,Georgia,serif;letter-spacing:.1em;text-transform:uppercase;color:var(--ouro);margin:22px 0 10px}.box{background:var(--bg2);border:1px solid var(--linha);border-radius:16px;padding:6px 14px}' +
  '.pend{display:flex;gap:10px;align-items:center;padding:10px 0;border-top:1px solid var(--linha)}.pend:first-child{border-top:0}.pend b{flex:1;font-weight:600}.pend small{color:var(--mudo);font-weight:400}' +
  '.vazio{color:var(--mudo);margin:4px 0 14px}.aviso{background:var(--bg2);border:1px solid var(--linha);border-radius:14px;padding:18px;margin-top:30px;text-align:center}.nota{color:var(--mudo);font-size:13px;text-align:center;margin-top:24px}' +
  '.so-impressao{display:none}' +
  '@media(max-width:560px){body{padding:0 10px 40px}.oculta{display:none}table{font-size:14px}}' +
  '@media print{@page{size:A4;margin:14mm}html,body{background:#fff!important;color:#000!important}body{padding:0}.logo,.marca,.cards,.abas,.acoes,.dica,.nota,.pilula,.zapcol,a.zap,#caronas,#pend{display:none!important}' +
  '#lista{display:block!important}.so-impressao{display:block!important;margin-bottom:8px}h1{color:#000;font-size:20px}.data{color:#000;margin:2px 0 8px;font-size:14px}th,td{color:#000!important;border-color:#999!important;background:none!important;font-size:12px}' +
  '.tag{border-color:#999;background:none;color:#000}.cx{border-color:#000}td small{color:#333}.topo{display:none!important}}';

function paginaPainel_(titulo, corpo, script) {
  return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow"><title>' + esc_(titulo) + '</title>' +
    '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700&family=Jost:wght@400;600&display=swap">' +
    '<style>' + CSS_PAINEL + '</style></head><body><div class="wrap">' + corpo + '</div>' + (script ? '<script>' + script + '</script>' : '') + '</body></html>';
}

function zapLink_(cel, rotulo) {
  return cel ? '<a class="zap" target="_blank" rel="noopener noreferrer" href="' + esc_(zap_(cel)) + '">' + esc_(rotulo || 'WhatsApp') + '</a>' : '';
}

/** Botão de WhatsApp que já abre com a mensagem escrita. */
function zapMsg_(cel, rotulo, texto) {
  return cel ? '<a class="zap" target="_blank" rel="noopener noreferrer" href="' + esc_(zap_(cel) + '?text=' + encodeURIComponent(texto)) + '">' + esc_(rotulo) + '</a>' : '';
}

/** 'a' ou 'o' antes do título da cerimônia. */
function artigo_(titulo) { return /^(Águas|Flores)/.test(titulo) ? 'as' : /^Animais/.test(titulo) ? 'os' : /^(Celebração|Força|Abertura|Ancestralidade|Criança)/.test(titulo) ? 'a' : 'o'; }

function primeiroNome_(nome) { return String(nome || '').trim().split(/\s+/)[0] || ''; }

/** Mensagens prontas da carona. Uma vai pro motorista, outra pra quem precisa. Cada uma leva o contato da outra pessoa. */
function msgsCarona_(c, mot, pas, motivo) {
  var quando = c.titulo + ' (' + diaTexto_(c.data).toLowerCase() + ')';
  var mesmaCidade = chaveCidade_(mot.cidade) === chaveCidade_(pas.cidade);
  var caminhoPas = mesmaCidade ? 'também saindo de ' + pas.cidade : 'saindo de ' + pas.cidade + ', que fica no mesmo caminho';
  var caminhoMot = mesmaCidade ? 'também saindo de ' + mot.cidade : 'saindo de ' + mot.cidade + ', pelo mesmo caminho';
  var fim = 'Quando falarem, é só dizer que foi o Céu que passou o contato, assim ninguém estranha o número.\n\nGratidão! Aho Mitakuye Oyasin';
  return {
    motorista: 'Olá, ' + primeiroNome_(mot.nome) + '! Tudo bem? Aqui é do Céu Caminhos do Amor.\n\nVi que você ofereceu carona saindo de ' + mot.cidade + ' pra ' + quando + '. ' +
      pas.nome + ' precisa de carona, ' + caminhoPas + '. Vou te passar o contato e também passar o seu pra ' + primeiroNome_(pas.nome) + ', ok?\n\n' +
      'WhatsApp de ' + pas.nome + ': ' + celularTexto_(pas.celular) + '\n\n' + fim,
    passageiro: 'Olá, ' + primeiroNome_(pas.nome) + '! Tudo bem? Aqui é do Céu Caminhos do Amor.\n\nVi que você precisa de carona saindo de ' + pas.cidade + ' pra ' + quando + '. ' +
      mot.nome + ' ofereceu carona ' + caminhoMot + ', e ainda tem lugar no carro. Vou te passar o contato e também passar o seu pra ' + primeiroNome_(mot.nome) + ', ok?\n\n' +
      'WhatsApp de ' + mot.nome + ': ' + celularTexto_(mot.celular) + '\n\n' + fim
  };
}

/** Mensagem pronta pra quem se inscreveu e ainda não confirmou. */
function msgLembrete_(c, p) {
  return 'Olá, ' + primeiroNome_(p.nome) + '! Tudo bem? Aqui é do Céu Caminhos do Amor.\n\n' +
    'Você se inscreveu para ' + artigo_(c.titulo) + ' ' + c.titulo + ' (' + diaTexto_(c.data) + ') e ainda falta confirmar a presença. ' +
    'É rapidinho, com o mesmo celular e a mesma data de nascimento da inscrição:\n\n' +
    config_().SITE_URL.replace(/\/$/, '') + '/confirmar\n\n' +
    'O prazo é até ' + diaTexto_(c.limite) + ', às ' + horaTxt_(config_().PRAZO_HORA) + '.\n\n' +
    'Aho Mitakuye Oyasin';
}

/** Mensagem pronta pra quem se inscreveu e ainda não entrou no grupo Cerimônias. */
function msgGrupo_(c, p) {
  return 'Olá, ' + primeiroNome_(p.nome) + '! Tudo bem? Aqui é do Céu Caminhos do Amor.\n\n' +
    'Vi sua inscrição para ' + artigo_(c.titulo) + ' ' + c.titulo + ' (' + diaTexto_(c.data) + '). Entre no grupo Cerimônias, é por lá que o Céu posta o link para confirmar a presença e os avisos:\n\n' +
    config_().LINK_GRUPO + '\n\n' +
    'Se preferir, o link de confirmação é este: ' + config_().SITE_URL.replace(/\/$/, '') + '/confirmar\n\n' +
    'Aho Mitakuye Oyasin';
}

function tag_(txt, tipo) { return '<span class="tag ' + (tipo || '') + '">' + esc_(txt) + '</span>'; }

/** Só quem confirmou, em ordem alfabética, com tudo que a equipe usa no dia. */
function confirmados_(c) {
  var cfg = config_();
  return inscritosDe_(c.id).filter(function (p) { return p.resposta === 'Vou'; }).map(function (p) {
    p.primeiraVez = p.jaConsagrou === 'Não';
    p.fichaNova = p.primeiraVez || p.noCeu === 'Não';
    p.menor = p.idade < Number(cfg.IDADE_TERMO);
    return p;
  }).sort(function (a, b) { return a.nome.toLowerCase() < b.nome.toLowerCase() ? -1 : 1; });
}

/** Planilha dos confirmados (CSV com ; e BOM: o Excel brasileiro abre direto). Leva o celular. */
function csvConfirmados_(lista) {
  var q = function (v) { v = seguro_(String(v == null ? '' : v)); return '"' + v.replace(/"/g, '""') + '"'; };
  var linhas = [['Chegou', 'Nome', 'Idade', 'Celular', 'Cidade', 'Primeira vez', 'Ficha nova', 'Dorme no Céu', 'Menor (termo)', 'Carona'].map(q).join(';')];
  lista.forEach(function (p) {
    linhas.push(['', p.nome, p.idade, p.celular ? celularTexto_(p.celular) : '', p.cidade, p.primeiraVez ? 'Sim' : '', p.fichaNova ? 'Sim' : '', p.pernoite === 'Sim' ? 'Sim' : (p.pernoite === 'Talvez' ? 'Talvez' : ''), p.menor ? 'Sim' : '', p.carona].map(q).join(';'));
  });
  return '\uFEFF' + linhas.join('\r\n');
}

/** Agrupa por carro: cada oferta com as pessoas que a sugestão colocou nele. */
function carrosDe_(s) {
  return s.ofertas.map(function (o) {
    var gente = s.pares.filter(function (x) { return x.leva.celular === o.celular; });
    return { motorista: o, lugares: o.lugares || 1, passageiros: gente.map(function (x) { return { p: x.precisa, motivo: x.motivo }; }) };
  });
}

function corpoPainel_() {
  var agora = agora_();
  var c = proxima_(agora);
  if (!c) return { corpo: '<h1>Painel do Céu</h1><p class="aviso">Nenhuma cerimônia futura na agenda.</p>', script: '' };
  var cfg = config_();
  var n = contagem_(c.id);
  var lista = confirmados_(c);
  var espera = inscritosDe_(c.id).filter(function (p) { return p.resposta === 'Aguardando'; });
  var estado = agora < c.abreEm ? 'Inscrições abrem ' + diaTexto_(c.abre)
    : agora >= c.prazo ? 'Inscrições e confirmações encerradas'
    : agora >= c.confirmaDesde ? 'Confirmação aberta até ' + diaTexto_(c.limite) + ' às ' + horaTxt_(config_().PRAZO_HORA)
    : 'Inscrições abertas · confirmação abre ' + diaTexto_(c.segunda);
  var h = '<div class="topo"><img class="logo" alt="Céu Caminhos do Amor" src="data:image/png;base64,' + LOGO_PAINEL + '"><div class="marca">Céu Caminhos do Amor · Painel</div><h1>' + esc_(c.titulo) + '</h1><div class="data">' + esc_(diaTexto_(c.data)) + ' · ' + esc_(cfg.HORA_INICIO.replace(':00', 'h')) + '</div><span class="pilula">' + esc_(estado) + '</span></div>';
  var card = function (v, t, g) { return '<div class="card' + (g ? ' grande' : '') + '"><b>' + v + '</b><span>' + esc_(t) + '</span></div>'; };
  h += '<div class="cards">' + card(n.inscritos, 'Inscritos') + card(n.vou, 'Confirmados', true) + card(n.aguardando, 'Aguardando resposta') +
    card(n.pernoite + (n.talvez ? ' (+' + n.talvez + ')' : ''), 'Dormem no Céu') + card(n.pulseira, 'Primeira vez') + card(n.termo, 'Menores (termo)') + '</div>';

  var s = sugestoesCarona_(c);
  var carros = carrosDe_(s);
  var semDir = {};
  s.semCarona.concat(s.ofertas).forEach(function (p) { if (!p.direcao) semDir[p.cidade] = true; });
  var cidades = Object.keys(semDir);
  var menores = lista.filter(function (p) { return p.menor; });
  var alertas = alertas_();
  var nPend = (espera.length ? 1 : 0) + (menores.length ? 1 : 0) + (cidades.length ? 1 : 0) + (alertas.length ? 1 : 0);
  h += '<div class="abas"><button class="on" data-a="lista">Lista do dia <i>' + lista.length + '</i></button><button data-a="caronas">Caronas <i>' + (carros.length + s.semCarona.length) + '</i></button><button data-a="pend">Pendências <i>' + nPend + '</i></button></div>';

  // ---- Lista do dia
  h += '<div id="lista" class="painel on"><div class="so-impressao"><h1>' + esc_(c.titulo) + '</h1><div class="data">' + esc_(diaTexto_(c.data)) + ' · ' + lista.length + ' confirmados</div></div>';
  h += '<div class="acoes"><button class="btn forte" id="b-pdf" type="button">⬇ Baixar PDF pra imprimir</button><button class="btn" id="b-csv" type="button">⬇ Baixar planilha (Excel)</button></div>';
  h += '<p class="dica">Só quem confirmou presença. O PDF sai em A4, com uma caixinha pra marcar quem chegou. A planilha leva o celular de cada pessoa; o PDF não.</p>';
  if (!lista.length) h += '<p class="vazio">Ninguém confirmou ainda.</p>';
  else {
    h += '<table><tr><th></th><th>Nome</th><th class="oculta">Idade</th><th>Avisos</th><th class="zapcol"></th></tr>';
    lista.forEach(function (p) {
      var av = (p.primeiraVez ? tag_('primeira vez', 'n') : (p.fichaNova ? tag_('ficha nova', 'n') : '')) + (p.pernoite === 'Sim' ? tag_('dorme', 'p') : p.pernoite === 'Talvez' ? tag_('talvez dorme', 'p') : '') + (p.menor ? tag_('menor: termo', 'm') : '');
      h += '<tr><td><span class="cx"></span></td><td>' + esc_(p.nome) + '<br><small>' + esc_(p.cidade || '') + '</small></td><td class="oculta">' + esc_(p.idade) + '</td><td>' + av + '</td><td class="zapcol">' + zapLink_(p.celular) + '</td></tr>';
    });
    h += '</table>';
  }
  h += '</div>';

  // ---- Caronas, um cartão por carro
  h += '<div id="caronas" class="painel"><p class="dica"><b>Cada cartão é um carro.</b> Dentro dele aparecem as pessoas que pediram carona e moram na mesma cidade ou no mesmo caminho. Os botões já abrem o WhatsApp com a mensagem escrita, com o contato da outra pessoa: é só conferir e enviar.</p>';
  if (!carros.length) h += '<p class="vazio">Ninguém ofereceu carona ainda.</p>';
  carros.forEach(function (k) {
    var o = k.motorista, vagas = '';
    for (var i = 0; i < k.lugares; i++) vagas += '<span class="v' + (i < k.passageiros.length ? '' : ' vz') + '"></span>';
    h += '<div class="carro"><div class="cab"><div class="ico">🚗</div><div><h3>' + esc_(o.nome) + '</h3><small>sai de ' + esc_(o.cidade) + (k.passageiros.length ? ' · ' + esc_(k.passageiros[0].motivo) : '') + '</small></div><div class="lug"><div class="vagas">' + vagas + '</div><small>' + k.passageiros.length + ' de ' + k.lugares + ' lugares ocupados</small></div></div>';
    k.passageiros.forEach(function (x) {
      var m = msgsCarona_(c, o, x.p, x.motivo);
      h += '<div class="pas"><span class="n">' + esc_(x.p.nome) + '<br><small>sai de ' + esc_(x.p.cidade) + '</small></span><span class="msgs">' +
        zapMsg_(o.celular, 'Mensagem pro motorista', m.motorista) + zapMsg_(x.p.celular, 'Mensagem pra ' + primeiroNome_(x.p.nome), m.passageiro) + '</span></div>';
    });
    if (!k.passageiros.length) h += '<div class="pas"><span class="n"><small>Ninguém pediu carona por esse caminho ainda.</small></span></div>';
    h += '<div class="pas mot"><span class="n"><small>Motorista</small></span>' + zapLink_(o.celular, 'Chamar o motorista') + '</div></div>';
  });
  h += '<div class="sec">Ainda sem carona (' + s.semCarona.length + ')</div>';
  if (!s.semCarona.length) h += '<p class="vazio">Ninguém.</p>';
  else {
    h += '<div class="box">';
    s.semCarona.forEach(function (p) {
      h += '<div class="pend"><b>' + esc_(p.nome) + ' · ' + esc_(p.cidade) + '<br><small>' + (p.direcao ? 'nenhum carro com vaga vai pelo mesmo caminho' : 'cidade sem direção cadastrada') + '</small></b>' + zapLink_(p.celular) + '</div>';
    });
    h += '</div>';
  }
  h += '</div>';

  // ---- Pendências
  h += '<div id="pend" class="painel"><div class="box">';
  if (!nPend) h += '<p class="vazio" style="margin:12px 0">Tudo em dia. Nada pendente.</p>';
  if (alertas.length) {
    var nomes = {};
    ler_(aba_(ABAS.IRMAOS)).forEach(function (r) { nomes[soDigitos_(r[0])] = String(r[1] || '').replace(/^'/, ''); });
    h += '<div class="sec" style="margin-top:6px">Conferir com a pessoa (' + alertas.length + ')</div><p class="dica">Pode ser só alguém que esqueceu a própria data, ou outra pessoa mexendo na inscrição. Uma mensagem no privado resolve. Somem sozinhos em 14 dias.</p>';
    alertas.slice().reverse().forEach(function (a) {
      var q = String(a.quando).split(' ');
      h += '<div class="pend"><b>' + esc_(nomes[a.celular] || celularTexto_(a.celular)) + '<br><small>' + esc_(q[0].split('-').reverse().join('/') + ' ' + (q[1] || '') + ' · ' + a.motivo) + '</small></b>' + zapLink_(a.celular, 'WhatsApp') + '</div>';
    });
  }
  if (espera.length) {
    h += '<div class="sec" style="margin-top:6px">' + espera.length + ' ' + (espera.length === 1 ? 'pessoa ainda não confirmou' : 'pessoas ainda não confirmaram') + '</div>';
    espera.slice().sort(function (a, b) { return String(a.nome).localeCompare(String(b.nome), 'pt-BR', { sensitivity: 'base' }); }).forEach(function (p) {
      h += '<div class="pend"><b>' + esc_(p.nome) + '<br><small>' + esc_(p.cidade || '') + '</small></b>' + zapMsg_(p.celular, 'Lembrar de confirmar', msgLembrete_(c, p)) + '</div>';
    });
  }
  var semGrupo = inscritosDe_(c.id).filter(function (p) { return p.resposta !== 'Não vou' && !p.grupo; }).sort(function (a, b) { return String(a.nome).localeCompare(String(b.nome), 'pt-BR', { sensitivity: 'base' }); });
  if (semGrupo.length) {
    h += '<div class="sec">Ainda não entrou no grupo (' + semGrupo.length + ')</div><p class="dica">O sistema sabe quem tocou em "Entrar no grupo" ao se inscrever, mas não vê quem de fato entrou. <b>Mande poucas mensagens por dia</b> (algumas, não todas de uma vez), pra não arriscar a conta do WhatsApp.</p>';
    semGrupo.forEach(function (p) {
      h += '<div class="pend"><b>' + esc_(p.nome) + '<br><small>' + (p.resposta === 'Vou' ? 'já confirmou' : 'aguardando') + (p.cidade ? ' · ' + esc_(p.cidade) : '') + '</small></b>' + zapMsg_(p.celular, 'Pedir pra entrar', msgGrupo_(c, p)) + '</div>';
    });
  }
  if (menores.length) h += '<div class="pend"><b>' + (menores.length === 1 ? '1 menor vai: conferir o termo' : menores.length + ' menores vão: conferir o termo') + '<br><small>' + menores.map(function (p) { return esc_(p.nome) + ' (' + esc_(p.idade) + ')'; }).join(', ') + '</small></b></div>';
  if (cidades.length) h += '<div class="pend"><b>' + (cidades.length === 1 ? '1 cidade sem direção' : cidades.length + ' cidades sem direção') + '<br><small>' + cidades.map(esc_).join(', ') + ' (preencher na aba Cidades da planilha)</small></b></div>';
  h += '</div></div>';
  h += '<p class="nota">Atualizado em ' + esc_(Utilities.formatDate(agora, TZ, 'dd/MM/yyyy HH:mm')) + '. Recarregue a página para ver os dados novos. Só a equipe vê esta página.</p>';

  var dados = JSON.stringify({ csv: csvConfirmados_(lista), nome: 'confirmados-' + c.data }).replace(/</g, '\\u003c');
  var script = 'var D=' + dados + ';' +
    'document.querySelectorAll(".abas button").forEach(function(b){b.onclick=function(){document.querySelectorAll(".abas button,.painel").forEach(function(x){x.classList.remove("on")});b.classList.add("on");document.getElementById(b.dataset.a).classList.add("on")}});' +
    'document.getElementById("b-pdf").onclick=function(){window.print()};' +
    'document.getElementById("b-csv").onclick=function(){var u=URL.createObjectURL(new Blob([D.csv],{type:"text/csv;charset=utf-8"}));var a=document.createElement("a");a.href=u;a.download=D.nome+".csv";document.body.appendChild(a);a.click();a.remove()};';
  return { corpo: h, script: script };
}

/* ============================== Regras de data ============================= */

function agora_() { return new Date(); }

function instante_(diaIso, hora) { return new Date(diaIso + 'T' + (hora || '00:00') + ':00' + OFFSET); }

function diaIso_(d) { return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); }

function somaDias_(diaIso, n) {
  var d = instante_(diaIso, '12:00');
  d.setTime(d.getTime() + n * 86400000);
  return diaIso_(d);
}

function normalizaDia_(v) {
  if (ehData_(v)) return diaIso_(v);
  var s = String(v || '').trim();
  var m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return s;
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return '';
}

var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
var SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

function diaTexto_(diaIso) {
  var p = diaIso.split('-').map(Number);
  var dow = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
  return SEMANA[dow] + ', ' + p[2] + ' de ' + MESES[p[1] - 1];
}

/** '09:00' -> '9h', '20:30' -> '20h30'. */
function horaTxt_(h) { var p = String(h).split(':'); return Number(p[0]) + 'h' + (Number(p[1] || 0) ? p[1] : ''); }

function diaCurto_(diaIso) { var p = diaIso.split('-'); return p[2] + '/' + p[1]; }

/** Todas as cerimônias da agenda, com as janelas calculadas. */
function agenda_() {
  var cfg = config_();
  var linhas = ler_(aba_(ABAS.AGENDA));
  var lista = [];
  linhas.forEach(function (r, i) {
    var data = normalizaDia_(r[1]);
    if (!data || !r[0]) return;
    lista.push({ linha: i + 2, id: idCelula_(r[0]), data: data, titulo: String(r[2]), abre: normalizaDia_(r[3]), aviso: String(r[4] || ''), lista: String(r[5] || '') });
  });
  lista.sort(function (a, b) { return a.data < b.data ? -1 : 1; });
  lista.forEach(function (c, i) {
    if (!c.abre) c.abre = i > 0 ? somaDias_(lista[i - 1].data, 1) : somaDias_(c.data, -30);
    c.inicio = instante_(c.data, cfg.HORA_INICIO);
    c.abreEm = instante_(c.abre, '00:00');
    c.segunda = somaDias_(c.data, -5);
    c.confirmaDesde = instante_(c.segunda, '00:00');
    c.limite = c.data; // o prazo é no próprio sábado da cerimônia
    c.prazo = instante_(c.limite, cfg.PRAZO_HORA);
  });
  return lista;
}

/** A próxima cerimônia: a primeira cujo dia ainda não passou. */
function proxima_(agora) {
  var hoje = diaIso_(agora || agora_());
  var ag = agenda_();
  for (var i = 0; i < ag.length; i++) if (ag[i].data >= hoje) return ag[i];
  return null;
}

function status_() {
  var cache = CacheService.getScriptCache();
  var guardado = cache.get('status');
  if (guardado) return JSON.parse(guardado);
  var agora = agora_();
  var c = proxima_(agora);
  var cfg = config_();
  var r = { ok: true, valor: cfg.VALOR_CONTRIBUICAO, inicio: cfg.HORA_INICIO, agenda: agenda_().map(function (x) { return { data: x.data, titulo: x.titulo }; }) };
  if (c) {
    r.proxima = {
      id: c.id, titulo: c.titulo, data: c.data, dataTexto: diaTexto_(c.data),
      inscricoesAbertas: agora >= c.abreEm && agora < c.prazo,
      encerradas: agora >= c.prazo,
      abreTexto: diaTexto_(c.abre),
      confirmacaoAberta: agora >= c.confirmaDesde && agora < c.prazo,
      segundaTexto: diaTexto_(c.segunda),
      segunda: c.segunda, limite: c.limite,
      prazoTexto: diaTexto_(c.limite) + ', às ' + horaTxt_(config_().PRAZO_HORA)
    };
  }
  cache.put('status', JSON.stringify(r), 300);
  return r;
}

/**
 * Números da próxima cerimônia para o widget do celular: ...exec?acao=numeros
 * Só contagens, nunca nome, celular, idade ou cidade. Sem a contagem de menores.
 * Fica em cache por 2 minutos para não pesar na planilha.
 */
function numeros_() {
  var cache = CacheService.getScriptCache();
  var guardado = cache.get('numeros');
  if (guardado) return JSON.parse(guardado);
  var agora = agora_();
  var c = proxima_(agora);
  var r = { ok: true };
  if (c) {
    var n = contagem_(c.id);
    r.proxima = {
      id: c.id, titulo: c.titulo, data: c.data, dataTexto: diaTexto_(c.data),
      fase: agora < c.abreEm ? 'antes' : agora >= c.prazo ? 'encerrada' : agora >= c.confirmaDesde ? 'confirmacao' : 'inscricao',
      abre: c.abre, segunda: c.segunda, limite: c.limite, prazoHora: horaTxt_(config_().PRAZO_HORA)
    };
    r.n = {
      inscritos: n.inscritos, confirmados: n.vou, aguardando: n.aguardando, naoVao: n.naoVou,
      primeiraVez: n.pulseira, fichaNova: n.fichaNova, pernoite: n.pernoite, talvez: n.talvez,
      pedemCarona: n.pedemCarona, oferecemCarona: n.oferecemCarona
    };
  }
  cache.put('numeros', JSON.stringify(r), 120);
  return r;
}

/* =============================== Validação ================================ */

function limpaTexto_(s, max) {
  s = String(s == null ? '' : s).replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
  return s.slice(0, max || 120);
}

/** Impede que um texto vire fórmula na planilha. */
function seguro_(s) { s = String(s); return /^[=+\-@]/.test(s) ? "'" + s : s; }

function soDigitos_(s) { return String(s || '').replace(/\D/g, ''); }

/** Celular brasileiro com DDD: 11 dígitos (aceita 55 na frente). Devolve só os dígitos ou ''. */
function normalizaCelular_(s) {
  var d = soDigitos_(s);
  if (d.length === 13 && d.indexOf('55') === 0) d = d.slice(2);
  if (d.length !== 11 || d.charAt(2) !== '9') return '';
  return d;
}

function celularTexto_(d) { return '(' + d.slice(0, 2) + ') ' + d.charAt(2) + ' ' + d.slice(3, 7) + '-' + d.slice(7); }

/** Aceita dd/mm/aaaa ou aaaa-mm-dd. Devolve aaaa-mm-dd válido ou ''. */
function normalizaNascimento_(s) {
  var dia = normalizaDia_(s);
  if (!dia) return '';
  var p = dia.split('-').map(Number);
  var d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  if (d.getUTCFullYear() !== p[0] || d.getUTCMonth() !== p[1] - 1 || d.getUTCDate() !== p[2]) return '';
  if (p[0] < 1900) return '';
  return dia;
}

function idadeEm_(nascIso, diaIso) {
  var n = nascIso.split('-').map(Number), h = diaIso.split('-').map(Number);
  var idade = h[0] - n[0];
  if (h[1] < n[1] || (h[1] === n[1] && h[2] < n[2])) idade--;
  return idade;
}

function simNao_(v) { v = String(v || '').toLowerCase(); return v === 'sim' ? 'Sim' : v === 'não' || v === 'nao' ? 'Não' : ''; }

function carona_(v) { v = String(v || '').toLowerCase(); return v === 'preciso' ? 'Preciso' : v === 'ofereco' || v === 'ofereço' ? 'Ofereço' : v === 'tenho' ? 'Já tenho' : ''; }

function lugares_(v) { var n = parseInt(String(v || ''), 10); return n >= 1 && n <= 4 ? n : ''; }

function pernoite_(v) { v = String(v || '').toLowerCase(); return v === 'sim' ? 'Sim' : v === 'não' || v === 'nao' ? 'Não' : v === 'talvez' ? 'Talvez' : ''; }

/** Barreiras contra robôs e excesso de envios. Devolve uma mensagem de recusa ou ''. */
function barreiras_(dados, celular) {
  if (limpaTexto_(dados.empresa)) return 'Não foi possível registrar.'; // honeypot preenchido = robô
  var t = Number(dados.tempo || 0);
  if (!(t >= 3000)) return 'Confira os dados e envie de novo.';
  var cache = CacheService.getScriptCache();
  var minuto = 'min-' + Utilities.formatDate(agora_(), TZ, 'yyyyMMddHHmm');
  var n = Number(cache.get(minuto) || 0);
  if (n >= 40) { log_('limite', 'limite geral por minuto'); return 'Muita gente enviando agora. Tente de novo em um minuto.'; }
  cache.put(minuto, String(n + 1), 120);
  if (celular) {
    var k = 'cel-' + celular;
    if (cache.get(k)) return 'Recebemos um envio deste celular agora há pouco. Aguarde alguns segundos.';
    cache.put(k, '1', 20);
  }
  return '';
}

/* =============================== Inscrição ================================ */

function inscrever_(dados) {
  var agora = agora_();
  var nome = limpaTexto_(dados.nome, 120);
  var nasc = normalizaNascimento_(dados.nascimento);
  var celular = normalizaCelular_(dados.celular);
  var jaConsagrou = simNao_(dados.jaConsagrou);
  var noCeu = jaConsagrou === 'Não' ? 'Não' : simNao_(dados.consagrouNoCeu);
  var pernoite = pernoite_(dados.pernoite);
  var carona = carona_(dados.carona);
  var cidade = carona === 'Preciso' || carona === 'Ofereço' ? limpaTexto_(dados.cidade, 60) : '';
  var lugares = carona === 'Ofereço' ? lugares_(dados.lugares) : '';
  var autoriza = carona === 'Preciso' || carona === 'Ofereço' ? simNao_(dados.autorizaContato) : '';
  var email = email_(dados.email);

  var erros = [];
  if (nome.length < 5 || nome.split(' ').length < 2 || /[<>{}\[\]\\\/=@#$%^*_|~`]/.test(nome)) erros.push('Escreva o nome completo.');
  if (!nasc) erros.push('Confira a data de nascimento (dia/mês/ano).');
  if (!celular) erros.push('Confira o celular com DDD, por exemplo (49) 9 9999-9999.');
  if (!jaConsagrou) erros.push('Diga se já consagrou ayahuasca.');
  if (jaConsagrou === 'Sim' && !noCeu) erros.push('Diga se já consagrou no Céu Caminhos do Amor.');
  if (!pernoite) erros.push('Diga se pretende pernoitar.');
  if (cidade || carona === 'Preciso' || carona === 'Ofereço') {
    if (cidade.length < 2 || /[<>{}\[\]\\\/=@#$%^*_|~`]/.test(cidade)) erros.push('Para a carona, diga de qual cidade você sai.');
    if (carona === 'Ofereço' && !lugares) erros.push('Para a carona, diga quantos lugares sobram no carro.');
    if (autoriza !== 'Sim') erros.push('Para combinar a carona, marque que o Céu pode passar seu WhatsApp.');
  }
  if (String(dados.email || '').replace(/\s/g, '') && !email) erros.push('Confira o e-mail, ou deixe o campo em branco.');
  if (erros.length) return { ok: false, msg: erros[0], erros: erros };

  var barreira = barreiras_(dados, celular);
  if (barreira) return { ok: false, msg: barreira };

  var c = proxima_(agora);
  if (!c) return { ok: false, msg: 'Ainda não há cerimônia com inscrição aberta. Acompanhe os avisos no grupo Cerimônias.' };
  if (agora < c.abreEm) return { ok: false, msg: 'As inscrições para ' + c.titulo + ' abrem em ' + diaTexto_(c.abre) + '.' };
  if (agora >= c.prazo) return { ok: false, msg: 'As inscrições para ' + c.titulo + ' já fecharam. Fale com o Céu no privado.' };

  var cfg = config_();
  var idade = idadeEm_(nasc, c.data);
  if (idade < Number(cfg.IDADE_MINIMA)) return { ok: false, msg: 'A consagração no Céu é a partir de ' + cfg.IDADE_MINIMA + ' anos.' };
  var precisaTermo = idade < Number(cfg.IDADE_TERMO);

  // Inscrição feita já na semana da cerimônia conta como confirmada.
  var naSemana = agora >= c.confirmaDesde;
  var carimbo = Utilities.formatDate(agora, TZ, 'yyyy-MM-dd HH:mm');

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var aba = aba_(ABAS.INSCRICOES);
    var linhas = ler_(aba);
    var existente = -1;
    for (var i = 0; i < linhas.length; i++) {
      if (idCelula_(linhas[i][1]) === c.id && soDigitos_(linhas[i][5]) === celular) { existente = i; break; }
    }
    var resposta = naSemana ? 'Vou' : 'Aguardando';
    var respondido = naSemana ? carimbo : '';
    if (existente >= 0) {
      var antiga = linhas[existente];
      var nascAntigo = normalizaDia_(antiga[3]);
      if (nascAntigo && nascAntigo !== nasc) registraAlerta_(celular, 'nova inscrição trocou a data de nascimento (antes ' + nascAntigo.split('-').reverse().join('/') + ')');
      if (antiga[9] && antiga[9] !== 'Aguardando') { resposta = antiga[9]; respondido = antiga[10]; }
      aba.getRange(existente + 2, 3, 1, 14).setValues([[seguro_(nome), nasc, idade, celular, jaConsagrou, noCeu, pernoite, resposta, respondido, carimbo, carona, seguro_(cidade), lugares, autoriza]]);
      if (email && email !== String(antiga[17] || '')) aba.getRange(existente + 2, 18, 1, 2).setValues([[email, '']]);
    } else {
      aba.appendRow([carimbo, c.id, seguro_(nome), nasc, idade, celular, jaConsagrou, noCeu, pernoite, resposta, respondido, carimbo, carona, seguro_(cidade), lugares, autoriza, '', email, '']);
    }
    registraIrmao_(celular, nome, nasc, jaConsagrou, carimbo);
    if (cidade) registraCidade_(cidade);
  } finally {
    lock.releaseLock();
  }

  var msg = 'Sua inscrição para ' + c.titulo + ' (' + diaTexto_(c.data) + ', às ' + cfg.HORA_INICIO.replace(':00', 'h') + ') está registrada.';
  var proximo = naSemana
    ? 'Como já estamos na semana do trabalho, sua presença ficou confirmada.'
    : 'Na ' + diaTexto_(c.segunda) + ', o Céu posta no grupo Cerimônias o link para confirmar. Confirme até ' + diaTexto_(c.limite) + ', às ' + horaTxt_(config_().PRAZO_HORA) + '.';
  var extra = [];
  if (jaConsagrou === 'Não' || noCeu === 'Não') extra.push('Como é sua primeira vez no Céu, chegue 1 hora antes para preencher a ficha de anamnese e para a harmonização.');
  if (carona === 'Preciso') extra.push('Anotamos que você precisa de carona saindo de ' + cidade + '. Se acharmos alguém da sua região, o Céu chama você no WhatsApp.');
  if (carona === 'Ofereço') extra.push('Obrigado por oferecer carona saindo de ' + cidade + '. Se alguém da sua região precisar, o Céu chama você no WhatsApp.');
  if (precisaTermo) extra.push('Para menores de 18 anos, fale com o Céu para receber o termo de autorização. Ele precisa ser assinado e reconhecido em cartório pelos responsáveis, e um deles acompanha você na cerimônia.');
  return { ok: true, msg: msg, proximo: proximo, extra: extra, titulo: c.titulo, data: c.data, confirmada: naSemana };
}

/** E-mail opcional: minúsculo, sem espaços, formato simples. Vazio se inválido. */
function email_(v) {
  var e = String(v == null ? '' : v).replace(/\s/g, '').toLowerCase();
  if (!e || e.length > 80) return '';
  return /^[a-z0-9._%+\-]+@[a-z0-9\-]+(\.[a-z0-9\-]+)+$/.test(e) ? seguro_(e) : '';
}

function registraIrmao_(celular, nome, nasc, jaConsagrou, carimbo) {
  var aba = aba_(ABAS.IRMAOS);
  var linhas = ler_(aba);
  for (var i = 0; i < linhas.length; i++) {
    if (soDigitos_(linhas[i][0]) === celular) {
      aba.getRange(i + 2, 2, 1, 6).setValues([[seguro_(nome), nasc, linhas[i][3], carimbo, Number(linhas[i][5] || 0) + 1, jaConsagrou]]);
      return;
    }
  }
  aba.appendRow([celular, seguro_(nome), nasc, carimbo, carimbo, 1, jaConsagrou]);
}

/* ============================== Confirmação =============================== */

function confirmar_(dados) {
  var agora = agora_();
  var celular = normalizaCelular_(dados.celular);
  var nasc = normalizaNascimento_(dados.nascimento);
  var r = String(dados.resposta || '').toLowerCase();
  var resposta = r === 'vou' ? 'Vou' : r === 'nao' || r === 'não' ? 'Não vou' : '';
  if (!celular) return { ok: false, msg: 'Confira o celular com DDD, por exemplo (49) 9 9999-9999.' };
  if (!nasc) return { ok: false, msg: 'Confira a data de nascimento (dia/mês/ano).' };
  if (!resposta) return { ok: false, msg: 'Escolha se você vem ou não.' };

  var barreira = barreiras_(dados, celular);
  if (barreira) return { ok: false, msg: barreira };

  var c = proxima_(agora);
  if (!c) return { ok: false, msg: 'Não há cerimônia aguardando confirmação agora.' };
  if (agora < c.confirmaDesde) return { ok: false, msg: 'A confirmação para ' + c.titulo + ' abre na ' + diaTexto_(c.segunda) + '.' };
  if (agora >= c.prazo) return { ok: false, msg: 'O prazo de confirmação já passou. Fale com o Céu no privado.' };

  var carimbo = Utilities.formatDate(agora, TZ, 'yyyy-MM-dd HH:mm');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var aba = aba_(ABAS.INSCRICOES);
    var linhas = ler_(aba);
    for (var i = 0; i < linhas.length; i++) {
      var l = linhas[i];
      if (idCelula_(l[1]) === c.id && soDigitos_(l[5]) === celular && normalizaDia_(l[3]) === nasc) {
        aba.getRange(i + 2, 10, 1, 3).setValues([[resposta, carimbo, carimbo]]);
        var msg = resposta === 'Vou'
          ? 'Presença confirmada. Te esperamos ' + diaTexto_(c.data) + ', às ' + config_().HORA_INICIO.replace(':00', 'h') + '.'
          : 'Tudo certo, registramos que desta vez você não vem. Obrigado por avisar.';
        return { ok: true, msg: msg, resposta: resposta };
      }
    }
  } finally {
    lock.releaseLock();
  }
  contaErroData_(celular);
  return { ok: false, msg: 'Não encontramos inscrição para ' + c.titulo + ' com esse celular e essa data de nascimento. Confira os dados ou faça a inscrição.' };
}

/** Marca na planilha que a pessoa tocou em "Entrar no grupo Cerimônias" depois de se inscrever. */
function grupoToque_(dados) {
  var celular = normalizaCelular_(dados.celular);
  var nasc = normalizaNascimento_(dados.nascimento);
  // Responde sempre igual: não serve para descobrir se um celular + nascimento estão inscritos.
  if (!celular || !nasc || limpaTexto_(dados.empresa)) return { ok: true };
  var cache = CacheService.getScriptCache();
  var chave = 'grupo-' + celular;
  if (cache.get(chave)) return { ok: true };
  cache.put(chave, '1', 30);
  if (limiteGeral_()) return { ok: true };
  var c = proxima_(agora_());
  if (!c) return { ok: true };
  var aba = aba_(ABAS.INSCRICOES);
  var linhas = ler_(aba);
  var carimbo = Utilities.formatDate(agora_(), TZ, 'yyyy-MM-dd HH:mm');
  for (var i = 0; i < linhas.length; i++) {
    var l = linhas[i];
    if (idCelula_(l[1]) === c.id && soDigitos_(l[5]) === celular && normalizaDia_(l[3]) === nasc) {
      try { completaCabecalho_(aba, CAB.INSCRICOES); } catch (e) { /* cabeçalho já existe */ }
      if (!l[16]) aba.getRange(i + 2, 17).setValue(carimbo);
      return { ok: true };
    }
  }
  return { ok: true };
}

/** Passo 1 da confirmação: acha a inscrição e devolve o nome pra pessoa conferir. Só com celular e nascimento certos. */
function buscar_(dados) {
  var agora = agora_();
  var celular = normalizaCelular_(dados.celular);
  var nasc = normalizaNascimento_(dados.nascimento);
  if (!celular) return { ok: false, msg: 'Confira o celular com DDD, por exemplo (49) 9 9999-9999.' };
  if (!nasc) return { ok: false, msg: 'Confira a data de nascimento (dia/mês/ano).' };
  if (limpaTexto_(dados.empresa)) return { ok: false, msg: 'Não foi possível registrar.' };
  var cache = CacheService.getScriptCache();
  var chave = 'busca-' + celular;
  var tentativas = Number(cache.get(chave) || 0);
  if (tentativas >= 8) return { ok: false, msg: 'Muitas tentativas com este celular. Aguarde alguns minutos ou fale com o Céu no privado.' };
  var c = proxima_(agora);
  if (!c) return { ok: false, msg: 'Não há cerimônia aguardando confirmação agora.' };
  if (agora < c.confirmaDesde) return { ok: false, msg: 'A confirmação para ' + c.titulo + ' abre na ' + diaTexto_(c.segunda) + '.' };
  if (agora >= c.prazo) return { ok: false, msg: 'O prazo de confirmação já passou. Fale com o Céu no privado.' };
  var linhas = ler_(aba_(ABAS.INSCRICOES));
  for (var i = 0; i < linhas.length; i++) {
    var l = linhas[i];
    if (idCelula_(l[1]) === c.id && soDigitos_(l[5]) === celular && normalizaDia_(l[3]) === nasc) {
      return { ok: true, nome: String(l[2]).replace(/^'/, ''), artigo: artigo_(c.titulo), titulo: c.titulo, dataTexto: diaTexto_(c.data) };
    }
  }
  cache.put(chave, String(tentativas + 1), 600);
  contaErroData_(celular);
  return { ok: false, msg: 'Não encontramos inscrição para ' + c.titulo + ' com esse celular e essa data de nascimento. Confira os dados ou faça a inscrição.' };
}

/*
 * Alerta para a equipe, sem travar ninguém: quem erra a própria data segue tentando como antes.
 * Se um celular acumula muitos erros de data (busca + confirmação) em 6 horas, ou se uma nova
 * inscrição troca a data de nascimento de quem já estava inscrito, o painel mostra em Pendências
 * para a equipe conferir com a pessoa no privado. Fica guardado nas Propriedades do script por 14 dias.
 */
var ALERTA_ERROS = 6;

function contaErroData_(celular) {
  var cache = CacheService.getScriptCache();
  var n = Number(cache.get('erros6h-' + celular) || 0) + 1;
  cache.put('erros6h-' + celular, String(n), 21600);
  if (n === ALERTA_ERROS) registraAlerta_(celular, ALERTA_ERROS + ' tentativas com data de nascimento errada em poucas horas');
}

function alertas_() {
  var lista;
  try { lista = JSON.parse(PropertiesService.getScriptProperties().getProperty('ALERTAS') || '[]'); } catch (e) { lista = []; }
  var limite = Utilities.formatDate(new Date(agora_().getTime() - 14 * 864e5), TZ, 'yyyy-MM-dd HH:mm');
  return (Array.isArray(lista) ? lista : []).filter(function (a) { return a && a.quando >= limite; });
}

function registraAlerta_(celular, motivo) {
  try {
    var lista = alertas_();
    lista.push({ quando: Utilities.formatDate(agora_(), TZ, 'yyyy-MM-dd HH:mm'), celular: celular, motivo: motivo });
    PropertiesService.getScriptProperties().setProperty('ALERTAS', JSON.stringify(lista.slice(-30)));
    log_('alerta', motivo.replace(/\(antes .*\)/, ''));
  } catch (e) { /* alerta nunca derruba o envio */ }
}

/** Limpa os alertas depois que a equipe conferiu (Extensões > Apps Script > rodar limparAlertas). */
function limparAlertas() { PropertiesService.getScriptProperties().setProperty('ALERTAS', '[]'); }

/** Limite geral de consultas por minuto (buscar e grupo), separado do limite das inscrições. */
function limiteGeral_() {
  var cache = CacheService.getScriptCache();
  var k = 'consulta-' + Utilities.formatDate(agora_(), TZ, 'yyyyMMddHHmm');
  var n = Number(cache.get(k) || 0);
  if (n >= 60) return true;
  cache.put(k, String(n + 1), 120);
  return false;
}

/* =========================== Rotina de hora em hora ========================= */

function rotinaHoraria() {
  var agora = agora_();
  var c = proxima_(agora);
  try { atualizarPainel(); } catch (e) { log_('erro', 'painel: ' + e.message); }
  try { atualizarCaronas(); } catch (e) { log_('erro', 'caronas: ' + e.message); }
  if (c) {
    var hora = Number(Utilities.formatDate(agora, TZ, 'H'));
    var hoje = diaIso_(agora);
    if (!c.aviso && hoje >= c.segunda && agora < c.prazo && (hoje > c.segunda || hora >= Number(config_().HORA_AVISO))) {
      enviarAviso_(c);
    }
    try { enviarLembretesEmail_(c, agora, hora, hoje); } catch (e) { log_('erro', 'lembretes e-mail: ' + e.message); }
    try { if (deveEnviarCaronas_(c, agora, hora, hoje)) enviarCaronas_(c); } catch (e) { log_('erro', 'email caronas: ' + e.message); }
    if (!c.lista && agora >= c.prazo && agora < instante_(somaDias_(c.data, 1), '00:00')) {
      enviarLista_(c);
    }
  }
  var dow = Utilities.formatDate(agora, TZ, 'u'); // 7 = domingo
  var semana = Utilities.formatDate(agora, TZ, "YYYY-'S'ww");
  var props = PropertiesService.getScriptProperties();
  if (dow === '7' && props.getProperty('ultimoBackup') !== semana) {
    fazerBackup();
    props.setProperty('ultimoBackup', semana);
  }
}

/* ===================== Lembretes por e-mail (opcional) ===================== */

/** Segunda (abre a confirmação) e sexta (véspera): manda o link a quem deixou e-mail e ainda não respondeu. */
function enviarLembretesEmail_(c, agora, hora, hoje) {
  if (agora >= c.prazo || hora < Number(config_().HORA_AVISO)) return;
  var tipo = '';
  if (hoje === somaDias_(c.data, -1)) tipo = 'sex';
  else if (hoje >= c.segunda) tipo = 'seg';
  if (!tipo) return;
  var aba = aba_(ABAS.INSCRICOES);
  var linhas = ler_(aba);
  var cfg = config_();
  var link = cfg.SITE_URL.replace(/\/$/, '') + '/confirmar';
  var enviados = 0;
  for (var i = 0; i < linhas.length; i++) {
    var l = linhas[i];
    if (idCelula_(l[1]) !== c.id) continue;
    var e = String(l[17] || '');
    var marcas = String(l[18] || '');
    if (!e || (l[9] || 'Aguardando') !== 'Aguardando') continue;
    if (marcas.indexOf(tipo) >= 0) continue;
    // Sexta só é necessária se a segunda já foi; quem nunca recebeu a segunda recebe a sexta com o mesmo texto.
    if (typeof MailApp.getRemainingDailyQuota === 'function' && MailApp.getRemainingDailyQuota() < 10) { log_('aviso', 'cota de e-mail baixa, o resto sai na próxima hora'); break; }
    var nome = String(l[2]).replace(/^'/, '').split(' ')[0];
    try {
      MailApp.sendEmail({
        to: e, name: 'Céu Caminhos do Amor',
        subject: (tipo === 'seg' ? 'Confirme sua presença · ' : 'Último lembrete: confirme sua presença · ') + c.titulo,
        body: 'Salve, ' + nome + '!\n\n' +
          (tipo === 'seg'
            ? 'A confirmação para ' + c.titulo + ' já está aberta.\n\n'
            : 'Amanhã é ' + c.titulo + ' e a sua presença ainda não foi confirmada.\n\n') +
          'Confirme até ' + diaTexto_(c.limite) + ', às ' + horaTxt_(cfg.PRAZO_HORA) + ', por este link:\n' + link + '\n\n' +
          'Você só precisa do seu nome, data de nascimento e celular.\n\n' +
          'Você recebe este e-mail porque deixou seu e-mail na inscrição. Só usamos para isso.\n\n' +
          'Aho Mitakuye Oyasin'
      });
      aba.getRange(i + 2, 19).setValue(marcas ? marcas + ',' + tipo : tipo);
      enviados++;
    } catch (err) { log_('erro', 'e-mail lembrete linha ' + (i + 2) + ': ' + err.message); }
  }
  if (enviados) log_('lembrete-email', c.id + ' ' + tipo + ' ' + enviados);
}

function marcaAgenda_(c, coluna, valor) { aba_(ABAS.AGENDA).getRange(c.linha, coluna).setValue(valor); }

/* ========================== Aviso da segunda-feira ========================= */

function textoAviso_(c) {
  var cfg = config_();
  return 'Irmãos, a ' + c.titulo + ' é neste sábado, ' + diaCurto_(c.data) + ', às ' + cfg.HORA_INICIO.replace(':00', 'h') + '.\n\n' +
    'Quem se inscreveu, confirme até ' + diaTexto_(c.limite) + ', às ' + horaTxt_(config_().PRAZO_HORA) + ', pelo link:\n' +
    cfg.SITE_URL.replace(/\/$/, '') + '/confirmar\n\n' +
    'Ainda não se inscreveu? A inscrição é pelo mesmo site, até o prazo.\n\n' +
    'Aho Mitakuye Oyasin';
}

function enviarAviso_(c) {
  var cfg = config_();
  var n = contagem_(c.id);
  MailApp.sendEmail({
    to: cfg.EMAILS_EQUIPE,
    subject: 'Céu · aviso para postar no grupo Cerimônias · ' + c.titulo,
    body: 'Bom dia, equipe!\n\nHoje abre a confirmação de ' + c.titulo + '. Até agora são ' + n.inscritos + ' inscritos.\n\n' +
      'Copie o texto abaixo e poste no grupo Cerimônias da Comunidade Céu Caminhos do Amor:\n\n' +
      '----------------------------------------\n' + textoAviso_(c) + '\n----------------------------------------\n'
  });
  marcaAgenda_(c, 5, Utilities.formatDate(agora_(), TZ, 'yyyy-MM-dd HH:mm'));
  log_('aviso', c.id);
}

function enviarAvisoAgora() {
  var c = proxima_();
  if (!c) return 'Sem próxima cerimônia na agenda.';
  enviarAviso_(c);
  return 'Aviso enviado.';
}

/* ============================== Lista do dia ============================== */

function inscritosDe_(id) {
  return ler_(aba_(ABAS.INSCRICOES)).filter(function (l) { return idCelula_(l[1]) === id; }).map(function (l) {
    return { nome: String(l[2]).replace(/^'/, ''), idade: Number(l[4]), celular: soDigitos_(l[5]), jaConsagrou: l[6], noCeu: l[7], pernoite: l[8], resposta: l[9] || 'Aguardando', inscritoEm: String(l[0]), carona: String(l[12] || ''), cidade: String(l[13] || '').replace(/^'/, ''), lugares: Number(l[14] || 0), autoriza: l[15] === 'Sim', grupo: String(l[16] || '') };
  });
}

function contagem_(id) {
  var cfg = config_();
  var t = inscritosDe_(id);
  var vem = t.filter(function (p) { return p.resposta === 'Vou'; });
  return {
    inscritos: t.length,
    vou: vem.length,
    naoVou: t.filter(function (p) { return p.resposta === 'Não vou'; }).length,
    aguardando: t.filter(function (p) { return p.resposta === 'Aguardando'; }).length,
    fichaNova: vem.filter(function (p) { return p.jaConsagrou === 'Não' || p.noCeu === 'Não'; }).length,
    pulseira: vem.filter(function (p) { return p.jaConsagrou === 'Não'; }).length,
    pernoite: vem.filter(function (p) { return p.pernoite === 'Sim'; }).length,
    talvez: vem.filter(function (p) { return p.pernoite === 'Talvez'; }).length,
    termo: vem.filter(function (p) { return p.idade < Number(cfg.IDADE_TERMO); }).length,
    pedemCarona: t.filter(function (p) { return p.resposta !== 'Não vou' && p.carona === 'Preciso'; }).length,
    oferecemCarona: t.filter(function (p) { return p.resposta !== 'Não vou' && p.carona === 'Ofereço'; }).length
  };
}

function esc_(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

function htmlLista_(c) {
  var cfg = config_();
  var todos = inscritosDe_(c.id).sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); });
  var vem = todos.filter(function (p) { return p.resposta === 'Vou'; });
  var semResposta = todos.filter(function (p) { return p.resposta === 'Aguardando'; });
  var n = contagem_(c.id);
  var cx = '<span class="cx"></span>';
  function linha(p) {
    var primeira = p.jaConsagrou === 'Não' || p.noCeu === 'Não';
    var cons = p.jaConsagrou === 'Não' ? '<b class="alerta">Não · pulseira</b>' : (p.noCeu === 'Sim' ? 'Sim, no Céu' : 'Sim, em outro lugar');
    var termo = p.idade < Number(cfg.IDADE_TERMO) ? ' <b class="alerta">(' + p.idade + ' anos · termo)</b>' : '';
    return '<tr><td>' + esc_(p.nome) + termo + '</td><td class="c">' + (primeira ? '<b>Sim</b>' : 'Não') + '</td><td>' + cons + '</td><td class="c">' + esc_(p.pernoite) + '</td><td class="c">' + cx + '</td><td class="c">' + cx + '</td><td class="c">' + cx + '</td></tr>';
  }
  function tabela(lista) {
    if (!lista.length) return '<p class="vazio">Ninguém nesta lista.</p>';
    return '<table><thead><tr><th style="width:34%">Nome</th><th style="width:9%">1ª no Céu</th><th style="width:20%">Já consagrou</th><th style="width:10%">Pernoite</th><th style="width:9%">Chegou</th><th style="width:9%">Ficha ok</th><th style="width:9%">Contrib.</th></tr></thead><tbody>' + lista.map(linha).join('') + '</tbody></table>';
  }
  var brancas = '';
  for (var i = 0; i < 8; i++) brancas += '<tr><td>&nbsp;</td><td></td><td></td><td></td><td class="c">' + cx + '</td><td class="c">' + cx + '</td><td class="c">' + cx + '</td></tr>';
  return '<!doctype html><html><head><meta charset="utf-8"><style>' +
    '@page{size:A4;margin:14mm}body{font-family:Arial,Helvetica,sans-serif;color:#473631;font-size:10.5pt}' +
    'h1{font-size:20pt;margin:0}h2{font-size:12pt;margin:16px 0 6px}.sub{margin:2px 0 10px}' +
    '.tot{width:100%;border-collapse:separate;border-spacing:6px 0;margin:0 -6px 6px}.tot td{background:#f3ecd6;border-radius:6px;padding:6px 8px;vertical-align:top}.tot b{display:block;font-size:16pt}' +
    'table{width:100%;border-collapse:collapse}th{text-align:left;border-bottom:2px solid #473631;padding:5px 4px;font-size:9.5pt}td{border-bottom:1px solid #d9ccb0;padding:6px 4px}' +
    '.c{text-align:center}.cx{display:inline-block;width:11px;height:11px;border:1.4px solid #473631}.alerta{color:#a1401b}.vazio{color:#6b5750}' +
    '.nota{margin-top:12px;font-size:9pt;color:#6b5750}</style></head><body>' +
    '<h1>Lista do dia · ' + esc_(c.titulo) + '</h1><p class="sub">' + diaTexto_(c.data) + ', início às ' + cfg.HORA_INICIO.replace(':00', 'h') + '. Gerada em ' + Utilities.formatDate(agora_(), TZ, 'dd/MM/yyyy HH:mm') + '.</p>' +
    '<table class="tot"><tr><td><b>' + n.vou + '</b>confirmados</td><td><b>' + n.fichaNova + '</b>1ª vez no Céu: ficha nova</td><td><b>' + n.pulseira + '</b>nunca consagraram: pulseira</td><td><b>' + n.pernoite + '</b>pernoite (+' + n.talvez + ' talvez)</td><td><b>' + n.termo + '</b>menores: termo</td></tr></table>' +
    '<h2>Confirmados (' + vem.length + ')</h2>' + tabela(vem) +
    '<h2>Inscritos sem resposta (' + semResposta.length + ')</h2>' + tabela(semResposta) +
    '<h2>Chegaram sem estar na lista</h2><table><tbody>' + brancas + '</tbody></table>' +
    '<p class="nota">Ficha ok: primeira vez no Céu preencheu e assinou a ficha de anamnese; quem já é da casa assinou o verso da ficha neste trabalho. ' + n.naoVou + ' pessoa(s) avisaram que não vêm.</p>' +
    '</body></html>';
}

function pdfLista_(c) {
  var nome = 'Lista do dia - ' + c.titulo + ' - ' + c.data + '.pdf';
  return Utilities.newBlob(htmlLista_(c), 'text/html', 'lista.html').getAs('application/pdf').setName(nome);
}

function enviarLista_(c) {
  var cfg = config_();
  var n = contagem_(c.id);
  MailApp.sendEmail({
    to: cfg.EMAILS_EQUIPE,
    subject: 'Céu · lista do dia · ' + c.titulo + ' · ' + n.vou + ' confirmados',
    body: 'Equipe, a lista de ' + c.titulo + ' (' + diaTexto_(c.data) + ') está em anexo, pronta para imprimir.\n\n' +
      n.vou + ' confirmados\n' + n.fichaNova + ' primeira vez no Céu (ficha nova)\n' + n.pulseira + ' nunca consagraram (pulseira)\n' +
      n.pernoite + ' vão pernoitar e ' + n.talvez + ' talvez\n' + n.termo + ' menores de idade (termo)\n' + n.aguardando + ' inscritos não responderam\n' + n.naoVou + ' avisaram que não vêm\n',
    attachments: [pdfLista_(c)]
  });
  marcaAgenda_(c, 6, Utilities.formatDate(agora_(), TZ, 'yyyy-MM-dd HH:mm'));
  log_('lista', c.id);
}

function enviarListaAgora() {
  var c = proxima_();
  if (!c) return 'Sem próxima cerimônia na agenda.';
  enviarLista_(c);
  return 'Lista enviada.';
}

/* ================================= Caronas ================================
 * Carona é opcional na inscrição. Quem pede ou oferece autoriza a equipe a passar o WhatsApp.
 * A aba Caronas é reescrita de hora em hora com sugestões de quem pode levar quem:
 *  1º mesma cidade; 2º mesma direção (a equipe preenche a coluna Direção na aba Cidades).
 * Toda segunda, enquanto a inscrição está aberta, o quadro vai por e-mail para EMAILS_CARONA.
 * Nada disso aparece no site.
 */

var UFS = 'ac|al|ap|am|ba|ce|df|es|go|ma|mt|ms|mg|pa|pb|pr|pe|pi|rj|rn|rs|ro|rr|sc|sp|se|to';

/** "Chapecó - SC", "chapeco/sc" e "CHAPECÓ" viram a mesma chave: "chapeco". */
function chaveCidade_(s) {
  var k = String(s || '').replace(/^'/, '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  k = k.replace(new RegExp('[\\s,/()-]+(' + UFS + ')\\)?$'), '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  return k;
}

/**
 * Direção de cada cidade da região (Oeste de Santa Catarina), contada a partir do Céu, em Coronel Freitas.
 * É um RASCUNHO para o Vítão revisar. O que estiver escrito na aba Cidades manda mais que esta tabela.
 * A chave é a cidade sem acento e em minúsculas (ver chaveCidade_).
 */
var DIRECOES_REGIAO = {
  'coronel freitas': 'Mesma cidade do Céu',
  'chapeco': 'Via Chapecó',
  'nova erechim': 'Via Chapecó',
  'guatambu': 'Via Chapecó',
  'planalto alegre': 'Via Chapecó',
  'nova itaberaba': 'Via Chapecó',
  'cordilheira alta': 'Via Chapecó',
  'xaxim': 'Via Xaxim e Xanxerê',
  'xanxere': 'Via Xaxim e Xanxerê',
  'ipuacu': 'Via Xaxim e Xanxerê',
  'seara': 'Via Seara e Concórdia',
  'xavantina': 'Via Seara e Concórdia',
  'ita': 'Via Seara e Concórdia',
  'concordia': 'Via Seara e Concórdia',
  'pinhalzinho': 'Via Pinhalzinho e Maravilha',
  'saudades': 'Via Pinhalzinho e Maravilha',
  'maravilha': 'Via Pinhalzinho e Maravilha',
  'cunha pora': 'Via Pinhalzinho e Maravilha',
  'sao carlos': 'Via Pinhalzinho e Maravilha',
  'palmitos': 'Via Pinhalzinho e Maravilha',
  'sao miguel do oeste': 'Via São Miguel do Oeste',
  'itapiranga': 'Via São Miguel do Oeste',
  'aguas de chapeco': 'Via Águas de Chapecó e Palmitos'
};

/** Guarda cada cidade nova na aba Cidades, para a equipe preencher a direção. */
function registraCidade_(cidade) {
  var aba = aba_(ABAS.CIDADES);
  if (!aba) return;
  var k = chaveCidade_(cidade);
  if (!k) return;
  var existe = ler_(aba).some(function (r) { return chaveCidade_(r[0]) === k; });
  if (!existe) aba.appendRow([seguro_(cidade), DIRECOES_REGIAO[k] || '', DIRECOES_REGIAO[k] ? 'Preenchido pelo sistema (rascunho: confira)' : '']);
}

function direcoes_() {
  var m = {};
  Object.keys(DIRECOES_REGIAO).forEach(function (k) { m[k] = DIRECOES_REGIAO[k]; });
  var aba = aba_(ABAS.CIDADES);
  if (aba) ler_(aba).forEach(function (r) {
    var d = limpaTexto_(r[1], 60);
    if (r[0] && d) m[chaveCidade_(r[0])] = d;
  });
  return m;
}

/** Junta quem precisa com quem oferece. Devolve { pares, semCarona, ofertas }. */
function sugestoesCarona_(c) {
  var dir = direcoes_();
  var ativos = inscritosDe_(c.id).filter(function (p) { return p.resposta !== 'Não vou' && p.autoriza && p.cidade; });
  ativos.sort(function (a, b) { return a.inscritoEm < b.inscritoEm ? -1 : a.inscritoEm > b.inscritoEm ? 1 : 0; });
  ativos.forEach(function (p) { p.chave = chaveCidade_(p.cidade); p.direcao = dir[p.chave] || ''; });
  var ofertas = ativos.filter(function (p) { return p.carona === 'Ofereço'; });
  ofertas.forEach(function (o) { o.sobra = o.lugares || 1; });
  var pares = [];
  var pedidos = ativos.filter(function (p) { return p.carona === 'Preciso'; });
  // 1ª rodada: mesma cidade para todo mundo; 2ª rodada: mesma direção para quem sobrou.
  var rodada = function (lista, combina, motivo) {
    return lista.filter(function (p) {
      var o = ofertas.filter(function (x) { return x.sobra > 0 && x.celular !== p.celular && combina(p, x); })[0];
      if (!o) return true;
      o.sobra--; pares.push({ precisa: p, leva: o, motivo: motivo(p) });
      return false;
    });
  };
  var sobra = rodada(pedidos, function (p, x) { return x.chave === p.chave; }, function () { return 'mesma cidade'; });
  var semCarona = rodada(sobra, function (p, x) { return p.direcao && x.direcao && x.direcao.toLowerCase() === p.direcao.toLowerCase(); }, function (p) { return 'mesma direção (' + p.direcao + ')'; });
  // Tudo em ordem alfabética (pelo nome), pra achar o irmão rápido.
  var porNome = function (a, b) { return String(a.nome).localeCompare(String(b.nome), 'pt-BR', { sensitivity: 'base' }); };
  pares.sort(function (a, b) { return porNome(a.precisa, b.precisa); });
  semCarona.sort(porNome);
  ofertas.sort(porNome);
  return { pares: pares, semCarona: semCarona, ofertas: ofertas };
}

function zap_(cel) { return cel ? 'https://wa.me/55' + cel : ''; }

function atualizarCaronas() {
  var aba = aba_(ABAS.CARONAS);
  if (!aba) return;
  aba.clear();
  var c = proxima_();
  if (!c) { aba.getRange(1, 1).setValue('Nenhuma cerimônia futura na agenda.'); return; }
  var s = sugestoesCarona_(c);
  var L = [];
  var linha = function (a) { while (a.length < 7) a.push(''); L.push(a); };
  linha(['Caronas · ' + c.titulo + ' · ' + diaTexto_(c.data)]);
  linha(['Atualizado em ' + Utilities.formatDate(agora_(), TZ, 'dd/MM/yyyy HH:mm') + '. Esta aba é reescrita sozinha: anote os combinados em outro lugar.']);
  linha(['']);
  linha(['Sugestões: quem pode levar quem (' + s.pares.length + ')']);
  linha(['Precisa de carona', 'WhatsApp', 'Sai de', 'Pode levar', 'WhatsApp', 'Sai de', 'Por quê']);
  s.pares.forEach(function (x) { linha([seguro_(x.precisa.nome), zap_(x.precisa.celular), seguro_(x.precisa.cidade), seguro_(x.leva.nome), zap_(x.leva.celular), seguro_(x.leva.cidade), x.motivo]); });
  if (!s.pares.length) linha(['Nenhuma sugestão ainda.']);
  linha(['']);
  linha(['Ainda sem carona (' + s.semCarona.length + ')']);
  linha(['Nome', 'WhatsApp', 'Sai de', 'Direção']);
  s.semCarona.forEach(function (p) { linha([seguro_(p.nome), zap_(p.celular), seguro_(p.cidade), p.direcao || 'preencher na aba Cidades']); });
  if (!s.semCarona.length) linha(['Ninguém.']);
  linha(['']);
  linha(['Oferecem carona (' + s.ofertas.length + ')']);
  linha(['Nome', 'WhatsApp', 'Sai de', 'Direção', 'Lugares', 'Lugares que sobram']);
  s.ofertas.forEach(function (o) { linha([seguro_(o.nome), zap_(o.celular), seguro_(o.cidade), o.direcao || 'preencher na aba Cidades', o.lugares, o.sobra]); });
  if (!s.ofertas.length) linha(['Ninguém ofereceu ainda.']);
  linha(['']);
  linha(['Dica: na aba Cidades, escreva a mesma Direção para cidades que ficam no mesmo caminho até o Céu (ex.: "Chapecó" e "Xaxim" = "Lado de Chapecó"). Assim o sistema sugere carona entre elas.']);
  aba.getRange(1, 1, L.length, 7).setValues(L);
}

function textoCaronas_(c) {
  var s = sugestoesCarona_(c);
  var t = 'Caronas para ' + c.titulo + ' (' + diaTexto_(c.data) + ')\n\n';
  t += 'SUGESTÕES (' + s.pares.length + ')\n';
  s.pares.forEach(function (x) {
    t += '- ' + x.precisa.nome + ' (' + x.precisa.cidade + ') precisa de carona. ' + x.leva.nome + ' (' + x.leva.cidade + ') pode levar. Motivo: ' + x.motivo + '.\n' +
      '  ' + x.precisa.nome.split(' ')[0] + ': ' + zap_(x.precisa.celular) + '\n  ' + x.leva.nome.split(' ')[0] + ': ' + zap_(x.leva.celular) + '\n';
  });
  if (!s.pares.length) t += 'Nenhuma ainda.\n';
  t += '\nAINDA SEM CARONA (' + s.semCarona.length + ')\n';
  s.semCarona.forEach(function (p) { t += '- ' + p.nome + ' (' + p.cidade + (p.direcao ? ', ' + p.direcao : '') + '): ' + zap_(p.celular) + '\n'; });
  if (!s.semCarona.length) t += 'Ninguém.\n';
  t += '\nOFERECEM CARONA (' + s.ofertas.length + ')\n';
  s.ofertas.forEach(function (o) { t += '- ' + o.nome + ' (' + o.cidade + '): ' + o.sobra + ' de ' + o.lugares + ' lugar(es) sobrando. ' + zap_(o.celular) + '\n'; });
  if (!s.ofertas.length) t += 'Ninguém.\n';
  t += '\nTodos marcaram na inscrição que o Céu pode passar o WhatsApp para combinar a carona. A aba Caronas da planilha tem o mesmo quadro, atualizado de hora em hora.\n';
  return { texto: t, total: s.pares.length + s.semCarona.length + s.ofertas.length, pares: s.pares.length, sem: s.semCarona.length };
}

/** Segunda-feira, a partir da HORA_AVISO, do dia em que abre a inscrição até a semana do trabalho. Uma vez por segunda. */
function deveEnviarCaronas_(c, agora, hora, hoje) {
  if (Utilities.formatDate(agora, TZ, 'u') !== '1') return false;
  if (hora < Number(config_().HORA_AVISO)) return false;
  if (hoje < c.abre || agora >= c.prazo) return false;
  return PropertiesService.getScriptProperties().getProperty('caronas-' + c.id) !== hoje;
}

function enviarCaronas_(c) {
  var cfg = config_();
  var q = textoCaronas_(c);
  PropertiesService.getScriptProperties().setProperty('caronas-' + c.id, diaIso_(agora_()));
  if (!q.total) return false;
  MailApp.sendEmail({
    to: cfg.EMAILS_CARONA || cfg.EMAILS_EQUIPE,
    subject: 'Céu · caronas · ' + c.titulo + ' · ' + q.pares + ' sugestões, ' + q.sem + ' sem carona',
    body: 'Bom dia!\n\n' + q.texto
  });
  log_('caronas', c.id);
  return true;
}

function enviarCaronasAgora() {
  var c = proxima_();
  if (!c) return 'Sem próxima cerimônia na agenda.';
  atualizarCaronas();
  return enviarCaronas_(c) ? 'Quadro de caronas enviado.' : 'Ninguém pediu ou ofereceu carona ainda.';
}

/* ================================= Painel ================================= */

function atualizarPainel() {
  var c = proxima_();
  var aba = aba_(ABAS.PAINEL);
  aba.clear();
  if (!c) { aba.getRange(1, 1).setValue('Nenhuma cerimônia futura na agenda.'); return; }
  var n = contagem_(c.id);
  var linhas = [
    ['Próxima cerimônia', c.titulo],
    ['Data', diaTexto_(c.data)],
    ['Prazo de confirmação', diaTexto_(c.limite) + ', ' + horaTxt_(config_().PRAZO_HORA)],
    ['', ''],
    ['Inscritos', n.inscritos],
    ['Confirmaram que vêm', n.vou],
    ['Avisaram que não vêm', n.naoVou],
    ['Ainda sem resposta', n.aguardando],
    ['', ''],
    ['1ª vez no Céu (ficha nova)', n.fichaNova],
    ['Nunca consagraram (pulseira)', n.pulseira],
    ['Vão pernoitar', n.pernoite],
    ['Talvez pernoitem', n.talvez],
    ['Menores (termo)', n.termo],
    ['Pedem carona', n.pedemCarona],
    ['Oferecem carona', n.oferecemCarona],
    ['', ''],
    ['Atualizado em', Utilities.formatDate(agora_(), TZ, 'dd/MM/yyyy HH:mm')]
  ];
  aba.getRange(1, 1, linhas.length, 2).setValues(linhas);
}

/* ================================= Backup ================================= */

function fazerBackup() {
  var cfg = config_();
  var ss = planilha_();
  var pastas = DriveApp.getFoldersByName(cfg.PASTA_BACKUP);
  var pasta = pastas.hasNext() ? pastas.next() : DriveApp.createFolder(cfg.PASTA_BACKUP);
  DriveApp.getFileById(ss.getId()).makeCopy(ss.getName() + ' · backup ' + Utilities.formatDate(agora_(), TZ, 'yyyy-MM-dd'), pasta);
  var arquivos = [], it = pasta.getFiles();
  while (it.hasNext()) arquivos.push(it.next());
  arquivos.sort(function (a, b) { return b.getDateCreated() - a.getDateCreated(); });
  arquivos.slice(Number(cfg.BACKUPS_GUARDADOS || 8)).forEach(function (f) { f.setTrashed(true); });
  log_('backup', 'ok');
  return 'Backup feito.';
}

/* ================================ Utilidades =============================== */

function planilha_() {
  var id = PropertiesService.getScriptProperties().getProperty('PLANILHA_ID');
  if (id) return SpreadsheetApp.openById(id);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss) PropertiesService.getScriptProperties().setProperty('PLANILHA_ID', ss.getId());
  return ss;
}

function aba_(nome) { return planilha_().getSheetByName(nome); }

/** Acrescenta no cabeçalho as colunas novas que ainda não existem (planilhas instaladas antes). */
function completaCabecalho_(a, cab) {
  var atual = a.getRange(1, 1, 1, cab.length).getValues()[0];
  for (var i = 0; i < cab.length; i++) if (!atual[i]) a.getRange(1, i + 1).setValue(cab[i]);
}

function criarAba_(ss, nome, cab) {
  var a = ss.getSheetByName(nome) || ss.insertSheet(nome);
  if (a.getLastRow() === 0) {
    a.appendRow(cab);
    a.setFrozenRows(1);
    a.getRange(1, 1, 1, cab.length).setFontWeight('bold');
  }
  return a;
}

/** O Google Planilhas converte textos como "16:00" e "2027-02" em hora/data sozinho. Aqui voltamos ao texto original. */
function ehData_(v) { return Object.prototype.toString.call(v) === '[object Date]'; }

function textoCelula_(v) {
  if (ehData_(v)) {
    return v.getFullYear() < 1950 ? Utilities.formatDate(v, TZ, 'HH:mm') : Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  }
  return String(v == null ? '' : v);
}

/** Id da cerimônia (ex.: 2027-02), mesmo que a planilha tenha virado data. */
function idCelula_(v) {
  if (ehData_(v)) return Utilities.formatDate(v, TZ, 'yyyy-MM');
  return String(v == null ? '' : v).trim();
}

function ler_(aba) {
  var n = aba.getLastRow();
  if (n < 2) return [];
  return aba.getRange(2, 1, n - 1, aba.getLastColumn()).getValues();
}

var _cfg = null;
function config_() {
  if (_cfg) return _cfg;
  var o = {};
  CONFIG_PADRAO.forEach(function (l) { o[l[0]] = l[1]; });
  var aba = aba_(ABAS.CONFIG);
  if (aba) ler_(aba).forEach(function (r) { if (r[0]) o[textoCelula_(r[0])] = textoCelula_(r[1]); });
  _cfg = o;
  return o;
}

function log_(tipo, detalhe) {
  try {
    var aba = aba_(ABAS.LOG);
    if (!aba) return;
    aba.appendRow([Utilities.formatDate(agora_(), TZ, 'yyyy-MM-dd HH:mm:ss'), tipo, seguro_(detalhe)]);
    if (aba.getLastRow() > 2000) aba.deleteRows(2, 500);
  } catch (e) { /* log nunca derruba o sistema */ }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
