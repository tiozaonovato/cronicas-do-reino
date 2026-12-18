/* Crônicas do Reino — interface, estado da partida e salvamento no navegador. */
(function () {
  "use strict";

  const SAVE_KEY = "cronicas.save.v1";
  const CFG_KEY = "cronicas.config.v1";
  const $ = id => document.getElementById(id);
  const GM = window.GM, AI = window.AI;

  let save = null;          // partida atual
  let selectedClass = null; // classe escolhida na tela inicial
  let busy = false;

  // ---------- persistência ----------
  function loadConfig() {
    try { return JSON.parse(localStorage.getItem(CFG_KEY)) || { provider: "opencode" }; }
    catch (_) { return { provider: "opencode" }; }
  }
  function storeConfig(cfg) { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); }
  function loadSave() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY));
      return s && s.classId && GM.CLASSES[s.classId] ? s : null;
    } catch (_) { return null; }
  }
  function persist() {
    if (!save) return;
    save.updatedAt = Date.now();
    if (save.history.length > 200) save.history = save.history.slice(-200);
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  }

  // ---------- tela inicial ----------
  function renderHome() {
    const grid = $("class-grid");
    grid.innerHTML = "";
    Object.entries(GM.CLASSES).forEach(([id, c]) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "class-card" + (selectedClass === id ? " selected" : "");
      card.innerHTML = `<span class="class-icon">${c.icone}</span><span class="class-name">${c.nome}</span>`;
      card.addEventListener("click", () => { selectedClass = id; renderHome(); });
      grid.appendChild(card);
    });
    const c = GM.CLASSES[selectedClass];
    $("class-detail").innerHTML = c
      ? `<strong>${c.icone} ${c.nome}</strong> — ${c.descricao}<br><span class="muted">✔ ${c.pontos} &nbsp; ✖ ${c.limita}</span>`
      : "Selecione uma classe para ver seus talentos e limitações.";

    const existing = loadSave();
    const btnCont = $("btn-continue");
    btnCont.hidden = !existing;
    if (existing) {
      const cc = GM.CLASSES[existing.classId];
      btnCont.textContent = `📜 Continuar: ${existing.playerName} (${cc.nome})`;
    }
    const cfg = loadConfig();
    $("ai-status").textContent = cfg.provider === "opencode"
      ? "🤖 Mestre de IA: Qwen4 (OpenCode neste computador) — aventuras completas, sem chave de API."
      : (cfg.provider === "demo" || !cfg.apiKey
        ? "🎭 Modo demonstração ativo — configure uma chave de IA para aventuras completas narradas por IA."
        : "🤖 Mestre de IA: " + ({ openai: "OpenAI", gemini: "Gemini", anthropic: "Claude", compatible: "API compatível" }[cfg.provider] || cfg.provider));
  }

  function showHome() {
    $("screen-game").hidden = true;
    $("screen-home").hidden = false;
    renderHome();
  }

  // ---------- tela de jogo ----------
  function showGame() {
    $("screen-home").hidden = true;
    $("screen-game").hidden = false;
    const c = GM.CLASSES[save.classId];
    $("hero-icon").textContent = c.icone;
    $("hero-name").textContent = save.playerName + " — " + c.nome;
    $("log").innerHTML = "";
    save.history.forEach(h => addMsg(h.role, h.content));
    renderSidebar();
    setEnded(save.ended);
    $("action-input").focus();
  }

  function addMsg(role, text) {
    const div = document.createElement("div");
    div.className = "msg " + (role === "gm" ? "msg-gm" : role === "player" ? "msg-player" : "msg-system");
    if (role === "gm") {
      String(text).split(/\n{2,}/).forEach(par => {
        if (!par.trim()) return;
        const p = document.createElement("p");
        p.textContent = par.trim();
        div.appendChild(p);
      });
    } else {
      div.textContent = text;
    }
    $("log").appendChild(div);
    div.scrollIntoView({ behavior: "smooth", block: "end" });
  }

  function renderSidebar() {
    const e = save.estado;
    $("side-mission").textContent = e?.missao || "O destino ainda se revela…";
    $("side-objective").textContent = e?.objetivoAtual ? "→ " + e.objetivoAtual : "";
    $("side-location").textContent = e?.local || "—";
    const pv = e?.pv ?? 0, max = e?.pvMax || 1;
    $("hp-fill").style.width = Math.round(100 * pv / max) + "%";
    $("hp-fill").className = pv / max <= 0.3 ? "low" : "";
    $("hp-text").textContent = pv + " / " + max;
    const inv = $("side-inventory"); inv.innerHTML = "";
    (e?.inventario || []).forEach(i => { const li = document.createElement("li"); li.textContent = i; inv.appendChild(li); });
    const al = $("side-allies"); al.innerHTML = "";
    (e?.aliados || []).forEach(i => { const li = document.createElement("li"); li.textContent = i; al.appendChild(li); });
    if (!al.children.length) { const li = document.createElement("li"); li.className = "muted"; li.textContent = "Ninguém por enquanto."; al.appendChild(li); }
  }

  function setEnded(ended) {
    $("action-form").hidden = !!ended;
    if (ended) {
      $("end-icon").textContent = ended === "vitoria" ? "🏆" : "💀";
      $("end-title").textContent = ended === "vitoria" ? "Vitória!" : "Fim da Jornada";
      $("end-text").textContent = ended === "vitoria"
        ? "Sua missão foi cumprida. As crônicas do reino guardarão seu nome."
        : "Seu destino se selou. Mas toda lenda recomeça com um novo herói…";
      $("modal-end").hidden = false;
      prepararRelatorio();
    } else {
      $("modal-end").hidden = true;
    }
  }

  // ---------- estatísticas e relatório final ----------
  function trackStats(antes, depois, contouAcao) {
    const st = save.stats || (save.stats = { turnos: save.history.filter(h => h.role === "player").length, tempoAtivoMs: 0, ultimoTurnoEm: Date.now(), itensGanhos: 0, aliadosUnicos: [], locaisUnicos: [] });
    const agora = Date.now();
    st.tempoAtivoMs += Math.max(0, Math.min(agora - (st.ultimoTurnoEm || save.createdAt), 10 * 60 * 1000));
    st.ultimoTurnoEm = agora;
    if (contouAcao) st.turnos += 1;
    if (antes) {
      const invAntes = antes.inventario || [];
      ((depois && depois.inventario) || []).forEach(i => { if (!invAntes.includes(i)) st.itensGanhos += 1; });
    }
    ((depois && depois.aliados) || []).forEach(a => { if (!st.aliadosUnicos.includes(a)) st.aliadosUnicos.push(a); });
    if (depois && depois.local && !st.locaisUnicos.includes(depois.local)) st.locaisUnicos.push(depois.local);
  }

  function fmtTempo(ms) {
    const min = Math.round(ms / 60000);
    if (min < 60) return min + " min";
    return Math.floor(min / 60) + " h " + (min % 60) + " min";
  }

  // Partidas antigas (começadas antes da contagem): reconstrói o que dá para saber.
  function statsView() {
    if (save.stats) return save.stats;
    const c = GM.CLASSES[save.classId];
    const e = save.estado || {};
    return {
      turnos: save.history.filter(h => h.role === "player").length,
      tempoAtivoMs: null,
      itensGanhos: (e.inventario || []).filter(i => !c.ficha.inventario.includes(i)).length,
      aliadosUnicos: e.aliados || [],
      locaisUnicos: null
    };
  }

  let relBusy = false;
  async function prepararRelatorio() {
    if (save.report) { renderReport(); return; }
    if (relBusy) return;
    relBusy = true;
    $("end-loading").hidden = false;
    $("end-report").hidden = true;
    try { save.report = await AI.callReport(save, loadConfig()); }
    catch (_) { save.report = GM.fallbackReport(save); }
    relBusy = false;
    persist();
    if (save.ended) renderReport();
  }

  function renderReport() {
    const r = save.report || {};
    const st = statsView();
    const cards = [
      ["Resultado", save.ended === "vitoria" ? "🏆 Vitória" : "💀 Derrota"],
      ["Decisões tomadas", st.turnos != null ? st.turnos : save.history.filter(h => h.role === "player").length],
      ["Decisões boas", r.decisoesBoas != null ? r.decisoesBoas : "—"],
      ["Decisões ruins", r.decisoesRuins != null ? r.decisoesRuins : "—"],
      ["Tempo de jogo", st.tempoAtivoMs != null ? fmtTempo(st.tempoAtivoMs) : "—"],
      ["Itens conquistados", st.itensGanhos || 0],
      ["Aliados feitos", (st.aliadosUnicos || []).length],
      ["Locais visitados", st.locaisUnicos ? st.locaisUnicos.length : "—"]
    ];
    const grid = $("end-stats"); grid.innerHTML = "";
    cards.forEach(([lab, val]) => {
      const d = document.createElement("div");
      d.className = "stat-card";
      const n = document.createElement("div"); n.className = "stat-num"; n.textContent = val;
      const l = document.createElement("div"); l.className = "stat-label"; l.textContent = lab;
      d.appendChild(n); d.appendChild(l); grid.appendChild(d);
    });
    const ul = $("end-dicas"); ul.innerHTML = "";
    (r.dicas || []).forEach(t => { const li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
    $("end-resumo").textContent = r.resumoNarrado || (save.estado && save.estado.resumo) || "";
    $("end-report").hidden = false;
    $("end-loading").hidden = true;
  }

  function cronicaTexto() {
    const c = GM.CLASSES[save.classId];
    const r = save.report || {};
    const st = statsView();
    const L = [];
    L.push("CRÔNICAS DO REINO — a aventura de " + save.playerName + " (" + c.nome + ")");
    L.push("Resultado: " + (save.ended === "vitoria" ? "Vitória" : "Derrota"));
    L.push("Missão: " + ((save.estado && save.estado.missao) || ""));
    L.push("Início: " + new Date(save.createdAt).toLocaleString("pt-BR"));
    L.push("");
    L.push("===== A HISTÓRIA COMPLETA =====");
    save.history.forEach(h => {
      L.push("");
      L.push(h.role === "player" ? "VOCÊ: " + h.content : h.role === "gm" ? "MESTRE: " + h.content : "(" + h.content + ")");
    });
    L.push("");
    L.push("===== ESTATÍSTICAS DA AVENTURA =====");
    L.push("Decisões tomadas: " + (st.turnos != null ? st.turnos : save.history.filter(h => h.role === "player").length));
    L.push("Decisões boas: " + (r.decisoesBoas != null ? r.decisoesBoas : "—"));
    L.push("Decisões ruins: " + (r.decisoesRuins != null ? r.decisoesRuins : "—"));
    L.push("Tempo de jogo: " + (st.tempoAtivoMs != null ? fmtTempo(st.tempoAtivoMs) : "—"));
    L.push("Itens conquistados: " + (st.itensGanhos || 0));
    L.push("Aliados feitos: " + (st.aliadosUnicos || []).length + ((st.aliadosUnicos || []).length ? " (" + st.aliadosUnicos.join(", ") + ")" : ""));
    L.push("Locais visitados: " + (st.locaisUnicos ? st.locaisUnicos.length : "—"));
    L.push("");
    L.push("===== DICAS PARA A PRÓXIMA AVENTURA =====");
    (r.dicas || []).forEach(d => L.push("- " + d));
    L.push("");
    L.push("===== O RESUMÃO DO MESTRE =====");
    L.push(r.resumoNarrado || (save.estado && save.estado.resumo) || "");
    return L.join("\n");
  }

  function baixarCronica() {
    const blob = new Blob([cronicaTexto()], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cronica-" + (save.playerName || "aventureiro").replace(/[^\w\-]+/g, "-").toLowerCase() + ".txt";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  // ---------- turnos ----------
  async function sendTurn(actionText) {
    if (busy || save.ended) return;
    busy = true;
    $("btn-send").disabled = true;
    $("loading").hidden = false;
    const isFirst = save.history.length === 0;
    if (!isFirst) {
      save.history.push({ role: "player", content: actionText });
      addMsg("player", actionText);
    }
    try {
      const result = await AI.callTurn(save, actionText, loadConfig());
      trackStats(save.estado, result.estado, !isFirst);
      save.estado = result.estado;
      save.history.push({ role: "gm", content: result.narracao });
      save.ended = result.fim;
      if (result.fim) save.endedAt = Date.now();
      persist();
      addMsg("gm", result.narracao);
      renderSidebar();
      if (result.fim) setEnded(result.fim);
    } catch (err) {
      if (!isFirst) save.history.pop(); // devolve a ação ao campo para reenvio
      addMsg("system", "⚠️ " + err.message + (isFirst ? "" : " — sua ação foi devolvida ao campo; tente novamente."));
      if (!isFirst) $("action-input").value = actionText;
      persist();
    } finally {
      busy = false;
      $("btn-send").disabled = false;
      $("loading").hidden = true;
      $("action-input").focus();
    }
  }

  function newGame() {
    const existing = loadSave();
    if (existing && !existing.ended && !confirm("Já existe uma aventura em andamento. Começar outra vai apagá-la. Continuar?")) return;
    if (!selectedClass) { alert("Escolha uma classe primeiro."); return; }
    const name = ($("player-name").value || "").trim() || "Aventureiro";
    save = { version: 1, classId: selectedClass, playerName: name, createdAt: Date.now(), history: [], estado: null, ended: null };
    persist();
    showGame();
    sendTurn("(começar aventura)");
  }

  // ---------- modal de configuração ----------
  function openSettings() {
    const cfg = loadConfig();
    $("cfg-provider").value = cfg.provider || "demo";
    $("cfg-key").value = cfg.apiKey || "";
    $("cfg-model").value = cfg.model || "";
    $("cfg-baseurl").value = cfg.baseUrl || "";
    syncSettingsFields();
    $("modal-settings").hidden = false;
  }
  function syncSettingsFields() {
    const p = $("cfg-provider").value;
    $("cfg-api-fields").hidden = p === "demo" || p === "opencode";
    $("cfg-baseurl-wrap").hidden = p !== "compatible";
    $("cfg-model").placeholder = AI.DEFAULT_MODELS[p] || "nome-do-modelo";
  }

  // ---------- eventos ----------
  $("btn-new").addEventListener("click", newGame);
  $("btn-continue").addEventListener("click", () => { save = loadSave(); if (save) showGame(); });
  $("btn-settings").addEventListener("click", openSettings);
  $("btn-settings-game").addEventListener("click", openSettings);
  $("btn-menu").addEventListener("click", () => {
    if (busy) return;
    if (save && !save.ended && !confirm("Voltar ao menu? Sua aventura fica salva e você pode continuar depois.")) return;
    showHome();
  });
  $("cfg-provider").addEventListener("change", syncSettingsFields);
  $("cfg-cancel").addEventListener("click", () => { $("modal-settings").hidden = true; });
  $("cfg-save").addEventListener("click", () => {
    storeConfig({
      provider: $("cfg-provider").value,
      apiKey: $("cfg-key").value.trim(),
      model: $("cfg-model").value.trim(),
      baseUrl: $("cfg-baseurl").value.trim()
    });
    $("modal-settings").hidden = true;
    renderHome();
    addMsgSafe("⚙️ Configuração salva. Os próximos turnos usarão o novo Mestre.");
  });
  function addMsgSafe(t) { if (save && !$("screen-game").hidden) addMsg("system", t); }

  $("action-form").addEventListener("submit", ev => {
    ev.preventDefault();
    const text = $("action-input").value.trim();
    if (!text || busy) return;
    $("action-input").value = "";
    sendTurn(text);
  });
  $("action-input").addEventListener("keydown", ev => {
    if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); $("action-form").requestSubmit(); }
  });
  $("end-new").addEventListener("click", () => { $("modal-end").hidden = true; showHome(); });
  $("end-close").addEventListener("click", () => { $("modal-end").hidden = true; });
  $("end-download").addEventListener("click", baixarCronica);

  // ---------- início ----------
  showHome();
})();
