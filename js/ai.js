/* Crônicas do Reino — chamadas aos provedores de IA (direto do navegador).
   A chave do jogador fica apenas no localStorage e é enviada somente ao provedor escolhido. */
(function () {
  "use strict";

  const DEFAULT_MODELS = {
    openai: "gpt-4o-mini",
    gemini: "gemini-2.5-flash",
    anthropic: "claude-sonnet-4-5",
    compatible: ""
  };

  async function httpJson(url, headers, body) {
    let resp;
    try {
      resp = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });
    } catch (err) {
      throw new Error("Falha de rede ao contatar a IA. Verifique sua conexão.");
    }
    const data = await resp.json().catch(() => null);
    if (!resp.ok) {
      const msg = (data && (data.error?.message || data.error?.status || data.message)) || resp.statusText;
      if (resp.status === 401 || resp.status === 403) throw new Error("Chave de API inválida ou sem permissão. Verifique em ⚙️ Configurar IA. (" + msg + ")");
      if (resp.status === 429) throw new Error("Limite de uso da API atingido (cota ou muitas requisições). Aguarde um pouco e tente novamente. (" + msg + ")");
      throw new Error("Erro do provedor (" + resp.status + "): " + msg);
    }
    return data;
  }

  async function callProvider(config, system, messages) {
    const model = (config.model || "").trim() || DEFAULT_MODELS[config.provider];
    const key = (config.apiKey || "").trim();
    if (!key) throw new Error("Nenhuma chave de API configurada. Abra ⚙️ Configurar IA ou use o modo demonstração.");

    if (config.provider === "openai" || config.provider === "compatible") {
      const base = config.provider === "compatible" ? (config.baseUrl || "").trim().replace(/\/+$/, "") : "https://api.openai.com/v1";
      if (!base) throw new Error("Informe a URL base da API compatível em ⚙️ Configurar IA.");
      if (!model) throw new Error("Informe o nome do modelo em ⚙️ Configurar IA.");
      const data = await httpJson(base + "/chat/completions", { Authorization: "Bearer " + key }, {
        model, temperature: 0.9,
        messages: [{ role: "system", content: system }, ...messages],
        response_format: { type: "json_object" }
      });
      return data.choices?.[0]?.message?.content || "";
    }

    if (config.provider === "anthropic") {
      const data = await httpJson("https://api.anthropic.com/v1/messages", {
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true"
      }, { model, max_tokens: 2048, temperature: 0.9, system, messages });
      return (data.content || []).filter(b => b.type === "text").map(b => b.text).join("\n");
    }

    if (config.provider === "gemini") {
      const data = await httpJson(
        "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(key),
        {},
        {
          systemInstruction: { parts: [{ text: system }] },
          contents: messages.map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
          generationConfig: { temperature: 0.9, responseMimeType: "application/json", maxOutputTokens: 2048 }
        }
      );
      return (data.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("");
    }

    throw new Error("Provedor desconhecido: " + config.provider);
  }

  function parseTurn(text, save) {
    let raw = String(text || "").trim();
    raw = raw.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
    const ini = raw.indexOf("{"), fim = raw.lastIndexOf("}");
    let obj = null;
    if (ini !== -1 && fim > ini) {
      const corte = raw.slice(ini, fim + 1);
      // O modelo às vezes esquece de fechar o objeto "estado": tenta reparos simples.
      const tentativas = [corte, corte.replace(/,\s*"fim"\s*:/, '},"fim":'), corte + "}"];
      for (const t of tentativas) {
        try { obj = JSON.parse(t); break; } catch (_) { /* próximo reparo */ }
      }
    }
    const classe = window.GM.CLASSES[save.classId];
    const base = save.estado || {
      missao: "", objetivoAtual: "", local: "", pv: classe.ficha.pvMax, pvMax: classe.ficha.pvMax,
      inventario: [...classe.ficha.inventario], aliados: [], flags: {}, resumo: ""
    };
    if (!obj || typeof obj.narracao !== "string") {
      // Fallback tolerante: extrai os campos mesmo se o JSON vier com aspas soltas ou texto puro.
      const des = s => s.replace(/\\n/g, "\n").replace(/\\t/g, "\t").replace(/\\"/g, '"').replace(/\\\\/g, "\\");
      const mN = raw.match(/"narracao"\s*:\s*"([\s\S]*?)"\s*,\s*"estado"/);
      const mE = raw.match(/"estado"\s*:\s*(\{[\s\S]*\})\s*,\s*"fim"/) || raw.match(/"estado"\s*:\s*(\{[\s\S]*?)\s*,\s*"fim"/);
      const mF = raw.match(/"fim"\s*:\s*(null|"vitoria"|"derrota")/);
      let est = base;
      if (mE) {
        for (const t of [mE[1], mE[1] + "}"]) {
          try { est = { ...base, ...JSON.parse(t) }; break; } catch (_) { /* mantém estado anterior */ }
        }
      }
      const fimV = mF && mF[1] !== "null" ? mF[1].replace(/"/g, "") : null;
      obj = {
        narracao: mN ? des(mN[1]) : (raw || "O Mestre permanece em silêncio… tente reformular sua ação."),
        estado: est,
        fim: fimV
      };
    }
    const e = { ...base, ...(obj.estado || {}) };
    e.pvMax = classe.ficha.pvMax;
    e.pv = Math.max(0, Math.min(e.pvMax, Number(e.pv) || 0));
    if (!Array.isArray(e.inventario)) e.inventario = base.inventario;
    if (!Array.isArray(e.aliados)) e.aliados = base.aliados;
    if (typeof e.flags !== "object" || !e.flags) e.flags = base.flags;
    const fimValido = obj.fim === "vitoria" || obj.fim === "derrota" ? obj.fim : null;
    return { narracao: obj.narracao, estado: e, fim: e.pv <= 0 ? "derrota" : fimValido };
  }

  async function callTurn(save, acao, config) {
    // OpenCode local: a ponte /gm do servidor do jogo fala com o Qwen4 deste computador.
    if (config && config.provider === "opencode") {
      const prompt = window.GM.buildPrompt(save, acao);
      let resp;
      try {
        resp = await fetch("/gm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt }) });
      } catch (_) {
        throw new Error("Não foi possível falar com o servidor local do jogo. Verifique se servidor.ps1 está rodando.");
      }
      const data = await resp.json().catch(() => null);
      if (!resp.ok) throw new Error((data && data.message) || ("Erro na ponte local do OpenCode (" + resp.status + ")."));
      const text = (data && data.data && data.data.text) || "";
      return { ...parseTurn(text, save), demo: false };
    }
    if (!config || config.provider === "demo" || !config.apiKey) {
      return { ...window.GM.demoTurn(save, acao), demo: true };
    }
    const classe = window.GM.CLASSES[save.classId];
    const system = window.GM.buildSystem(classe, save.playerName);
    const messages = window.GM.buildMessages(save, acao);
    const text = await callProvider(config, system, messages);
    return { ...parseTurn(text, save), demo: false };
  }

  async function callReport(save, config) {
    const fb = window.GM.fallbackReport(save);
    if (!config || config.provider === "demo" || (config.provider !== "opencode" && !config.apiKey)) return fb;
    const prompt = window.GM.buildReportPrompt(save);
    let text = "";
    if (config.provider === "opencode") {
      let resp;
      try {
        resp = await fetch("/gm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt }) });
      } catch (_) {
        throw new Error("Servidor local do jogo indisponível.");
      }
      const data = await resp.json().catch(() => null);
      if (!resp.ok) throw new Error((data && data.message) || ("Erro na ponte local (" + resp.status + ")."));
      text = (data && data.data && data.data.text) || "";
    } else {
      text = await callProvider(config, "Você é o Mestre de um RPG. Responda somente com JSON válido, sem cercas de código.", [{ role: "user", content: prompt }]);
    }
    const raw = String(text || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
    const ini = raw.indexOf("{"), fim = raw.lastIndexOf("}");
    let obj = null;
    if (ini !== -1 && fim > ini) {
      const corte = raw.slice(ini, fim + 1);
      for (const t of [corte, corte + "}"]) { try { obj = JSON.parse(t); break; } catch (_) { /* próximo */ } }
    }
    if (!obj) return fb;
    return {
      decisoesBoas: Number.isFinite(+obj.decisoesBoas) ? +obj.decisoesBoas : null,
      decisoesRuins: Number.isFinite(+obj.decisoesRuins) ? +obj.decisoesRuins : null,
      dicas: Array.isArray(obj.dicas) && obj.dicas.length ? obj.dicas.map(String) : fb.dicas,
      resumoNarrado: typeof obj.resumoNarrado === "string" && obj.resumoNarrado ? obj.resumoNarrado : fb.resumoNarrado
    };
  }

  window.AI = { callTurn, callReport, DEFAULT_MODELS };
})();
