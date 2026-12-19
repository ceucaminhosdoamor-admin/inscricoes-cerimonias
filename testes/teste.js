// Rodar: node testes/teste.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, 'mock-google.js'), 'utf8') + '\nthis.MOCK=MOCK;this.ss=ss;', ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Codigo.gs'), 'utf8'), ctx);
const M = ctx.MOCK;
let ok = 0, falhas = 0;
function t(nome, cond, extra) { if (cond) ok++; else { falhas++; console.log('FALHOU:', nome, extra !== undefined ? JSON.stringify(extra) : ''); } }
function quando(iso) { M.now = new Date(iso); ctx.agora_ = () => new Date(M.now); M.cache = {}; }
function post(o) { return JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(o) } }).s); }
const aba = n => ctx.ss.getSheetByName(n);
const base = { acao: 'inscrever', nome: 'Mariana Alves Ribeiro', nascimento: '14/03/1994', celular: '(49) 9 9812-4470', jaConsagrou: 'sim', consagrouNoCeu: 'nao', pernoite: 'talvez', tempo: 8000, empresa: '' };

// ---------- instalação ----------
quando('2027-01-05T10:00:00-03:00');
ctx.instalar(); ctx.instalar();
t('instalação nova já deixa a Abertura de Portais aberta (abre em 16/12/2026)', ctx.agenda_()[0].abre === '2026-12-16', ctx.agenda_()[0].abre);
aba('Agenda').rows[1][3] = '2027-01-11'; // os testes abaixo simulam a abertura em janeiro
ctx.MOCK.cache = {};
t('abas criadas', ['Agenda','Inscrições','Irmãos','Painel','Config','Log'].every(n => aba(n)));
t('página vazia removida', !aba('Página1'));
t('agenda sem duplicar', aba('Agenda').getLastRow() === 12, aba('Agenda').getLastRow());
t('config sem duplicar', aba('Config').getLastRow() === 13, aba('Config').getLastRow());
t('abas de carona criadas', aba('Caronas') && aba('Cidades') && aba('Cidades').getLastRow() === 1);
t('um gatilho só', M.triggers.length === 1);

// ---------- status antes de abrir ----------
let st = JSON.parse(ctx.doGet({ parameter: { acao: 'status' } }).s);
t('status próxima', st.proxima && st.proxima.id === '2027-02', st.proxima);
t('inscrição ainda fechada', st.proxima.inscricoesAbertas === false);
t('status sem dados pessoais', !JSON.stringify(st).includes('Mariana'));
let r = post(base);
t('recusa antes de abrir', !r.ok && /abrem/.test(r.msg), r);

// ---------- inscrição ----------
quando('2027-01-15T10:00:00-03:00');
r = post(base);
t('inscrição ok', r.ok, r);
t('mensagem cita segunda e prazo', /segunda, 1 de fevereiro/.test(r.proximo) && /sábado, 6 de fevereiro, às 9h/.test(r.proximo), r.proximo);
t('primeira vez no Céu avisa da ficha', r.extra.some(x => /ficha de anamnese/.test(x)));
let ins = aba('Inscrições').rows;
t('uma linha', ins.length === 2);
t('celular só dígitos', ins[1][5] === '49998124470', ins[1][5]);
t('nascimento iso', ins[1][3] === '1994-03-14');
t('aguardando', ins[1][9] === 'Aguardando');
t('irmão registrado', aba('Irmãos').getLastRow() === 2);

// repetida do mesmo celular atualiza
M.cache = {};
r = post({ ...base, pernoite: 'sim' });
t('repetida ok', r.ok);
t('repetida não duplica', aba('Inscrições').getLastRow() === 2);
t('repetida atualiza', aba('Inscrições').rows[1][8] === 'Sim');
t('irmão conta 2', aba('Irmãos').rows[1][5] === 2);

// limite por celular
r = post({ ...base });
t('limite por celular', !r.ok && /há pouco/.test(r.msg), r);

// validações
const recusa = (o, re, nome) => { M.cache = {}; const x = post({ ...base, ...o }); t(nome, !x.ok && (!re || re.test(x.msg)), x); };
recusa({ celular: '49 9812-447' }, /celular/, 'celular curto');
recusa({ celular: '(49) 3322-4470' }, /celular/, 'fixo recusado');
recusa({ nascimento: '31/02/1990' }, /nascimento/, 'data impossível');
recusa({ nome: 'Mariana' }, /nome completo/, 'nome sem sobrenome');
recusa({ nome: '=HYPERLINK("x") Silva' }, /nome completo/, 'nome com fórmula');
recusa({ pernoite: '' }, /pernoitar/, 'pernoite vazio');
recusa({ jaConsagrou: '' }, /consagrou/, 'consagrou vazio');
recusa({ empresa: 'spam' }, null, 'honeypot');
recusa({ tempo: 500 }, null, 'rápido demais');
recusa({ nascimento: '01/01/2012', celular: '49999990001' }, /16 anos/, 'menor de 16');

