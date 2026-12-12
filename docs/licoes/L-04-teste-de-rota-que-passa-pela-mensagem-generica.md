# L-04 · O teste de erro pela rota passaria com "Rota não encontrada" e não cobria id vazio

- **Data e lab:** 12/12, Lab 4 (SPEC-002)
- **Ferramenta e modelo:** Claude Code, Claude Opus 5.5, com os subagentes `planejador` e `revisor`

**O que aconteceu (com evidência):** o construtor escreveu o teste HTTP do CA-4 só com um id inexistente
(`POST /reservas/9999/cancelamento`). Ficaram de fora dois casos que o plano prometia: id vazio
(`/reservas//cancelamento`) e id malformado (`/reservas/abc/cancelamento`). Além disso, o primeiro teste que
escrevemos conferia só `/não encontrada/` — e a rota genérica responde **"Rota não encontrada"**, que contém a
mesma palavra. Ou seja: o teste passaria **antes de a rota existir**.

O revisor (contexto separado) apontou os dois buracos e mostrou o risco concreto: se a regex de `src/app.js`
virasse `([^/]+)` no lugar de `([^/]*)`, o id vazio cairia em "Rota não encontrada" e **nenhum teste perceberia**.
Também apontou que `decodeURIComponent` de um id malformado (`%E0%A4%A`) lançava `URIError` e a resposta virava
`400 {"erro":"JSON inválido no corpo da requisição"}` — falso, porque não havia corpo e o problema era a URL.

**Esperado:** todo critério que cita a rota tem pelo menos um teste HTTP do **caminho de erro**, incluindo id
vazio e malformado; e a asserção confere a mensagem **específica do recurso** ("Reserva não encontrada"), não a
palavra genérica.

**Por que aconteceu:** o construtor testou o caminho feliz e um 404 "de exemplo", sem varrer as bordas que o
próprio plano listou. É a L-03 de novo, um nível abaixo: o teste não falharia se a funcionalidade não existisse.
O `catch` genérico do `app.js` também engoliu o erro de URL como se fosse JSON.

**Sugestão:** acrescentar à skill `escrever-teste`:
> Teste de erro que passa pela rota confere a mensagem específica do recurso (`/Reserva não encontrada/`), nunca
> só `/não encontrada/`: a rota genérica responde "Rota não encontrada" e o teste passaria antes da funcionalidade
> existir. Cada critério que cita a rota tem um teste HTTP do caminho de erro, incluindo id vazio e malformado.

**Virou regra?** sim: `.claude/skills/escrever-teste/SKILL.md`, em "Regras" (neste commit). A correção entrou no
mesmo ciclo: testes HTTP para `//cancelamento`, `/abc/cancelamento` e `%E0%A4%A`, e o `decodeURIComponent` em
`try/catch` próprio, devolvendo 404 "Reserva não encontrada".
