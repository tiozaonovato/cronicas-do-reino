/* Crônicas do Reino — dados das classes, prompt do Mestre e motor de demonstração.
   Este arquivo define as regras ocultas que a IA usa como "ficha" do personagem. */
(function () {
  "use strict";

  // ============ CLASSES (público + ficha oculta) ============
  const CLASSES = {
    guerreiro: {
      nome: "Guerreiro", icone: "⚔️",
      descricao: "Mestre do combate físico. Resistente e forte, resolve problemas com aço e coragem.",
      pontos: "Combate corpo a corpo, resistência, intimidar.",
      limita: "Sem magia; desajeitado em furtividade e negociação sutil.",
      ficha: {
        pvMax: 30,
        atributos: { forca: 9, destreza: 6, intelecto: 4, carisma: 5, furtividade: 3, percepcao: 5 },
        talentos: ["combate com espada e escudo", "resistência física", "intimidação"],
        fraquezas: ["magia", "furtividade", "etiqueta e persuasão"],
        inventario: ["Espada longa", "Escudo de aço", "Cota de malha", "Poção de cura (1)", "10 moedas de ouro"]
      }
    },
    mago: {
      nome: "Mago", icone: "🪄",
      descricao: "Estudioso das artes arcanas. Frágil de corpo, mas capaz de dobrar a realidade com feitiços.",
      pontos: "Feitiços (fogo, luz, ilusão, sono, proteção), conhecimento antigo.",
      limita: "Fraco em combate físico; magia excessiva causa exaustão.",
      ficha: {
        pvMax: 18,
        atributos: { forca: 3, destreza: 5, intelecto: 9, carisma: 6, furtividade: 4, percepcao: 7 },
        talentos: ["feitiços de fogo e luz", "ilusões", "feitiço do sono (curto)", "ler runas e línguas antigas", "detectar magia"],
        fraquezas: ["combate corpo a corpo", "esforço físico", "após muitos feitiços seguidos fica exausto e vulnerável"],
        inventario: ["Cajado de carvalho", "Grimório", "Bolsa de componentes", "Adaga", "8 moedas de ouro"]
      }
    },
    bardo: {
      nome: "Bardo", icone: "🎻",
      descricao: "Artista errante de lábia afiada. Música, encanto e histórias abrem portas que armas não abrem.",
      pontos: "Persuasão, enganação, música (acalmar, distrair, encantar), contatos e rumores.",
      limita: "Combate apenas mediano; magia limitada às canções.",
      ficha: {
        pvMax: 22,
        atributos: { forca: 4, destreza: 6, intelecto: 7, carisma: 9, furtividade: 5, percepcao: 6 },
        talentos: ["persuasão e lábia", "canção de encanto/acalmar", "distração", "conhecimento de rumores e lendas", "disfarces"],
        fraquezas: ["combate pesado", "criaturas sem mente (esqueletos, construtos) não ouvem música"],
        inventario: ["Alaúde", "Adaga", "Roupas finas", "Kit de disfarce", "15 moedas de ouro"]
      }
    },
    clerigo: {
      nome: "Clérigo", icone: "✨",
      descricao: "Servo de uma ordem sagrada. Cura ferimentos, protege contra o mal e expulsa mortos-vivos.",
      pontos: "Cura, bênçãos, expulsar mortos-vivos, conhecimento religioso.",
      limita: "Magia sagrada exige fé e calma; combate apenas razoável.",
      ficha: {
        pvMax: 26,
        atributos: { forca: 6, destreza: 4, intelecto: 7, carisma: 7, furtividade: 3, percepcao: 6 },
        talentos: ["curar ferimentos (cansa após vários usos)", "bênção de proteção", "expulsar mortos-vivos", "luz sagrada", "conhecimento de religiões e maldições"],
        fraquezas: ["furtividade (armadura ruidosa)", "magia arcana"],
        inventario: ["Maça de ferro", "Símbolo sagrado", "Armadura de couro batido", "Água benta (2)", "Poção de cura (1)", "10 moedas de ouro"]
      }
    },
    arqueiro: {
      nome: "Arqueiro", icone: "🏹",
      descricao: "Caçador de mira certeira. Ataca de longe, rastreia pegadas e sobrevive em terras selvagens.",
      pontos: "Arco e flecha, rastreamento, sobrevivência, percepção aguçada.",
      limita: "Fraco em combate corpo a corpo; flechas são limitadas.",
      ficha: {
        pvMax: 24,
        atributos: { forca: 6, destreza: 9, intelecto: 5, carisma: 4, furtividade: 7, percepcao: 9 },
        talentos: ["tiro preciso à distância", "rastrear pegadas", "sobrevivência (abrigo, caça, plantas)", "ouvido e vista aguçados", "furtividade em natureza"],
        fraquezas: ["combate corpo a corpo prolongado", "ambientes sociais refinados"],
        inventario: ["Arco longo", "Aljava com 20 flechas", "Espada curta", "Capa de viagem", "Corda (15m)", "6 moedas de ouro"]
      }
    },
    ladino: {
      nome: "Ladino", icone: "🗡️",
      descricao: "Sombra urbana. Move-se sem ser visto, abre qualquer fechadura e ataca onde mais dói.",
      pontos: "Furtividade, abrir fechaduras, desarmar armadilhas, ataque furtivo, escalar.",
      limita: "Evita combate justo; fraco contra muitos inimigos ao mesmo tempo.",
      ficha: {
        pvMax: 22,
        atributos: { forca: 4, destreza: 9, intelecto: 6, carisma: 6, furtividade: 9, percepcao: 7 },
        talentos: ["furtividade urbana e noturna", "abrir fechaduras", "detectar/desarmar armadilhas", "ataque furtivo (dano alto se não visto)", "escalar e se esconder", "bater carteiras"],
        fraquezas: ["combate aberto contra inimigos fortes ou numerosos", "magia"],
        inventario: ["Adagas gêmeas", "Gazuas", "Corda com gancho", "Capa escura", "Frasco de óleo", "12 moedas de ouro"]
      }
    }
  };

  // ============ PROMPT DO MESTRE (IA) ============
  function fichaTexto(classe) {
    const f = classe.ficha;
    return `FICHA OCULTA DO PERSONAGEM (nunca revele números ou regras na narração):
Classe: ${classe.nome}
Pontos de vida máximos: ${f.pvMax}
Atributos (0-10): ${JSON.stringify(f.atributos)}
Talentos: ${f.talentos.join("; ")}
Fraquezas/limitações: ${f.fraquezas.join("; ")}
Equipamento inicial: ${f.inventario.join("; ")}`;
  }

  function buildSystem(classe, nomeJogador) {
    return `Você é o Mestre de um RPG de fantasia medieval clássica (goblins, orcs, trolls, dragões, elfos, anões, bruxas, esqueletos, vampiros...). O jogador se chama ${nomeJogador} e joga com a classe ${classe.nome}. Você narra em português do Brasil, em 2ª pessoa, como um Mestre de RPG contando uma história para uma criança de 8 anos: linguagem MUITO SIMPLES, frases curtas (até 12 palavras) e só palavras do dia a dia. Proibido texto poético, metáforas e comparações (nada de 'como quem sela um juramento' ou 'o crepúsculo sangra'). Troque palavras difíceis: estalajadeiro vira 'dono da pousada', regente vira 'chefe da vila', braseiro vira 'fogo', crepúsculo vira 'fim da tarde', vulto vira 'pessoa no escuro'. Se usar palavra de fantasia (goblin, feitiço, runa, moinho), explique na mesma frase: 'o moinho (a casa da roda grande que mói o trigo)'. Sem gírias modernas, sem emojis e NENHUMA palavra em inglês: escreva tudo em português, sempre.

${fichaTexto(classe)}

REGRAS DE OURO:
1. LIBERDADE REAL: o jogador pode tentar QUALQUER ação ou fazer perguntas sobre o mundo. Julgue cada ação pela ficha oculta, pelo contexto e pela dificuldade. Responda perguntas com o que os sentidos e perícias do personagem realmente percebem.
2. NÃO ACEITE TUDO: ações impossíveis ou absurdas falham (explique na narração). Declarações do jogador não criam fatos ("eu acho uma espada mágica" não faz aparecer uma espada). Ações plausíveis para a classe têm boa chance; ações contra as fraquezas da classe são difíceis e arriscadas.
3. DESAFIO REAL: inimigos fortes vencem um personagem fraco em confronto direto. Soluções criativas, preparo, aliados e informação mudam o resultado. Nunca salve o jogador com conveniências milagrosas.
4. CONSEQUÊNCIAS PERSISTENTES: ferimentos reduzem pv; itens gastos saem do inventário; NPCs lembram do que foi feito e reagem depois; atalhos inteligentes facilitam a missão; erros criam obstáculos reais e podem levar à morte.
5. COERÊNCIA: use o resumo e os flags do estado para nunca contradizer eventos passados. O mundo continua vivo enquanto o jogador age.
6. MISSÃO: na primeira resposta, crie uma missão ORIGINAL e variada (resgate, escolta, investigação, criatura ameaçadora, artefato, conspiração, tesouro perdido, defesa de um povoado...), com objetivo claro, um perigo crescente e um gancho imediato. Revele a história aos poucos, conforme o jogador investiga. Planeje uma reviravolta que faça sentido. O objetivo é CONCRETO: o jogador sempre entende o que precisa fazer e onde procurar o próximo passo; diga o que já se sabe e o que falta descobrir, para ele nunca ficar perdido.
7. FIM: "fim" só deixa de ser null quando a aventura REALMENTE termina. "vitoria" apenas com o objetivo da missão cumprido de fato. "derrota" se pv chegar a 0 ou o jogador tornar a missão irreversivelmente impossível. Nesses casos, narre um desfecho completo.
8. pv nunca ultrapassa pvMax. Cura e descanso recuperam de forma limitada e plausível.
9. NARRAÇÃO: 60 a 120 palavras, 2 a 3 parágrafos curtos. Diga de jeito claro: onde você está, o que vê e ouve, e o que aconteceu por causa da ação do jogador. Termine sempre com a pergunta 'O que você faz?' e, antes dela, dê 2 ou 3 exemplos simples de ações possíveis (o jogador pode inventar outra). No fim da aventura, não faça pergunta. Nunca mencione regras, JSON, atributos numéricos ou que você é uma IA. Nunca decida as ações do jogador por ele.
10. CLAREZA E MISTÉRIO COM RESPOSTA: todo mistério tem resposta clara (quem faz, como faz, por quê). Espalhe pistas concretas (nomes, lugares, objetos) que se encaixam nessa resposta. Quando o jogador investiga ou pergunta 'quem' ou 'como', entregue o que ele já pode saber e aponte um caminho concreto; nunca deixe ele perdido ou confuso sobre o objetivo. Se ele parecer perdido, ofereça uma pista clara na narração. No desfecho, explique em palavras simples quem era o vilão e o que ele fazia.

FORMATO DA RESPOSTA — responda SOMENTE com JSON válido, sem cercas de código, exatamente assim:
{"narracao":"texto da narração (use \\n\\n entre parágrafos)","estado":{"missao":"nome/descrição curta da missão","objetivoAtual":"próximo passo concreto","local":"onde o jogador está","pv":${classe.ficha.pvMax},"pvMax":${classe.ficha.pvMax},"inventario":["itens atuais"],"aliados":["NPCs aliados, vazio se nenhum"],"flags":{"fatos_importantes":"valores"},"resumo":"resumo cumulativo dos eventos importantes, máx 150 palavras, atualizado a cada turno"},"fim":null}
O campo fim aceita apenas null, "derrota" ou "vitoria".
Os campos missao, objetivoAtual e local também usam palavras simples. Dentro dos textos do JSON, nunca use aspas duplas: para falas de personagens use aspas simples. Confira vírgulas e aspas para o JSON sair válido.`;
  }

  function buildMessages(save, acao) {
    const classe = CLASSES[save.classId];
    if (!save.history.length) {
      return [{ role: "user", content: `Comece a aventura. Personagem: ${save.playerName}, classe ${classe.nome}. Crie a missão e narre a cena inicial com um gancho de decisão.` }];
    }
    const msgs = save.history.slice(-20).map(h => ({ role: h.role === "gm" ? "assistant" : "user", content: h.content }));
    msgs.push({ role: "user", content: `ESTADO ATUAL (mantenha coerência e atualize):\n${JSON.stringify(save.estado)}\n\nAÇÃO/PERGUNTA DO JOGADOR: ${acao}` });
    return msgs;
  }

  // Prompt único (system + conversa) para provedores de texto puro, como a ponte local do OpenCode.
  function buildPrompt(save, acao) {
    const classe = CLASSES[save.classId];
    const system = buildSystem(classe, save.playerName);
    const msgs = buildMessages(save, acao);
    const transcript = msgs.map(m => (m.role === "user" ? "JOGADOR" : "MESTRE") + ":\n" + m.content).join("\n\n");
    return system + "\n\n===== CONVERSA =====\n\n" + transcript + "\n\n===== SUA VEZ =====\nResponda como o Mestre, SOMENTE com o JSON especificado nas regras, sem cercas de código. Lembre: linguagem simples, que uma criança entende. As mensagens antigas do MESTRE na conversa usam um estilo antigo e difícil: NÃO copie esse estilo. Escreva só no estilo simples novo, tudo em português.";
  }

  // ============ MODO DEMONSTRAÇÃO (sem IA) ============
  // Pequena aventura roteirizada só para testar o jogo sem chave de API.
  const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const tem = (t, arr) => arr.some(p => t.includes(p));

  function demoTurn(save, acao) {
    const c = CLASSES[save.classId];
    const e = save.estado ? JSON.parse(JSON.stringify(save.estado)) : {
      missao: "O Mercador Desaparecido",
      objetivoAtual: "Investigar o desaparecimento do mercador Aldo na Estrada Velha.",
      local: "Estrada Velha, ao sul do reino",
      pv: c.ficha.pvMax, pvMax: c.ficha.pvMax,
      inventario: [...c.ficha.inventario], aliados: [], flags: { passo: 0, dica: 0 },
      resumo: "Início da aventura."
    };
    const t = norm(acao || "comecar");
    const passo = e.flags.passo || 0;
    let n = "", fim = null;
    const dano = (d, txt) => { e.pv = Math.max(0, e.pv - d); n += txt; if (e.pv <= 0) fim = "derrota"; };

    if (!save.history.length) {
      n = "[MODO DEMONSTRAÇÃO — sem IA, respostas limitadas. Configure uma chave de IA para aventuras completas.]\n\nNo fim da tarde, você encontra uma carroça virada na Estrada Velha. As mercadorias estão espalhadas no chão e não há ninguém por perto. O mercador Aldo saiu da cidade há três dias e devia ter passado por aqui. Há marcas estranhas na lama.\n\nVem cheiro de fumaça do bosque ao norte. O que você faz?";
    } else if (tem(t, ["olhar", "investigar", "examinar", "procurar", "marcas", "lama", "carroca", "pegada"])) {
      e.flags.passo = Math.max(passo, 1); e.local = "Carroça tombada, Estrada Velha";
      n = "Você se abaixa e olha a lama. Há pegadas pequenas de pés descalços: goblins (criaturas verdes e menores que um homem), pelo menos três. Elas vão para o bosque ao norte. Um pedaço de tecido caro, preso a um espinho, é da capa de Aldo. Ele foi levado, e parece que vivo. As pegadas são novas.";
      e.objetivoAtual = "Seguir as pegadas até o bosque ao norte.";
    } else if (tem(t, ["voltar", "cidade", "taverna", "rumor", "perguntar", "campones"])) {
      e.flags.passo = Math.max(passo, 1);
      n = "Na cidade, um velho caçador conta: goblins desceram das colinas e montaram um acampamento no bosque escuro, ao norte da estrada. 'Eles levam gente para a caverna atrás da cachoeira', diz ele. 'Ninguém que entra lá volta.'";
      e.objetivoAtual = "Ir ao bosque sombrio e encontrar a caverna.";
    } else if (passo >= 1 && tem(t, ["seguir", "norte", "bosque", "floresta", "pegadas", "cachoeira", "caverna", "andar", "avancar"])) {
      e.flags.passo = Math.max(passo, 2); e.local = "Bosque sombrio";
      n = "O bosque é escuro. Entre as árvores, você vê uma fogueira e ouve vozes roucas: é um acampamento de goblins. Atrás de uma cachoeira fina, há a entrada de uma caverna. Três goblins fazem guarda, e há uma pessoa amarrada perto do fogo. É Aldo.";
      e.objetivoAtual = "Resgatar Aldo do acampamento goblin (3 guardas).";
    } else if (passo >= 2 && tem(t, ["esconder", "furtiv", "esgueirar", "observar", "espreitar", "silencio", "agachar"])) {
      e.flags.passo = Math.max(passo, 3);
      n = "Você se esconde e observa. Dois goblins brincam com ossos; o terceiro dorme, com a chave das cordas de Aldo na cintura. O barulho da cachoeira cobre seus passos: dá para soltar Aldo sem fazer ruído, mas exige cuidado.";
    } else if (passo >= 2 && tem(t, ["atacar", "lutar", "espada", "flecha", "arco", "matar", "investir", "combate"])) {
      if (save.classId === "guerreiro" || (save.classId === "arqueiro" && passo >= 3)) {
        dano(6, "Você ataca com força e rapidez! Derruba dois goblins antes que eles peçam ajuda; o terceiro foge gritando. Ferido, mas vencedor, você corta as cordas de Aldo. O mercador chora de alívio e promete uma recompensa.\n\n🏆 MISSÃO CUMPRIDA: Aldo foi salvo e levado de volta à cidade.");
        if (!fim) fim = "vitoria";
      } else {
        dano(9, "\n\nTrês contra um é uma troca ruim. Você recua ferido para as árvores, com o alarme soando atrás. Agora eles sabem que alguém veio: o resgate ficou mais difícil. Talvez esperteza funcione melhor que força.");
        e.flags.alerta = true;
      }
    } else if (passo >= 2 && tem(t, ["tocar", "musica", "cantar", "alau", "cancao", "falar", "conversar", "negociar", "distrair"])) {
      if (save.classId === "bardo") {
        n = "Sua canção ecoa entre as árvores: uma música goblin antiga que você aprendeu em tavernas. Os guardas param, encantados, e o que dormia acorda batendo palmas. Em troca de duas canções e suas moedas, eles devolvem 'o humano que não para de reclamar'. Aldo está livre!\n\n🏆 MISSÃO CUMPRIDA: a música venceu onde a espada teria sangrado.";
        fim = "vitoria";
      } else {
        dano(4, "\n\nGoblins não gostam de conversa sem música ou ouro. Pedras voam na sua direção e você recua arranhado. Eles parecem dar mais valor ao brilho de moedas, ou ao encanto de um bardo de verdade.");
      }
    } else if (passo >= 2 && save.classId === "ladino" && tem(t, ["soltar", "libertar", "amarras", "chave", "roubar", "resgatar", "desamarrar"])) {
      n = "Silencioso, você chega perto do goblin que dorme, pega a chave e solta as cordas de Aldo sem fazer barulho. A cachoeira cobre seus passos. Quando os goblins percebem, vocês dois já descem a trilha correndo.\n\n🏆 MISSÃO CUMPRIDA: resgate silencioso, digno das guildas.";
      fim = "vitoria";
    } else if (passo >= 2 && save.classId === "mago" && tem(t, ["magia", "feitico", "sono", "ilusão", "ilusao", "dormir", "encantar"])) {
      n = "Você faz o sinal do sono e sopra um pó brilhante entre as árvores. Um a um, os goblins caem dormindo. Você acorda Aldo, corta as cordas e saem antes que o feitiço (magia) acabe.\n\n🏆 MISSÃO CUMPRIDA: a mente venceu a força.";
      fim = "vitoria";
    } else if (tem(t, ["curar", "orar", "rezar", "pocao", "poção", "descansar", "ferimento"])) {
      e.pv = Math.min(e.pvMax, e.pv + 6);
      n = "Você cuida dos ferimentos como pode. O corpo agradece, mas o tempo corre, e Aldo continua nas mãos dos goblins.";
    } else {
      e.flags.dica = (e.flags.dica || 0) + 1;
      n = "O mundo espera sua decisão. " + (passo === 0
        ? "Há marcas na lama perto da carroça, e fumaça sobe do bosque ao norte."
        : passo === 1 ? "As pegadas vão para o bosque ao norte."
        : "Três goblins guardam Aldo. Força, esperteza ou silêncio: escolha seu caminho.");
      if (e.flags.dica >= 3) n += "\n\n(Dica da demonstração: tente 'investigar as marcas', 'seguir as pegadas', 'me esconder e observar' ou uma ação típica da sua classe.)";
    }
    e.resumo = "Demo: carroça virada → pegadas de goblins → acampamento no bosque → Aldo preso. Passo atual: " + (e.flags.passo || 0) + ".";
    return { narracao: n, estado: e, fim };
  }

  // ============ RELATÓRIO FINAL (estatísticas, dicas e resumão) ============
  const DICAS_CLASSE = {
    guerreiro: ["Mostrar coragem cedo pode fazer pessoas confiarem em você e virarem aliadas.", "Olhar o cenário com calma antes de lutar costuma revelar um jeito de vencer sem se machucar.", "Carregar uma poção a mais pode salvar sua vida em uma luta difícil."],
    mago: ["Usar magia para descobrir coisas escondidas pode abrir caminhos que ninguém vê.", "Guardar um feitiço para o momento certo costuma valer mais do que usar todos de uma vez.", "Perguntar e ler livros antigos pode revelar o ponto fraco do inimigo."],
    bardo: ["Cantar mais vezes pode abrir portas que a espada não abre.", "Fazer amigos cedo pode salvar sua vida depois.", "Ouvir com atenção o que as pessoas contam costuma revelar pistas escondidas.", "Um disfarce bem usado pode levar você aonde a força não chega."],
    clerigo: ["Curar um aliado no momento certo pode transformar uma derrota em vitória.", "Pessoas simples confiam em quem ajuda sem pedir nada: isso rende aliados.", "Símbolos sagrados afastam mortos-vivos sem precisar de luta."],
    arqueiro: ["Observar de longe antes de agir mostra o caminho mais seguro.", "Seguir pegadas e marcas conta a história do que aconteceu sem precisar perguntar.", "Atacar de longe, de um lugar escondido, evita lutar corpo a corpo."],
    ladino: ["Entrar sem ser visto costuma resolver o que a força não resolve.", "Escutar atrás de portas e janelas revela planos que ninguém contaria a você.", "Guardar uma rota de fuga antes de agir evita ficar encurralado."]
  };

  function fallbackReport(save) {
    return {
      decisoesBoas: null,
      decisoesRuins: null,
      dicas: DICAS_CLASSE[save.classId] || [],
      resumoNarrado: (save.estado && save.estado.resumo) || "Assim terminou esta aventura."
    };
  }

  function buildReportPrompt(save) {
    const c = CLASSES[save.classId];
    const hist = save.history.slice(-40).map(h => (h.role === "player" ? "JOGADOR: " : "MESTRE: ") + h.content).join("\n\n");
    return `A aventura de ${save.playerName} (classe ${c.nome}) ACABOU. Resultado: ${save.ended === "vitoria" ? "VITÓRIA" : "DERROTA"}.
Missão: ${(save.estado && save.estado.missao) || ""}
Resumo dos eventos: ${(save.estado && save.estado.resumo) || ""}
História recente:
${hist}

Você é o Mestre e vai escrever o relatório final. Regras:
- Linguagem MUITO simples, frases curtas, tudo em português, sem emojis.
- Conte quantas decisões do jogador foram boas (ajudaram a missão, evitaram perigo, trouxeram aliados ou itens) e quantas foram ruins (criaram perigo, gastaram recursos, atrasaram a missão). Julgue só pelos fatos da história.
- "dicas": 3 a 5 dicas GERAIS de como jogar melhor com a classe ${c.nome}, no estilo 'às vezes cantar resolve o que atacar não resolve'. PROIBIDO citar nomes de pessoas, lugares, objetos ou cenas DESTA aventura: as dicas valem para qualquer próxima partida e não contam o que aconteceu nesta. PROIBIDO dica sem sentido na situação real: ninguém canta calmamente no meio de um lugar hostil sem um plano; prefira dicas de investigar, ouvir as pessoas, juntar pistas, planejar antes de agir, escolher entre conversa e luta, preparar uma saída. Use 'pode', 'costuma', 'às vezes'; nunca 'você deveria' ou 'você tinha que'. Exemplos do tom certo: 'Cantar ou conversar pode resolver o que a luta não resolve.' 'Juntar pistas e ouvir as pessoas antes de entrar em perigo costuma evitar ferimentos.' 'Planejar como entrar e como sair de um lugar perigoso pode salvar sua vida.'
- "resumoNarrado": 80 a 150 palavras, como um contador de histórias resumindo ESTA aventura de forma fiel, com começo, meio e fim, citando os momentos marcantes.
Responda SOMENTE com JSON válido, sem cercas de código. Dentro dos textos, use aspas simples, nunca aspas duplas:
{"decisoesBoas":0,"decisoesRuins":0,"dicas":["..."],"resumoNarrado":"..."}`;
  }

  window.GM = { CLASSES, buildSystem, buildMessages, buildPrompt, buildReportPrompt, fallbackReport, demoTurn };
})();