M.cache = {};
r = post({ ...base, nome: 'Pedro Henrique Costa', nascimento: '10/05/2010', celular: '49 99999-0002', jaConsagrou: 'nao', consagrouNoCeu: 'sim' });
t('16 anos aceita com termo', r.ok && r.extra.some(x => /termo/.test(x)), r);
let pedro = aba('Inscrições').rows.find(l => l[2] === 'Pedro Henrique Costa');
t('nunca consagrou força "no Céu: Não"', pedro && pedro[7] === 'Não', pedro);
t('idade gravada', pedro[4] === 16, pedro[4]);

M.cache = {};
r = post({ ...base, nome: '-Ana Souza', celular: '49999990003' });
t('texto com traço vira texto seguro', r.ok && aba('Inscrições').rows.some(l => l[2] === "'-Ana Souza"));

// ---------- confirmação ----------
quando('2027-01-25T10:00:00-03:00');
r = post({ acao: 'confirmar', celular: '49998124470', nascimento: '14/03/1994', resposta: 'vou', tempo: 5000 });
t('confirmação ainda fechada', !r.ok && /abre na segunda/.test(r.msg), r);

// aviso da segunda
quando('2027-02-01T08:00:00-03:00'); ctx.rotinaHoraria();
t('sem aviso antes das 9h', M.mails.length === 0);
quando('2027-02-01T09:10:00-03:00'); ctx.rotinaHoraria();
t('aviso enviado', M.mails.length === 1 && /Comunidade/.test(M.mails[0].body), M.mails.length);
t('aviso tem link de confirmar', /netlify\.app\/confirmar/.test(M.mails[0].body));
quando('2027-02-01T10:10:00-03:00'); ctx.rotinaHoraria();
t('aviso só uma vez', M.mails.length === 1);

// passo 1 da confirmação: mostra o nome só com celular e nascimento certos
r = post({ acao: 'buscar', celular: '49998124470', nascimento: '14/03/1994', tempo: 5000 });
t('buscar: acha a inscrição e devolve o nome', r.ok && /Mariana Alves/.test(r.nome) && /Abertura de Portais/.test(r.titulo) && r.artigo === 'a', r);
r = post({ acao: 'buscar', celular: '49998124470', nascimento: '15/03/1994', tempo: 5000 });
t('buscar: nascimento errado não revela nome', !r.ok && !r.nome && /Não encontramos/.test(r.msg), r);
r = post({ acao: 'buscar', celular: '49900000000', nascimento: '14/03/1994', tempo: 5000 });
t('buscar: celular desconhecido não revela nome', !r.ok && !r.nome, r);
let bloq; for (let i = 0; i < 9; i++) bloq = post({ acao: 'buscar', celular: '49977770000', nascimento: '01/01/1990', tempo: 5000 });
t('buscar: limite de tentativas por celular', !bloq.ok && /Muitas tentativas/.test(bloq.msg), bloq);
r = post({ acao: 'buscar', celular: '49998124470', nascimento: '14/03/1994', tempo: 5000 });
let r2 = post({ acao: 'buscar', celular: '49998124470', nascimento: '14/03/1994', tempo: 5000 });
t('buscar não trava a confirmação seguinte', r.ok && r2.ok);
r = post({ acao: 'confirmar', celular: '49998124470', nascimento: '15/03/1994', resposta: 'vou', tempo: 5000 });
t('nascimento errado não confirma', !r.ok && /Não encontramos/.test(r.msg), r);
M.cache = {};
r = post({ acao: 'confirmar', celular: '(49) 9 9812-4470', nascimento: '14/03/1994', resposta: 'vou', tempo: 5000 });
t('confirma vou', r.ok && r.resposta === 'Vou', r);
M.cache = {};
r = post({ acao: 'confirmar', celular: '49998124470', nascimento: '1994-03-14', resposta: 'nao', tempo: 5000 });
t('muda para não vou', r.ok && aba('Inscrições').rows[1][9] === 'Não vou', r);
M.cache = {};
r = post({ acao: 'confirmar', celular: '49998124470', nascimento: '14/03/1994', resposta: 'vou', tempo: 5000 });
M.cache = {};
r = post({ acao: 'confirmar', celular: '49999990002', nascimento: '10/05/2010', resposta: 'vou', tempo: 5000 });
t('pedro confirma', r.ok);

// inscrição na semana já conta como confirmada
quando('2027-02-02T15:00:00-03:00');
r = post({ ...base, nome: 'João Batista Lima', celular: '49999990004', jaConsagrou: 'nao' });
t('inscrição na semana confirmada', r.ok && r.confirmada, r);
t('linha com Vou', aba('Inscrições').rows.find(l => l[2] === 'João Batista Lima')[9] === 'Vou');

