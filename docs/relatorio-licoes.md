# Relatório de lições · reserva-salas

- **Grupo:** Alexandre Morlin
- **Tema:** API de reserva de salas (projeto-modelo da disciplina, evoluído pelo grupo)
- **Ferramentas:** Claude Code (Claude Opus 5.5), com subagentes `planejador` e `revisor`, hooks e GitHub Actions
- **Período:** 13/11 a 12/12/2026 · Labs 1 a 4 + projeto final

## Resumo

Quatro labs, uma funcionalidade por vez, cada uma provada por teste que **falhou antes**. O produto saiu de uma
API que aceitava reserva no passado para uma API que recusa conflito de horário, cancela com prazo de 30 minutos
e mantém histórico (`situacao`), com 33 testes verdes e portões automáticos (hook, pre-commit, CI, proteção da
`main`). O que mais mudou não foi o código: foi o processo. Toda falha virou uma lição, e quatro lições viraram
regra escrita — no `AGENTS.md`, nas skills e no fluxo.

## As lições e as regras que nasceram

| Lição | Lab | O que aconteceu (evidência) | Regra que nasceu | Onde a regra mora |
|---|---|---|---|---|
| **L-01** | 1 | Teste do CA-3 (fuso) conferia só o status; um 400 de outra validação passaria. O `revisor` pegou. | Teste que espera erro confere status **e** mensagem. | `AGENTS.md` ("Nunca faça"), skills `mensagem-de-erro` e `escrever-teste` |
| **L-02** | 1 | O agente fez 3 perguntas no plano e seguiu sem a resposta ("você não respondeu…"). | Pergunta aberta bloqueia alteração de arquivo; "pode seguir" não responde pergunta. | `AGENTS.md` ("Nunca faça") |
| **L-03** | 2 | A crítica deu 9/10 ao CA-2 da SPEC-002, que passaria mesmo sem o cancelamento liberar horário (conflito ainda era `TODO`). | Critério que passa hoje não prova nada: a revisão diz se o teste **falha hoje**. | `.claude/commands/revisar-spec.md`, seção 5 |
| **L-04** | 4 | Teste HTTP do CA-4 só com id 9999 e asserção `/não encontrada/`; "Rota não encontrada" contém a palavra. Faltava id vazio/`abc`. | Teste de rota confere a mensagem específica do recurso e cobre id vazio/malformado. | `.claude/skills/escrever-teste/SKILL.md` |

Além das lições, dois erros foram pegos pelo próprio teste no Lab 4 e corrigidos no mesmo ciclo:

- a mensagem do 409 dizia "já **está** cancelada", quebrando a palavra-chave "já cancelada" do CA-5;
- `decodeURIComponent` de `%E0%A4%A` virava `400 "JSON inválido"` (falso), em vez de 404 "Reserva não encontrada".

## O que mudou no processo

- **SPEC antes de código:** a SPEC-002 nasceu sem IA, foi criticada em 5 rodadas e só então aprovada, com 6
  critérios testáveis e "Fora de escopo" explícito.
- **Plano como portão:** o `planejador` (contexto separado) produziu o plano; o grupo respondeu às perguntas e
  aprovou antes do primeiro teste. O plano virou `docs/plano-spec-002.md`.
- **Revisor com contexto limpo:** o `revisor` julgou só o diff e os testes, sem herdar a conversa do construtor.
  Deu **APROVADO** com 6 achados; 5 foram aplicados.
- **Portões que o agente não burla:** hook `PreToolUse` (segredo), `.githooks/pre-commit` (segredo + testes), CI
  (`npm test` + `npm run segredos`) e `main` protegida exigindo o check `testes`.
- **Fluxo explícito:** `docs/fluxo.yaml` com 6 etapas e os portões humanos marcados (plano e PR).

## Números

| Indicador | Valor |
|---|---|
| Testes no fim | **33** (13 no Lab 1 → 18 no Lab 3 → 33 no Lab 4) |
| PRs | **4** (#1 CA-3, #2 Lab 2, #3 CA-2, #4 SPEC-002), todos com CI verde |
| Critérios de aceite cobertos | SPEC-001: CA-1/CA-2/CA-3 · SPEC-002: CA-1 a CA-6 |
| Lições | 4, sendo 4 viradas em regra |
| Portões automáticos | hook do agente, pre-commit, CI, proteção da `main` |
| Custo de IA | US$ — (preencher com a soma dos `/cost` das sessões) |
| Erros pegos por portão | 2 no Lab 3 (segredo), 1 no Lab 4 (mensagem), 5 no revisor |

## Honestidade sobre o que deu errado

- Aprovar uma SPEC com um critério que passava de graça (L-03) foi o erro mais caro: teria virado um teste
  decorativo. O portão de plano e a pergunta "falha hoje?" consertaram o processo.
- Os testes de rota nasceram incompletos (L-04). O revisor com contexto limpo foi o que pegou; o construtor não
  vê o que não testou.
- Ainda há custo de IA não medido por sessão. O próximo passo é registrar `/cost` em cada entrada do diário e
  acompanhar custo por card, como na aula 5.

## Declaração de uso de IA

Todo o uso de IA está declarado no `diario/DIARIO.md`: prompts copiados, acertos, erros com evidência e decisões
que ficaram com pessoas. As regras de negócio (quem cancela, prazo de 30 minutos, ordem 400/404/409) foram
decididas pelo grupo, não pelo agente. "O agente disse que funciona" não foi aceito como evidência em nenhum lab.

## Próximos passos

1. Preencher o custo por sessão nos diários e somar o total do projeto.
2. Rodar o demo day com o roteiro de `docs/demo-day.md`.
3. Se o grupo continuar: login e autoria do cancelamento (hoje fora de escopo), filtro `GET /reservas?sala=…`
   (desafio do Lab 1) e persistência em banco.
