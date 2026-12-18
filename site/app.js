(function () {
  'use strict';
  var C = window.CEU || {};
  var $ = function (id) { return document.getElementById(id); };
  var pagina = document.body.getAttribute('data-pagina') || 'inicio';
  var inicioForm = Date.now();
  document.documentElement.classList.add('js');
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

  function diaTexto(iso) {
    var p = iso.split('-').map(Number);
    var dow = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
    return SEMANA[dow] + ', ' + p[2] + ' de ' + MESES[p[1] - 1];
  }
  function maiuscula(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function hojeIso() { var d = new Date(Date.now() - 3 * 3600000); return d.toISOString().slice(0, 10); }
  function somaDias(iso, n) { var d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function el(tag, attrs, texto) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (texto != null) e.textContent = texto;
    return e;
  }

  /* ---------- sol ---------- */
  var r = $('r');
  if (r) {
    var ns = 'http://www.w3.org/2000/svg';
    for (var i = 0; i < 36; i++) {
      var a = i * Math.PI / 18, longo = i % 2 === 0;
      var l = document.createElementNS(ns, 'line');
      l.setAttribute('x1', 150 + Math.cos(a) * 66); l.setAttribute('y1', 150 + Math.sin(a) * 66);
      l.setAttribute('x2', 150 + Math.cos(a) * (longo ? 138 : 104)); l.setAttribute('y2', 150 + Math.sin(a) * (longo ? 138 : 104));
      l.setAttribute('opacity', longo ? '.9' : '.55');
      r.appendChild(l);
    }
  }
  var logo = $('logo');
  if (logo) { var mostra = function () { if (logo.naturalWidth) logo.classList.add('pronto'); }; logo.addEventListener('load', mostra); if (logo.complete) mostra(); }

  /* ---------- configuração fixa ---------- */
  if ($('valor')) $('valor').textContent = (C.VALOR || '[VALOR]') + ', só em espécie';
  if ($('mapa')) { $('mapa').textContent = C.ENDERECO || ''; $('mapa').href = C.MAPA || '#'; $('mapa').target = '_blank'; $('mapa').rel = 'noopener'; }
  var com = $('comunidade');
  if (com) { if (C.COMUNIDADE) { com.href = C.COMUNIDADE; com.target = '_blank'; com.rel = 'noopener'; } else { com.hidden = true; } }
  var yt = $('youtube'), hist = $('historia');
  if (yt && hist && C.YOUTUBE) { yt.href = C.YOUTUBE; yt.target = '_blank'; yt.rel = 'noopener'; hist.hidden = false; }
  var cont = $('contatos');
  if (cont && C.CONTATOS) {
    var t = el('li', null, 'Dúvidas no privado:'); cont.appendChild(t);
    C.CONTATOS.forEach(function (c) {
      var li = el('li');
      var a = el('a', { href: 'https://wa.me/55' + c.fone, target: '_blank', rel: 'noopener' });
      a.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5l1.2-3.6A8 8 0 1 1 8.4 19z"/><path d="M9 10.5c.5 1.6 1.9 3 3.5 3.5"/></svg>';
      a.appendChild(el('span', null, c.nome));
      li.appendChild(a); cont.appendChild(li);
    });
  }

  /* ---------- status da próxima cerimônia ---------- */
  var estado = null;

  function statusLocal() {
    var hoje = hojeIso();
    var ag = (C.AGENDA || []).map(function (x) { return { data: x[0], titulo: x[1] }; });
    var prox = null;
    for (var i = 0; i < ag.length; i++) if (ag[i].data >= hoje) { prox = ag[i]; break; }
    var s = { agenda: ag, valor: C.VALOR, inicio: '16:00', previa: true };
    if (prox) s.proxima = { titulo: prox.titulo, data: prox.data, dataTexto: diaTexto(prox.data), inscricoesAbertas: true, confirmacaoAberta: true, encerradas: false, prazoTexto: diaTexto(prox.data) + ', às 9h', segundaTexto: diaTexto(somaDias(prox.data, -5)), segunda: somaDias(prox.data, -5), limite: prox.data };
    return s;
  }

  function aplicar(s) {
    estado = s;
    var p = s.proxima;
    var aviso = $('aviso-ceu');
    if (!p) {
      $('titulo').textContent = 'Novas datas em breve';
      $('quando').textContent = 'Acompanhe os avisos no grupo Cerimônias.';
      bloquear('Ainda não há cerimônia com inscrição aberta.');
    } else {
      $('titulo').textContent = p.titulo;
      mostrarArte(p);
      $('quando').textContent = maiuscula(p.dataTexto) + ', às ' + String(s.inicio || '16:00').replace(':00', 'h');
      if ($('lead-insc')) $('lead-insc').textContent = 'Para ' + artigo(p.titulo) + ' ' + p.titulo + '. Leva um minuto.';
      if (pagina === 'confirmar') {
        if (!p.confirmacaoAberta) {
          var m = p.encerradas ? 'O prazo de confirmação já passou. Fale com o Céu no privado.' : 'A confirmação abre na ' + p.segundaTexto + '.';
          bloquear(m);
        } else if (aviso) { aviso.hidden = false; aviso.textContent = 'Confirme até ' + p.prazoTexto + '.'; }
      } else if (!p.inscricoesAbertas) {
        bloquear(p.encerradas ? 'As inscrições para esta cerimônia já fecharam. Fale com o Céu no privado.' : 'As inscrições abrem em ' + p.abreTexto + '.');
      }
    }
    if (s.valor && $('valor')) $('valor').textContent = s.valor + ', só em espécie';
    var ol = $('agenda');
    if (ol) {
      ol.textContent = '';
      var hoje = hojeIso();
      (s.agenda || []).forEach(function (x) {
        var li = el('li');
        if (x.data < hoje) li.className = 'passou';
        if (p && x.data === p.data) li.className = 'atual';
        var dm = x.data.split('-');
        li.appendChild(el('time', { datetime: x.data }, dm[2] + '/' + dm[1]));
        li.appendChild(el('span', null, x.titulo));
        ol.appendChild(li);
      });
    }
    if (s.previa && $('prevista')) $('prevista').hidden = false;
  }

  /* Arte da cerimônia: troca sozinha pelo mês da próxima cerimônia (img/cerimonias/AAAA-MM-960.webp e -1600.webp).
     Sem arquivo pro mês, a figura fica escondida. Com ARTE_CELULAR, telas estreitas usam AAAA-MM-celular.webp. */
  function mostrarArte(p) {
    var fig = $('arte'), img = $('arte-img');
    if (!fig || !img || !p || !p.data) return;
    var base = 'img/cerimonias/' + String(p.data).slice(0, 7);
    var celular = C.ARTE_CELULAR && window.matchMedia && window.matchMedia('(max-width:600px)').matches;
    var src = celular ? base + '-celular.webp' : base + '-960.webp';
    if (img.getAttribute('data-base') === base + (celular ? 'c' : '')) return;
    img.setAttribute('data-base', base + (celular ? 'c' : ''));
    img.onload = function () { fig.hidden = false; };
    img.onerror = function () { fig.hidden = true; };
    img.alt = 'Arte da cerimônia ' + p.titulo + ', ' + (p.dataTexto || '');
    if (celular) { img.removeAttribute('srcset'); img.width = 1080; img.height = 1350; }
    else { img.srcset = base + '-960.webp 960w, ' + base + '-1600.webp 1600w'; img.sizes = '(min-width:1000px) 960px, 100vw'; }
    img.src = src;
  }

  function artigo(titulo) { return /^(Águas|Flores)/.test(titulo) ? 'as' : /^Animais/.test(titulo) ? 'os' : /^(Celebração|Força|Abertura|Ancestralidade|Criança)/.test(titulo) ? 'a' : 'o'; }

  function bloquear(msg) {
    var aviso = $('aviso-ceu');
    if (aviso) { aviso.hidden = false; aviso.textContent = msg; }
    var cta = $('cta'); if (cta) cta.hidden = true;
    var form = $('form');
    if (form) {
      Array.prototype.forEach.call(form.querySelectorAll('input,button'), function (x) { x.disabled = true; });
      mostrarErro(msg);
    }
  }

  if (C.API) {
    fetch(C.API + '?acao=status', { method: 'GET' })
      .then(function (r) { return r.json(); })
      .then(function (s) { if (s && s.ok) aplicar(s); else aplicar(statusLocal()); })
      .catch(function () { aplicar(statusLocal()); });
  } else {
    aplicar(statusLocal());
  }

  /* ---------- máscaras ---------- */
  function mascaraData(v) { v = v.replace(/\D/g, '').slice(0, 8); if (v.length > 4) return v.slice(0, 2) + '/' + v.slice(2, 4) + '/' + v.slice(4); if (v.length > 2) return v.slice(0, 2) + '/' + v.slice(2); return v; }
  function mascaraCel(v) { v = v.replace(/\D/g, ''); if (v.indexOf('55') === 0 && v.length > 11) v = v.slice(2); v = v.slice(0, 11); if (v.length > 7) return '(' + v.slice(0, 2) + ') ' + v.charAt(2) + ' ' + v.slice(3, 7) + '-' + v.slice(7); if (v.length > 3) return '(' + v.slice(0, 2) + ') ' + v.charAt(2) + ' ' + v.slice(3); if (v.length > 2) return '(' + v.slice(0, 2) + ') ' + v.slice(2); return v; }
  if ($('nascimento')) $('nascimento').addEventListener('input', function (e) { e.target.value = mascaraData(e.target.value); });
  if ($('celular')) $('celular').addEventListener('input', function (e) { e.target.value = mascaraCel(e.target.value); });

  /* ---------- aparecer ao rolar ---------- */
  var surgem = document.querySelectorAll('.surge');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('visto'); io.unobserve(x.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    Array.prototype.forEach.call(surgem, function (x) { io.observe(x); });
  } else { Array.prototype.forEach.call(surgem, function (x) { x.classList.add('visto'); }); }

  /* ---------- botão flutuante no celular: aparece depois do topo, some no formulário ---------- */
  var flutua = $('flutua'), topo = document.querySelector('.ceu'), insc = $('inscricao');
  if (flutua && topo && insc && 'IntersectionObserver' in window) {
    var passouTopo = false, vendoForm = false;
    var atualiza = function () {
      var ver = passouTopo && !vendoForm && !(estado && estado.proxima && !estado.proxima.inscricoesAbertas);
      flutua.classList.toggle('ver', ver);
      flutua.setAttribute('aria-hidden', ver ? 'false' : 'true');
      flutua.querySelector('a').tabIndex = ver ? 0 : -1;
    };
    new IntersectionObserver(function (es) { passouTopo = !es[0].isIntersecting; atualiza(); }).observe(topo);
    new IntersectionObserver(function (es) { vendoForm = es[0].isIntersecting; atualiza(); }).observe(insc);
  }

  var form = $('form');
  if (!form) return;

  // "Foi no Céu?" só aparece para quem já consagrou.
  var campoCeu = $('campo-ceu');
  if (campoCeu) form.addEventListener('change', function (e) {
    if (e.target.name !== 'jaConsagrou') return;
    campoCeu.hidden = e.target.value !== 'sim';
    if (campoCeu.hidden) Array.prototype.forEach.call(campoCeu.querySelectorAll('input'), function (x) { x.checked = false; });
  });

  /* ---------- lembrar a última inscrição neste aparelho ----------
     Os dados ficam só no navegador da pessoa (localStorage), nunca saem do site.
     Lembra nome, nascimento e celular. "Já consagrou" só volta preenchido quando foi
     "Sim, no Céu" (isso não muda mais). Pernoite é decisão de cada mês: nunca é lembrado. */
  var CHAVE = 'ceu-inscricao';
  // "Inscrever mais uma pessoa": a página recarrega vazia e não mexe na lembrança de quem usa o aparelho.
  var outraPessoa = false;
  try { outraPessoa = sessionStorage.getItem('ceu-outra') === '1'; } catch (e) { /* segue */ }
  function lerLembranca() {
    try { var x = JSON.parse(localStorage.getItem(CHAVE) || 'null'); return x && typeof x === 'object' ? x : null; } catch (e) { return null; }
  }
  function guardarLembranca(d) {
    if (outraPessoa) return;
    try {
      var x = lerLembranca() || {};
      ['nome', 'nascimento', 'celular', 'cidade'].forEach(function (k) { if (d[k]) x[k] = d[k]; });
      if (d.acao === 'inscrever') x.noCeu = d.jaConsagrou === 'sim' && d.consagrouNoCeu === 'sim' ? 'sim' : (x.noCeu || '');
      localStorage.setItem(CHAVE, JSON.stringify(x));
    } catch (e) { /* navegador sem localStorage: segue sem lembrar */ }
  }
  function marcar(nome, v) { var r = form.querySelector('[name="' + nome + '"][value="' + v + '"]'); if (r) r.checked = true; }
  (function preencher() {
    var x = lerLembranca();
    if (outraPessoa || !x || !x.celular) return;
    if (x.cidade && form.elements.cidade && !form.elements.cidade.value) form.elements.cidade.value = x.cidade;
    var campos = ['nome', 'nascimento', 'celular'].filter(function (k) { return x[k] && form.elements[k] && !form.elements[k].value; });
    if (!campos.length) return;
    campos.forEach(function (k) { form.elements[k].value = x[k]; });
    if (x.noCeu === 'sim' && form.elements.jaConsagrou) { marcar('jaConsagrou', 'sim'); marcar('consagrouNoCeu', 'sim'); if (campoCeu) campoCeu.hidden = false; }
    var nomeCurto = String(x.nome || '').split(/\s+/)[0];
    var faixa = el('p', { 'class': 'lembrado', id: 'lembrado' });
    faixa.appendChild(el('span', null, (nomeCurto ? 'Que bom te ver de novo, ' + nomeCurto + '! ' : 'Que bom te ver de novo! ') + 'Preenchemos com os dados da sua última inscrição neste aparelho. Confira antes de enviar.'));
    var limpar = el('button', { type: 'button', 'class': 'limpar' }, 'Não é você? Limpar');
    limpar.addEventListener('click', function () {
      try { localStorage.removeItem(CHAVE); } catch (e) { /* nada */ }
      form.reset();
      if (campoCeu) campoCeu.hidden = true;
      if (form.elements.cidade) form.elements.cidade.value = '';
      mostraCarona();
      faixa.remove();
      var primeiro = form.elements.nome || form.elements.celular;
      if (primeiro) primeiro.focus();
    });
    faixa.appendChild(limpar);
    var antes = form.querySelector('.campo');
    if (antes) form.insertBefore(faixa, antes);
  })();

  // Carona (opcional): cidade e autorização só para quem precisa ou oferece; lugares só para quem oferece.
  function mostraCarona() {
    var v = (form.querySelector('[name="carona"]:checked') || {}).value || '';
    var pede = v === 'preciso' || v === 'ofereco';
    [['campo-cidade', pede], ['campo-autoriza', pede], ['campo-lugares', v === 'ofereco']].forEach(function (x) {
      var c = $(x[0]); if (!c) return;
      c.hidden = !x[1];
      if (!x[1]) Array.prototype.forEach.call(c.querySelectorAll('input[type=radio],input[type=checkbox]'), function (i) { i.checked = false; });
    });
  }
  if (form.elements.carona) form.addEventListener('change', function (e) { if (e.target.name === 'carona') mostraCarona(); });

  function valor(nome) { var x = form.querySelector('[name="' + nome + '"]:checked') || form.elements[nome]; return x ? String(x.value || '').trim() : ''; }
  function mostrarErro(msg) { var e = $('erro'); if (!e) return; e.hidden = !msg; e.textContent = msg || ''; }

  function validar(d) {
    if (pagina !== 'confirmar') {
      if (d.nome.split(/\s+/).length < 2) return 'Escreva o nome completo.';
    }
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(d.nascimento)) return 'Confira a data de nascimento (dia/mês/ano).';
    if (d.celular.replace(/\D/g, '').length !== 11) return 'Confira o celular com DDD, por exemplo (49) 9 9999-9999.';
    if (pagina !== 'confirmar') {
      if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) return 'Confira o e-mail, ou deixe o campo em branco.';
      if (!d.jaConsagrou) return 'Diga se já consagrou ayahuasca.';
      if (d.jaConsagrou === 'sim' && !d.consagrouNoCeu) return 'Diga se já consagrou no Céu Caminhos do Amor.';
      if (!d.pernoite) return 'Diga se pretende pernoitar.';
      if (d.carona === 'preciso' || d.carona === 'ofereco') {
        if (d.cidade.length < 2) return 'Para a carona, diga de qual cidade você sai.';
        if (d.carona === 'ofereco' && !d.lugares) return 'Para a carona, diga quantos lugares sobram no carro.';
        if (d.autorizaContato !== 'sim') return 'Para combinar a carona, marque que o Céu pode passar seu WhatsApp.';
      }
    }
    return '';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = {
      acao: pagina === 'confirmar' ? 'confirmar' : 'inscrever',
      nome: valor('nome'), nascimento: valor('nascimento'), celular: valor('celular'), email: valor('email'),
      jaConsagrou: valor('jaConsagrou'), consagrouNoCeu: valor('consagrouNoCeu'), pernoite: valor('pernoite'),
      carona: valor('carona'), cidade: '', lugares: '', autorizaContato: '',
      resposta: e.submitter ? e.submitter.value : 'vou',
      empresa: valor('empresa'), tempo: Date.now() - inicioForm
    };
    if (d.carona === 'preciso' || d.carona === 'ofereco') {
      d.cidade = valor('cidade');
      d.autorizaContato = $('autoriza') && $('autoriza').checked ? 'sim' : '';
      if (d.carona === 'ofereco') d.lugares = valor('lugares');
    }
    if (pagina === 'confirmar' && d.resposta === 'buscar') d.acao = 'buscar';
    var erro = validar(d);
    mostrarErro(erro);
    if (erro) return;
    var botoes = form.querySelectorAll('button');
    Array.prototype.forEach.call(botoes, function (b) { b.disabled = true; });
    var clicado = e.submitter || form.querySelector('button[type=submit]');
    var textoOriginal = clicado ? clicado.textContent : '';
    if (clicado) { clicado.textContent = ''; clicado.appendChild(el('span', { 'class': 'gira', 'aria-hidden': 'true' })); clicado.appendChild(el('span', null, 'Enviando…')); }
    var volta = function () { if (clicado) clicado.textContent = textoOriginal; };
    var envio = C.API
      ? fetch(C.API, { method: 'POST', body: JSON.stringify(d) }).then(function (r) { return r.json(); })
      : new Promise(function (ok) { setTimeout(function () { ok(simular(d)); }, 600); });
    envio.then(function (res) {
      if (res && res.ok && d.acao === 'buscar') { volta(); Array.prototype.forEach.call(botoes, function (b) { b.disabled = false; }); mostrarIdentidade(res); }
      else if (res && res.ok) { guardarLembranca(d); mostrarResultado(d, res); } else { volta(); mostrarErro((res && res.msg) || 'Não foi possível enviar. Tente de novo.'); Array.prototype.forEach.call(botoes, function (b) { b.disabled = false; }); }
    }).catch(function () {
      volta();
      mostrarErro('Sem conexão com o Céu agora. Confira sua internet e tente de novo.');
      Array.prototype.forEach.call(botoes, function (b) { b.disabled = false; });
    });
  });

  // Confirmação em dois passos: acha a inscrição, mostra o nome e só então registra a resposta.
  function mostrarIdentidade(res) {
    var ola = $('ola'); ola.textContent = '';
    ola.appendChild(el('strong', { 'class': 'nome-id' }, 'Olá, ' + res.nome + '!'));
    ola.appendChild(document.createTextNode('Você se inscreveu para ' + (res.artigo || 'a') + ' ' + res.titulo + ', ' + res.dataTexto + '. É você?'));
    Array.prototype.forEach.call(form.querySelectorAll('.campo'), function (c) { c.hidden = true; });
    if ($('lead-conf')) $('lead-conf').hidden = true;
    $('identidade').hidden = false;
    $('b-continuar').hidden = true; $('b-vou').hidden = false; $('b-nao').hidden = false;
    mostrarErro('');
    $('b-vou').focus();
  }
  if ($('nao-sou')) $('nao-sou').addEventListener('click', function () {
    Array.prototype.forEach.call(form.querySelectorAll('.campo'), function (c) { c.hidden = false; });
    if ($('lead-conf')) $('lead-conf').hidden = false;
    $('identidade').hidden = true;
    $('b-continuar').hidden = false; $('b-vou').hidden = true; $('b-nao').hidden = true;
    form.elements.celular.value = ''; form.elements.nascimento.value = '';
    form.elements.celular.focus();
  });

  function simular(d) {
    var p = (estado && estado.proxima) || {};
    if (d.acao === 'buscar') return { ok: true, nome: 'Fulano de Tal (prévia)', artigo: artigo(p.titulo || ''), titulo: p.titulo, dataTexto: p.dataTexto };
    if (d.acao === 'confirmar') return { ok: true, resposta: d.resposta === 'vou' ? 'Vou' : 'Não vou', msg: d.resposta === 'vou' ? 'Presença confirmada. Te esperamos ' + p.dataTexto + ', às 16h.' : 'Tudo certo, registramos que desta vez você não vem. Obrigado por avisar.' };
    var extra = [];
    if (d.jaConsagrou === 'nao' || d.consagrouNoCeu === 'nao') extra.push('Como é sua primeira vez no Céu, chegue 1 hora antes para preencher a ficha de anamnese e para a harmonização.');
    if (d.carona === 'preciso') extra.push('Anotamos que você precisa de carona saindo de ' + d.cidade + '. Se acharmos alguém da sua região, o Céu chama você no WhatsApp.');
    if (d.carona === 'ofereco') extra.push('Obrigado por oferecer carona saindo de ' + d.cidade + '. Se alguém da sua região precisar, o Céu chama você no WhatsApp.');
    return { ok: true, msg: 'Sua inscrição para ' + p.titulo + ' (' + p.dataTexto + ', às 16h) está registrada.', proximo: 'Na ' + p.segundaTexto + ', o Céu posta no grupo Cerimônias o link para confirmar. Confirme até ' + p.prazoTexto + '.', extra: extra, titulo: p.titulo, data: p.data };
  }

  function linkAgenda(titulo, data) {
    var d = data.replace(/-/g, '');
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(titulo + ' · Céu Caminhos do Amor') +
      '&dates=' + d + 'T160000/' + d + 'T220000&ctz=America/Sao_Paulo&location=' + encodeURIComponent(C.ENDERECO || '') +
      '&details=' + encodeURIComponent('Leve documento com foto, velas, papel higiênico, um alimento para a partilha, sua caneca e agasalho.');
  }

  /* "Me lembra de confirmar": evento na segunda da confirmação, às 9h, com o link e o prazo. */
  function lembrete(p) {
    var d = p.segunda.replace(/-/g, '');
    var titulo = 'Confirmar presença · ' + p.titulo + ' · Céu';
    var link = location.origin + '/confirmar';
    var det = 'Confirme sua presença até ' + p.prazoTexto + ': ' + link;
    var gcal = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(titulo) +
      '&dates=' + d + 'T090000/' + d + 'T091500&ctz=America/Sao_Paulo&details=' + encodeURIComponent(det);
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ceu Caminhos do Amor//Confirmacao//PT', 'BEGIN:VEVENT',
      'UID:confirmar-' + d + '@ceucaminhosdoamor', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d{3}/g, ''),
      'DTSTART;TZID=America/Sao_Paulo:' + d + 'T090000', 'DTEND;TZID=America/Sao_Paulo:' + d + 'T091500',
      'SUMMARY:' + titulo, 'DESCRIPTION:' + det.replace(/,/g, '\\,'), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Confirmar presença', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var caixa = el('div', { 'class': 'ultimo lembrete' });
    caixa.appendChild(el('h3', null, 'Me lembra de confirmar'));
    caixa.appendChild(el('p', null, 'A confirmação abre na ' + p.segundaTexto + '. Coloque um lembrete na sua agenda pra não esquecer (prazo: ' + p.prazoTexto + ').'));
    caixa.appendChild(el('a', { 'class': 'botao claro', href: gcal, target: '_blank', rel: 'noopener' }, 'Lembrete no Google Agenda'));
    var b = el('a', { 'class': 'botao claro', href: '#', download: 'confirmar-presenca.ics' }, 'Lembrete no iPhone / Outlook');
    b.addEventListener('click', function () {
      b.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    });
    caixa.appendChild(b);
    return caixa;
  }

  function mostrarResultado(d, res) {
    var caixa = $('caixa-form');
    var box = el('div', { 'class': 'resultado', role: 'status', tabindex: '-1' });
    var ok = el('div', { 'class': 'ok' });
    ok.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#473631" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    box.appendChild(ok);
    var titulo = d.acao === 'confirmar' ? (res.resposta === 'Vou' ? 'Presença confirmada' : 'Resposta registrada') : 'Inscrição feita';
    box.appendChild(el('h2', null, titulo));
    box.appendChild(el('p', null, res.msg));
    if (res.proximo) box.appendChild(el('p', { 'class': 'destaque' }, res.proximo));
    (res.extra || []).forEach(function (x) { box.appendChild(el('p', null, x)); });
    if (C.COMUNIDADE) {
      if (d.acao === 'confirmar') {
        box.appendChild(el('a', { 'class': 'botao terra', href: C.COMUNIDADE, target: '_blank', rel: 'noopener' }, 'Entrar no grupo Cerimônias'));
      } else {
        // Quem ainda não está no grupo precisa entrar por conta própria: o Céu não adiciona ninguém.
        var ult = el('div', { 'class': 'ultimo' });
        ult.appendChild(el('h3', null, res.confirmada ? 'Entre no grupo Cerimônias' : 'Último passo: entre no grupo Cerimônias'));
        ult.appendChild(el('p', null, res.confirmada ? 'É por lá que o Céu posta os avisos de cada cerimônia.' : 'É por lá que chega o link para confirmar sua presença. O Céu não adiciona ninguém no grupo: você mesmo entra pelo botão abaixo.'));
        var bg = el('a', { 'class': 'botao sol', href: C.COMUNIDADE, target: '_blank', rel: 'noopener' }, 'Entrar no grupo Cerimônias');
        // Avisa o Céu que a pessoa tocou (o sistema não consegue ver quem entrou de fato).
        bg.addEventListener('click', function () {
          if (!C.API || d.acao === 'confirmar') return;
          try { fetch(C.API, { method: 'POST', body: JSON.stringify({ acao: 'grupo', celular: d.celular, nascimento: d.nascimento, empresa: '', tempo: 9999 }), keepalive: true }); } catch (e) { /* sem problema */ }
        });
        ult.appendChild(bg);
        if (!res.confirmada) ult.appendChild(el('p', { 'class': 'pequeno' }, 'O link de confirmação é sempre o mesmo: ' + location.origin + '/confirmar'));
        box.appendChild(ult);
      }
    }
    var p = estado && estado.proxima;
    if (d.acao === 'inscrever' && !res.confirmada && p && p.segunda && p.limite) box.appendChild(lembrete(p));
    if (p && !(d.acao === 'confirmar' && res.resposta !== 'Vou')) box.appendChild(el('a', { 'class': 'botao claro', href: linkAgenda(p.titulo, p.data), target: '_blank', rel: 'noopener' }, 'Salvar na minha agenda'));
    if (d.acao === 'inscrever') {
      var outra = el('button', { type: 'button', 'class': 'botao claro' }, 'Inscrever mais uma pessoa');
      outra.addEventListener('click', function () {
        try { sessionStorage.setItem('ceu-outra', '1'); } catch (e) { /* segue */ }
        window.location.reload();
      });
      box.appendChild(outra);
    }
    caixa.textContent = '';
    caixa.appendChild(box);
    box.focus();
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
})();