// ---------- prazo e lista ----------
quando('2027-02-06T08:59:00-03:00'); ctx.rotinaHoraria();
t('lista não sai antes das 9h do sábado', M.mails.length === 1);
quando('2027-02-06T09:05:00-03:00');
r = post({ ...base, celular: '49999990005', nome: 'Carla Dias Souza' });
t('inscrição fecha no prazo', !r.ok && /fecharam/.test(r.msg), r);
r = post({ acao: 'confirmar', celular: '49998124470', nascimento: '14/03/1994', resposta: 'nao', tempo: 5000 });
t('confirmação fecha no prazo', !r.ok && /prazo/.test(r.msg), r);
ctx.rotinaHoraria();
t('lista enviada', M.mails.length === 2 && M.mails[1].attachments && M.mails[1].attachments.length === 1);
t('assunto com total', /3 confirmados/.test(M.mails[1].subject), M.mails[1].subject);
const html = M.mails[1].attachments[0].from;
t('lista tem confirmados', /Mariana Alves Ribeiro/.test(html) && /João Batista Lima/.test(html));
t('pulseira marcada', /Não · pulseira/.test(html));
t('termo marcado', /16 anos · termo/.test(html));
t('sem resposta listados', /Inscritos sem resposta \(1\)/.test(html), html.match(/sem resposta \(\d+\)/));
t('lista sem celulares', !/4999/.test(html));
quando('2027-02-06T10:05:00-03:00'); ctx.rotinaHoraria();
t('lista só uma vez', M.mails.length === 2);
t('painel atualizado', aba('Painel').rows.some(l => l[0] === 'Confirmaram que vêm' && l[1] === 3), aba('Painel').rows);

// ---------- virada para março e backup ----------
quando('2027-02-07T03:00:00-03:00'); ctx.rotinaHoraria();
t('backup no domingo', M.files.length === 1);
quando('2027-02-07T04:00:00-03:00'); ctx.rotinaHoraria();
t('backup só uma vez na semana', M.files.length === 1);
st = JSON.parse(ctx.doGet({ parameter: { acao: 'status' } }).s);
t('próxima vira março', st.proxima.id === '2027-03' && st.proxima.inscricoesAbertas, st.proxima);



// ---------- Google Planilhas converte "16:00" e "2027-02" em hora/data (visto na planilha real) ----------
quando('2027-01-15T10:00:00-03:00');
{
  const cfg = aba('Config'), ag = aba('Agenda'), insc = aba('Inscrições');
  const linhaCfg = k => cfg.rows.find(l => l[0] === k);
  const salvos = { HORA_INICIO: linhaCfg('HORA_INICIO')[1], PRAZO_HORA: linhaCfg('PRAZO_HORA')[1], id: ag.rows[1][0], insc: insc.rows.map(l => l.slice()) };
  linhaCfg('HORA_INICIO')[1] = new Date('1899-12-30T19:00:00Z'); // 16:00 no fuso do script
  linhaCfg('PRAZO_HORA')[1] = new Date('1899-12-30T12:00:00Z'); // 09:00
  ag.rows[1][0] = new Date('2027-02-01T03:00:00Z');             // "2027-02" virou data
  insc.rows.forEach((l, i) => { if (i > 0 && l[1] === '2027-02') l[1] = new Date('2027-02-01T03:00:00Z'); });
  ctx._cfg = null;
  const s2 = JSON.parse(ctx.doGet({ parameter: { acao: 'status' } }).s);
  t('planilha real: início continua 16:00', s2.inicio === '16:00', s2.inicio);
  t('planilha real: prazo diz 9h', /às 9h$/.test(s2.proxima.prazoTexto), s2.proxima.prazoTexto);
  t('planilha real: id volta a 2027-02', s2.proxima.id === '2027-02', s2.proxima.id);
  t('planilha real: inscrições da cerimônia ainda são achadas', ctx.contagem_('2027-02').inscritos >= 3, ctx.contagem_('2027-02'));
  M.cache = {};
  const rr = post({ ...base, nome: 'Teresa Cristina Alves', celular: '49991130001', pernoite: 'sim' });
  t('planilha real: inscrição funciona', rr.ok && /às 16h/.test(rr.msg), rr);
  // volta ao normal para não afetar os testes seguintes
  linhaCfg('HORA_INICIO')[1] = salvos.HORA_INICIO; linhaCfg('PRAZO_HORA')[1] = salvos.PRAZO_HORA; ag.rows[1][0] = salvos.id; ctx._cfg = null;
  insc.rows.forEach(l => { if (Object.prototype.toString.call(l[1]) === '[object Date]') l[1] = '2027-02'; });
}

