# Demo day · roteiro de 10 minutos

Rubrica do projeto (100 pontos): **funciona e foi provado 30** · **qualidade da especificação 20** ·
**pipeline e governança 20** · **lições e honestidade do diário 20** · **clareza da apresentação 10**.

## Antes de começar (checklist de 5 min)

- [ ] `npm test` → **33/33** verdes
- [ ] `npm run segredos` → nenhum segredo
- [ ] `npm start` e abrir http://localhost:3000/salas
- [ ] Terminal com fonte grande; cronômetro visível; deck e terminal lado a lado
- [ ] Aba do PR #4 e do Actions abertas (CI verde)
- [ ] Plano B: vídeo de 1 min de cada lab, caso a internet ou a IA falhem

> O servidor guarda as reservas em memória: **reinicie o `npm start` antes da demo** para começar do zero.

## Roteiro (10 min)

### 0:00–2:00 · Problema e SPEC (2 min)

- O problema: duas turmas na mesma sala, aula começa com 15 min de improviso.
- A SPEC-001 (reservar) e a SPEC-002 (cancelar), com 6 critérios Dado/Quando/Então cada uma.
- O que ficou **fora de escopo** e por quê (login, notificação, alterar horário).
- Uma frase de decisão: "quem cancela, até quando, e o que a API devolve" foi decidido por pessoas.

### 2:00–6:00 · Demo ao vivo (4 min)

Rodar nesta ordem (o array é compartilhado):

```powershell
# 1. A suíte inteira
npm test

# 2. Criar (CA-1 da SPEC-001) -> 201, situacao ativa (CA-6 da SPEC-002)
$r = Invoke-RestMethod -Method Post -Uri http://localhost:3000/reservas -ContentType 'application/json' `
  -Body '{"sala":"lab-1","inicio":"2030-03-11T14:00:00-03:00","fim":"2030-03-11T16:00:00-03:00","responsavel":"prof.ana"}'
$r

# 3. Conflito (CA-2 da SPEC-001) -> 409 com o intervalo ocupado
Invoke-RestMethod -Method Post -Uri http://localhost:3000/reservas -ContentType 'application/json' `
  -Body '{"sala":"lab-1","inicio":"2030-03-11T15:00:00-03:00","fim":"2030-03-11T17:00:00-03:00","responsavel":"prof.bruno"}'

# 4. Cancelar (CA-1 da SPEC-002) -> 200, situacao cancelada
Invoke-RestMethod -Method Post -Uri "http://localhost:3000/reservas/$($r.id)/cancelamento"

# 5. O horário voltou a ficar livre (CA-2 da SPEC-002) -> 201
Invoke-RestMethod -Method Post -Uri http://localhost:3000/reservas -ContentType 'application/json' `
  -Body '{"sala":"lab-1","inicio":"2030-03-11T14:00:00-03:00","fim":"2030-03-11T16:00:00-03:00","responsavel":"prof.ana"}'

# 6. Cancelar de novo (CA-5 da SPEC-002) -> 409 "ja cancelada"
Invoke-RestMethod -Method Post -Uri "http://localhost:3000/reservas/$($r.id)/cancelamento"

# 7. Regra dos 30 minutos (CA-3 da SPEC-002) -> 400 "30 minutos"
$ini = (Get-Date).AddMinutes(10).ToString('yyyy-MM-ddTHH:mm:sszzz')
$fim = (Get-Date).AddMinutes(70).ToString('yyyy-MM-ddTHH:mm:sszzz')
$p = Invoke-RestMethod -Method Post -Uri http://localhost:3000/reservas -ContentType 'application/json' `
  -Body "{`"sala`":`"lab-2`",`"inicio`":`"$ini`",`"fim`":`"$fim`",`"responsavel`":`"prof.ana`"}"
