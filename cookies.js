// Cookies (LGPD) \u2014 aviso + painel de prefer\u00eancias + Google Consent Mode v2 + Meta Pixel.
// Carregado no topo do <head> de todas as paginas, ANTES das tags de rastreamento.
//
// Categorias:
//   necessarios -> carrinho, login e seguranca (sempre ativos, nao dependem de consentimento)
//   analise     -> Google Analytics (analytics_storage)
//   marketing   -> Google Ads e Meta Pixel (ad_storage, ad_user_data, ad_personalization)
//
// Enquanto o visitante nao escolher, analise e marketing ficam DESLIGADOS.
// A escolha fica salva no navegador por 12 meses. O link "Preferencias de cookies"
// no rodape (e na Politica de privacidade) reabre o painel.
(function () {
  var CHAVE = 'tl_cookies_v2';
  var CHAVE_ANTIGA = 'tl_cookie_consent';
  var VALIDADE_MS = 365 * 24 * 3600 * 1000;

  // ---------- leitura da escolha salva ----------
  var escolha = null; // {analise:bool, marketing:bool, ts:number}
  try {
    var bruto = localStorage.getItem(CHAVE);
    if (bruto) {
      var o = JSON.parse(bruto);
      if (o && typeof o.ts === 'number' && Date.now() - o.ts < VALIDADE_MS) { escolha = o; }
    } else {
      // migra a escolha do aviso antigo (aceitar/recusar tudo)
      var antigo = localStorage.getItem(CHAVE_ANTIGA);
      if (antigo === 'aceito' || antigo === 'recusado') {
        escolha = { analise: antigo === 'aceito', marketing: antigo === 'aceito', ts: Date.now() };
        localStorage.setItem(CHAVE, JSON.stringify(escolha));
      }
    }
  } catch (e) {}

  // ---------- Consent Mode ----------
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  function modo(e) {
    return {
      analytics_storage: e && e.analise ? 'granted' : 'denied',
      ad_storage: e && e.marketing ? 'granted' : 'denied',
      ad_user_data: e && e.marketing ? 'granted' : 'denied',
      ad_personalization: e && e.marketing ? 'granted' : 'denied'
    };
  }
  gtag('consent', 'default', modo(escolha));
  // compatibilidade com as paginas: fbq('consent', tlConsentimento === 'aceito' ? 'grant' : 'revoke')
  window.tlConsentimento = escolha && escolha.marketing ? 'aceito' : 'recusado';

  function apagarCookiesDeRastreio() {
    var hosts = [location.hostname, '.' + location.hostname.replace(/^www\./, '')];
    document.cookie.split(';').forEach(function (c) {
      var nome = c.split('=')[0].trim();
      if (/^(_ga|_gid|_gat|_gcl_|_fbp|_fbc|_gac_)/.test(nome)) {
        hosts.forEach(function (h) {
          document.cookie = nome + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=' + h;
        });
        document.cookie = nome + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/';
      }
    });
  }

  function salvar(analise, marketing) {
    var antes = escolha;
    escolha = { analise: !!analise, marketing: !!marketing, ts: Date.now() };
    try { localStorage.setItem(CHAVE, JSON.stringify(escolha)); } catch (e) {}
    window.tlConsentimento = escolha.marketing ? 'aceito' : 'recusado';
    gtag('consent', 'update', modo(escolha));
    if (window.fbq) { window.fbq('consent', escolha.marketing ? 'grant' : 'revoke'); }
    if (antes && ((antes.analise && !escolha.analise) || (antes.marketing && !escolha.marketing))) {
      apagarCookiesDeRastreio();
    }
  }

  // ---------- estilos ----------
  var CSS = [
    '.tlck, .tlck * { box-sizing:border-box; }',
    '.tlck { font-family:"DM Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; color:#1f2937; }',
    '.tlck-barra { position:fixed; left:16px; bottom:16px; z-index:2147483000; width:min(440px,calc(100vw - 32px)); background:#fff; border-radius:16px; padding:20px; box-shadow:0 12px 40px rgba(13,31,27,.28),0 0 0 1px rgba(13,31,27,.08); animation:tlck-sobe .35s ease-out both; }',
    '.tlck-barra[hidden], .tlck-fundo[hidden] { display:none; }',
    '.tlck-topo { display:flex; align-items:center; gap:10px; margin-bottom:8px; }',
    '.tlck-icone { flex:0 0 36px; width:36px; height:36px; border-radius:10px; background:#e8f6f2; display:flex; align-items:center; justify-content:center; }',
    '.tlck-icone svg { width:20px; height:20px; stroke:#0f8f77; fill:none; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }',
    '.tlck h2 { margin:0; font-size:16px; font-weight:700; color:#0d1f1b; line-height:1.3; }',
    '.tlck p { margin:0 0 14px; font-size:13.5px; line-height:1.55; color:#4b5563; }',
    '.tlck a { color:#0f8f77; text-decoration:underline; }',
    '.tlck-acoes { display:flex; gap:8px; flex-wrap:wrap; }',
    '.tlck-btn { flex:1 1 0; min-width:120px; border-radius:10px; padding:11px 14px; font:600 13.5px "DM Sans",system-ui,sans-serif; cursor:pointer; border:1.5px solid #0f8f77; line-height:1.2; transition:background .15s,color .15s; }',
    '.tlck-btn:focus-visible, .tlck-link:focus-visible, .tlck-x:focus-visible, .tlck-switch input:focus-visible + span { outline:3px solid #86e0cc; outline-offset:2px; }',
    '.tlck-primario { background:#0f8f77; color:#fff; }',
    '.tlck-primario:hover { background:#0c7662; border-color:#0c7662; }',
    '.tlck-sec { background:#fff; color:#0f8f77; }',
    '.tlck-sec:hover { background:#e8f6f2; }',
    '.tlck-link { display:block; width:100%; margin-top:10px; background:none; border:0; padding:4px; font:600 13px "DM Sans",system-ui,sans-serif; color:#4b5563; text-decoration:underline; cursor:pointer; text-align:center; }',
    '.tlck-link:hover { color:#0d1f1b; }',
    '.tlck-fundo { position:fixed; inset:0; z-index:2147483001; background:rgba(13,31,27,.55); display:flex; align-items:center; justify-content:center; padding:16px; animation:tlck-fade .2s ease-out both; }',
    '.tlck-modal { background:#fff; border-radius:18px; width:100%; max-width:560px; max-height:calc(100vh - 32px); overflow:auto; padding:24px; position:relative; box-shadow:0 20px 60px rgba(0,0,0,.35); }',
    '.tlck-modal h2 { font-size:19px; padding-right:36px; margin-bottom:6px; }',
    '.tlck-x { position:absolute; top:14px; right:14px; width:34px; height:34px; border-radius:50%; border:0; background:#f3f4f6; color:#374151; font-size:20px; line-height:1; cursor:pointer; }',
    '.tlck-x:hover { background:#e5e7eb; }',
    '.tlck-cat { border:1px solid #e5e7eb; border-radius:12px; padding:14px 16px; margin-top:12px; }',
    '.tlck-cat-topo { display:flex; align-items:center; justify-content:space-between; gap:12px; }',
    '.tlck-cat-nome { font-size:14.5px; font-weight:700; color:#0d1f1b; }',
    '.tlck-cat p { margin:6px 0 0; font-size:12.5px; }',
    '.tlck-sempre { font-size:11.5px; font-weight:700; color:#0f8f77; background:#e8f6f2; padding:4px 10px; border-radius:20px; white-space:nowrap; }',
    '.tlck-switch { position:relative; flex:0 0 46px; width:46px; height:26px; }',
    '.tlck-switch input { position:absolute; inset:0; width:100%; height:100%; margin:0; opacity:0; cursor:pointer; z-index:1; }',
    '.tlck-switch span { position:absolute; inset:0; background:#cbd5d1; border-radius:26px; transition:background .2s; }',
    '.tlck-switch span::after { content:""; position:absolute; top:3px; left:3px; width:20px; height:20px; border-radius:50%; background:#fff; box-shadow:0 1px 3px rgba(0,0,0,.3); transition:transform .2s; }',
    '.tlck-switch input:checked + span { background:#0f8f77; }',
    '.tlck-switch input:checked + span::after { transform:translateX(20px); }',
    '.tlck-modal .tlck-acoes { margin-top:18px; }',
    '.tlck-rodape-link { background:none; border:0; padding:0; margin:0 0 0 14px; font:inherit; color:inherit; text-decoration:underline; cursor:pointer; opacity:.85; }',
    '.tlck-rodape-link:hover { opacity:1; }',
    '@keyframes tlck-sobe { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:none; } }',
    '@keyframes tlck-fade { from { opacity:0; } to { opacity:1; } }',
    '@media (max-width:560px) {',
    '  .tlck-barra { left:0; right:0; bottom:0; width:100%; border-radius:18px 18px 0 0; padding:18px 16px calc(18px + env(safe-area-inset-bottom)); }',
    '  .tlck-btn { flex:1 1 100%; }',
    '  .tlck-modal { padding:20px 16px; }',
    '}',
    '@media (prefers-reduced-motion:reduce) { .tlck-barra, .tlck-fundo { animation:none; } .tlck-switch span, .tlck-switch span::after { transition:none; } }'
  ].join('\n');

  var barra = null, fundo = null, ultimoFoco = null;

  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    if (attrs) { for (var k in attrs) { n.setAttribute(k, attrs[k]); } }
    if (html != null) { n.innerHTML = html; }
    return n;
  }

  function injetarCSS() {
    if (document.getElementById('tlck-css')) { return; }
    var st = el('style', { id: 'tlck-css' });
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  // ---------- barra (primeira visita) ----------
  function criarBarra() {
    barra = el('div', { 'class': 'tlck tlck-barra', role: 'dialog', 'aria-labelledby': 'tlck-t1', 'aria-describedby': 'tlck-d1' });
    barra.innerHTML =
      '<div class="tlck-topo"><span class="tlck-icone"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.5A9 9 0 1111.5 3a3.5 3.5 0 004.5 4.5 3.5 3.5 0 005 5z"/><circle cx="8.5" cy="11" r="1"/><circle cx="12" cy="16" r="1"/><circle cx="15.5" cy="12.5" r=".8"/></svg></span>' +
      '<h2 id="tlck-t1">Sua privacidade importa</h2></div>' +
      '<p id="tlck-d1">Usamos cookies necess\u00e1rios para o site e o carrinho funcionarem. Com a sua permiss\u00e3o, tamb\u00e9m usamos cookies de an\u00e1lise e de marketing para melhorar a loja e mostrar an\u00fancios mais relevantes. Voc\u00ea escolhe o que permitir e pode mudar de ideia quando quiser. Saiba mais na <a href="/privacidade">Pol\u00edtica de privacidade</a>.</p>' +
      '<div class="tlck-acoes">' +
      '<button type="button" class="tlck-btn tlck-sec" data-a="recusar">Recusar n\u00e3o essenciais</button>' +
      '<button type="button" class="tlck-btn tlck-primario" data-a="aceitar">Aceitar todos</button></div>' +
      '<button type="button" class="tlck-link" data-a="personalizar">Personalizar prefer\u00eancias</button>';
    barra.addEventListener('click', function (ev) {
      var a = ev.target && ev.target.getAttribute && ev.target.getAttribute('data-a');
      if (a === 'aceitar') { salvar(true, true); fecharTudo(); }
      else if (a === 'recusar') { salvar(false, false); fecharTudo(); }
      else if (a === 'personalizar') { abrirPainel(); }
    });
    document.body.appendChild(barra);
  }

  // ---------- painel de preferencias ----------
  function categoria(id, nome, desc, ligado, fixo) {
    return '<div class="tlck-cat"><div class="tlck-cat-topo"><span class="tlck-cat-nome" id="tlck-n-' + id + '">' + nome + '</span>' +
      (fixo ? '<span class="tlck-sempre">Sempre ativos</span>'
            : '<label class="tlck-switch"><input type="checkbox" id="tlck-c-' + id + '" aria-labelledby="tlck-n-' + id + '"' + (ligado ? ' checked' : '') + '><span></span></label>') +
      '</div><p>' + desc + '</p></div>';
  }

  function criarPainel() {
    fundo = el('div', { 'class': 'tlck tlck-fundo', hidden: '' });
    fundo.innerHTML =
      '<div class="tlck-modal" role="dialog" aria-modal="true" aria-labelledby="tlck-t2">' +
      '<button type="button" class="tlck-x" data-a="fechar" aria-label="Fechar">\u00d7</button>' +
      '<h2 id="tlck-t2">Prefer\u00eancias de cookies</h2>' +
      '<p>Escolha quais categorias de cookies voc\u00ea permite. Sua escolha vale por 12 meses neste navegador e pode ser alterada a qualquer momento pelo link \u201cPrefer\u00eancias de cookies\u201d no rodap\u00e9 do site.</p>' +
      categoria('nec', 'Necess\u00e1rios', 'Mant\u00eam o carrinho, o checkout, o login e a seguran\u00e7a do site funcionando. N\u00e3o podem ser desativados.', true, true) +
      categoria('ana', 'An\u00e1lise e desempenho', 'Nos ajudam a entender como o site \u00e9 usado (p\u00e1ginas mais vistas, tempo de visita) para corrigir problemas e melhorar a loja. Fornecedor: Google Analytics.', escolha ? escolha.analise : false, false) +
      categoria('mkt', 'Marketing e an\u00fancios', 'Medem a efic\u00e1cia dos nossos an\u00fancios e permitem mostrar ofertas relevantes para voc\u00ea em outros sites e redes sociais. Fornecedores: Google Ads e Meta (Facebook/Instagram).', escolha ? escolha.marketing : false, false) +
      '<div class="tlck-acoes">' +
      '<button type="button" class="tlck-btn tlck-sec" data-a="salvar">Salvar minhas escolhas</button>' +
      '<button type="button" class="tlck-btn tlck-primario" data-a="aceitar">Aceitar todos</button></div>' +
      '<p style="margin:14px 0 0;font-size:12.5px">Mais detalhes na <a href="/privacidade">Pol\u00edtica de privacidade</a>.</p></div>';
    fundo.addEventListener('click', function (ev) {
      if (ev.target === fundo) { fecharPainel(); return; }
      var a = ev.target && ev.target.getAttribute && ev.target.getAttribute('data-a');
      if (a === 'fechar') { fecharPainel(); }
      else if (a === 'aceitar') { salvar(true, true); fecharTudo(); }
      else if (a === 'salvar') {
        salvar(document.getElementById('tlck-c-ana').checked, document.getElementById('tlck-c-mkt').checked);
        fecharTudo();
      }
    });
    document.body.appendChild(fundo);
  }

  function abrirPainel() {
    ultimoFoco = document.activeElement;
    if (fundo) { fundo.parentNode.removeChild(fundo); fundo = null; } // recria com a escolha atual
    criarPainel();
    fundo.hidden = false;
    var primeiro = fundo.querySelector('.tlck-x');
    if (primeiro) { primeiro.focus(); }
  }

  function fecharPainel() {
    if (fundo) { fundo.hidden = true; }
    if (ultimoFoco && ultimoFoco.focus && document.contains(ultimoFoco)) { try { ultimoFoco.focus(); } catch (e) {} }
  }

  function fecharTudo() {
    if (barra) { barra.hidden = true; }
    if (fundo) { fundo.hidden = true; }
  }

  // Esc fecha o painel; Tab fica preso dentro dele
  document.addEventListener('keydown', function (ev) {
    if (!fundo || fundo.hidden) { return; }
    if (ev.key === 'Escape') { fecharPainel(); return; }
    if (ev.key === 'Tab') {
      var itens = fundo.querySelectorAll('button, a[href], input:not([disabled])');
      if (!itens.length) { return; }
      var ini = itens[0], fim = itens[itens.length - 1];
      if (ev.shiftKey && document.activeElement === ini) { fim.focus(); ev.preventDefault(); }
      else if (!ev.shiftKey && document.activeElement === fim) { ini.focus(); ev.preventDefault(); }
    }
  });

  // Link "Preferencias de cookies" no rodape de qualquer pagina
  function linkNoRodape() {
    var alvo = document.querySelector('.footer-bottom span');
    if (!alvo || document.getElementById('tlck-rodape')) { return; }
    var b = el('button', { type: 'button', id: 'tlck-rodape', 'class': 'tlck-rodape-link' }, 'Prefer\u00eancias de cookies');
    b.onclick = function () { abrirPainel(); };
    alvo.appendChild(b);
  }

  // Reabre pelo link da Politica de privacidade
  window.tlAbrirCookies = function () { abrirPainel(); };

  function iniciar() {
    injetarCSS();
    linkNoRodape();
    if (!escolha) { criarBarra(); }
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', iniciar); }
  else { iniciar(); }
})();