// ---------- caronas (abril: Força da Águia, 03/04/2027) ----------
quando('2027-03-10T10:00:00-03:00');
const cb = { ...base, jaConsagrou: 'sim', consagrouNoCeu: 'sim', pernoite: 'nao' };
const insc = (o) => { M.cache = {}; return post({ ...cb, ...o }); };
r = insc({ nome: 'Ana Precisa Silva', celular: '49991110001', carona: 'preciso', cidade: 'Chapecó - SC', autorizaContato: 'sim' });
t('carona: pedido aceito', r.ok && r.extra.some(x => /precisa de carona saindo de Chapecó/.test(x)), r);
r = insc({ nome: 'Bruno Leva Souza', celular: '49991110002', carona: 'ofereco', cidade: 'chapeco', lugares: '1', autorizaContato: 'sim' });
t('carona: oferta aceita', r.ok && r.extra.some(x => /oferecer carona/.test(x)), r);
r = insc({ nome: 'Carla Tambem Precisa', celular: '49991110003', carona: 'preciso', cidade: 'CHAPECÓ', autorizaContato: 'sim' });
r = insc({ nome: 'Diego Xaxim Lima', celular: '49991110004', carona: 'ofereco', cidade: 'Xaxim', lugares: '3', autorizaContato: 'sim' });
r = insc({ nome: 'Eva Floripa Rosa', celular: '48991110005', carona: 'preciso', cidade: 'Florianópolis', autorizaContato: 'sim' });
r = insc({ nome: 'Fábio Vai Sozinho', celular: '49991110006', carona: 'tenho', cidade: 'Quilombo' });
t('carona: "já tenho" não guarda cidade', r.ok && aba('Inscrições').rows.find(l => l[2] === 'Fábio Vai Sozinho')[13] === '');
r = insc({ nome: 'Gil Sem Carona Info', celular: '49991110007' });
t('carona: em branco continua valendo', r.ok, r);
const recusaC = (o, re, nome) => { M.cache = {}; const x = post({ ...cb, nome: 'Teste Carona Recusa', celular: '49991119999', ...o }); t(nome, !x.ok && re.test(x.msg), x); };
recusaC({ carona: 'preciso', autorizaContato: 'sim' }, /cidade/, 'carona: pedir sem cidade recusa');
recusaC({ carona: 'ofereco', cidade: 'Chapecó', autorizaContato: 'sim' }, /lugares/, 'carona: oferecer sem lugares recusa');
recusaC({ carona: 'preciso', cidade: 'Chapecó' }, /WhatsApp/, 'carona: sem autorização recusa');
recusaC({ carona: 'preciso', cidade: '=HYPERLINK(1)', autorizaContato: 'sim' }, /cidade/, 'carona: cidade com fórmula recusa');
t('carona: colunas gravadas', (() => { const l = aba('Inscrições').rows.find(x => x[2] === 'Bruno Leva Souza'); return l[12] === 'Ofereço' && l[13] === 'chapeco' && l[14] === 1 && l[15] === 'Sim'; })());
t('carona: cidades sem repetir (Chapecó/chapeco/CHAPECÓ = 1)', aba('Cidades').rows.length === 4, aba('Cidades').rows.map(x => x[0]));
t('carona: status do site sem carona', !/Chapec|carona/i.test(ctx.doGet({ parameter: { acao: 'status' } }).s));

ctx.atualizarCaronas();
let cr = aba('Caronas').rows.map(l => l.join(' | ')).join('\n');
t('carona: Ana com Bruno (mesma cidade)', /Ana Precisa Silva \| https:\/\/wa\.me\/5549991110001 \| Chapecó - SC \| Bruno Leva Souza .*mesma cidade/.test(cr), cr);
t('carona: Carla sem carona (Bruno lotou)', /Ainda sem carona \(2\)/.test(cr) && /Carla Tambem Precisa/.test(cr), cr);
// equipe diz que Chapecó e Xaxim ficam na mesma direção
aba('Cidades').rows.forEach(l => { if (/chapec|xaxim/i.test(l[0])) l[1] = 'Sul'; });
ctx.atualizarCaronas();
cr = aba('Caronas').rows.map(l => l.join(' | ')).join('\n');
t('carona: Carla com Diego (mesma direção)', /Carla Tambem Precisa .*Diego Xaxim Lima .*mesma direção \(Sul\)/.test(cr), cr);
t('carona: Eva segue sem carona', /Ainda sem carona \(1\)/.test(cr) && /Eva Floripa Rosa .*preencher na aba Cidades/.test(cr), cr);
t('carona: lugares que sobram', /Diego Xaxim Lima \| https:\/\/wa\.me\/5549991110004 \| Xaxim \| Sul \| 3 \| 2/.test(cr), cr);
ctx.atualizarPainel();
t('carona: painel conta', aba('Painel').rows.some(l => l[0] === 'Pedem carona' && l[1] === 3) && aba('Painel').rows.some(l => l[0] === 'Oferecem carona' && l[1] === 2), aba('Painel').rows);

// quem diz "não vou" sai do quadro
quando('2027-03-29T10:00:00-03:00');
M.cache = {};
post({ acao: 'confirmar', celular: '49991110004', nascimento: cb.nascimento, resposta: 'nao', tempo: 5000 });
ctx.atualizarCaronas();
cr = aba('Caronas').rows.map(l => l.join(' | ')).join('\n');
t('carona: "não vou" sai das sugestões', !/Diego Xaxim Lima/.test(cr) && /Ainda sem carona \(2\)/.test(cr), cr);

