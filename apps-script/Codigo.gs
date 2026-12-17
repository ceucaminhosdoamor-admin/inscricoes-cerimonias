/**
 * Céu Caminhos do Amor · Inscrições e confirmações das cerimônias
 * -----------------------------------------------------------------
 * Roda na conta Google do Céu. A planilha é o banco de dados.
 *
 * O que este script faz:
 *  - recebe inscrições e confirmações do site (doPost)
 *  - informa ao site qual é a próxima cerimônia (doGet ?acao=status), sem dados pessoais
 *  - toda hora (rotinaHoraria): atualiza o Painel, manda o aviso da segunda para a equipe,
 *    fecha a lista na quinta às 20h e envia o PDF por e-mail, e faz o backup semanal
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
  INSCRICOES: ['Inscrito em', 'Cerimônia', 'Nome', 'Nascimento', 'Idade', 'Celular', 'Já consagrou', 'Consagrou no Céu', 'Pernoite', 'Resposta', 'Respondido em', 'Atualizado em', 'Carona', 'Cidade de saída', 'Lugares no carro', 'Pode passar o contato'],
  IRMAOS: ['Celular', 'Nome', 'Nascimento', 'Primeira inscrição', 'Última inscrição', 'Nº de inscrições', 'Já consagrou'],
  CONFIG: ['Chave', 'Valor', 'Para que serve'],
  LOG: ['Quando', 'Tipo', 'Detalhe'],
  CIDADES: ['Cidade', 'Direção', 'Observação']
};

var CONFIG_PADRAO = [
  ['EMAILS_EQUIPE', 'ceucaminhosdoamor@gmail.com', 'Quem recebe o aviso da segunda e a lista da quinta. Separe vários e-mails por vírgula.'],
  ['SITE_URL', 'https://ceucaminhosdoamor.netlify.app', 'Endereço do site, usado no texto do aviso.'],
  ['VALOR_CONTRIBUICAO', 'R$ 150,00', 'Valor de troca, como aparece no site. Ex.: R$ 150,00'],
  ['HORA_INICIO', '16:00', 'Horário de início das cerimônias.'],
  ['HORA_PRAZO', '20:00', 'Horário do prazo de confirmação na quinta.'],
  ['HORA_AVISO', '9', 'Hora (0 a 23) em que o aviso da segunda é enviado para a equipe.'],
  ['IDADE_MINIMA', '16', 'Abaixo disso a inscrição é recusada.'],
  ['IDADE_TERMO', '18', 'Abaixo disso a pessoa precisa do termo assinado pelos responsáveis.'],
  ['PASTA_BACKUP', 'Backups Céu Inscrições', 'Pasta do Drive onde ficam as cópias semanais.'],
  ['BACKUPS_GUARDADOS', '8', 'Quantas cópias semanais manter.'],
  ['EMAILS_CARONA', '', 'Quem recebe o quadro de caronas toda segunda. Vazio = os mesmos de EMAILS_EQUIPE.']
];

// Datas de 2027: primeiro sábado de cada mês, fevereiro a dezembro.
var AGENDA_2027 = [
  ['2027-02', '2027-02-06', 'Abertura de Portais', '2027-01-11'],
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

  atualizarPainel();
  return 'Instalado. Agora publique como app da Web (Implantar > Nova implantação).';
}

/* ================================ Web app ================================= */

function doGet(e) {
  var acao = e && e.parameter && e.parameter.acao;
  if (acao === 'status') return json_(status_());
  if (acao === 'painel') return painel_();
  return json_({ ok: true, msg: 'Céu Caminhos do Amor' });
}

function doPost(e) {
  var dados;
  try {
    dados = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, msg: 'Não conseguimos ler o envio. Atualize a página e tente de novo.' });
  }
  try {
    if (dados.acao === 'inscrever') return json_(inscrever_(dados));
    if (dados.acao === 'confirmar') return json_(confirmar_(dados));
    return json_({ ok: false, msg: 'Ação desconhecida.' });
  } catch (err) {
    log_('erro', String(err && err.message || err).slice(0, 300));
    return json_({ ok: false, msg: 'Algo deu errado do nosso lado. Tente de novo em alguns minutos ou fale com o Céu no privado.' });
  }
}

