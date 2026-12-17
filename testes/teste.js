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
t('abas criadas', ['Agenda','Inscrições','Irmãos','Painel','Config','Log'].every(n => aba(n)));
t('página vazia removida', !aba('Página1'));
t('agenda sem duplicar', aba('Agenda').getLastRow() === 12, aba('Agenda').getLastRow());
t('config sem duplicar', aba('Config').getLastRow() === 11);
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
t('mensagem cita segunda e prazo', /segunda, 1 de fevereiro/.test(r.proximo) && /quinta, 4 de fevereiro/.test(r.proximo), r.proximo);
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
quando('2027-02-04T19:59:00-03:00'); ctx.rotinaHoraria();
t('lista não sai antes das 20h', M.mails.length === 1);
quando('2027-02-04T20:05:00-03:00');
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
quando('2027-02-04T21:05:00-03:00'); ctx.rotinaHoraria();
t('lista só uma vez', M.mails.length === 2);
t('painel atualizado', aba('Painel').rows.some(l => l[0] === 'Confirmaram que vêm' && l[1] === 3), aba('Painel').rows);

// ---------- virada para março e backup ----------
quando('2027-02-07T03:00:00-03:00'); ctx.rotinaHoraria();
t('backup no domingo', M.files.length === 1);
quando('2027-02-07T04:00:00-03:00'); ctx.rotinaHoraria();
t('backup só uma vez na semana', M.files.length === 1);
st = JSON.parse(ctx.doGet({ parameter: { acao: 'status' } }).s);
t('próxima vira março', st.proxima.id === '2027-03' && st.proxima.inscricoesAbertas, st.proxima);

// ---------- robustez ----------
t('json inválido', JSON.parse(ctx.doPost({ postData: { contents: '{x' } }).s).ok === false);
t('ação desconhecida', post({ acao: 'apagar' }).ok === false);
t('escape html', ctx.esc_('<b>"x"&') === '&lt;b&gt;&quot;x&quot;&amp;');
t('dia texto', ctx.diaTexto_('2027-02-06') === 'sábado, 6 de fevereiro');

console.log(`\n${ok} ok, ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