// e-mail de caronas: segunda 9h, uma vez, separado do aviso
const antes = M.mails.length;
quando('2027-03-29T08:30:00-03:00'); ctx.rotinaHoraria();
t('carona: sem e-mail antes das 9h', !M.mails.slice(antes).some(m => /caronas/.test(m.subject)));
quando('2027-03-29T09:05:00-03:00'); ctx.rotinaHoraria();
let mc = M.mails.slice(antes).filter(m => /caronas/.test(m.subject));
t('carona: e-mail separado na segunda', mc.length === 1 && /Ana Precisa Silva/.test(mc[0].body) && /wa\.me\/5549991110001/.test(mc[0].body), mc.map(m => m.subject));
t('carona: assunto com números', mc[0] && /1 sugestões, 2 sem carona/.test(mc[0].subject), mc[0] && mc[0].subject);
quando('2027-03-29T10:05:00-03:00'); ctx.rotinaHoraria();
t('carona: e-mail só uma vez na segunda', M.mails.slice(antes).filter(m => /caronas/.test(m.subject)).length === 1);
quando('2027-03-30T09:05:00-03:00'); ctx.rotinaHoraria();
t('carona: terça não manda', M.mails.slice(antes).filter(m => /caronas/.test(m.subject)).length === 1);
quando('2027-03-22T09:05:00-03:00'); ctx.rotinaHoraria();
t('carona: segunda anterior também manda (inscrição aberta)', M.mails.slice(antes).filter(m => /caronas/.test(m.subject)).length === 2);
t('carona: lista do dia continua sem celulares', !/4999111/.test(ctx.htmlLista_(ctx.proxima_())));
// mesma cidade tem prioridade sobre mesma direção, mesmo para quem se inscreveu depois
quando('2027-04-10T10:00:00-03:00');
r = insc({ nome: 'Pedro Direcao Primeiro', celular: '49991120001', carona: 'preciso', cidade: 'Xaxim', autorizaContato: 'sim' });
r = insc({ nome: 'Rita Leva Chapeco', celular: '49991120002', carona: 'ofereco', cidade: 'Chapecó', lugares: '1', autorizaContato: 'sim' });
r = insc({ nome: 'Saulo Mesma Cidade', celular: '49991120003', carona: 'preciso', cidade: 'Chapecó', autorizaContato: 'sim' });
ctx.atualizarCaronas();
cr = aba('Caronas').rows.map(l => l.join(' | ')).join('\n');
t('carona: mesma cidade vem antes da direção', /Saulo Mesma Cidade .*Rita Leva Chapeco .*mesma cidade/.test(cr) && /Ainda sem carona \(1\)/.test(cr) && /Pedro Direcao Primeiro/.test(cr), cr);
t('carona: chave da cidade', ctx.chaveCidade_("São Miguel d'Oeste/SC") === 'sao miguel d oeste' && ctx.chaveCidade_('Chapecó (SC)') === 'chapeco', ctx.chaveCidade_('Chapecó (SC)'));

// padrão: inscrição abre sempre no domingo (dia seguinte à cerimônia de sábado), da 2ª cerimônia em diante
const dom = ctx.agenda_().slice(1).map(c => new Date(c.abre + 'T12:00:00Z').getUTCDay());
t('agenda: da 2ª em diante a inscrição abre sempre no domingo', dom.length === 10 && dom.every(d => d === 0), dom);
ctx.instalar();
const dcol = aba('Agenda').rows.slice(1).map(r => String(r[3]));
t('agenda: coluna D preenchida à vista, domingos da 2ª em diante', dcol.every(v => /^\d{4}-\d{2}-\d{2}$/.test(v)) && dcol.slice(1).every(v => new Date(v + 'T12:00:00Z').getUTCDay() === 0), dcol);
t('agenda: 2ª cerimônia abre domingo 07/02/2027', dcol[1] === '2027-02-07', dcol[1]);
t('agenda: instalar não sobrescreve data já escrita', dcol[0] === '2027-01-11', dcol[0]);
t('agenda: todas as cerimônias são aos sábados', ctx.agenda_().every(c => new Date(c.data + 'T12:00:00Z').getUTCDay() === 6));