/* ============================ Painel da equipe ============================= */
/*
 * Página privada da equipe: ...exec?acao=painel
 * Só abre para os e-mails de EMAILS_EQUIPE. Na implantação aberta ao público o Google não informa
 * quem está vendo (e-mail vazio), então ali o painel NUNCA abre. Ele só funciona na segunda
 * implantação, "Executar como: usuário que acessa" + "Qualquer pessoa com Conta do Google".
 */

function equipeAutorizada_(email) {
  email = String(email || '').trim().toLowerCase();
  if (!email) return false;
  return String(config_().EMAILS_EQUIPE || '').toLowerCase().split(/[,;\s]+/).indexOf(email) >= 0;
}

function emailAtivo_() {
  try { return Session.getActiveUser().getEmail(); } catch (e) { return ''; }
}

function painel_() {
  var email = emailAtivo_();
  var html;
  if (!equipeAutorizada_(email)) {
    html = paginaPainel_('Painel do Céu', '<p class="aviso">Esta página é só da equipe do Céu. Entre com a conta ceucaminhosdoamor@gmail.com e abra de novo.</p>');
  } else {
    try { html = paginaPainel_('Painel do Céu', corpoPainel_()); }
    catch (err) {
      log_('erro', 'painel: ' + String(err && err.message || err).slice(0, 250));
      html = paginaPainel_('Painel do Céu', '<p class="aviso">Algo deu errado ao montar o painel. Tente de novo em instantes.</p>');
    }
  }
  return HtmlService.createHtmlOutput(html).setTitle('Painel do Céu').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function paginaPainel_(titulo, corpo) {
  return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>' + esc_(titulo) + '</title><style>' +
    'body{margin:0;background:#14100c;color:#f1e6d3;font:16px/1.5 system-ui,sans-serif;padding:16px;max-width:880px;margin:0 auto}' +
    'h1{font-size:22px;margin:8px 0 2px}h2{font-size:17px;margin:26px 0 8px;color:#e8b66a;border-bottom:1px solid #3a2f22;padding-bottom:4px}' +
    '.sub{color:#b8a78c;margin:0 0 14px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px}' +
    '.card{background:#201911;border:1px solid #3a2f22;border-radius:10px;padding:10px}.card b{display:block;font-size:26px;color:#e8b66a}' +
    'table{width:100%;border-collapse:collapse;font-size:15px}td,th{text-align:left;padding:6px 4px;border-bottom:1px solid #2c2318;vertical-align:top}' +
    'a.zap{display:inline-block;background:#1f7a4d;color:#fff;text-decoration:none;border-radius:14px;padding:2px 10px;font-size:13px;margin:1px 2px 1px 0}' +
    '.aviso{background:#201911;border:1px solid #3a2f22;border-radius:10px;padding:14px}.vazio{color:#b8a78c}.nota{color:#b8a78c;font-size:13px;margin-top:24px}' +
    '</style></head><body>' + corpo + '</body></html>';
}

function zapLink_(cel, rotulo) {
  return cel ? '<a class="zap" target="_blank" rel="noopener" href="' + esc_(zap_(cel)) + '">' + esc_(rotulo || 'WhatsApp') + '</a>' : '';
}

function tabela_(cab, linhas, vazio) {
  if (!linhas.length) return '<p class="vazio">' + esc_(vazio) + '</p>';
  return '<table><tr>' + cab.map(function (h) { return '<th>' + esc_(h) + '</th>'; }).join('') + '</tr>' +
    linhas.map(function (l) { return '<tr>' + l.map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
}

function corpoPainel_() {
  var agora = agora_();
  var c = proxima_(agora);
  if (!c) return '<h1>Painel do Céu</h1><p class="aviso">Nenhuma cerimônia futura na agenda.</p>';
  var cfg = config_();
  var n = contagem_(c.id);
  var todos = inscritosDe_(c.id);
  var vem = todos.filter(function (p) { return p.resposta === 'Vou'; });
  var espera = todos.filter(function (p) { return p.resposta === 'Aguardando'; });
  var estado = agora < c.abreEm ? 'inscrições abrem ' + diaTexto_(c.abre)
    : agora >= c.prazo ? 'inscrições e confirmações encerradas'
    : agora >= c.confirmaDesde ? 'inscrições abertas · confirmação aberta até ' + diaTexto_(c.quinta) + ' às ' + cfg.HORA_PRAZO.replace(':00', 'h')
    : 'inscrições abertas · confirmação abre ' + diaTexto_(c.segunda);
  var h = '<h1>' + esc_(c.titulo) + '</h1><p class="sub">' + esc_(diaTexto_(c.data)) + ' · ' + esc_(estado) + '</p>';
  var card = function (v, t) { return '<div class="card"><b>' + v + '</b>' + esc_(t) + '</div>'; };
  h += '<div class="cards">' + card(n.inscritos, 'inscritos') + card(n.vou, 'vão') + card(n.aguardando, 'aguardando') + card(n.naoVou, 'não vão') +
    card(n.pernoite + (n.talvez ? ' (+' + n.talvez + ' talvez)' : ''), 'pernoite') + card(n.fichaNova, 'ficha nova') + card(n.termo, 'menores (termo)') + '</div>';

  var s = sugestoesCarona_(c);
  h += '<h2>Caronas casadas (' + s.pares.length + ')</h2>';
  h += tabela_(['Precisa', 'Leva', 'Por quê'], s.pares.map(function (x) {
    return [esc_(x.precisa.nome) + '<br>' + esc_(x.precisa.cidade) + '<br>' + zapLink_(x.precisa.celular),
            esc_(x.leva.nome) + '<br>' + esc_(x.leva.cidade) + '<br>' + zapLink_(x.leva.celular), esc_(x.motivo)];
  }), 'Nenhuma sugestão ainda.');
  h += '<h2>Ainda sem carona (' + s.semCarona.length + ')</h2>';
  h += tabela_(['Nome', 'Sai de', 'Direção'], s.semCarona.map(function (p) {
    return [esc_(p.nome) + '<br>' + zapLink_(p.celular), esc_(p.cidade), esc_(p.direcao || 'sem direção')];
  }), 'Ninguém.');
  h += '<h2>Oferecem carona (' + s.ofertas.length + ')</h2>';
  h += tabela_(['Nome', 'Sai de', 'Lugares'], s.ofertas.map(function (o) {
    return [esc_(o.nome) + '<br>' + zapLink_(o.celular), esc_(o.cidade), esc_(o.sobra + ' de ' + (o.lugares || 1) + ' livres')];
  }), 'Ninguém ofereceu ainda.');

  h += '<h2>Quem vai (' + vem.length + ')</h2>';
  h += tabela_(['Nome', 'Idade', 'Observações'], vem.map(function (p) {
    var o = [];
    if (p.jaConsagrou === 'Não') o.push('primeira vez (pulseira)');
    else if (p.noCeu === 'Não') o.push('ficha nova');
    if (p.pernoite === 'Sim') o.push('pernoite');
    if (p.pernoite === 'Talvez') o.push('pernoite: talvez');
    if (p.idade < Number(cfg.IDADE_TERMO)) o.push('menor: levar o termo');
    return [esc_(p.nome) + '<br>' + zapLink_(p.celular), esc_(p.idade), esc_(o.join(' · '))];
  }), 'Ninguém confirmou ainda.');

  h += '<h2>Pendências</h2>';
  var semDir = {};
  s.semCarona.concat(s.ofertas).forEach(function (p) { if (!p.direcao) semDir[p.cidade] = true; });
  var pend = [];
  if (espera.length) pend.push(['Aguardando confirmar (' + espera.length + ')', espera.map(function (p) { return esc_(p.nome) + ' ' + zapLink_(p.celular); }).join('<br>')]);
  var menores = vem.filter(function (p) { return p.idade < Number(cfg.IDADE_TERMO); });
  if (menores.length) pend.push(['Menores que vão: conferir o termo', menores.map(function (p) { return esc_(p.nome) + ' (' + esc_(p.idade) + ')'; }).join('<br>')]);
  var cidades = Object.keys(semDir);
  if (cidades.length) pend.push(['Cidades sem direção (preencher na aba Cidades)', cidades.map(esc_).join('<br>')]);
  h += tabela_(['O quê', 'Quem'], pend, 'Tudo em dia. Nada pendente.');
  h += '<p class="nota">Atualizado em ' + esc_(Utilities.formatDate(agora, TZ, 'dd/MM/yyyy HH:mm')) + '. Recarregue a página para ver os dados novos. Só a equipe vê esta página.</p>';
  return h;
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
    c.quinta = somaDias_(c.data, -2);
    c.prazo = instante_(c.quinta, cfg.HORA_PRAZO);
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
      prazoTexto: diaTexto_(c.quinta) + ', às ' + cfg.HORA_PRAZO.replace(':00', 'h')
    };
  }
  cache.put('status', JSON.stringify(r), 300);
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
  if (erros.length) return { ok: false, msg: erros[0], erros: erros };

  var barreira = barreiras_(dados, celular);
  if (barreira) return { ok: false, msg: barreira };

  var c = proxima_(agora);
  if (!c) return { ok: false, msg: 'Ainda não há cerimônia com inscrição aberta. Acompanhe os avisos na Comunidade.' };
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
      if (antiga[9] && antiga[9] !== 'Aguardando') { resposta = antiga[9]; respondido = antiga[10]; }
      aba.getRange(existente + 2, 3, 1, 14).setValues([[seguro_(nome), nasc, idade, celular, jaConsagrou, noCeu, pernoite, resposta, respondido, carimbo, carona, seguro_(cidade), lugares, autoriza]]);
    } else {
      aba.appendRow([carimbo, c.id, seguro_(nome), nasc, idade, celular, jaConsagrou, noCeu, pernoite, resposta, respondido, carimbo, carona, seguro_(cidade), lugares, autoriza]);
    }
    registraIrmao_(celular, nome, nasc, jaConsagrou, carimbo);
    if (cidade) registraCidade_(cidade);
  } finally {
    lock.releaseLock();
  }

  var msg = 'Sua inscrição para ' + c.titulo + ' (' + diaTexto_(c.data) + ', às ' + cfg.HORA_INICIO.replace(':00', 'h') + ') está registrada.';
  var proximo = naSemana
    ? 'Como já estamos na semana do trabalho, sua presença ficou confirmada.'
    : 'Na ' + diaTexto_(c.segunda) + ', o Céu posta na Comunidade o link para confirmar. Confirme até ' + diaTexto_(c.quinta) + ', às ' + cfg.HORA_PRAZO.replace(':00', 'h') + '.';
  var extra = [];
  if (jaConsagrou === 'Não' || noCeu === 'Não') extra.push('Como é sua primeira vez no Céu, chegue 1 hora antes para preencher a ficha de anamnese e para a harmonização.');
  if (carona === 'Preciso') extra.push('Anotamos que você precisa de carona saindo de ' + cidade + '. Se acharmos alguém da sua região, o Céu chama você no WhatsApp.');
  if (carona === 'Ofereço') extra.push('Obrigado por oferecer carona saindo de ' + cidade + '. Se alguém da sua região precisar, o Céu chama você no WhatsApp.');
  if (precisaTermo) extra.push('Para menores de 18 anos, fale com o Céu para receber o termo de autorização. Ele precisa ser assinado e reconhecido em cartório pelos responsáveis, e um deles acompanha você na cerimônia.');
  return { ok: true, msg: msg, proximo: proximo, extra: extra, titulo: c.titulo, data: c.data, confirmada: naSemana };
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
  return { ok: false, msg: 'Não encontramos inscrição para ' + c.titulo + ' com esse celular e essa data de nascimento. Confira os dados ou faça a inscrição.' };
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

