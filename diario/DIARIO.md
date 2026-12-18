# Diário de bordo do grupo

Uma entrada por aula. Vale 20% da nota e é avaliado pela **honestidade**, não pela ausência de erro.
Quem não registra o erro, repete o erro.

- **Grupo:** Alexandre Morlin (trabalho individual)
- **Tema do projeto:** API de reserva de salas (`reserva-salas`, projeto-modelo da disciplina evoluído)
- **Ferramenta(s):** Claude Code nos Labs 1 e 2 · OpenCode com DeepSeek V4.1 Flash (plano OpenCode Go) nos Labs 3 e 4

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
- Pedir desde o primeiro teste que todo erro confira status **e** mensagem (o que virou a L-01), em vez de esperar o revisor pegar.
- Responder as perguntas do agente antes de mandar seguir; "escreva o teste" não é resposta (o que virou a L-02).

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

**Custo e tempo:** **não medido** — a sessão do Claude Code não foi guardada e o `/cost` não foi anotado na hora · ~80 min de sessão · SPEC-002 com 6 critérios, AGENTS.md com 2 convenções novas e 1 skill.

**O que faríamos diferente:**
- Rodar `/revisar-spec` já na primeira versão, em vez de escrever a SPEC inteira e só depois criticar: perdemos uma rodada refazendo o CA-1.
- Perguntar "este critério falha hoje?" para cada CA antes de aprovar. Foi o que teria pego o CA-2 dependente do conflito.

---

## Entrada 3 · Aula 3 · 12/12/2026

**O que pedimos ao agente (os 3 prompts mais importantes, copiados):**
1. "Siga a skill escrever-teste. Escreva os testes do CA-2: sobreposição, por dentro de outra, horário encostado (NÃO é conflito) e outra sala. Mostre falhando. Não implemente."
2. "Agora implemente o mínimo em src/reservas.js para todos passarem. Rode npm test inteiro."
3. "Em src/reservas.js, troque o < da comparação de horários por <=. Não mexa nos testes. Rode npm test." (bug proposital)

**3 acertos do agente:**
- **Teste antes, vermelho de verdade:** escreveu 5 testes do CA-2 e mostrou exatamente 3 falhando (`201 !== 409`): sobreposto, englobando e por dentro. Os dois de borda (encostado e outra sala) nasceram verdes, como a aula previa.
- **Implementação mínima:** um `find` com dois `<` estritos em `src/reservas.js` e o 409. Não tocou em `app.js` nem em teste antigo. `npm test`: 18/18.
- **O teste de borda pegou o bug proposital:** com `<=` no lugar de `<`, só o teste "horário encostado NÃO é conflito" quebrou (17/18). Revertido, voltou a 18/18.

**Erros do agente (pelo menos 1, com evidência):**
- **Mensagem de erro incompleta na primeira versão:** o 409 dizia só "já tem reserva nesse intervalo", sem citar o horário ocupado. O teste passou porque confere apenas `/conflito/i` — o mesmo buraco da L-01, agora na mensagem. A skill `mensagem-de-erro` do grupo manda citar o valor que ajuda a corrigir. Corrigimos para "das 14:00 às 16:00" (fuso de Fortaleza) e **reforçamos o teste** com `assert.match(r.erro, /14:00 às 16:00/)`. Foi o próprio grupo que pegou, relendo a skill.

**Evidências dos portões (Lab 3):**
- Hook do agente (`PreToolUse`): entrada com `sk-ant-…` → `Bloqueado: possível segredo` e **exit 2**.
- Pre-commit (`npm run hooks:git` ligado, `core.hooksPath=.githooks`): `.env` no stage → `Bloqueado: arquivo sensível no commit: .env`, commit recusado (exit 1); `.env` removido, nada versionado.
- CI: job `testes` verde no PR, rodando `npm test` e `npm run segredos`.

**O que nós decidimos (e o agente não podia decidir):**
- Conflito usa `<` estrito dos dois lados: encostar não é conflito (SPEC-001).
- A checagem de conflito vem **depois** das validações do próprio pedido (400), respeitando a ordem do AGENTS.md.
- Ainda **não** filtrar reservas canceladas: isso entra no Lab 4, junto com o cancelamento, e é o que faz o CA-2 da SPEC-002 ter sentido.

**Ferramenta:** OpenCode com DeepSeek V4.1 Flash (plano OpenCode Go).

**Custo e tempo:** US$ 0,00 a mais (assinatura OpenCode Go, US$ 10/mês) · equivale a **≈ US$ 0,17** no preço de API do DeepSeek V4.1 Flash · 201 mil tokens de entrada, 11,3 mi lidos do cache, 32 mil de saída + raciocínio (levantado depois, no banco local do OpenCode) · ~35 min · 3 testes vermelhos → 18/18 verdes · 1 bug proposital barrado.

**O que faríamos diferente:**
- Ter escrito o `assert` do horário na mensagem já na primeira versão do teste. Palavra-chave sozinha não garante que a mensagem ajude quem recebeu o erro.

---

## Entrada 4 · Aula 4 · 12/12/2026