// ---------- painel da equipe ----------
const chave = ctx.chavePainel_();
t('painel: chave longa e criada uma vez', chave.length >= 60 && ctx.chavePainel_() === chave, chave.length);
let ph = ctx.painel_('').html;
t('painel: sem chave não vê nada', /só da equipe/.test(ph) && !/Rita Leva/.test(ph), ph.slice(0, 80));
ph = ctx.painel_('chave-errada').html;
t('painel: chave errada não vê nada', /só da equipe/.test(ph) && !/Rita Leva/.test(ph));
ph = ctx.painel_(chave.slice(0, -1) + 'x').html;
t('painel: chave quase certa não vê nada', /só da equipe/.test(ph));
ph = ctx.painel_(chave).html;
t('painel: chave certa vê a cerimônia e as caronas', /Rita Leva Chapeco/.test(ph) && /Cada cartão é um carro/.test(ph) && /wa\.me\/5549991120002/.test(ph), ph.slice(0, 200));
t('painel: links externos sem referrer', /rel="noopener noreferrer"/.test(ph) && /no-referrer/.test(ph) && /noindex/.test(ph));
t('painel: link completo tem a chave e a URL do site', ctx.linkPainel_().indexOf('acao=painel&k=' + chave) > 0 && ctx.linkPainel_().indexOf('AKfycbzvdCoq') > 0);
ctx.trocarChavePainel = ctx.trocarChavePainel;
const nova = ctx.chavePainel_(true);
t('painel: trocar chave invalida a antiga', nova !== chave && /só da equipe/.test(ctx.painel_(chave).html) && /Cada cartão é um carro/.test(ctx.painel_(nova).html));
t('painel: nome com html é escapado', !/<script/.test(ctx.corpoPainel_().corpo));
t('painel: doGet com chave entrega o painel', /Cada cartão é um carro/.test(ctx.doGet({ parameter: { acao: 'painel', k: nova } }).html));
t('painel: doGet sem chave nega', /só da equipe/.test(ctx.doGet({ parameter: { acao: 'painel' } }).html));
t('painel: doGet sem ação continua simples', JSON.parse(ctx.doGet({ parameter: {} }).s).ok === true);
// painel: só confirmados, planilha com celular
const cp = ctx.corpoPainel_();
t('painel: sem "não vão"', !/não vão/i.test(cp.corpo) && /Inscritos/.test(cp.corpo) && /Confirmados/.test(cp.corpo));
t('painel: botões de PDF e planilha', /id="b-pdf"/.test(cp.corpo) && /id="b-csv"/.test(cp.corpo) && /window\.print/.test(cp.script));
t('painel: três abas', /data-a="lista"/.test(cp.corpo) && /data-a="caronas"/.test(cp.corpo) && /data-a="pend"/.test(cp.corpo));
t('painel: carona por carro (motorista + passageiro)', /Rita Leva Chapeco/.test(cp.corpo) && /Saulo Mesma Cidade/.test(cp.corpo) && /Chamar o motorista/.test(cp.corpo));
t('caronas: botões com mensagem pronta pros dois lados', /Mensagem pro motorista/.test(cp.corpo) && /Mensagem pra Saulo/.test(cp.corpo) && /\?text=Ol%C3%A1%2C%20Rita/.test(cp.corpo));
const cx0 = ctx.proxima_();
const mm = ctx.msgsCarona_(cx0, { nome: 'Rita Leva', cidade: 'Chapecó', celular: '49991120002' }, { nome: 'Saulo Lima', cidade: 'Xaxim', celular: '49991120003' }, 'mesma direção');
t('caronas: msg do motorista leva o contato de quem precisa', /^Olá, Rita!/.test(mm.motorista) && /Saulo Lima precisa de carona, saindo de Xaxim, que fica no mesmo caminho/.test(mm.motorista) && /\(49\) 9 9112-0003/.test(mm.motorista) && /foi o Céu que passou o contato/.test(mm.motorista), mm.motorista);
t('caronas: msg de quem precisa leva o contato do motorista', /^Olá, Saulo!/.test(mm.passageiro) && /Rita Leva ofereceu carona saindo de Chapecó/.test(mm.passageiro) && /\(49\) 9 9112-0002/.test(mm.passageiro) && !/equipe/i.test(mm.motorista + mm.passageiro), mm.passageiro);
const mm2 = ctx.msgsCarona_(cx0, { nome: 'Rita', cidade: 'Chapecó', celular: '49991120002' }, { nome: 'Saulo', cidade: 'chapeco', celular: '49991120003' }, 'mesma cidade');
t('caronas: mesma cidade diz "também saindo de"', /também saindo de chapeco/.test(mm2.motorista) && /também saindo de Chapecó/.test(mm2.passageiro), mm2.motorista);
const sc = ctx.sugestoesCarona_(ctx.proxima_());
const ord = a => a.every((x, i) => i === 0 || a[i - 1].localeCompare(x, 'pt-BR', { sensitivity: 'base' }) <= 0);
t('caronas: tudo em ordem alfabética', ord(sc.ofertas.map(x => x.nome)) && ord(sc.semCarona.map(x => x.nome)) && ord(sc.pares.map(x => x.precisa.nome)), JSON.stringify([sc.ofertas.map(x => x.nome), sc.semCarona.map(x => x.nome), sc.pares.map(x => x.precisa.nome)]));
const pp = ctx.corpoPainel_().corpo;
t('pendências: botão de lembrete por pessoa com mensagem pronta', /Lembrar de confirmar/.test(pp) && /%2Fconfirmar/.test(pp), pp.slice(pp.indexOf('id="pend"'), pp.indexOf('id="pend"') + 300));
const ml = ctx.msgLembrete_(ctx.proxima_(), { nome: 'Maria Souza', celular: '49991112222' });
t('lembrete: texto com prazo de sábado às 9h e link', /^Olá, Maria!/.test(ml) && /, às 9h\./.test(ml) && /para as Flores de Pachamama/.test(ml) && /\/confirmar/.test(ml) && !/equipe/i.test(ml), ml);
const pg = ctx.corpoPainel_().corpo;
t('painel: lista "Ainda não entrou no grupo" com botão e aviso', /Ainda não entrou no grupo/.test(pg) && /Pedir pra entrar/.test(pg) && /poucas mensagens por dia/.test(pg) && /chat\.whatsapp\.com/.test(decodeURIComponent(pg)));
const cg = ctx.proxima_(); const alvo = ctx.inscritosDe_(cg.id).find(p => p.resposta !== 'Não vou');
const nasAlvo = aba('Inscrições').rows.find(l => l[2] === alvo.nome)[3];
const rg = post({ acao: 'grupo', celular: alvo.celular, nascimento: String(nasAlvo).split('-').reverse().join('/'), empresa: '', tempo: 9999 });
t('grupo: toque marcado na planilha', rg.ok && !!aba('Inscrições').rows.find(l => l[2] === alvo.nome)[16], rg);
t('grupo: quem tocou sai da lista', !ctx.corpoPainel_().corpo.split('Ainda não entrou no grupo')[1].split('Pedir pra entrar').slice(0, -1).join('').includes(alvo.nome));
{
  const antes = JSON.stringify(aba('Inscrições').rows);
  const rd = post({ acao: 'grupo', celular: '49900001111', nascimento: '01/01/1990', empresa: '', tempo: 9999 });
  t('grupo: celular desconhecido não marca nada e responde igual (sem revelar quem está inscrito)', rd.ok === rg.ok && JSON.stringify(rd) === JSON.stringify(rg) && JSON.stringify(aba('Inscrições').rows) === antes, rd);
}
const mg = ctx.msgGrupo_(cg, { nome: 'Maria Souza' });
t('msg grupo: convite + link de confirmação, sem "equipe"', /^Olá, Maria!/.test(mg) && /chat\.whatsapp\.com/.test(mg) && /\/confirmar/.test(mg) && !/equipe/i.test(mg), mg);
const lis = [{ nome: 'Ana "Lu" Souza', idade: 17, celular: '49991234567', cidade: 'Chapecó', primeiraVez: true, fichaNova: true, pernoite: 'Sim', menor: true, carona: 'Preciso' }, { nome: '=CMD()', idade: 30, celular: '', cidade: '', primeiraVez: false, fichaNova: false, pernoite: 'Não', menor: false, carona: '' }];
const csv = ctx.csvConfirmados_(lis);
t('csv: BOM, ; e celular formatado', csv.charCodeAt(0) === 0xFEFF && /"Chegou";"Nome"/.test(csv) && /\(49\) 9 9123-4567/.test(csv), csv.slice(0, 120));
t('csv: aspas duplicadas e fórmula neutralizada', /"Ana ""Lu"" Souza"/.test(csv) && /"'=CMD\(\)"/.test(csv), csv);
// só quem vai entra na lista de confirmados
const c0 = ctx.proxima_(); const cf = ctx.confirmados_(c0);
t('confirmados: só resposta Vou', cf.every(p => p.resposta === 'Vou'), cf.length);
// direção das cidades da região vem pronta
ctx.registraCidade_('Seara - SC');
const lseara = aba('Cidades').rows.filter(l => /seara/i.test(l[0]))[0];
t('cidade da região já entra com direção', lseara && /Seara e Concórdia/.test(lseara[1]), lseara);
ctx.registraCidade_('Cidade Inventada');
t('cidade fora da tabela entra sem direção', aba('Cidades').rows.filter(l => /inventada/i.test(l[0]))[0][1] === '');
t('direções: tabela pronta + planilha manda', ctx.direcoes_()['chapeco'] === 'Sul' && ctx.direcoes_()['pinhalzinho'] === 'Via Pinhalzinho e Maravilha', ctx.direcoes_()['chapeco']);

