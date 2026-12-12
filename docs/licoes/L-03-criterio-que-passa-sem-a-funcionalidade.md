# L-03 · Um critério que passa sem a funcionalidade existir não prova nada

- **Data e lab:** 14/11, Lab 2 (SPEC-002)
- **Ferramenta e modelo:** Claude Code, Claude Opus 5.5, com o comando `/revisar-spec`

**O que aconteceu (com evidência):** a crítica da SPEC-002 deu **9/10** e aprovamos. O CA-2 diz:

> Dado uma reserva do lab-1 das 14h às 16h que foi cancelada, quando outra pessoa reserva o lab-1 das 14h às 16h,
> então a reserva é criada (201).

No estado atual do código, o conflito de horário ainda é um `TODO` (`src/reservas.js:29`), então **todo** pedido de
reserva devolve 201. O teste do CA-2 passaria mesmo se o cancelamento não liberasse horário nenhum: ele não distingue
"cancelou e liberou" de "nunca houve conflito". A dependência só apareceu em "Riscos e perguntas", escrita por nós,
e não como pergunta bloqueante da revisão.

**Esperado:** a revisão deveria perguntar, para cada critério, se o teste correspondente **falha hoje**. Critério que
passa antes da funcionalidade existir não prova a funcionalidade; ele prova o estado anterior.

**Por que aconteceu:** o `/revisar-spec` confere formato (Dado/Quando/Então), ambiguidade e borda, mas não confere o
critério contra o **código atual**. E o nosso próprio fluxo aprovou a SPEC antes de o Lab 3 implementar o conflito.
É a mesma armadilha da aula 3 ("teste que nunca falhou pode não testar nada"), só que um passo antes: no papel.

**Sugestão:** acrescentar ao `.claude/commands/revisar-spec.md` uma seção obrigatória:
> Para cada critério, diga se o teste dele **falha hoje**. Se já passa sem a funcionalidade, aponte como bloqueante
> e diga de qual outro CA/SPEC ele depende.

**Virou regra?** sim: `.claude/commands/revisar-spec.md`, seção 5 (neste commit). A dependência do CA-2 com o CA-2 da
SPEC-001 também ficou explícita em "Riscos e perguntas" da SPEC-002.
