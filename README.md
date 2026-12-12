# reserva-salas · projeto-modelo da disciplina

API de reserva de salas, pequena de propósito, para praticar engenharia de software com agentes de IA.
Serve para qualquer ferramenta: Claude Code, GitHub Copilot, Gemini CLI ou outra.

## Começar em 3 minutos
```bash
# 1. Copie esta pasta para o repositório do seu grupo (ou use o repositório-modelo da turma)
# 2. Node.js 20 ou mais novo:
node --version
# 3. Rode os testes (não há nada para instalar):
node --version
npm test
# 33 testes verdes
# 4. Suba a API e abra http://localhost:3000/salas
npm start
# 5. Ligue o hook de git que bloqueia segredo e teste quebrado:
npm run hooks:git
```

Testar na mão (outro terminal):
```bash
curl -X POST http://localhost:3000/reservas -H "content-type: application/json" \
  -d '{"sala":"lab-1","inicio":"2030-03-11T14:00:00-03:00","fim":"2030-03-11T16:00:00-03:00","responsavel":"prof.ana"}'
```
No Windows PowerShell, `curl` não é o curl de verdade. Use:
```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/reservas -ContentType 'application/json' -Body '{"sala":"lab-1","inicio":"2030-03-11T14:00:00-03:00","fim":"2030-03-11T16:00:00-03:00","responsavel":"prof.ana"}'
```

## API
| Método e caminho | O que faz | Sucesso |
|---|---|---|
| `GET /salas` | lista as salas | 200 |
| `GET /reservas` | lista as reservas, com `situacao: "ativa" \| "cancelada"` | 200 |
| `POST /reservas` | cria reserva (recusa passado, conflito e dados inválidos) | 201 |
| `POST /reservas/:id/cancelamento` | cancela até 30 min antes do início | 200 |

Erros: `400` pedido inválido (campo, data, passado, prazo) · `404` sala/reserva/rota inexistente ·
`409` conflito de horário ou reserva já cancelada. Corpo: `{ "erro": "<mensagem em português>" }`.

## Aula a aula
- **Desafios:** [docs/desafios.md](docs/desafios.md), para quem terminar antes.
- **Aula 1:** siga o [roteiro da Aula 1](docs/roteiro-aula-1.md). Ficou para trás? A branch `lab-1-solucao` é publicada depois da aula (`git fetch` e `git switch lab-1-solucao`).

## O que tem aqui
| Arquivo | Para que serve | Aula |
|---|---|---|
| `AGENTS.md` | Contexto do projeto para qualquer agente | 1 e 2 |
| `CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md` | Apontam cada ferramenta para o `AGENTS.md` | 1 e 2 |
| `docs/specs/SPEC-001-reservar-sala.md` | A SPEC com os critérios dos labs | 1 a 3 |
| `docs/specs/_modelo-spec.md` | Modelo para as próximas SPECs | 2 |
| `.claude/skills/escrever-teste/` e `.claude/commands/revisar-spec.md` | Skill e comando de exemplo | 2 |
| `.claude/settings.json` e `scripts/bloqueia-segredo.js` | Hook do Claude Code que bloqueia segredo | 3 |
| `.githooks/pre-commit` | O mesmo bloqueio, para qualquer ferramenta | 3 |
| `.github/workflows/ci.yml` e `revisao-ia.yml` | CI e revisão automática do PR | 3 |
| `.claude/agents/` | Subagentes planejador, construtor e revisor | 4 |
| `docs/fluxo-exemplo.yaml` e `docs/fluxo.yaml` | Fluxo da mini-fábrica (modelo e o do grupo) | 4 |
| `docs/plano-spec-002.md` | Plano aprovado da SPEC-002 | 4 |
| `docs/licoes/` e `diario/DIARIO.md` | Lições (L-01 a L-04) e diário de bordo | todas |
| `docs/relatorio-licoes.md` | Relatório de lições do projeto | final |
| `docs/demo-day.md` | Roteiro do demo day e rubrica | final |

## Estado das entregas
| Lab | Entrega | Estado | Onde |
|---|---|---|---|
| 1 | CA-3 (reserva no passado), teste vermelho→verde, revisor, diário 1 | ✅ | PR #1 · `diario/DIARIO.md` |
| 2 | SPEC-002, `AGENTS.md`, skill `mensagem-de-erro`, diário 2 | ✅ | PR #2 · `docs/specs/SPEC-002-cancelar-reserva.md` |
| 3 | CA-2 (conflito 409), hook, pre-commit, CI, bug proposital, diário 3 | ✅ | PR #3 |
| 4 | SPEC-002 implementada pela mini-fábrica, `fluxo.yaml`, lições, diário 4 | ✅ | PR #4 |
| Final | Repositório, relatório de lições, roteiro do demo day | ✅ | `docs/relatorio-licoes.md` · `docs/demo-day.md` |

O projeto seguiu os mesmos passos do projeto-modelo; grupos com tema próprio usam este como referência.