function marcaAgenda_(c, coluna, valor) { aba_(ABAS.AGENDA).getRange(c.linha, coluna).setValue(valor); }

/* ========================== Aviso da segunda-feira ========================= */

function textoAviso_(c) {
  var cfg = config_();
  return 'Irmãos, a ' + c.titulo + ' é neste sábado, ' + diaCurto_(c.data) + ', às ' + cfg.HORA_INICIO.replace(':00', 'h') + '.\n\n' +
    'Quem se inscreveu, confirme até ' + diaTexto_(c.quinta) + ', às ' + cfg.HORA_PRAZO.replace(':00', 'h') + ', pelo link:\n' +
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
    return { nome: String(l[2]).replace(/^'/, ''), idade: Number(l[4]), celular: soDigitos_(l[5]), jaConsagrou: l[6], noCeu: l[7], pernoite: l[8], resposta: l[9] || 'Aguardando', inscritoEm: String(l[0]), carona: String(l[12] || ''), cidade: String(l[13] || '').replace(/^'/, ''), lugares: Number(l[14] || 0), autoriza: l[15] === 'Sim' };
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
  pares.sort(function (a, b) { return a.precisa.inscritoEm < b.precisa.inscritoEm ? -1 : a.precisa.inscritoEm > b.precisa.inscritoEm ? 1 : 0; });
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
    ['Prazo de confirmação', diaTexto_(c.quinta) + ', ' + config_().HORA_PRAZO],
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
