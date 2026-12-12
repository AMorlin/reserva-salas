# Diário de bordo do grupo

Uma entrada por aula. Vale 20% da nota e é avaliado pela **honestidade**, não pela ausência de erro.
Quem não registra o erro, repete o erro.

- **Grupo:** <nomes>
- **Tema do projeto:** <reserva-salas ou o tema do grupo>
- **Ferramenta(s):** <Claude Code, Copilot, Gemini CLI…>

---

## Entrada 1 · Aula 1 · 13/11/2026

**O que pedimos ao agente (os 3 prompts mais importantes, copiados):**
1. "Leia o @AGENTS.md e a SPEC-001. O que falta? Não altere nada"
2. "Escreva o teste primeiro e me mostre falhando. Ainda não implemente."
3. "Agora implemente o mínimo para passar. Rode o npm teste."

**3 acertos do agente:**
- **Seguiu o "teste antes do código":** escreveu 3 testes do CA-3 (passado, borda `inicio == agora` e fuso) e mostrou 2 falhando (`201 !== 400`) antes de mexer em `src/reservas.js`. Avisou por conta própria que o teste de borda já passava antes do código e explicou o motivo: ele protege contra quem escrever `<=` em vez de `<`.
- **Implementação mínima, sem passar do escopo:** uma linha (`if (inicio < agora) return { status: 400, … }`), usando o `agora` injetado e seguindo a decisão da SPEC (`inicio < agora`). O TODO do CA-2 ficou intacto e nenhum teste antigo mudou. Resultado: 13/13 no `npm test`.
- **Apontou ambiguidades da SPEC antes de codar:** o texto da mensagem do 409, a ordem das validações (passado + sala inexistente = 400 ou 404?), data sem fuso aceita pelo código. Também chamou o `revisor` depois de implementar, como manda o CLAUDE.md, sem a gente pedir.

**Erros do agente (pelo menos 1, com evidência):**
- **Teste incompleto:** no 1º teste do CA-3 ele verificou status + mensagem (`assert.match(r.erro, /passado/i)`); no teste de fuso, só o status. Um 400 vindo de outra validação passaria despercebido. Quem pegou foi o subagente `revisor`, e a correção só entrou quando pedimos. → virou a lição `docs/licoes/L-01-teste-de-erro-sem-checar-mensagem.md`
- **Seguiu sem a nossa resposta:** propôs 3 decisões para confirmarmos (mensagem solta, manter o teste de fuso, ordem das validações). Quando pedimos "escreva o teste", ele aplicou as próprias sugestões sem a gente ter respondido. Avisou no final, mas o AGENTS.md diz "se algo estiver ambíguo, pergunte antes de codar". → virou a lição `docs/licoes/L-02-seguiu-sem-resposta-das-perguntas.md`

**O que nós decidimos (e o agente não podia decidir):**
- Seguir sem a revisão por IA no CI (sem `ANTHROPIC_API_KEY`): o job `revisar` aparece verde, mas foi pulado. A revisão foi feita pelo subagente `revisor` local, que aprovou o diff duas vezes.
- Aplicar ou não as sugestões do revisor (atualizar a "Situação" da SPEC, reforçar o teste de fuso).
- Fazer o commit (o agente criou o branch `feat/ca-3-reserva-no-passado` em vez de commitar na `main`).

**Custo e tempo:** US$ 1,39 (`/cost` no Claude Code) · ~45 min de sessão (2m52s de API) · 24 linhas adicionadas, 3 removidas

**O que faríamos diferente:**
- …

---

## Entrada 2 · Aula 2 · 14/11/2026

> Trabalho individual: as decisões abaixo são minhas, não do agente.

**O que eu decidi (e o agente não podia decidir):**
- SPEC-002 aprovada depois de 5 rodadas de crítica com o agente (nota final 9/10).
- Reserva não cancelada tem `situacao: "ativa"` explícita (virou o CA-6). Isso muda a resposta da SPEC-001.
- Cancelar reserva que já começou ou terminou: 400 com mensagem própria ("já começou"), separada da dos 30 minutos.
- Id em formato inválido: 404 "não encontrada", como o CA-4 (convenção do AGENTS.md).
- Confirmei as 6 decisões que o agente propôs para a SPEC-002 (prazo de 30 min incluindo passadas, convenção 400/404/409, login fora de escopo…).

**O que pedimos ao agente (os 3 prompts mais importantes, copiados):**
1. `/revisar-spec docs/specs/SPEC-002-cancelar-reserva.md` — rodamos em 5 rodadas, uma após cada correção.
2. "Leia o AGENTS.md. O que você precisaria saber para trabalhar do jeito do nosso grupo? Não altere nada."
3. "Crie a skill .claude/skills/mensagem-de-erro/SKILL.md no modelo da escrever-teste: como escrever mensagem de erro aqui (diz o que aconteceu e o que fazer)."
   Depois: "Use o subagente planejador na SPEC-002. Não escreva código."

**3 acertos do agente:**
- **Mostrou que o CA-1 não era testável:** dizia "a reserva aparece como cancelada", sem dizer o campo nem o formato, e ainda misturava as regras de conflito da SPEC-001 (horário encostado, outra sala), que não têm a ver com cancelamento. Virou `situacao: "cancelada"` em `GET /reservas`, com "agora" fixo no critério.
- **Separou os motivos de recusa:** "faltam 30 minutos" é diferente de "já começou"; e cobriu id inexistente/inválido e reserva já cancelada. Viraram os CA-4 e CA-5, com a ordem das validações do AGENTS.md escrita no próprio critério.
- **Expôs o impacto na SPEC-001:** ao exigir `situacao: "ativa"` explícita (CA-6), a resposta do `POST /reservas` muda. Conferimos que os testes atuais não comparam o objeto inteiro, então não quebram.

**Erros do agente (pelo menos 1, com evidência):**
- **Deu 9/10 sem apontar um critério que passa de graça.** O CA-2 diz "reserva cancelada, reservar o mesmo horário de novo → 201". Só que o conflito de horário da SPEC-001 (CA-2) ainda é um `TODO` em `src/reservas.js:29`: hoje qualquer pedido devolve 201, então o teste do CA-2 passaria mesmo se o cancelamento não liberasse nada. A dependência ficou só em "Riscos", escrita por nós, e não como pergunta bloqueante da crítica. → virou a lição `docs/licoes/L-03-criterio-que-passa-sem-a-funcionalidade.md`.

**Custo e tempo:** US$ — (preencher com `/cost` da sessão) · ~80 min de sessão · SPEC-002 com 6 critérios, AGENTS.md com 2 convenções novas e 1 skill.

**O que faríamos diferente:**
- Rodar `/revisar-spec` já na primeira versão, em vez de escrever a SPEC inteira e só depois criticar: perdemos uma rodada refazendo o CA-1.
- Perguntar "este critério falha hoje?" para cada CA antes de aprovar. Foi o que teria pego o CA-2 dependente do conflito.
