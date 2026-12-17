// Servidor local que roda o Codigo.gs com os mocks, para testar o site de ponta a ponta.
// node testes/servidor-local.js 8787 2027-01-15T10:00:00-03:00
const http = require('http'), fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, 'mock-google.js'), 'utf8') + '\nthis.MOCK=MOCK;this.ss=ss;', ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Codigo.gs'), 'utf8'), ctx);
const agora = process.argv[3] ? new Date(process.argv[3]) : new Date();
ctx.agora_ = () => new Date(agora.getTime() + (Date.now() - inicio));
const inicio = Date.now();
ctx.instalar();
http.createServer((req, res) => {
  const cors = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' };
  if (req.method === 'GET') {
    const u = new URL(req.url, 'http://x');
    if (u.pathname === '/planilha') { res.writeHead(200, cors); return res.end(JSON.stringify(ctx.ss.getSheetByName('Inscrições').rows)); }
    res.writeHead(200, cors); return res.end(ctx.doGet({ parameter: Object.fromEntries(u.searchParams) }).s);
  }
  let body = ''; req.on('data', c => body += c);
  req.on('end', () => { ctx.MOCK.cache = {}; res.writeHead(200, cors); res.end(ctx.doPost({ postData: { contents: body } }).s); });
}).listen(Number(process.argv[2] || 8787), () => console.log('api local pronta'));