Invoke-RestMethod -Method Post -Uri "http://localhost:3000/reservas/$($p.id)/cancelamento"
```

No Mac/Linux, troque por `curl` (mesmos caminhos e corpos). Mostre também o hook barrando segredo:

```powershell
$chave = 'sk-' + 'ant-' + ('x' * 40)
@{ tool_name='Write'; tool_input=@{ file_path='src/config.js'; content="const k = `"$chave`";" } } | ConvertTo-Json -Compress `
  | node scripts/bloqueia-segredo.js; "exit=$LASTEXITCODE"
```

### 6:00–8:00 · A fábrica (2 min)

- `docs/fluxo.yaml`: as 6 etapas e onde uma **pessoa** decide (plano e PR).
- Planejador em contexto separado → plano aprovado (`docs/plano-spec-002.md`).
- Construtor: teste vermelho antes do código (mostre o histórico: 3 testes falhando no Lab 3).
- Revisor em contexto limpo: **APROVADO** com 6 achados, 5 aplicados.
- A melhor lição: **L-03** — o critério que passava sem a funcionalidade existir, e a regra nova no `/revisar-spec`.

### 8:00–10:00 · Números e honestidade (2 min)

- 33 testes, 4 PRs com CI verde, `main` protegida exigindo o check `testes`.
- 4 lições, 4 regras: `AGENTS.md`, `revisar-spec`, `escrever-teste`, `fluxo.yaml`.
- Custo de IA: Lab 1 **US$ 1,39** (Claude Code) · Lab 2 não medido · Labs 3 e 4 **US$ 0 a mais** (assinatura
  OpenCode Go), equivalente a **≈ US$ 0,39** no preço de API do DeepSeek V4.1 Flash. 29 mi de tokens, ~99% do cache.
- O que faríamos diferente: revisor antes do commit e teste HTTP de borda desde o plano.

## Onde cada ponto da rubrica aparece

| Critério (pts) | Onde mostrar |
|---|---|
| Funciona e foi provado (30) | `npm test` 33/33, demo ao vivo, CI verde no PR, bug proposital barrado |
| Qualidade da especificação (20) | `docs/specs/SPEC-001` e `SPEC-002`, 6 CAs, fora de escopo, `docs/plano-spec-002.md` |
| Pipeline e governança (20) | hook `.claude/settings.json`, `.githooks/pre-commit`, `.github/workflows/`, proteção da `main` |
| Lições e honestidade do diário (20) | `docs/licoes/L-01…L-04`, `diario/DIARIO.md` (erros com evidência) |
| Clareza da apresentação (10) | este roteiro, cronômetro, uma ideia por slide |

## Perguntas difíceis (e respostas curtas)

- **"O teste do CA-2 da SPEC-002 não passa de graça?"** Não: antes do filtro de cancelada, reservar de novo o
  mesmo horário devolvia 409. O teste falhou antes do código (L-03).
- **"Por que id inválido é 404 e não 400?"** Decisão registrada: o id pedido não existe; o CA-4 fixa 404 e os
  testes cobrem `abc`, vazio e `1.5`. É decisão de grupo, não acidente.
- **"Quanto custou?"** ≈ US$ 1,78 conhecido: US$ 1,39 no Lab 1 e ≈ US$ 0,39 nos Labs 3 e 4 (pagos pela
  assinatura). O Lab 2 não foi medido, e isso está no diário. O custo por card é o próximo passo.
- **"Por que duas ferramentas?"** Os Labs 1 e 2 foram no Claude Code; os 3 e 4, no OpenCode com DeepSeek. O
  processo (SPEC, teste vermelho, portões, revisor) não mudou: é o que a disciplina avalia, não a marca.
- **"O agente decidiu alguma regra de negócio?"** Não. As decisões estão no diário, com quem decidiu.
- **"Como sabem que o CI não foi burlado?"** Pre-commit roda testes e segredo localmente; o CI roda de novo; a
  `main` exige o check `testes`; o próprio script de segredo tem teste.
- **"O que deu errado?"** L-03 e L-04, com evidência e regra. Não esconder: a rubrica premia honestidade.

## Não faça

- Dizer "funciona na minha máquina" sem rodar o teste no telão.
- Esconder um erro do diário. A rubrica de 20 pontos é de **honestidade**, não de perfeição.
- Passar de 10 minutos: o cronômetro é parte da nota de clareza.
