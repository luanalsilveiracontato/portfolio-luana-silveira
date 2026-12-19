/* =====================================================================
   PAINEL DA LUANA
   1. Confere a sessão   2. Ferramentas   3. Banco   4. Janelas
   5. As cinco abas      6. Início
   ===================================================================== */
(async () => {
"use strict";

/* ========== 1. SESSÃO: sem login, nada aparece ========== */
const LOGIN = "../login/";
if (!window.supabase || !window.BANCO || !BANCO.pronto) { location.replace(LOGIN); return; }
const sb = supabase.createClient(BANCO.url, BANCO.chave);
let sessao = null;
try { sessao = (await sb.auth.getSession()).data.session; } catch (e) { /* sem sessão */ }
if (!sessao) { location.replace(LOGIN); return; }
let semResposta = false;
try {
  const { error } = await sb.auth.getUser();
  if (error) {
    if (error.status === 401 || error.status === 403 || error.name === "AuthSessionMissingError") {
      await sb.auth.signOut({ scope: "local" }); location.replace(LOGIN); return;
    }
    semResposta = true;
  }
} catch (e) { semResposta = true; }
// Só a senha não basta: sem o código de 6 números, volta para o login. O banco faz a mesma exigência
try {
  const { data } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if (!data || data.currentLevel !== "aal2") { location.replace(LOGIN); return; }
} catch (e) { location.replace(LOGIN); return; }
sb.auth.onAuthStateChange((evento) => { if (evento === "SIGNED_OUT") location.replace(LOGIN); });

/* ========== 2. FERRAMENTAS ========== */
const $ = (s, pai = document) => pai.querySelector(s);
const $$ = (s, pai = document) => [...pai.querySelectorAll(s)];
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const limpo = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const reais = (v) => (Number(v) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const numero = (v) => (Number(v) || 0).toLocaleString("pt-BR");

const DESENHOS = {
  portfolio: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M10 9l5 3-5 3z"/>',
  marcas: '<path d="M4 20V9l8-5 8 5v11M4 20h16M9 20v-5h6v5"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  campanhas: '<path d="M4 10v4h3l8 4V6L7 10zM18.500 9.500a4 4 0 0 1 0 5M8 14l1 6h2l-.700-4.800"/>',
  checklist: '<path d="M4 6l1.500 1.500L8 5M4 12l1.500 1.500L8 11M4 18l1.500 1.500L8 17M12 6h8M12 12h8M12 18h8"/>',
  olho: '<path d="M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="2.800"/>',
  olhoFechado: '<path d="M4 4l16 16M9.500 5.800A10 10 0 0 1 12 5.500c6.400 0 10 6.500 10 6.500a17 17 0 0 1-3 3.700M6.200 7.300A16.500 16.500 0 0 0 2 12s3.600 6.500 10 6.500a10 10 0 0 0 4.300-1"/>',
  editar: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>',
  apagar: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  alca: '<path d="M8 6h.010M8 12h.010M8 18h.010M16 6h.010M16 12h.010M16 18h.010" stroke-width="3"/>',
  estrela: '<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/>',
  zap: '<path d="M3 21l1.700-5A8.500 8.500 0 1 1 8 19.300z"/>',
  baixar: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M4 20h16"/>',
  mais: '<path d="M12 5v14M5 12h14"/>', fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
  esquerda: '<path d="M15 5l-7 7 7 7"/>', direita: '<path d="M9 5l7 7-7 7"/>', baixo: '<path d="M6 9l6 6 6-6"/>'
};
const icone = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${DESENHOS[n]}</svg>`;
const redondo = (acao, desenho, rotulo, extra = "") => `<button class="redondo" type="button" data-acao="${acao}" ${extra} aria-label="${esc(rotulo)}" title="${esc(rotulo)}">${icone(desenho)}</button>`;
const pilula = (texto, cor = "") => `<span class="pilula ${cor}">${esc(texto)}</span>`;
const selo = (linha) => linha.exemplo ? '<span class="pilula exemplo">exemplo</span>' : "";
const vazio = (texto) => `<p class="vazio">${esc(texto)}</p>`;

/* Datas sempre no formato 2026-12-31, no horário de quem está usando */
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const hoje = () => iso(new Date());
const deIso = (t) => { const [a, m, d] = String(t).slice(0, 10).split("-").map(Number); return new Date(a, m - 1, d); };
const somaDias = (t, n) => { const d = deIso(t); d.setDate(d.getDate() + n); return iso(d); };
const distancia = (t) => { const a = deIso(t), b = deIso(hoje()); return Math.round((Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) - Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())) / 864e5); };
const dataCurta = (t) => t ? deIso(t).toLocaleDateString("pt-BR") : "";

/* Só deixa passar endereço de site ou de arquivo do próprio portfólio */
const endereco = (u) => {
  u = String(u ?? "").trim();
  if (/^https?:\/\//i.test(u)) return u;
  return /^[\w-]+\/[\w./-]+$/.test(u) ? "../" + u : "";
};
const linkCompleto = (u) => { u = String(u ?? "").trim(); return /^(www\.)?[\w-]+(\.[\w-]+)+(\/|$)/i.test(u) && !/^https?:/i.test(u) ? "https://" + u : u; };
const perfil = (a) => { const n = String(a ?? "").trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").split(/[/?]/)[0]; return /^[\w.]+$/.test(n) ? n : ""; };
const zap = (t) => { let n = String(t ?? "").replace(/\D/g, "").replace(/^0+/, ""); if (n.length === 10 || n.length === 11) n = "55" + n; return n.length >= 12 && n.length <= 15 ? "https://wa.me/" + n : ""; };

let tempoRecado;
function recado(texto, erro = false) {
  const el = $("#recado"); el.textContent = texto; el.className = erro ? "erro" : ""; el.hidden = false;
  clearTimeout(tempoRecado); tempoRecado = setTimeout(() => { el.hidden = true; }, erro ? 7000 : 2600);
}

/* CSV para o Excel em português: ponto e vírgula e a marca que preserva os acentos.
   O espaço antes de = + - @ impede o Excel de tratar o texto como fórmula. */
function baixaCsv(nome, colunas, linhas) {
  const celula = (v) => { let t = String(v ?? "").replace(/\r?\n/g, " "); if (/^[=+\-@\t]/.test(t)) t = " " + t; return `"${t.replace(/"/g, '""')}"`; };
  const texto = "\ufeff" + [colunas.map((c) => c[0]), ...linhas.map((l) => colunas.map((c) => c[1](l)))].map((l) => l.map(celula).join(";")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([texto], { type: "text/csv;charset=utf-8" }));
  a.download = `${nome}-${hoje()}.csv`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* ========== 3. BANCO: se faltar tabela ou campo, avisa e continua ========== */
const CAMPOS = {
  videos: ["id", "titulo", "link", "nicho", "formato", "marca", "destaque", "capa", "grupo", "ordem", "visivel", "exemplo"],
  marcas: ["id", "nome", "instagram", "email", "telefone", "situacao", "obs", "ultimo_contato", "exemplo"],
  calendario: ["id", "titulo", "marca", "tipo", "data", "status", "exemplo"],
  campanhas: ["id", "campanha", "cliente", "tipo", "status", "qtd", "valor", "prazo", "pagamento", "ativa", "favorita", "exemplo"],
  marcados: ["chave"],
  visitas: ["id", "data", "pagina", "origem"]
};
const dados = Object.fromEntries(Object.keys(CAMPOS).map((t) => [t, []]));
const avisos = new Map();
const RODE = "Rode o banco.sql de novo no Supabase para corrigir.";

const campoQueFalta = (erro, t) => {
  if (erro.code === "42703") return (erro.message.match(/column (?:"?\w+"?\.)?"?(\w+)"? does not exist/) || [])[1];
  if (erro.code === "PGRST204") return (erro.message.match(/the '(\w+)' column/) || [])[1];
  return null;
};
function avisaErro(t, erro) {
  if (erro.code === "PGRST205" || erro.code === "42P01") avisos.set(t, `Falta a tabela "${t}" no banco. ${RODE} O resto do painel funciona normalmente.`);
  else if (erro.code === "42501") avisos.set(t, `O banco não deu acesso à tabela "${t}". Confira se o e-mail dentro do banco.sql é o mesmo do seu login.`);
  else avisos.set(t, `Não consegui carregar "${t}" agora. Confira a internet e atualize a página.`);
}
function avisaCampo(t, campo) { avisos.set(`${t}.${campo}`, `Falta o campo "${campo}" na tabela "${t}". ${RODE}`); }

async function carrega(t) {
  let campos = [...CAMPOS[t]], linhas = [], pulo = 0;
  for (let voltas = 0; voltas < 200; voltas++) {
    let busca = sb.from(t).select(campos.join(","));
    if (t === "visitas" && campos.includes("data")) busca = busca.gte("data", deIso(somaDias(hoje(), -13)).toISOString());
    const chave = t === "marcados" ? "chave" : "id";
    let resposta;
    try { resposta = await busca.order(chave).range(pulo, pulo + 999); } catch (e) { resposta = { error: { message: String(e) } }; }
    if (resposta.error) {
      const falta = campoQueFalta(resposta.error, t);
      if (falta && campos.includes(falta) && falta !== chave) { avisaCampo(t, falta); campos = campos.filter((c) => c !== falta); continue; }
      avisaErro(t, resposta.error); break;
    }
    linhas = linhas.concat(resposta.data || []);
    if ((resposta.data || []).length < 1000) break;
    pulo += 1000;
  }
  dados[t] = linhas;
}

/* Grava uma ou várias linhas. Campo que não existe no banco é pulado, com aviso. */
async function grava(t, linha, id) {
  const lista = Array.isArray(linha);
  let copia = lista ? linha.map((l) => ({ ...l })) : { ...linha };
  for (let voltas = 0; voltas < 15; voltas++) {
    const q = id ? sb.from(t).update(copia).eq("id", id) : sb.from(t).insert(copia);
    const { data, error } = await q.select();
    if (!error) {
      if (id && !data.length) throw new Error("nada mudou");
      return lista ? data : data[0];
    }
    const falta = campoQueFalta(error, t);
    if (!falta) throw error;
    avisaCampo(t, falta); mostraAvisos();
    (lista ? copia : [copia]).forEach((l) => delete l[falta]);
  }
  throw new Error("campos demais faltando");
}
const explicaErro = (e) => e.code === "23514" ? "O banco não aceitou um dos valores. Confira o formulário."
  : e.code === "42501" ? "O banco não deixou gravar. Confira se o e-mail do banco.sql é o do seu login."
  : e.code === "PGRST205" || e.code === "42P01" ? `Esta tabela não existe no banco. ${RODE}`
  : e.code === "PGRST303" || e.status === 401 ? "Sua sessão venceu. Saia e entre de novo."
  : "Não consegui salvar. Confira a internet e tente de novo.";

async function salva(t, linha, id) {
  const nova = await grava(t, linha, id);
  const i = dados[t].findIndex((l) => l.id === nova.id);
  if (i >= 0) dados[t][i] = nova; else dados[t].push(nova);
  return nova;
}
async function mudaRapido(t, linha, mudanca) {
  const antes = { ...linha }; Object.assign(linha, mudanca); desenha();
  try { await grava(t, mudanca, linha.id); } catch (e) { Object.assign(linha, antes); desenha(); recado(explicaErro(e), true); }
}
async function apaga(t, linha) {
  const { data, error } = await sb.from(t).delete().eq("id", linha.id).select("id");
  if (error || !data.length) throw error || new Error("nada apagado");
  dados[t] = dados[t].filter((l) => l.id !== linha.id);
}
const acha = (t, id) => dados[t].find((l) => String(l.id) === String(id));
const reaisDe = (t) => dados[t].filter((l) => !l.exemplo);

function mostraAvisos() {
  $("#avisos").innerHTML = [...avisos.values()].map((a) => `<p class="faixa-aviso">${esc(a)}</p>`).join("");
}

/* ========== 4. JANELAS ========== */
const janela = $("#janela"), pergunta = $("#pergunta");
const topoJanela = (titulo) => `<div class="topo-janela"><h2>${titulo}</h2>${redondo("fecha-janela", "fechar", "Fechar")}</div>`;
function abreJanela(html) { janela.innerHTML = html; if (!janela.open) janela.showModal(); janela.scrollTop = 0; }

function confirma(texto, sim = "Apagar", perigo = true) {
  return new Promise((ok) => {
    pergunta.innerHTML = `<p>${esc(texto)}</p><div class="acoes-janela"><span class="sep"></span><button class="botao claro" type="button" value="nao">Cancelar</button><button class="botao ${perigo ? "perigo" : ""}" type="button" value="sim">${esc(sim)}</button></div>`;
    let resposta = false;
    $$("button", pergunta).forEach((b) => { b.onclick = () => { resposta = b.value === "sim"; pergunta.close(); }; });
    pergunta.onclose = () => ok(resposta);
    pergunta.showModal();
  });
}

function campoHtml(c, v) {
  const obrig = c.obrig ? "required" : "", id = "f-" + c.n;
  if (c.tipo === "caixa") return `<label class="caixa larga"><input type="checkbox" name="${c.n}" ${v ? "checked" : ""}> ${esc(c.r)}</label>`;
  let entrada;
  if (c.tipo === "escolha") entrada = `<select id="${id}" name="${c.n}">${c.op.map((o) => `<option ${o === v ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
  else if (c.tipo === "longo") entrada = `<textarea id="${id}" name="${c.n}">${esc(v)}</textarea>`;
  else entrada = `<input id="${id}" name="${c.n}" type="${c.tipo || "text"}" value="${esc(v)}" ${obrig} ${c.extra || ""} ${c.lista ? `list="l-${c.n}"` : ""}>${c.lista ? `<datalist id="l-${c.n}">${[...new Set(c.lista)].filter(Boolean).map((o) => `<option value="${esc(o)}">`).join("")}</datalist>` : ""}`;
  return `<div class="campo ${c.larga ? "larga" : ""}"><label for="${id}">${esc(c.r)}</label>${entrada}${c.dica ? `<small>${esc(c.dica)}</small>` : ""}</div>`;
}

function abreForm({ titulo, tabela, campos, linha, prepara, depois }) {
  abreJanela(`${topoJanela(esc(titulo))}
    ${linha.exemplo ? '<p class="faixa-aviso" style="margin-bottom:1rem">Esta é a linha de exemplo. Se você salvar com os seus dados, ela vira uma linha de verdade.</p>' : ""}
    <form novalidate><div class="formulario">${campos.map((c) => campoHtml(c, linha[c.n])).join("")}</div>
    <p class="faixa-aviso erro" data-erro role="alert" style="margin-top:1rem" hidden></p>
    <div class="acoes-janela">${linha.id ? '<button class="botao perigo" type="button" data-apagar>Apagar</button>' : ""}<span class="sep"></span><button class="botao claro" type="button" data-acao="fecha-janela">Cancelar</button><button class="botao" type="submit">Salvar</button></div></form>`);
  const form = $("form", janela), aviso = $("[data-erro]", form), botao = $("[type=submit]", form);
  const erro = (t) => { aviso.textContent = t; aviso.hidden = !t; if (t) aviso.scrollIntoView({ block: "nearest" }); };
  form.onsubmit = async (e) => {
    e.preventDefault(); erro("");
    const novo = {};
    for (const c of campos) {
      const el = form.elements[c.n], v = c.tipo === "caixa" ? el.checked : el.value.trim();
      if (c.obrig && !v) { erro(`Preencha o campo ${c.r}.`); el.focus(); return; }
      if (c.tipo !== "caixa" && !el.checkValidity()) { erro(`Confira o campo ${c.r}.`); el.focus(); return; }
      novo[c.n] = c.tipo === "caixa" ? v : c.tipo === "date" ? v || null : c.tipo === "number" ? Math.max(0, Math.round(Number(v) || 0)) : v;
    }
    const problema = prepara && prepara(novo, form);
    if (problema) { erro(problema); return; }
    if (linha.exemplo) novo.exemplo = false;
    botao.disabled = true;
    try { await salva(tabela, novo, linha.id); janela.close(); desenha(); recado("Salvo"); if (depois) depois(novo); }
    catch (e2) { erro(explicaErro(e2)); botao.disabled = false; }
  };
  const bApaga = $("[data-apagar]", form);
  if (bApaga) bApaga.onclick = async () => { if (await pedeApagar(tabela, linha)) janela.close(); };
  if (!linha.id) setTimeout(() => { const p = $("input, select", form); if (p) p.focus(); }, 30);
  return form;
}
async function pedeApagar(t, linha) {
  if (!await confirma(`Apagar "${linha.titulo || linha.nome || linha.campanha}"? Não dá para desfazer.`)) return false;
  try { await apaga(t, linha); desenha(); recado("Apagado"); return true; }
  catch (e) { recado("Não consegui apagar. Confira a internet e tente de novo.", true); return false; }
}

/* ========== 5. AS ABAS ========== */
const estado = {
  aba: "portfolio", sub: "lista", mes: hoje().slice(0, 7), tipo: "todos",
  buscaMarca: "", situacao: "Todas", buscaCampanha: "", filtroCampanha: "Todas",
  ordena: "prazo", sentido: 1, roteiro: "", revisao: new Set(), abertos: new Set()
};
const pilulas = (acao, opcoes, atual) => `<div class="pilulas">${opcoes.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<button type="button" data-acao="${acao}" data-v="${esc(v)}" aria-pressed="${v === atual}">${esc(t)}</button>`; }).join("")}</div>`;
const listaDeMarcas = () => [...dados.marcas, ...dados.campanhas.map((c) => ({ nome: c.cliente }))].filter((m) => !m.exemplo).map((m) => m.nome);

/* ---------- PORTFÓLIO ---------- */
const doSite = () => typeof TRABALHOS !== "undefined" ? TRABALHOS : [];
const ordenaVideos = () => dados.videos.sort((a, b) => (a.ordem || 0) - (b.ordem || 0) || a.id - b.id);
const contagem = (lista, campo) => { const m = new Map(); lista.forEach((l) => { const k = l[campo]; if (k) m.set(k, (m.get(k) || 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1]); };

function telaPortfolio() {
  const dias = Array.from({ length: 14 }, (_, i) => somaDias(hoje(), i - 13));
  const porDia = new Map(dias.map((d) => [d, 0]));
  dados.visitas.forEach((v) => { if (!v.data) return; const d = iso(new Date(v.data)); if (porDia.has(d)) porDia.set(d, porDia.get(d) + 1); });
  const total = [...porDia.values()].reduce((a, b) => a + b, 0), maior = Math.max(1, ...porDia.values());
  const origens = contagem(dados.visitas, "origem"), noAr = reaisDe("videos").filter((v) => v.visivel), nichos = contagem(noAr, "nicho");
  const somaOrigens = origens.reduce((a, o) => a + o[1], 0) || 1;
  const faltaTrazer = !reaisDe("videos").length && doSite().length && !avisos.has("videos");
  ordenaVideos();

  $("#acoes").innerHTML = `<button class="botao" type="button" data-acao="novo-video">${icone("mais")} <span>Adicionar<span class="some-cel"> vídeo</span></span></button>`;
  $("#tela").innerHTML = `
  <dl class="cartao faixa-numeros" style="--n:5">
    <div><dt>Visitas em 14 dias</dt><dd>${numero(total)}</dd></div>
    <div><dt>Visitas hoje</dt><dd>${numero(porDia.get(hoje()))}</dd></div>
    <div><dt>Vídeos no ar</dt><dd>${numero(noAr.length)}</dd></div>
    <div><dt>Nicho mais forte</dt><dd>${nichos.length ? `${esc(nichos[0][0])}<small>${plural(nichos[0][1], "vídeo", "vídeos")}</small>` : "Ainda não tem"}</dd></div>
    <div><dt>De onde mais vêm</dt><dd>${origens.length ? esc(origens[0][0]) : "Ainda não tem"}</dd></div>
  </dl>
  <div class="duas">
    <section class="cartao"><div class="topo"><h2>Visitas nos últimos 14 dias</h2></div>
      ${total ? `<div class="grafico">${dias.map((d) => { const n = porDia.get(d), dia = deIso(d); return `<button class="dia" type="button" aria-label="${dia.toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}: ${plural(n, "visita", "visitas")}"><span class="dica"><b>${plural(n, "visita", "visitas")}</b> em ${dia.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}</span><span class="barra" style="height:${n ? Math.max(4, Math.round(n / maior * 130)) : 0}px"></span><span class="base"></span><span class="rot">${dia.getDate()}/${dia.getMonth() + 1}</span></button>`; }).join("")}</div>`
      : vazio("Quando as pessoas começarem a visitar o seu portfólio, aqui aparece uma barra para cada dia, com o número de visitas.")}</section>
    <section class="cartao"><div class="topo"><h2>Por onde chegaram</h2></div>
      ${origens.length ? `<ul class="origens">${origens.slice(0, 6).map(([o, n]) => `<li><span>${esc(o)}</span><b>${numero(n)}</b><i style="--p:${Math.round(n / somaOrigens * 100)}%"></i></li>`).join("")}</ul>`
      : vazio("Aqui vai aparecer se a pessoa veio do Instagram, do Google, do WhatsApp ou digitou o endereço.")}</section>
  </div>
  <section class="cartao"><div class="topo"><h2>Meus vídeos</h2><span class="fraco">Arraste pela alcinha para mudar a ordem</span></div>
    ${faltaTrazer ? `<div class="faixa-aviso" style="margin-bottom:1rem">Seu site já mostra ${doSite().length} vídeos, que ainda não estão aqui. Traga todos primeiro: assim que o painel tiver um vídeo visível, o site passa a mostrar só os do painel.<br><button class="botao" style="margin-top:.7rem" type="button" data-acao="trazer-videos">Trazer os vídeos do meu site</button></div>` : ""}
    ${dados.videos.length ? `<div class="rola"><table><thead><tr><th><span class="so-leitor">Ordem</span></th><th>Vídeo</th><th>Nicho</th><th>Formato</th><th>Destaque</th><th><span class="so-leitor">Ações</span></th></tr></thead><tbody id="linhas-videos">
      ${dados.videos.map((v) => { const capa = endereco(v.capa), link = endereco(v.link); return `<tr data-id="${v.id}" class="${v.visivel ? "" : "escondido"}"><td><button class="redondo alca" type="button" aria-label="Mover ${esc(v.titulo)}. Use as setas para cima e para baixo" title="Arraste para mudar a ordem">${icone("alca")}</button></td>
        <td class="some"><div style="display:flex;align-items:center;gap:.7rem;min-width:200px">${capa && !/\.mp4$/i.test(capa) ? `<img class="capinha" src="${esc(capa)}" alt="" loading="lazy">` : '<span class="capinha"></span>'}<div><button class="texto-botao" type="button" data-acao="edita-video" data-id="${v.id}">${esc(v.titulo)}</button>${selo(v)}<br>${v.marca ? `<span class="fraco">${esc(v.marca)}</span> ` : ""}${link ? `<a href="${esc(link)}" target="_blank" rel="noopener">assistir</a>` : ""}</div></div></td>
        <td class="some junto">${esc(v.nicho)}</td><td class="some">${esc(v.formato)}</td><td class="some">${esc(v.destaque)}</td>
        <td class="junto num">${redondo("olho", v.visivel ? "olho" : "olhoFechado", v.visivel ? "Esconder do site" : "Mostrar no site", `data-id="${v.id}" aria-pressed="${!!v.visivel}"`)}${redondo("edita-video", "editar", "Editar", `data-id="${v.id}"`)}${redondo("apaga-video", "apagar", "Apagar", `data-id="${v.id}"`)}</td></tr>`; }).join("")}</tbody></table></div>` : vazio("Nenhum vídeo ainda. Clique em Adicionar para colocar o primeiro.")}
  </section>`;
}

function formVideo(v) {
  const nichos = typeof NICHOS !== "undefined" ? NICHOS : [];
  abreForm({
    titulo: v.id ? "Editar vídeo" : "Adicionar vídeo", tabela: "videos", linha: v,
    campos: [
      { n: "titulo", r: "Título", obrig: true, larga: true },
      { n: "link", r: "Link do vídeo", obrig: true, larga: true, dica: "Link do Instagram, TikTok, YouTube ou de um arquivo .mp4." },
      { n: "capa", r: "Link da capa", larga: true, dica: "Imagem vertical. Sem capa, o site mostra um fundo na sua cor." },
      { n: "marca", r: "Marca", lista: listaDeMarcas().concat(dados.videos.map((x) => x.marca)) },
      { n: "nicho", r: "Nicho", obrig: true, lista: nichos.concat(dados.videos.map((x) => x.nicho)) },
      { n: "formato", r: "Formato", lista: dados.videos.map((x) => x.formato), dica: "Ex: Review, Storytelling" },
      { n: "destaque", r: "Destaque", dica: "Ex: 2,4M views" },
      { n: "grupo", r: "Subdivisão do nicho", larga: true, lista: dados.videos.map((x) => x.grupo), dica: "Se quiser. Ex: Looks, dentro de Moda." },
      { n: "visivel", r: "Mostrar no site", tipo: "caixa" }
    ],
    prepara: (n) => {
      n.link = linkCompleto(n.link); n.capa = linkCompleto(n.capa);
      if (!endereco(n.link)) return "O link do vídeo precisa começar com https://";
      if (n.capa && !endereco(n.capa)) return "O link da capa precisa começar com https://";
      const igual = nichos.find((x) => limpo(x) === limpo(n.nicho)); if (igual) n.nicho = igual;
      if (!v.id) n.ordem = Math.max(0, ...dados.videos.map((x) => x.ordem || 0)) + 1;
    }
  });
}
async function trazVideos(botao) {
  if (botao) botao.disabled = true;
  const base = Math.max(0, ...dados.videos.map((x) => x.ordem || 0));
  const novos = doSite().map((t, i) => ({ titulo: `${t.marca}: ${t.titulo}`, link: t.link, nicho: t.nicho, formato: t.titulo, marca: t.marca, destaque: "", capa: t.capa, grupo: t.grupo || "", ordem: base + i + 1, visivel: true, exemplo: false }));
  try { const r = await grava("videos", novos); dados.videos.push(...r); desenha(); recado(`${r.length} vídeos trazidos do seu site`); return true; }
  catch (e) { recado(explicaErro(e), true); if (botao) botao.disabled = false; return false; }
}

/* Arrastar com mouse ou dedo, e setas do teclado na alcinha */
async function salvaOrdem() {
  const ids = $$("#linhas-videos tr").map((l) => l.dataset.id), mudou = [];
  ids.forEach((id, i) => { const v = acha("videos", id); if (v && v.ordem !== i + 1) { mudou.push([v, v.ordem]); v.ordem = i + 1; } });
  if (!mudou.length) return;
  try {
    for (let i = 0; i < mudou.length; i += 8) await Promise.all(mudou.slice(i, i + 8).map(([v]) => grava("videos", { ordem: v.ordem }, v.id)));
    recado("Ordem salva");
  } catch (e) { await carrega("videos"); desenha(); recado("Não consegui salvar a ordem. Confira a internet e tente de novo.", true); }
}
document.addEventListener("pointerdown", (e) => {
  const alca = e.target.closest(".alca"); if (!alca || e.button) return;
  e.preventDefault(); alca.focus();
  const linha = alca.closest("tr"), corpo = linha.parentNode; linha.classList.add("arrastando");
  alca.setPointerCapture(e.pointerId);
  const move = (m) => {
    if (m.clientY < 70) scrollBy(0, -14); else if (m.clientY > innerHeight - 70) scrollBy(0, 14);
    const meio = (l) => { const r = l.getBoundingClientRect(); return r.top + r.height / 2; };
    let vizinha;
    while ((vizinha = linha.previousElementSibling) && m.clientY < meio(vizinha)) corpo.insertBefore(vizinha, linha.nextSibling);
    while ((vizinha = linha.nextElementSibling) && m.clientY > meio(vizinha)) corpo.insertBefore(vizinha, linha);
  };
  const solta = () => { alca.removeEventListener("pointermove", move); linha.classList.remove("arrastando"); salvaOrdem(); };
  alca.addEventListener("pointermove", move);
  alca.addEventListener("lostpointercapture", solta, { once: true });
});
let tempoOrdem;
document.addEventListener("keydown", (e) => {
  const alca = e.target.closest && e.target.closest(".alca"); if (!alca || !/^Arrow(Up|Down)$/.test(e.key)) return;
  e.preventDefault(); const linha = alca.closest("tr"), cima = e.key === "ArrowUp", vizinha = cima ? linha.previousElementSibling : linha.nextElementSibling;
  if (!vizinha) return;
  linha.parentNode.insertBefore(cima ? linha : vizinha, cima ? vizinha : linha); alca.focus();
  clearTimeout(tempoOrdem); tempoOrdem = setTimeout(salvaOrdem, 500);
});

/* ---------- MARCAS ---------- */
const SITUACOES = { Lead: "c-azul", Conversando: "c-ambar", Cliente: "c-verde", Parada: "" };
const marcasFiltradas = () => {
  const b = limpo(estado.buscaMarca).trim();
  return dados.marcas.filter((m) => (estado.situacao === "Todas" || m.situacao === estado.situacao) && (!b || [m.nome, m.instagram, m.email].some((x) => limpo(x).includes(b))))
    .sort((a, b2) => b2.id - a.id);
};
function telaMarcas() {
  $("#acoes").innerHTML = `<button class="botao" type="button" data-acao="nova-marca">${icone("mais")} <span>Adicionar<span class="some-cel"> marca</span></span></button>`;
  $("#tela").innerHTML = `<div class="filtros"><input type="search" data-busca="buscaMarca" aria-label="Buscar marca" placeholder="Buscar nome, @ ou e-mail" value="${esc(estado.buscaMarca)}">${pilulas("situacao", ["Todas", ...Object.keys(SITUACOES)], estado.situacao)}<span class="sep"></span><button class="botao claro" type="button" data-acao="baixa-marcas">${icone("baixar")} Baixar</button></div><section class="cartao" id="lista"></section>`;
  listaMarcas();
}
function listaMarcas() {
  const l = marcasFiltradas();
  $("#lista").innerHTML = l.length ? `<div class="rola"><table><thead><tr><th>Marca</th><th>Instagram</th><th>E-mail</th><th>Telefone</th><th>Situação</th><th>Observação</th><th>Último contato</th></tr></thead><tbody>
    ${l.map((m) => { const p = perfil(m.instagram), z = zap(m.telefone); return `<tr data-abre="marca" data-id="${m.id}"><td><button class="texto-botao" type="button" data-acao="edita-marca" data-id="${m.id}">${esc(m.nome)}</button>${selo(m)}</td>
      <td>${p ? `<a href="https://www.instagram.com/${esc(p)}/" target="_blank" rel="noopener">@${esc(p)}</a>` : esc(m.instagram)}</td>
      <td>${esc(m.email)}</td><td class="junto">${esc(m.telefone)} ${z ? `<a class="redondo" href="${z}" target="_blank" rel="noopener" aria-label="Abrir WhatsApp de ${esc(m.nome)}" title="Abrir no WhatsApp">${icone("zap")}</a>` : ""}</td>
      <td>${m.situacao ? pilula(m.situacao, SITUACOES[m.situacao]) : ""}</td><td><div class="curta" title="${esc(m.obs)}">${esc(m.obs)}</div></td><td class="junto">${dataCurta(m.ultimo_contato)}</td></tr>`; }).join("")}</tbody></table></div>`
    : vazio(dados.marcas.length ? "Nenhuma marca com esse filtro." : "Nenhuma marca ainda. Quem preencher o formulário do seu site aparece aqui como Lead.");
}
function formMarca(m) {
  abreForm({ titulo: m.id ? "Editar marca" : "Adicionar marca", tabela: "marcas", linha: m, campos: [
    { n: "nome", r: "Marca", obrig: true }, { n: "situacao", r: "Situação", tipo: "escolha", op: Object.keys(SITUACOES) },
    { n: "instagram", r: "Instagram" }, { n: "email", r: "E-mail", tipo: "email" },
    { n: "telefone", r: "Telefone com DDD", tipo: "tel" }, { n: "ultimo_contato", r: "Último contato", tipo: "date" },
    { n: "obs", r: "Observação", tipo: "longo", larga: true }],
    prepara: (n) => { const p = perfil(n.instagram); if (p) n.instagram = "@" + p; } });
}

/* ---------- CALENDÁRIO ---------- */
const TIPOS_DIA = { gravar: ["Gravar", "c-rosa"], editar: ["Editar", "c-roxo"], postar: ["Postar", "c-azul"], prazo: ["Prazo de campanha", "c-ambar"] };
const entregue = (c) => c.status === "Entregue";
function itensDoCalendario() {
  const l = dados.calendario.filter((i) => i.data).map((i) => ({ id: i.id, tipo: i.tipo, data: String(i.data).slice(0, 10), titulo: i.titulo, marca: i.marca, feito: i.status === "feito", exemplo: i.exemplo }));
  dados.campanhas.forEach((c) => { if (c.prazo) l.push({ id: c.id, tipo: "prazo", data: String(c.prazo).slice(0, 10), titulo: c.campanha, marca: c.cliente, feito: entregue(c), exemplo: c.exemplo }); });
  return l.filter((i) => estado.tipo === "todos" || i.tipo === estado.tipo).sort((a, b) => a.data.localeCompare(b.data) || a.feito - b.feito);
}
const abreItem = (i) => `data-acao="${i.tipo === "prazo" ? "edita-campanha" : "edita-dia"}" data-id="${i.id}"`;
const rotuloItem = (i) => (i.tipo === "prazo" ? "Prazo: " : "") + i.titulo;
function telaCalendario() {
  const primeiro = deIso(estado.mes + "-01"), inicio = somaDias(estado.mes + "-01", -((primeiro.getDay() + 6) % 7));
  const ultimo = new Date(primeiro.getFullYear(), primeiro.getMonth() + 1, 0).getDate();
  const casas = Math.ceil(((primeiro.getDay() + 6) % 7 + ultimo) / 7) * 7, itens = itensDoCalendario();
  const porDia = new Map(); itens.forEach((i) => porDia.set(i.data, [...(porDia.get(i.data) || []), i]));
  const atras = itens.filter((i) => !i.feito && i.data < hoje());
  const nome = primeiro.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  $("#acoes").innerHTML = `<button class="botao" type="button" data-acao="novo-dia" data-d="${hoje()}">${icone("mais")} Adicionar</button>`;
  $("#tela").innerHTML = `<div class="filtros">${redondo("mes", "esquerda", "Mês anterior", 'data-v="-1"')}<h2 style="min-width:9.5rem;text-align:center">${esc(nome[0].toUpperCase() + nome.slice(1))}</h2>${redondo("mes", "direita", "Próximo mês", 'data-v="1"')}<button class="botao claro" type="button" data-acao="este-mes">Este mês</button><span class="sep"></span>${pilulas("tipo", [["todos", "Todos"], ["gravar", "Gravar"], ["editar", "Editar"], ["postar", "Postar"]], estado.tipo)}</div>
  <div class="mes">${["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((d) => `<div class="semana">${d}</div>`).join("")}
  ${Array.from({ length: casas }, (_, n) => { const d = somaDias(inicio, n), l = porDia.get(d) || [], dia = deIso(d), nomeDia = dia.toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
    return `<div class="casa ${d.slice(0, 7) === estado.mes ? "" : "fora"} ${d === hoje() ? "hoje" : ""}" data-dia="${d}"><button class="d" type="button" data-acao="toca-dia" data-d="${d}" aria-label="${nomeDia}${l.length ? ", " + plural(l.length, "item", "itens") : ""}">${dia.getDate()}</button><button class="mais-dia" type="button" data-acao="novo-dia" data-d="${d}" aria-label="Adicionar em ${nomeDia}">+</button>
    ${l.slice(0, 3).map((i) => `<button class="item-dia ${TIPOS_DIA[i.tipo]?.[1] || ""} ${i.feito ? "feito" : ""}" type="button" ${abreItem(i)} title="${esc(rotuloItem(i))}">${esc(rotuloItem(i))}</button>`).join("")}${l.length > 3 ? `<button class="mais-itens" type="button" data-acao="ver-dia" data-d="${d}">+${l.length - 3} mais</button>` : ""}</div>`; }).join("")}</div>
  <div class="legenda">${Object.values(TIPOS_DIA).map(([t, c]) => pilula(t, c)).join("")}</div>
  <section class="cartao" style="margin-top:1rem"><div class="topo"><h2>Ficou pra trás</h2></div>${atras.length ? `<ul class="lista-dia">${atras.map((i) => { const n = -distancia(i.data); return `<li>${linhaDia(i)}${pilula(`há ${plural(n, "dia", "dias")}`, "c-vermelho")}</li>`; }).join("")}</ul>` : vazio("Nada atrasado. O que passar do dia sem ser feito aparece aqui.")}</section>`;
}
const linhaDia = (i) => `${i.tipo === "prazo" ? "" : `<input type="checkbox" data-feito="${i.id}" ${i.feito ? "checked" : ""} aria-label="Marcar ${esc(i.titulo)} como feito">`}<button class="texto-botao" type="button" ${abreItem(i)}>${esc(i.titulo)}</button>${selo(i)}${i.marca ? `<span class="fraco">${esc(i.marca)}</span>` : ""}${pilula(...(TIPOS_DIA[i.tipo] || [i.tipo]))}`;
function verDia(d) {
  const l = itensDoCalendario().filter((i) => i.data === d);
  abreJanela(`${topoJanela(deIso(d).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }))}<ul class="lista-dia" data-dia-aberto="${d}">${l.map((i) => `<li>${linhaDia(i)}</li>`).join("")}</ul><div class="acoes-janela"><span class="sep"></span><button class="botao" type="button" data-acao="novo-dia" data-d="${d}">${icone("mais")} Adicionar neste dia</button></div>`);
}
function formDia(i) {
  abreForm({ titulo: i.id ? "Editar item" : "Adicionar no calendário", tabela: "calendario", linha: i, campos: [
    { n: "titulo", r: "O que é", obrig: true, larga: true }, { n: "tipo", r: "Tipo", tipo: "escolha", op: ["gravar", "editar", "postar"] }, { n: "data", r: "Data", tipo: "date", obrig: true },
    { n: "marca", r: "Marca", lista: listaDeMarcas() }, { n: "status", r: "Situação", tipo: "escolha", op: ["a fazer", "feito"] }] });
}

/* ---------- CAMPANHAS ---------- */
const FUNIL = ["Briefing", "Roteiro", "Aprovação Roteiro", "Gravação", "Edição", "Aprovado", "Entregue"];
const COR_STATUS = { Briefing: "", Roteiro: "c-azul", "Aprovação Roteiro": "c-ambar", Gravação: "c-rosa", Edição: "c-roxo", Aprovado: "c-verde", Entregue: "c-cheio" };
const COLUNAS = [
  ["favorita", "Favorita", (c) => c.favorita ? 0 : 1], ["campanha", "Campanha", (c) => limpo(c.campanha)], ["cliente", "Cliente", (c) => limpo(c.cliente) || null],
  ["tipo", "Tipo", (c) => limpo(c.tipo)], ["status", "Status", (c) => FUNIL.indexOf(c.status)], ["qtd", "Qtd", (c) => Number(c.qtd) || 0],
  ["valor", "Valor", (c) => Number(c.valor) || 0], ["prazo", "Prazo", (c) => c.prazo || null], ["pagamento", "Pagamento", (c) => c.pagamento === "pago" ? 1 : 0]
];
function campanhasFiltradas() {
  const b = limpo(estado.buscaCampanha).trim(), pega = COLUNAS.find((c) => c[0] === estado.ordena)[2];
  return dados.campanhas.filter((c) => (estado.filtroCampanha === "Todas" || (estado.filtroCampanha === "Ativas") === !!c.ativa) && (!b || [c.campanha, c.cliente].some((x) => limpo(x).includes(b))))
    .sort((x, y) => { const p = pega(x), q = pega(y); if (p === null || q === null) return (p === null) - (q === null) || x.id - y.id; return (p < q ? -1 : p > q ? 1 : 0) * estado.sentido || x.id - y.id; });
}
function avisoPrazo(c) {
  if (!c.prazo || entregue(c)) return "";
  const n = distancia(c.prazo);
  if (n < 0) return pilula(`atrasado ${plural(-n, "dia", "dias")}`, "c-vermelho");
  return n <= 3 ? pilula(n === 0 ? "vence hoje" : n === 1 ? "vence amanhã" : `vence em ${n} dias`, "c-ambar") : "";
}
function telaCampanhas() {
  const l = reaisDe("campanhas"), soma = (f) => l.filter(f).reduce((a, c) => a + (Number(c.valor) || 0), 0);
  const total = soma(() => true), videos = l.reduce((a, c) => a + (Number(c.qtd) || 0), 0);
  $("#acoes").innerHTML = `<button class="botao" type="button" data-acao="nova-campanha">${icone("mais")} <span>Adicionar<span class="some-cel"> campanha</span></span></button>`;
  $("#tela").innerHTML = `<dl class="cartao faixa-numeros" style="--n:4"><div><dt>Campanhas</dt><dd>${numero(l.length)}</dd></div><div><dt>Ativas</dt><dd>${numero(l.filter((c) => c.ativa).length)}</dd></div>
    <div><dt>Valor total</dt><dd>${reais(total)}<small>${videos ? `${reais(total / videos)} por vídeo, em média` : "A média por vídeo aparece aqui"}</small></dd></div>
    <div><dt>A receber</dt><dd>${reais(soma((c) => c.pagamento !== "pago"))}<small>${reais(soma((c) => c.pagamento === "pago"))} já recebido</small></dd></div></dl>
  <div class="filtros"><input type="search" data-busca="buscaCampanha" aria-label="Buscar campanha" placeholder="Buscar campanha ou cliente" value="${esc(estado.buscaCampanha)}">${pilulas("filtro-campanha", ["Todas", "Ativas", "Finalizadas"], estado.filtroCampanha)}<span class="sep"></span><button class="botao claro" type="button" data-acao="baixa-campanhas">${icone("baixar")} Baixar</button></div><section class="cartao" id="lista"></section>`;
  listaCampanhas();
}
function listaCampanhas() {
  const l = campanhasFiltradas();
  $("#lista").innerHTML = dados.campanhas.length ? `<div class="rola"><table><thead><tr>${COLUNAS.map(([k, t]) => { const a = estado.ordena === k; return `<th ${a ? `aria-sort="${estado.sentido > 0 ? "ascending" : "descending"}"` : ""} class="${k === "valor" || k === "qtd" ? "num" : ""}"><button type="button" data-acao="ordena" data-v="${k}" ${k === "favorita" ? 'aria-label="Ordenar por favorita"' : ""}>${k === "favorita" ? "★" : t}<span aria-hidden="true">${a ? (estado.sentido > 0 ? "↑" : "↓") : "↕"}</span></button></th>`; }).join("")}</tr></thead><tbody>
    ${l.map((c) => `<tr data-abre="campanha" data-id="${c.id}" class="${c.favorita ? "estrelada" : ""}"><td><button class="redondo estrela ${c.favorita ? "sim" : ""}" type="button" data-acao="estrela" data-id="${c.id}" aria-pressed="${!!c.favorita}" aria-label="Destacar ${esc(c.campanha)}" title="Destacar">${icone("estrela")}</button></td>
      <td><button class="texto-botao" type="button" data-acao="edita-campanha" data-id="${c.id}">${esc(c.campanha)}</button>${selo(c)}</td><td>${esc(c.cliente)}</td><td>${c.tipo ? pilula(c.tipo, c.tipo === "Publicidade" ? "c-roxo" : "c-rosa") : ""}</td><td>${c.status ? pilula(c.status, COR_STATUS[c.status]) : ""}</td>
      <td class="num">${numero(c.qtd)}</td><td class="num">${reais(c.valor)}</td><td class="junto">${dataCurta(c.prazo)} ${avisoPrazo(c)}</td><td>${pilula(c.pagamento === "pago" ? "Pago" : "Pendente", c.pagamento === "pago" ? "c-verde" : "c-ambar")}</td></tr>`).join("")}</tbody></table></div>${l.length ? "" : vazio("Nenhuma campanha com esse filtro.")}`
    : vazio("Nenhuma campanha ainda. Clique em Adicionar para colocar a primeira.");
}
function formCampanha(c) {
  const form = abreForm({ titulo: c.id ? "Editar campanha" : "Adicionar campanha", tabela: "campanhas",
    linha: { ...c, valor: c.valor == null ? "" : Number(c.valor).toLocaleString("pt-BR", { minimumFractionDigits: 2 }), prazo: c.prazo || "" }, campos: [
      { n: "campanha", r: "Campanha", obrig: true }, { n: "cliente", r: "Cliente", lista: listaDeMarcas() },
      { n: "tipo", r: "Tipo", tipo: "escolha", op: ["Conteúdo", "Publicidade"] }, { n: "status", r: "Status", tipo: "escolha", op: FUNIL },
      { n: "qtd", r: "Quantidade de vídeos", tipo: "number", extra: 'min="0" step="1"' }, { n: "valor", r: "Valor em R$", extra: 'inputmode="decimal"', dica: "Ex: 1.500,00" },
      { n: "prazo", r: "Prazo", tipo: "date" }, { n: "pagamento", r: "Pagamento", tipo: "escolha", op: ["pendente", "pago"] },
      { n: "ativa", r: "Campanha ativa", tipo: "caixa" }, { n: "favorita", r: "Destacar com estrela", tipo: "caixa" }],
    prepara: (n) => {
      const t = n.valor.replace(/[R$\s]/g, ""), v = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, "") : t;
      if (t && !/^\d+(\.\d{1,2})?$/.test(v)) return "Confira o valor. Escreva como 1.500,00";
      n.valor = Number(v) || 0;
    } });
  // Ao marcar como Entregue, a campanha sai das ativas. Dá para marcar de volta.
  form.elements.status.onchange = (e) => { form.elements.ativa.checked = e.target.value !== "Entregue"; };
}

/* ---------- CHECKLIST ---------- */
const B = window.Biblioteca || {};
const SUBS = [["lista", "Checklist do portfólio"], ["refs", "Referências de vídeo"], ["roteiros", "Roteiros"], ["ideias", "Ideias por nicho"], ["revisar", "Revisar meu roteiro"]];
const temMarca = (k) => dados.marcados.some((m) => m.chave === k);
const progresso = (n, t) => `<div class="progresso" role="img" aria-label="${n} de ${t} prontos"><i style="width:${t ? Math.round(n / t * 100) : 0}%"></i></div>`;
const gaveta = (id, cabeca, corpo) => `<details class="cartao" data-gaveta="${esc(id)}" ${estado.abertos.has(id) ? "open" : ""}><summary>${cabeca}${icone("baixo")}</summary><div class="dentro">${corpo}</div></details>`;
// Os textos da biblioteca já vêm com <b> e <em>, e o arquivo é fixo do projeto
const blocos = (l) => `<ol class="blocos">${(l || []).map((b) => `<li><span>${esc(b.t)}</span><div>${b.o}</div></li>`).join("")}</ol>`;
const itemMarca = (atributo, marcado, i) => `<li><label><input type="checkbox" ${atributo} ${marcado ? "checked" : ""}><span><b>${esc(i.t)}</b><span class="fraco">${esc(i.d)}</span></span></label></li>`;

function telaChecklist() {
  $("#acoes").innerHTML = "";
  const falta = { lista: "CHECKLIST", refs: "REFERENCIAS", roteiros: "TIPOS", ideias: "NICHOS", revisar: "REVISAO" }[estado.sub];
  const corpo = Array.isArray(B[falta]) ? { lista: subLista, refs: subRefs, roteiros: subRoteiros, ideias: subIdeias, revisar: subRevisar }[estado.sub]() : vazio("Não encontrei este conteúdo no arquivo js/biblioteca.js. As outras abas continuam funcionando.");
  $("#tela").innerHTML = `<div class="sub-abas">${pilulas("sub", SUBS, estado.sub)}</div>${corpo}`;
  if (estado.sub === "revisar" && $("#roteiro")) $("#roteiro").value = estado.roteiro;
  $$(".ref img").forEach((img) => { 
    // O YouTube nem sempre tem a capa vertical: tenta a comum e, sem nenhuma, fica o emoji
    const troca = () => { if (img.src.includes("oardefault")) img.src = img.src.replace("oardefault", "hqdefault"); else img.remove(); };
    img.onerror = troca; img.onload = () => { if (img.naturalWidth <= 120) troca(); };
    if (img.complete) img.naturalWidth ? img.onload() : troca();  });
}
function subLista() {
  const total = B.CHECKLIST.reduce((a, s) => a + s.itens.length, 0), feitos = B.CHECKLIST.reduce((a, s) => a + s.itens.filter((_, i) => temMarca(`${s.id}:${i}`)).length, 0);
  return `<section class="cartao"><div class="topo"><h2>Quanto já está pronto</h2><b>${feitos} de ${total}</b></div>${progresso(feitos, total)}</section>` + B.CHECKLIST.map((s) => {
    const n = s.itens.filter((_, i) => temMarca(`${s.id}:${i}`)).length;
    return gaveta("c-" + s.id, `<span aria-hidden="true">${s.emoji}</span><div><h3>${esc(s.nome)}</h3><span class="fraco">${esc(s.resumo)}</span></div><b class="junto">${n}/${s.itens.length}</b>${progresso(n, s.itens.length)}`,
      `<p class="porque">${esc(s.porque)}</p><ul class="itens">${s.itens.map((i, k) => itemMarca(`data-marca="${esc(s.id)}:${k}"`, temMarca(`${s.id}:${k}`), i)).join("")}</ul>`);
  }).join("");
}
const codigoVideo = (u) => (String(u).match(/(?:shorts\/|v=|youtu\.be\/)([\w-]{6,})/) || [])[1];
const subRefs = () => `<div class="refs">${B.REFERENCIAS.map((r, i) => { const c = codigoVideo(r.youtube); return `<button class="ref" type="button" data-acao="ver-ref" data-v="${i}"><span class="capa"><span aria-hidden="true">${r.emoji}</span>${c ? `<img src="https://i.ytimg.com/vi/${c}/oardefault.jpg" alt="" loading="lazy">` : ""}<em>${r.emoji} ${esc(r.duracao)}</em></span><b>${esc(r.titulo)}</b><small>${esc(r.estilo)} · ${esc(r.marca)}</small></button>`; }).join("")}</div>`;
function verRef(i) {
  const r = B.REFERENCIAS[i], link = endereco(r.youtube);
  abreJanela(`${topoJanela(`${r.emoji} ${esc(r.titulo)}`)}<div class="ficha"><p>${pilula(r.estilo, "c-rosa")} ${pilula(r.duracao)} ${pilula(r.marca)}</p>
    <h3>Gancho</h3><p>${esc(r.gancho)}</p><h3>Por que funciona</h3><p>${esc(r.porque)}</p><h3>O diferencial</h3><p>${esc(r.diferencial)}</p><h3>O erro comum</h3><p>${esc(r.erro)}</p><h3>Roteiro</h3>${blocos(r.roteiro)}</div>
    ${link ? `<div class="acoes-janela"><span class="sep"></span><a class="botao" href="${esc(link)}" target="_blank" rel="noopener">Assistir</a></div>` : ""}`);
}
const subRoteiros = () => B.TIPOS.map((t) => gaveta("t-" + t.id, `<span aria-hidden="true">${t.emoji}</span><div><h3>${esc(t.nome)}</h3><span class="fraco">${esc(t.duracao)}</span></div>`,
  `<p class="porque"><b>Quando usar.</b> ${esc(t.porque)}</p>${blocos(t.beats)}${(t.erros || []).length ? `<div class="ficha"><h3>Erros comuns</h3><ul>${t.erros.map((e) => `<li>${esc(e)}</li>`).join("")}</ul></div>` : ""}`)).join("");
const subIdeias = () => B.NICHOS.map((n) => gaveta("n-" + n.id, `<span aria-hidden="true">${n.emoji}</span><div><h3>${esc(n.nome)}</h3><span class="fraco">${plural(n.ideias.length, "ideia", "ideias")}</span></div>`,
  `<ul class="ideias">${n.ideias.map((i) => `<li><b>${esc(i.t)}</b><p>${esc(i.gancho)}</p></li>`).join("")}</ul>`)).join("");
function subRevisar() {
  const total = B.REVISAO.reduce((a, b) => a + b.itens.length, 0);
  return `<section class="cartao"><label class="campo"><span>Cole aqui o seu roteiro</span><textarea id="roteiro" style="min-height:180px"></textarea><small>Serve só para você conferir. O texto não é salvo e some quando você fecha a página.</small></label></section>
  <section class="cartao"><div class="topo"><h2>Conferido</h2><span><b>${estado.revisao.size} de ${total}</b> &nbsp;<button class="texto-botao" type="button" data-acao="limpa-revisao">Recomeçar</button></span></div>${progresso(estado.revisao.size, total)}</section>
  ${B.REVISAO.map((b, x) => `<section class="cartao"><h2>${b.emoji} ${esc(b.bloco)}</h2><ul class="itens" style="margin-top:.6rem">${b.itens.map((i, y) => itemMarca(`data-revisa="${x}:${y}"`, estado.revisao.has(`${x}:${y}`), i)).join("")}</ul></section>`).join("")}`;
}
async function marca(chave, sim) {
  const antes = dados.marcados;
  dados.marcados = sim ? [...antes, { chave }] : antes.filter((m) => m.chave !== chave);
  desenha(); const foco = $(`[data-marca="${CSS.escape(chave)}"]`); if (foco) foco.focus();
  const { error } = sim ? await sb.from("marcados").upsert({ chave }, { onConflict: "chave", ignoreDuplicates: true }) : await sb.from("marcados").delete().eq("chave", chave);
  if (error) { dados.marcados = sim ? dados.marcados.filter((m) => m.chave !== chave) : [...dados.marcados, { chave }]; desenha(); recado(explicaErro(error), true); }
}

/* ========== 6. INÍCIO ========== */
const ABAS = { portfolio: ["Portfólio", telaPortfolio], marcas: ["Marcas", telaMarcas], calendario: ["Calendário", telaCalendario], campanhas: ["Campanhas", telaCampanhas], checklist: ["Checklist Portfólio", telaChecklist] };
function desenha() {
  const [titulo, tela] = ABAS[estado.aba];
  $("#titulo").textContent = titulo; document.title = `${titulo} | Painel`;
  $$("#menu button").forEach((b) => { if (b.dataset.v === estado.aba) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  // Se uma aba der problema, só ela mostra o aviso. O resto continua.
  try { tela(); } catch (e) { console.error(e); $("#acoes").innerHTML = ""; $("#tela").innerHTML = '<p class="faixa-aviso erro">Esta aba encontrou um dado que não soube mostrar. As outras continuam funcionando.</p>'; }
  mostraAvisos();
}
const fechaMenu = () => document.body.classList.remove("menu-aberto");
function vaiPara(aba) { estado.aba = ABAS[aba] ? aba : "portfolio"; history.replaceState(null, "", "#" + estado.aba); fechaMenu(); desenha(); scrollTo(0, 0); }

const novoVideo = async () => {
  if (avisos.has("videos")) return recado("A lista de vídeos não carregou. Resolva o aviso do topo antes de adicionar.", true);
  if (!reaisDe("videos").length && doSite().length && await confirma(`Seu site já tem ${doSite().length} vídeos que não estão no painel. Se você adicionar um antes de trazer os outros, o site vai mostrar só ele.`, "Trazer todos agora", false)) { if (!await trazVideos()) return; }
  else if (!reaisDe("videos").length && doSite().length) return;
  formVideo({ visivel: true });
};
const ACOES = {
  sair: async () => { try { await sb.auth.signOut(); } catch (e) { /* sai mesmo assim */ } location.replace(LOGIN); },
  "abre-menu": () => { document.body.classList.add("menu-aberto"); $("#menu button").focus(); }, "fecha-menu": fechaMenu,
  aba: (b) => vaiPara(b.dataset.v), "fecha-janela": () => janela.close(),
  "novo-video": novoVideo, "edita-video": (b) => formVideo(acha("videos", b.dataset.id)), "apaga-video": (b) => pedeApagar("videos", acha("videos", b.dataset.id)),
  olho: (b) => { const v = acha("videos", b.dataset.id); if (v.exemplo) return recado("A linha de exemplo não aparece no site. Edite com os seus dados primeiro."); mudaRapido("videos", v, { visivel: !v.visivel }); },
  "trazer-videos": (b) => trazVideos(b),
  "nova-marca": () => formMarca({ situacao: "Lead" }), "edita-marca": (b) => formMarca(acha("marcas", b.dataset.id)),
  situacao: (b) => { estado.situacao = b.dataset.v; desenha(); },
  "baixa-marcas": () => baixaCsv("marcas", [["Marca", (m) => m.nome], ["Instagram", (m) => m.instagram], ["E-mail", (m) => m.email], ["Telefone", (m) => m.telefone], ["Situação", (m) => m.situacao], ["Observação", (m) => m.obs], ["Último contato", (m) => dataCurta(m.ultimo_contato)]], reaisDe("marcas")),
  mes: (b) => { const d = deIso(estado.mes + "-01"); d.setMonth(d.getMonth() + Number(b.dataset.v)); estado.mes = iso(d).slice(0, 7); desenha(); },
  "este-mes": () => { estado.mes = hoje().slice(0, 7); desenha(); }, tipo: (b) => { estado.tipo = b.dataset.v; desenha(); },
  "novo-dia": (b) => formDia({ data: b.dataset.d, tipo: TIPOS_DIA[estado.tipo] ? estado.tipo : "gravar", status: "a fazer" }),
  "toca-dia": (b) => tocaDia(b.dataset.d), "ver-dia": (b) => verDia(b.dataset.d), "edita-dia": (b) => formDia(acha("calendario", b.dataset.id)),
  "nova-campanha": () => formCampanha({ tipo: "Conteúdo", status: "Briefing", qtd: 1, pagamento: "pendente", ativa: true }), "edita-campanha": (b) => formCampanha(acha("campanhas", b.dataset.id)),
  estrela: (b) => { const c = acha("campanhas", b.dataset.id); mudaRapido("campanhas", c, { favorita: !c.favorita }); },
  ordena: (b) => { if (estado.ordena === b.dataset.v) estado.sentido *= -1; else { estado.ordena = b.dataset.v; estado.sentido = 1; } listaCampanhas(); $(`th [data-v="${estado.ordena}"]`).focus(); },
  "filtro-campanha": (b) => { estado.filtroCampanha = b.dataset.v; desenha(); },
  "baixa-campanhas": () => baixaCsv("campanhas", [["Campanha", (c) => c.campanha], ["Cliente", (c) => c.cliente], ["Tipo", (c) => c.tipo], ["Status", (c) => c.status], ["Quantidade", (c) => c.qtd], ["Valor", (c) => (Number(c.valor) || 0).toFixed(2).replace(".", ",")], ["Prazo", (c) => dataCurta(c.prazo)], ["Pagamento", (c) => c.pagamento], ["Ativa", (c) => c.ativa ? "sim" : "não"]], reaisDe("campanhas")),
  sub: (b) => { estado.sub = b.dataset.v; desenha(); }, "ver-ref": (b) => verRef(b.dataset.v), "limpa-revisao": () => { estado.revisao.clear(); estado.roteiro = ""; desenha(); }
};
// No celular os itens do dia são pequenos: tocar no dia com itens abre a lista dele
const tocaDia = (d) => matchMedia("(max-width: 640px)").matches && itensDoCalendario().some((i) => i.data === d) ? verDia(d) : ACOES["novo-dia"]({ dataset: { d } });

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-acao]");
  if (b) { const f = ACOES[b.dataset.acao]; if (f) f(b); return; }
  if (e.target.closest("a, input, label, button, dialog, summary")) return;
  const linha = e.target.closest("tr[data-abre]"); if (linha && !String(getSelection())) return ACOES["edita-" + linha.dataset.abre](linha);
  const casa = e.target.closest(".casa"); if (casa) tocaDia(casa.dataset.dia);
});
document.addEventListener("input", (e) => {
  const campo = e.target.dataset.busca;
  if (campo) { estado[campo] = e.target.value; (campo === "buscaMarca" ? listaMarcas : listaCampanhas)(); }
  if (e.target.id === "roteiro") estado.roteiro = e.target.value;
});
document.addEventListener("change", async (e) => {
  const { marca: chave, revisa, feito } = e.target.dataset;
  if (chave) marca(chave, e.target.checked);
  if (revisa) { e.target.checked ? estado.revisao.add(revisa) : estado.revisao.delete(revisa); desenha(); const f = $(`[data-revisa="${revisa}"]`); if (f) f.focus(); }
  if (feito) { const aberto = $("[data-dia-aberto]", janela); await mudaRapido("calendario", acha("calendario", feito), { status: e.target.checked ? "feito" : "a fazer" }); if (janela.open && aberto) verDia(aberto.dataset.diaAberto); }
});
document.addEventListener("toggle", (e) => { const g = e.target.dataset && e.target.dataset.gaveta; if (g) e.target.open ? estado.abertos.add(g) : estado.abertos.delete(g); }, true);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") fechaMenu(); });
addEventListener("hashchange", () => { const a = location.hash.slice(1); if (ABAS[a] && a !== estado.aba) vaiPara(a); });

const grupo = (nome, abas) => `<p class="secao">${nome}</p>${abas.map((a) => `<button type="button" data-acao="aba" data-v="${a}">${icone(a)} ${a === "checklist" ? "Checklist" : ABAS[a][0]}</button>`).join("")}`;
$("#menu").innerHTML = grupo("meu site", ["portfolio", "marcas"]) + grupo("minha rotina", ["calendario", "campanhas", "checklist"]);
$("#meu-email").textContent = sessao.user.email || "";
if (semResposta) avisos.set("rede", "O banco não respondeu agora. Confira a internet e atualize a página.");
estado.aba = ABAS[location.hash.slice(1)] ? location.hash.slice(1) : "portfolio";
$("#tela").innerHTML = '<p class="fraco">Carregando...</p>';
document.documentElement.classList.remove("conferindo");
await Promise.all(Object.keys(CAMPOS).map(carrega));
desenha();
})();
