# ⚔️ Crônicas do Reino

RPG de fantasia medieval jogável no navegador, **narrado e conduzido por Inteligência Artificial** — como um Mestre de RPG que cria missões, controla regras ocultas, julga as ações do jogador e narra as consequências.

## Como funciona

1. O jogador escolhe uma classe (Guerreiro, Mago, Bardo, Clérigo, Arqueiro ou Ladino).
2. A IA cria uma missão original e abre a cena inicial.
3. O jogador escreve livremente o que deseja fazer — qualquer ação ou pergunta.
4. A IA julga a ação usando a ficha oculta do personagem (força, furtividade, talentos, fraquezas), o contexto e a dificuldade, e narra o resultado.
5. Escolhas têm consequências reais: ferimentos, aliados, inimigos alertados, itens gastos, fracasso ou morte.
6. A partida fica salva no navegador e pode ser retomada depois (Modo 2 — turnos, sem limite de tempo).

## Rodar o jogo

Não é preciso instalar nada. O Windows já tem tudo:

```powershell
cd "O projeto quero ser grande"
powershell -ExecutionPolicy Bypass -File servidor.ps1
```

Depois abra **http://localhost:8080** no navegador. (Alternativa: abrir `index.html` direto também funciona.)

## Configurar a IA (Mestre)

**Padrão: OpenCode (Qwen4)** — com o aplicativo OpenCode aberto neste computador, o jogo usa a IA dele como Mestre, sem precisar de chave. O `servidor.ps1` faz a ponte local com segurança (a senha do serviço nunca sai da máquina nem chega ao navegador).

Alternativas em **⚙️ Configurar IA**: modo demonstração (offline, roteirizado, limitado) ou uma chave própria:

| Provedor | Modelo padrão | Onde obter a chave |
|---|---|---|
| OpenAI | gpt-4o-mini | https://platform.openai.com/api-keys |
| Google Gemini | gemini-2.5-flash | https://aistudio.google.com/apikey |
| Anthropic | claude-sonnet-4-5 | https://console.anthropic.com |
| OpenAI-compatível | (você define) | OpenRouter, Groq, LM Studio local etc. |

> 🔒 A chave fica salva **apenas no localStorage do seu navegador** e é enviada somente ao provedor escolhido. Não há servidor intermediário.

## Estrutura

```
index.html          telas (início, jogo, configurações)
style.css           tema medieval
app.js              interface, estado da partida, salvamento (localStorage)
js/gm.js            classes + ficha oculta, prompt do Mestre, modo demonstração
js/ai.js            chamadas aos provedores (OpenAI / Gemini / Anthropic / compatível)
servidor.ps1        servidor local + ponte /gm para a IA do OpenCode (Qwen4)
```

## Salvamento (Modo 2)

Cada turno atualiza automaticamente o estado salvo no navegador: missão, objetivo, local, PV, inventário, aliados, histórico e resumo cumulativo dos eventos. O botão **📜 Continuar Aventura** retoma exatamente de onde parou.

## Roadmap

- [x] MVP jogável: 6 classes, missões geradas, liberdade de ação, consequências, salvamento
- [ ] Modo 1 — aventura com tempo limitado (2h) e condições de derrota por tempo
- [ ] Imagens/ilustrações de cenas
- [ ] Sons e trilha medieval
- [ ] Contas e salvamento no servidor (jogar em qualquer dispositivo)