// ---------- e-mail opcional + lembretes ----------
{
  const cE = ctx.proxima_();
  quando(cE.abre + 'T12:00:00-03:00'); M.cache = {};
  const antesE = M.mails.length;
  r = post({ ...base, nome: 'Eva Email Teste', celular: '49999990077', email: 'Eva.Teste@Exemplo.com ', tempo: 5000 });
  const linhaE = () => aba('Inscrições').rows.find(l => l[2] === 'Eva Email Teste');
  t('e-mail: gravado minúsculo na coluna R', r.ok && linhaE()[17] === 'eva.teste@exemplo.com', linhaE());
  M.cache = {};
  r = post({ ...base, nome: 'Eli Email Ruim', celular: '49999990078', email: 'isso nao e email', tempo: 5000 });
  t('e-mail: inválido é recusado', !r.ok && /e-mail/i.test(r.msg), r);
  M.cache = {};
  r = post({ ...base, nome: 'Ana Sem Email', celular: '49999990079', tempo: 5000 });
  t('e-mail: opcional', r.ok);
  const stE = ctx.status_();
  t('status expõe segunda e limite em ISO', stE.proxima && /^\d{4}-\d{2}-\d{2}$/.test(stE.proxima.segunda) && stE.proxima.limite === cE.data, stE.proxima);
  quando(cE.segunda + 'T08:00:00-03:00'); ctx.rotinaHoraria();
  t('e-mail: nada antes das 9h da segunda', !M.mails.slice(antesE).some(m => m.to === 'eva.teste@exemplo.com'));
  quando(cE.segunda + 'T09:10:00-03:00'); ctx.rotinaHoraria();
  let me = M.mails.slice(antesE).filter(m => m.to === 'eva.teste@exemplo.com');
  t('e-mail: link e prazo na segunda', me.length === 1 && /\/confirmar/.test(me[0].body) && /9h/.test(me[0].body) && /Eva/.test(me[0].body), me);
  t('e-mail: quem não deixou e-mail não recebe nada', !M.mails.slice(antesE).some(m => /Sem Email/.test(m.body)));
  quando(cE.segunda + 'T11:10:00-03:00'); ctx.rotinaHoraria();
  t('e-mail: segunda só uma vez', M.mails.slice(antesE).filter(m => m.to === 'eva.teste@exemplo.com').length === 1);
  const sexta = ctx.somaDias_(cE.data, -1);
  quando(sexta + 'T09:10:00-03:00'); ctx.rotinaHoraria();
  me = M.mails.slice(antesE).filter(m => m.to === 'eva.teste@exemplo.com');
  t('e-mail: lembrete de sexta pra quem não confirmou', me.length === 2 && /Amanhã/.test(me[1].body), me.map(m => m.subject));
  quando(sexta + 'T12:10:00-03:00'); ctx.rotinaHoraria();
  t('e-mail: sexta só uma vez', M.mails.slice(antesE).filter(m => m.to === 'eva.teste@exemplo.com').length === 2);
  t('e-mail: marcas na coluna S', linhaE()[18] === 'seg,sex', linhaE()[18]);
}

