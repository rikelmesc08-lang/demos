/* Motor comum dos sites de demonstração: catálogo, opções, carrinho e pedido.
   Cada site define window.CONFIG e window.PRODUTOS antes de carregar este arquivo. */
(function () {
  "use strict";
  var C = window.CONFIG || {};
  var P = window.PRODUTOS || [];
  var KEY = "carrinho-" + (C.slug || "demo");
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var brl = function (v) { return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  /* ---------- textos fixos vindos do CONFIG ---------- */
  $$("[data-rodape]").forEach(function (el) { el.textContent = C.rodape || "Site de demonstração"; });
  $$("[data-ano]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
  // CASHBACK VELTORYXA: liga/desliga pelo CONFIG.cashback
  $$("[data-cashback]").forEach(function (el) { el.hidden = !C.cashback; });

  /* ---------- contato: WhatsApp confirmado ou Ligar + Instagram ---------- */
  function waLink(texto) {
    return "https://wa.me/" + C.whatsapp + (texto ? "?text=" + encodeURIComponent(texto) : "");
  }
  function igLink() { return "https://ig.me/m/" + C.instagram; }
  function contatos() { $$("[data-contato]").forEach(function (a) {
    var msg = a.getAttribute("data-msg") || (itens.length ? mensagem() : (C.msgPadrao || ""));
    if (C.whatsapp) { a.href = waLink(msg); }
    else { a.href = igLink(); var l = a.querySelector("[data-rotulo]"); if (l) l.textContent = "Chamar no Instagram"; }
    a.target = "_blank"; a.rel = "noopener";
  }); }
  $$("[data-so-sem-whats]").forEach(function (el) { el.hidden = !!C.whatsapp; });
  /* refaz o link na hora do toque, para pegar campos preenchidos sem evento de digitação */
  ["pointerdown", "focusin", "click"].forEach(function (ev) {
    document.addEventListener(ev, function (e) { if (e.target.closest && e.target.closest("[data-contato]")) contatos(); }, true);
  });

  /* ---------- catálogo ---------- */
  var grade = $("#grade");
  var filtroAtual = "Todos";
  /* opção com acréscimo: escreva "Nome (+R$ 1,00)" e o valor entra no preço do item */
  function extra(o) { var m = /\(\+R\$\s*([\d.,]+)\)/.exec(o || ""); return m ? Number(m[1].replace(/\./g, "").replace(",", ".")) : 0; }
  /* preço por tamanho: precos:{P:220, M:280} no produto; o cartão mostra "a partir de" */
  function precoDe(p, tam) { return p.precos ? (tam != null && p.precos[tam] != null ? p.precos[tam] : null) : p.preco; }
  function menor(p) { var v = Object.keys(p.precos).map(function (k) { return p.precos[k]; }); return Math.min.apply(null, v); }
  function precoTxt(p) { if (p.precos) return "A partir de " + brl(menor(p)); return p.preco == null ? "Consultar" : brl(p.preco); }
  function render() {
    if (!grade) return;
    var lista = P.filter(function (p) { return filtroAtual === "Todos" || p.cat === filtroAtual || (p.tags || []).indexOf(filtroAtual) > -1; });
    grade.innerHTML = lista.map(function (p, i) {
      return '<article class="card revela' + (p.img ? "" : " sem-img") + '" style="--d:' + (i % 6) * 70 + 'ms">' +
        '<button class="card-btn" data-abrir="' + p.id + '" aria-label="Ver ' + esc(p.nome) + '">' +
        (p.img ? '<div class="card-img"><img src="' + p.img + '" alt="' + esc(p.nome) + '" loading="lazy" width="600" height="750">' +
        (p.selo ? '<span class="selo">' + esc(p.selo) + "</span>" : "") + "</div>" : (p.selo ? '<span class="selo">' + esc(p.selo) + "</span>" : "")) +
        '<div class="card-info"><h3>' + esc(p.nome) + '</h3><p class="preco">' + precoTxt(p) + "</p>" +
        (p.resumo ? '<p class="resumo">' + esc(p.resumo) + "</p>" : "") +
        '<span class="card-cta">Escolher <span aria-hidden="true">→</span></span></div></button></article>';
    }).join("");
    observa();
  }
  var filtros = $("#filtros");
  if (filtros) {
    var cats = ["Todos"].concat(C.categorias || []);
    filtros.innerHTML = cats.map(function (c) { return '<button class="chip' + (c === "Todos" ? " ativo" : "") + '" data-cat="' + esc(c) + '">' + esc(c) + "</button>"; }).join("");
    filtros.addEventListener("click", function (e) {
      var b = e.target.closest("[data-cat]"); if (!b) return;
      filtroAtual = b.getAttribute("data-cat");
      $$(".chip", filtros).forEach(function (x) { x.classList.toggle("ativo", x === b); });
      render();
    });
  }

  /* ---------- folha do produto ---------- */
  var folha = $("#folha");
  var atual = null, escolha = {};
  function abrirProduto(id) {
    atual = P.filter(function (p) { return p.id === id; })[0]; if (!atual) return;
    escolha = { tamanho: (atual.tamanhos || [])[0] || null, cor: (atual.cores || [])[0] || null, qtd: atual.min || 1 };
    var grupo = function (rot, chave, ops) {
      if (!ops || !ops.length) return "";
      return '<fieldset class="ops"><legend>' + rot + "</legend>" + ops.map(function (o, i) {
        return '<button type="button" class="op' + (i === 0 ? " ativo" : "") + '" data-op="' + chave + '" data-v="' + esc(o) + '">' + esc(o) + "</button>";
      }).join("") + "</fieldset>";
    };
    $("#folha-corpo").className = atual.img ? "" : "sem-img";
    $("#folha-corpo").innerHTML =
      (atual.img ? '<div class="folha-img"><img src="' + atual.img + '" alt="' + esc(atual.nome) + '"></div>' : "") +
      '<div class="folha-info"><p class="folha-cat">' + esc(atual.cat) + '</p><h3>' + esc(atual.nome) + '</h3>' +
      '<p class="preco grande" id="preco-folha">' + (atual.precos ? brl(precoDe(atual, escolha.tamanho)) : precoTxt(atual)) + "</p>" +
      (atual.desc ? '<p class="desc">' + esc(atual.desc) + "</p>" : "") +
      grupo(C.rotuloTamanho || "Tamanho", "tamanho", atual.tamanhos) +
      grupo(C.rotuloCor || "Cor", "cor", atual.cores) +
      '<div class="qtd-linha"><span>Quantidade</span><div class="qtd"><button type="button" data-q="-1" aria-label="Diminuir">−</button><output id="q">' + escolha.qtd + '</output><button type="button" data-q="1" aria-label="Aumentar">+</button></div></div>' +
      (atual.min > 1 ? '<p class="nota-min">Pedido mínimo: ' + atual.min + ' unidades</p>' : "") +
      '<button class="btn btn-cheio largo" id="add">Adicionar ao pedido</button></div>';
    abrir(folha);
  }
  if (folha) {
    folha.addEventListener("click", function (e) {
      var op = e.target.closest("[data-op]");
      if (op) { escolha[op.getAttribute("data-op")] = op.getAttribute("data-v"); $$('[data-op="' + op.getAttribute("data-op") + '"]', folha).forEach(function (x) { x.classList.toggle("ativo", x === op); }); if (atual.precos) $("#preco-folha").textContent = brl(precoDe(atual, escolha.tamanho)); }
      var q = e.target.closest("[data-q]");
      if (q) { escolha.qtd = Math.max(atual.min || 1, Math.min(atual.max || 99, escolha.qtd + Number(q.getAttribute("data-q")) * (atual.passo || 1))); $("#q").textContent = escolha.qtd; }
      if (e.target.closest("#add")) { var pb = precoDe(atual, escolha.tamanho); adicionar({ id: atual.id, cat: atual.cat, nome: atual.nome, preco: pb == null ? null : pb + extra(escolha.tamanho) + extra(escolha.cor), tamanho: escolha.tamanho, cor: escolha.cor, qtd: escolha.qtd, min: atual.min || 1, passo: atual.passo || 1, max: atual.max || 99 }); fechar(folha); }
    });
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-abrir]"); if (a) abrirProduto(a.getAttribute("data-abrir"));
    if (e.target.closest("[data-fechar]")) { fechar(e.target.closest(".painel")); }
    if (e.target.closest("[data-carrinho]")) abrir($("#carrinho"));
  });

  /* ---------- painéis ---------- */
  var ultimoFoco = null;
  function abrir(el) { if (!el) return; ultimoFoco = document.activeElement; el.classList.add("aberto"); el.setAttribute("aria-hidden", "false"); document.body.classList.add("travado"); var f = el.querySelector("button, input, select, textarea"); if (f) setTimeout(function () { f.focus(); }, 60); }
  function fechar(el) { if (!el) return; el.classList.remove("aberto"); el.setAttribute("aria-hidden", "true"); if (!$(".painel.aberto")) document.body.classList.remove("travado"); if (ultimoFoco) ultimoFoco.focus(); }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") $$(".painel.aberto").forEach(fechar); });

  /* ---------- carrinho ---------- */
  var itens = [];
  try { itens = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { itens = []; }
  function salvar() { try { localStorage.setItem(KEY, JSON.stringify(itens)); } catch (e) {} }
  function chave(i) { return [i.id, i.nome, i.tamanho, i.cor, i.obs].join("|"); }
  function adicionar(novo) {
    var ex = itens.filter(function (i) { return chave(i) === chave(novo); })[0];
    if (ex) ex.qtd = Math.min(novo.max || 99, ex.qtd + novo.qtd); else itens.push(novo);
    salvar(); pinta(); avisa("Adicionado: " + novo.nome);
    var b = $(".fab-carrinho"); if (b) { b.classList.remove("pulo"); void b.offsetWidth; b.classList.add("pulo"); }
  }
  window.adicionarAoPedido = adicionar;
  function totais() {
    var t = 0, consultar = 0, n = 0;
    itens.forEach(function (i) { n += i.qtd; if (i.preco == null) consultar++; else t += i.preco * i.qtd; });
    return { t: t, consultar: consultar, n: n };
  }
  function detalhe(i) {
    var d = [];
    if (i.tamanho) d.push((C.rotuloTamanho || "Tamanho") + ": " + i.tamanho);
    if (i.cor) d.push((C.rotuloCor || "Cor") + ": " + i.cor);
    if (i.obs) d.push(i.obs);
    return d.join(" · ");
  }
  function pinta() {
    var tt = totais();
    $$("[data-contagem]").forEach(function (el) { el.textContent = tt.n; el.hidden = tt.n === 0; });
    var lista = $("#itens"); if (!lista) return;
    if (!itens.length) { lista.innerHTML = '<p class="vazio">Seu pedido está vazio. Escolha algo no ' + (C.nomeCatalogo || "catálogo") + ".</p>"; }
    else lista.innerHTML = itens.map(function (i, k) {
      return '<div class="item"><div class="item-txt"><strong>' + esc(i.nome) + "</strong>" +
        (detalhe(i) ? "<small>" + esc(detalhe(i)) + "</small>" : "") +
        "<small>" + (i.preco == null ? "Preço: consultar" : brl(i.preco) + " cada · " + brl(i.preco * i.qtd)) + "</small></div>" +
        '<div class="item-acoes"><div class="qtd pequena"><button data-mais="' + k + '" data-d="-1" aria-label="Diminuir">−</button><output>' + i.qtd + '</output><button data-mais="' + k + '" data-d="1" aria-label="Aumentar">+</button></div>' +
        '<button class="remover" data-remover="' + k + '">Remover</button></div></div>';
    }).join("");
    var tot = $("#total");
    if (tot) tot.innerHTML = itens.length ? (tt.t > 0 ? brl(tt.t) : "") + (tt.consultar ? (tt.t > 0 ? " <small>+ " : "<small>") + tt.consultar + (tt.consultar > 1 ? " itens" : " item") + " a consultar</small>" : "") : brl(0);
    var fin = $("#finalizar"); if (fin) fin.disabled = !itens.length;
    contatos();
  }
  var lista = $("#itens");
  if (lista) lista.addEventListener("click", function (e) {
    var m = e.target.closest("[data-mais]");
    if (m) { var i = itens[Number(m.getAttribute("data-mais"))]; i.qtd = Math.min(i.max || 99, i.qtd + Number(m.getAttribute("data-d")) * (i.passo || 1)); if (i.qtd < (i.min || 1)) itens.splice(itens.indexOf(i), 1); salvar(); pinta(); }
    var r = e.target.closest("[data-remover]");
    if (r) { itens.splice(Number(r.getAttribute("data-remover")), 1); salvar(); pinta(); }
  });

  function mensagem() {
    var tt = totais(), nome = ($("#nome") || {}).value || "";
    var L = ["Olá, " + C.nome + "! Vim pelo site e " + (C.intencao || "quero fazer este pedido") + ":"];
    /* campos com data-topo (ex.: nome do pet) entram logo no começo da mensagem */
    $$("[data-campo][data-topo]").forEach(function (c) { if (c.value.trim()) L.push(c.getAttribute("data-campo") + ": " + c.value.trim()); });
    L.push("");
    itens.forEach(function (i, k) {
      L.push((k + 1) + ") " + (i.cat ? i.cat + ": " : "") + i.nome);
      if (detalhe(i)) L.push("   " + detalhe(i));
      L.push("   Qtd: " + i.qtd + (i.preco == null ? " · Preço: consultar" : " × " + brl(i.preco) + " = " + brl(i.preco * i.qtd)));
    });
    L.push("");
    L.push("Total: " + (tt.t > 0 ? brl(tt.t) : "a consultar") + (tt.consultar && tt.t > 0 ? " + " + tt.consultar + (tt.consultar > 1 ? " itens" : " item") + " a consultar" : ""));
    $$("[data-campo]:not([data-topo])").forEach(function (c) {
      var v = c.value;
      if (v && c.type === "date") v = v.split("-").reverse().join("/");
      if (v) L.push(c.getAttribute("data-campo") + ": " + v);
    });
    if (nome.trim()) L.push("Nome: " + nome.trim());
    return L.join("\n");
  }
  $$("#form-pedido input, #form-pedido select").forEach(function (c) { c.addEventListener("input", contatos); c.addEventListener("change", contatos); });
  var form = $("#form-pedido");
  if (form) form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!itens.length) return;
    var nome = $("#nome");
    if (!nome.value.trim()) { nome.focus(); nome.classList.add("erro"); avisa("Digite seu nome para enviar o pedido"); return; }
    nome.classList.remove("erro");
    var txt = mensagem();
    if (C.whatsapp) { window.open(waLink(txt), "_blank", "noopener"); }
    else {
      var ir = function () { window.open(igLink(), "_blank", "noopener"); };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { avisa("Pedido copiado! Cole na conversa do Instagram."); setTimeout(ir, 900); }, ir); else ir();
    }
  });

  /* ---------- aviso ---------- */
  var toast = $("#aviso"), tt0;
  function avisa(t) { if (!toast) return; toast.textContent = t; toast.classList.add("on"); clearTimeout(tt0); tt0 = setTimeout(function () { toast.classList.remove("on"); }, 2200); }

  /* ---------- animações ---------- */
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("visto"); io.unobserve(en.target); } });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }) : null;
  function observa() { $$(".revela:not(.visto)").forEach(function (el) { if (io) io.observe(el); else el.classList.add("visto"); }); }
  var topo = $(".topo");
  window.addEventListener("scroll", function () { if (topo) topo.classList.toggle("rolou", window.scrollY > 30); }, { passive: true });

  /* balão do botão flutuante */
  var balao = $(".balao");
  if (balao) {
    if (sessionStorage.getItem("balao-" + C.slug)) balao.remove();
    else {
      setTimeout(function () { balao.classList.add("on"); }, 3500);
      var x = balao.querySelector("button"); if (x) x.addEventListener("click", function () { balao.remove(); sessionStorage.setItem("balao-" + C.slug, "1"); });
    }
  }

  render(); pinta(); observa();
})();