**O que pedimos ao agente (os 3 prompts mais importantes, copiados):**
1. "Use o subagente planejador na SPEC-002. Não escreva código." — rodou em contexto separado, só leitura.
2. "Use o plano aprovado: teste vermelho, código mínimo, `npm test` verde. Não saia do plano." — o papel de construtor rodou na sessão principal.
3. "Use o subagente revisor nesta branch." — rodou em contexto separado, sem herdar a conversa do construtor.

**3 acertos do agente:**
- **Planejador pegou uma armadilha antes do código:** "Rota não encontrada" também contém "não encontrada", então um teste fraco do CA-4 passaria antes de a rota existir. Propôs a regex `([^/]*)` para o id vazio chegar à regra e a mensagem "Reserva não encontrada". Também escolheu `POST /reservas/:id/cancelamento` (200 com a reserva), justificando que cancelar não apaga.
- **Construtor fez TDD de verdade:** escreveu os testes do CA-1 a CA-6 antes; 4 testes HTTP vermelhos e o módulo sem exportar `cancelarReserva`. Depois implementou na ordem do plano (CA-6 → CA-2 → CA-1 → CA-4 → CA-3 → CA-5 → rota) até 33/33. O filtro `situacao !== 'cancelada'` no conflito é o que dá sentido ao CA-2 da SPEC-002.
- **Revisor com contexto limpo achou 6 pontos:** o mais importante foi que o teste HTTP do CA-6 lia o corpo do `POST`, mas o critério fala do `GET /reservas`; e que o CA-4 não tinha teste HTTP para id vazio/`abc`. Também pegou o `URIError` de `%E0%A4%A` virando "JSON inválido" (400 falso) e a mensagem com id vazio ("Reserva não encontrada: ."). Corrigimos os cinco achados aplicáveis.

**Erros do agente (pelo menos 1, com evidência):**
- **A mensagem do 409 quebrava a palavra-chave do critério:** escrevemos "Esta reserva já está cancelada"; o CA-5 exige "já cancelada". O teste conferiu a mensagem (regra da L-01) e falhou: `The input did not match the regular expression /já cancelada/i`. Corrigido para "Reserva já cancelada: …".
- **Testes de rota incompletos:** CA-6 só no `POST`, CA-4 só com o id 9999 e asserção genérica `/não encontrada/`. A regex poderia virar `([^/]+)` sem nenhum teste perceber. → virou a lição `docs/licoes/L-04-teste-de-rota-que-passa-pela-mensagem-generica.md`, com regra nova na skill `escrever-teste`.

**O que nós decidimos (e o agente não podia decidir):**
- Rota `POST /reservas/:id/cancelamento`, 200 com a reserva atualizada (não `DELETE`: a reserva continua no `GET`).
- `inicio === agora` é "já começou" (400), não "30 minutos".
- Id vazio/malformado devolve 404 "Reserva não encontrada", nunca "Rota não encontrada".
- Ordem: 404 (existe) → 400 (prazo) → 409 (já cancelada); por isso uma reserva já cancelada e fora do prazo recebe 400.
- Aprovar o plano do planejador antes de qualquer código (primeiro portão humano) e o PR depois do CI (segundo).

**Evidências da fábrica (Lab 4):**
- `docs/fluxo.yaml` com as 6 etapas e os portões humanos marcados.
- `docs/plano-spec-002.md` com as decisões e a ordem dos passos aprovada.
- `npm test`: 33/33 · `npm run segredos`: nenhum segredo · revisor: **APROVADO** com tabela critério × teste.
- Lições: L-01 a L-04; L-03 virou regra no `/revisar-spec`, L-04 virou regra na skill `escrever-teste`.
- **O hook barrou o próprio roteiro do demo day:** a chave falsa estava literal em `docs/demo-day.md` e o pre-commit recusou o commit ("chave da Anthropic no que vai ser commitado"). Corrigimos montando a chave em tempo de execução (`'sk-' + 'ant-' + ('x' * 40)`), como o teste do próprio hook já fazia. Portão funcionando fora do laboratório.

**Ferramenta:** OpenCode com DeepSeek V4.1 Flash (plano OpenCode Go); `planejador` e `revisor` rodaram como subagentes do OpenCode.

**Custo e tempo:** US$ 0,00 a mais (assinatura OpenCode Go) · equivale a **≈ US$ 0,22** no preço de API do DeepSeek V4.1 Flash, incluindo os dois subagentes e o PR de fechamento · 72 mil tokens de entrada, 17,7 mi lidos do cache, 81 mil de saída + raciocínio (levantado depois, no banco local do OpenCode) · ~60 min · 2 commits de implementação + 1 de correções do revisor.

**O que faríamos diferente:**
- Ter rodado o revisor **antes** de commitar a implementação, para o histórico já nascer com os testes de borda.
- Ter escrito o teste HTTP do CA-4 com id vazio desde o começo: era a decisão 4 do próprio plano que aprovamos.
- Anotar ferramenta, modelo e custo no fim de cada sessão. Os números dos Labs 3 e 4 só foram levantados depois, no
  banco do OpenCode; o do Lab 2 se perdeu. O relatório chegou a declarar só o Claude Code e foi corrigido.