// ---------- robustez ----------
t('json inválido', JSON.parse(ctx.doPost({ postData: { contents: '{x' } }).s).ok === false);
t('ação desconhecida', post({ acao: 'apagar' }).ok === false);
t('escape html', ctx.esc_('<b>"x"&') === '&lt;b&gt;&quot;x&quot;&amp;');
t('dia texto', ctx.diaTexto_('2027-02-06') === 'sábado, 6 de fevereiro');


// ---------- segurança (19/12/2026) ----------
{
  const grande = JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ acao: 'buscar', x: 'a'.repeat(9000) }) } }).s);
  t('seg: envio grande demais é recusado', !grande.ok && /grande demais/.test(grande.msg), grande);
  const arr = JSON.parse(ctx.doPost({ postData: { contents: '[1,2]' } }).s);
  t('seg: envio que não é objeto é recusado sem erro interno', !arr.ok && /ler o envio/.test(arr.msg), arr);
  const nulo = JSON.parse(ctx.doPost({ postData: { contents: 'null' } }).s);
  t('seg: envio null é recusado sem erro interno', !nulo.ok && /ler o envio/.test(nulo.msg), nulo);
  // Errar a própria data nunca trava: a equipe recebe um alerta no painel.
  const vit = '49966665555';
  M.cache = {}; M.props.ALERTAS = '[]';
  let ultima;
  for (let i = 0; i < 7; i++) { M.cache['cel-' + vit] = null; ultima = post({ acao: 'confirmar', celular: vit, nascimento: '0' + (i + 1) + '/01/1990', resposta: 'nao', tempo: 5000, empresa: '' }); }
  t('seg: errar a data várias vezes na confirmação não bloqueia', /Não encontramos/.test(ultima.msg) && !/Muitas tentativas/.test(ultima.msg), ultima);
  const al = JSON.parse(M.props.ALERTAS);
  t('seg: 6 erros de data viram UM alerta para a equipe', al.length === 1 && al[0].celular === vit && /6 tentativas/.test(al[0].motivo), al);
  const pgA = ctx.corpoPainel_().corpo;
  t('seg: painel mostra "Conferir com a pessoa" com WhatsApp', /Conferir com a pessoa \(1\)/.test(pgA) && pgA.includes('wa.me/55' + vit), '');
  // Nova inscrição que troca a data de nascimento de quem já estava inscrito.
  M.cache = {}; M.props.ALERTAS = '[]';
  post(base); M.cache = {}; M.props.ALERTAS = '[]';
  const ri = post(Object.assign({}, base, { nascimento: '20/05/1991' }));
  const al2 = JSON.parse(M.props.ALERTAS);
  t('seg: inscrição que troca a data de nascimento gera alerta (sem bloquear)', ri.ok && al2.length === 1 && /trocou a data/.test(al2[0].motivo), [ri, al2]);
  t('seg: painel mostra o nome de quem teve a data trocada', ctx.corpoPainel_().corpo.includes('Mariana Alves Ribeiro'), '');
  t('seg: o Log não guarda a data antiga', !aba('Log').rows.some(l => /1994|antes/.test(String(l[2]))), aba('Log').rows.slice(-3));
  M.cache = {};
  post(Object.assign({}, base, { nascimento: '14/03/1994' })); // devolve a data original
  M.props.ALERTAS = '[]';
  M.cache = {};
}
// ---------- números para o widget ----------
{
  M.cache = {};
  const nu = JSON.parse(ctx.doGet({ parameter: { acao: 'numeros' } }).s);
  const txt = JSON.stringify(nu);
  t('widget: números da próxima cerimônia', nu.ok && nu.proxima && typeof nu.n.inscritos === 'number' && nu.n.inscritos === ctx.contagem_(nu.proxima.id).inscritos && nu.n.inscritos > 0, nu);
  t('widget: sem nome, celular nem menores', !/Mariana|49998|termo|celular|nome/i.test(txt), txt);
  t('widget: fase conhecida', ['antes', 'inscricao', 'confirmacao', 'encerrada'].includes(nu.proxima.fase), nu.proxima);
}
console.log(`\n${ok} ok, ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
