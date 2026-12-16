# Changelog

Histórico consolidado das mudanças estruturais do framework. Para decisões arquiteturais com rationale, ver `memory/90-decisions/`.

### Como escrever uma entrada de versão

Toda versão nova (ao tagear / publicar) abre com uma subseção **`### O que melhorou`** em
linguagem de produto: o diff observável em relação à versão anterior — o que o usuário passa a
conseguir fazer, o que para de dar errado, o que fica mais simples. Só depois vêm as seções
técnicas (`Adicionado`, `Alterado`, `Mudança de contrato`, `Notas…`). A nota de release do
GitHub reusa esse bloco. O README também é reconciliado na mesma entrega — ver
[`docs/publishing.md`](docs/publishing.md).

---

## [5.4.1] — 2026-12-16 — Ferramentas e jornada de instalação

### O que melhorou

- `forja tools:doctor` agora mostra o comando certo para instalar o CodeGraph e integrar seus comandos ao CLI.
- A validação da jornada e o pacote distribuído ignoram o cache `.next` criado pelo painel local.
- A entrada do painel local apresenta rastreabilidade, custos e operação supervisionada antes do login, com layout adaptado a telas menores.
- O proxy do painel restringe as rotas por método, bloqueia caminhos ambíguos e rejeita mutações vindas de outra origem.

### Corrigido

- O guia de capacidades externas instala CodeGraph pelo pacote npm oficial `@colbymchenry/codegraph`.
- A verificação de jornada não falha quando o Next.js cria arquivos locais durante o desenvolvimento.
- A allowlist anterior podia ser contornada com segmentos codificados e encaminhar uma operação de criação de execução ao servidor.

## [5.4.0] — 2026-12-15 — Painel local e busca de specs

### O que melhorou

- No clone do Forja, `npm run dashboard:local` inicia a API e o painel com um único comando. O terminal mostra o endereço e gera um token de acesso quando você não fornece um.
- A aba de rastreabilidade permite localizar uma spec pelo slug ou pelo identificador, como `SPEC-056`.
- Os guias em português e inglês acompanham a criação do primeiro projeto, da instalação à verificação das instruções de IA.

### Alterado

- O gerador NestJS e os templates `clean-arch` e `saas-starter` passaram a usar NestJS 12.3.
- A validação de JSON Schema e dos manifests de checks usa a versão de `fast-uri` declarada pela CLI.

---

## [5.3.1] — 2026-11-16 — Windows funcional

### O que melhorou

- **`llm:run`, `llm:doctor` e `eval:agents` funcionam no Windows.** O Forja encontra e executa
  os CLIs de agente instalados pelo npm (`codex.cmd`, `claude.cmd`, `gemini.cmd`) sem WSL.
  O timeout derruba a árvore inteira do processo — um agente estourado para de queimar token.
- **`forja simulate` funciona no Windows.** O worktree Git é criado, o comando roda e a
  limpeza fecha sem EPERM. O npm é resolvido pelo shim `.cmd` correto.
- **`spec:trace` conta critérios em checkouts CRLF.** Projetos clonados no Windows não
  reportam mais 0/0 critérios por causa do separador de linha.
- **O CI bloqueia em toda célula.** Windows deixou de ser tolerância informacional e agora
  segura o merge como ubuntu e macOS. Regressões de plataforma não chegam ao release.

### Corrigido

- Spawn de `.cmd`/`.bat` sem `shell: true` (CVE-2024-27980) resolvido por launcher próprio
  com quoting de cmd.exe testado contra injeção de argumentos (#86).
- `resolveCommand` prefere extensão executável (`.cmd`/`.exe`) sobre scripts sem extensão
  que o `where` lista primeiro (#86).
- `sandboxEnvironment` inclui `APPDATA`, `LOCALAPPDATA`, `COMSPEC`, `PATHEXT` — npm e git
  funcionam dentro do worktree sem herdar secrets (#86).
- Caminhos 8.3 (`RUNNER~1`) canonicalizados com `realpathSync` antes de comparação (#86).
- `parseCriteria` aceita CRLF (`\r?\n`) no checklist de specs (#86).

### Adicionado

- `lib/exec.ts`: módulo portável de subprocesso — `resolveCommand`, `spawnAgent`, `runShell`,
  `killTree`. Sem dependência nova. 14 testes incluindo roundtrip de argumentos hostis (#86).

---

## [5.3.0] — 2026-11-14 — Supervisão, execução vinculada e qualidade verificável

### O que melhorou

- **Supervisão num painel de leitura.** Cinco abas reúnem próxima ação, rastreabilidade dos
  critérios, custos observados, gates e operação. O painel usa as capacidades de leitura
  declaradas pelo servidor, exige autenticação e não inventa custo quando não há uso medido.
- **Planejamento conectado ao contexto real.** A composição do servidor pode produzir propostas
  revisáveis a partir de tarefas, handoffs e memória, com orçamento e proveniência. A revisão
  fica persistida e verifica mudanças nas fontes; aprovar um plano não dispara execução nem
  substitui a autorização das capacidades.
- **Tarefas acompanham a execução supervisionada.** Runtime, tarefa e handoff mantêm vínculos e
  recuperação persistente. Conclusão exige validação independente; falha ou ausência de checks
  não libera dependências. Uma sprint pausada impede novos pedidos de execução ou retomada,
  sem impedir cancelamento nem reconciliação de resultados terminais.
- **Contexto mais enxuto e qualidade mensurável.** Trechos FTS5, sincronização incremental e
  orçamento no contexto de código reduzem conteúdo desnecessário. A documentação de comandos
  é derivada do registro; o diagnóstico detecta divergências e a cobertura tem piso versionado.
- **Quem vem da 5.1.0 também recebe as melhorias descritas na seção 5.2.0:** checkpoints de
  sessão, critérios de aceite ligados a testes, avaliação de agentes e isolamento da auditoria
  durante a suíte de testes.

### Segurança e correções

- A autorização de capacidades usa categorias registradas pelo host, não a classificação
  fornecida pelo cliente. A correção protege o caminho de execução supervisionada contra
  autorização incorreta de operações de escrita.
- Aprovações ficam vinculadas à operação, entrada validada e escopo. Mudanças incompatíveis
  com uma aprovação anterior exigem nova aprovação; evidências contraditórias não sustentam aceite.
- Falhas do CLI preservam o diagnóstico e não são convertidas em sucesso do runtime.
- Caminhos e leitura de documentos toleram diferenças de separadores e CRLF; a saída JSON
  extensa não é truncada ao encerrar o processo.

### Uso e limites conhecidos

- Integrações que registram capacidades podem declarar `CapabilityRegistration.categories`;
  quando ausente, a classificação usa `definition.permissions`. `categories` enviado numa
  requisição não altera a autorização. Preserve as categorias específicas no registro do host.
- O servidor padrão continua somente leitura. Planejamento com escrita, revisão e conclusão
  validada exigem política, revisor confiável e validator configurados na composição do host.
- O dashboard é opcional e operado a partir do checkout; a instalação npm continua CLI-first.
- Pausar uma sprint não interrompe um handler já em andamento nem torna atômicas pausas
  concorrentes com um pedido de execução.
- O inventário Windows de runtime de agentes, `simulate` e jornada `spec:trace` permanece
  aberto em `specs/v6-quality-gates/spec.md`; esta versão não declara portabilidade completa.

## [5.2.0] — 2026-10-22 — Memória de sessão, critérios ligados a testes e avaliação de agentes

### O que melhorou

- **A IA não perde o fio quando o contexto é compactado.** Em projetos conectados ao Claude Code, cada
  sessão que muda alguma coisa deixa um checkpoint em `memory/60-runs/sessions/` (arquivos editados,
  specs tocadas, comandos `forja`, commits), atualizado ao fim de cada turno e antes de compactar.
  Depois da compactação o checkpoint volta para a IA; numa sessão nova, ela vê onde a anterior parou.
  Nenhum texto de prompt nem comando inteiro entra na memória. Projetos existentes ganham os hooks com
  `forja project:upgrade --apply` (SPEC-052, ADR-0091).
- **Dá para saber quais critérios de aceite têm teste.** `forja spec:trace` lista, para cada `AC-N`
  de cada spec, os testes que o citam (`SPEC-NNN AC-N` no nome ou num comentário), os critérios sem
  teste e as citações a critérios que não existem mais. `--strict` vira gate: spec aprovada ou pronta
  com lacuna sai com 2. O `AGENTS.md` e a skill `testing` do projeto ensinam a convenção (SPEC-053,
  ADR-0092). Fixture com citações de exemplo fica entre `spec-trace:off` e `spec-trace:on`. No
  próprio Forja, 48 de 340 critérios têm teste citando — o ponto de partida.
- **Dá para medir se os agentes seguem o Forja.** `forja eval:agents --agent claude|codex` roda uma
  suíte de tarefas (registrar decisão, começar feature, testar um critério, responder pela memória,
  achar a próxima ação) com o agente real num projeto descartável, corrige pelo que ficou no disco e
  guarda o histórico em `.context/agent-evals.jsonl`, comparando com a execução anterior. Custa uma
  sessão real por caso: há teto de custo por caso no Claude e timeout nos dois (SPEC-054, ADR-0093).

### Corrigido

- **`npm test` não grava mais na sua trilha de auditoria.** Dois testes chamavam o CLI com o ambiente
  do shell e deixavam entradas `spec:new` e `simulate --json` em `~/forja-workspace/.context/forja-runs.jsonl`
  a cada execução da suíte. A suíte agora roda inteira com um workspace isolado
  (`test/isolate-workspace.mjs`, pré-carregado pelo script `test`), e `test/test-isolation.test.js`
  falha se o isolamento sair.

## [5.1.0] — 2026-10-21 — Skills, template de SaaS e mais agentes

### O que melhorou

- **O projeto passa a ter skills que as IAs realmente carregam.** São 34 skills em pt-BR (avaliar
  produto, levantar e fatiar requisitos, event storming, modelagem de domínio, ADR, API, migrações,
  arquitetura de front-end, acessibilidade, desempenho web, atualização de dependências, testes,
  code review TypeScript, modelagem de ameaças, LGPD, observabilidade, release e git), instaladas em
  `.claude/skills/` (Claude Code) e `.agents/skills/` (Codex). As 9 "skills" anteriores eram esboços
  que nenhuma IA lia.
- **As skills falam a língua do Forja.** As que produzem artefatos dizem onde gravar: ADR em
  `memory/90-decisions/`, requisitos em `specs/<slug>/spec.md`, entrega como handoff, postmortem com
  `forja incident:record`. Cada sub-agent de papel lista as skills que deve usar.
- **Conferido como o resto da conexão:** `forja project:wire --check` valida as skills (frontmatter,
  referências entre elas e comandos citados), e uma skill que você editar não é sobrescrita.
- **Novo template: `forja project:new minha-saas --template saas-starter`.** Uma API NestJS 12
  multi-tenant que instala, compila e passa nos testes: cadastro que cria a organização, login e
  refresh com papéis, planos com transições validadas e fatura mensal. O tenant vem sempre do token
  (recurso de outro tenant responde 404), o preço vem da tabela de planos, nunca do cliente, e a API
  não sobe sem os segredos configurados. O boilerplate antigo não compilava.
- **Mais agentes no `llm:run`: Gemini CLI, GitHub Copilot CLI, Cursor e opencode**, todos em modo
  somente leitura (o Forja aplica as mudanças, não o provedor). Gemini e Cursor reportam uso de
  tokens. O perfil `copilot` deixou de chamar o `gh copilot suggest`, que só sugeria comandos de
  shell.

### Adicionado

- `templates/project/skills/` (SPEC-051, ADR-0089); checks `skills-claude`/`skills-codex` no
  `project:wire`; passo `skills` na jornada; `test/project-skills.test.js`.
- `boilerplates/02-saas-starter` como template validado (`"template": true`), na matriz
  `project-smoke-full` do CI; ADR-0088 atualizado.
- Adapters `gemini-cli` (`--approval-mode plan -o json`), `copilot` (`copilot -s -p`), `cursor`
  (`cursor-agent -p --mode plan --output-format json`) e `opencode` (`run --agent plan`), com
  normalizadores em `lib/llm/json-output.ts`; `llm:doctor` exige as flags de somente leitura
  (ADR-0090). `copilot`, `cursor` e `opencode` vêm desligados nos perfis padrão.

### Removido

- Skills de esboço do gerador (`skills/` na raiz do projeto) e `scripts/lib/skill-loader.mjs`.
- Do `02-saas-starter`: o backend antigo (segredo JWT padrão, cobrança com valor do cliente,
  `Math.random` simulando pagamento), Redis sem uso no `docker-compose.yml` e os guias desatualizados.

## [5.0.1] — 2026-10-10 — Correção: o upgrade nunca toca o código do projeto

### O que melhorou

- **`forja project:upgrade` não mexe mais no código do projeto.** Na 5.0.0, um projeto com pasta
  `backend/` recebia o scaffold do backend NestJS — inclusive quando o backend era de outra stack (um
  backend Python ganharia um app Nest inteiro). Agora o upgrade traz só a camada do Forja (memória,
  agentes, prompts, skills, scripts) e a conexão com a IA; `backend/`, `frontend/`, `apps/`,
  `packages/` e `src/` ficam de fora.
- **A memória de um projeto existente não ganha conteúdo de exemplo.** Os domínios de exemplo do
  scaffold (`memory/30-domains/auth`, `billing`) não entram mais pelo upgrade; ao lado dos domínios
  reais, a IA os leria como parte do produto. Agente e skill de NestJS só entram em projeto que usa
  NestJS.
- **`npm run build` mantém o `forja` executável.** Para quem usa o Forja linkado ao checkout
  (`npm link`), o comando e os hooks dos projetos não falham mais com "Permissão negada" depois de
  recompilar.

### Corrigido

- `scripts/project-upgrade.ts` / `lib/project-upgrade.ts`: referência sempre `--only-memory`; plano
  exclui diretórios de código, domínios de exemplo e peças Nest fora de projeto Nest (#73). Teste de
  regressão em `test/project-adoption.test.js`.
- `package.json` (`build`): restaura o bit de execução dos `bin` após o `tsc`.
- `docs/init-project.md` e ADR-0086 alinhados ao novo comportamento do upgrade.

### Notas

- Achado ao migrar um workspace real com `project:upgrade --all`. Quem usou o `--apply` da 5.0.0
  num projeto com `backend/` que não é o gerado pelo Forja deve revisar o `git status` do backend.

## [5.0.0] — 2026-10-09 — Projeto conectado à IA e a jornada do usuário como gate

### O que melhorou

- **O projeto já nasce conectado à sua IA.** `forja project:new` escreve as instruções nos arquivos
  que cada IA lê sozinha (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md`),
  configura os hooks do Claude Code (cada sessão abre com specs, handoffs e saúde do projeto; citar
  uma spec no prompt anexa spec, plan e tasks), instala seis sub-agents por papel e registra o
  servidor MCP do Forja. Antes, as instruções iam para uma pasta que nenhuma IA lê e mandavam rodar
  comandos que não existiam no projeto.
- **`project:new` funciona instalado e no checkout, e não mente mais.** No pacote publicado o projeto
  saía sem instruções, sem design-md e com scripts apontando para arquivos ausentes, e mesmo assim
  terminava com "Tudo pronto!". No checkout, nem rodava. Agora sai completo, com a memória já
  indexada, e quando algo essencial falha o comando sai com exit 1 e lista as pendências.
- **A inteligência funciona dentro do projeto.** `context:smart --mode task` passa a achar o que a
  tarefa pede (o modo task nunca tinha funcionado). A memória do projeto deixa de receber as specs do
  framework. `code:impact` analisa o código do projeto, não o do Forja. Handoffs ficam com o projeto
  de origem, e `forja next` passa a apontar o handoff mais antigo em aberto.
- **Um comando para conectar e conferir:** `forja project:wire` (e `--check`) liga ou verifica
  instruções, hooks, sub-agents, MCP e `.gitignore`. Também confere que todo comando citado à IA
  existe e que todo script do `package.json` aponta para um arquivo real. O `tools:doctor` mostra o
  mesmo quadro quando roda num projeto.
- **Adotar o Forja num repositório que já existe:** `forja project:wire` seguido de
  `forja project:upgrade --apply`, sem instalar backend nem sobrescrever arquivos.
- **Projetos antigos se religam com um comando:** `forja project:upgrade --apply` migra projetos
  gerados antes da v5, e `forja project:upgrade --all` faz o relatório (e com `--apply`, a migração)
  do workspace inteiro. Antes, o upgrade instalava um backend NestJS inteiro em quem não tinha.
- **O MCP do Forja chega a todas as IAs:** além do Claude Code, o projeto registra o servidor `forja`
  no Codex (`.codex/config.toml`), no Gemini CLI (`.gemini/settings.json`) e no Copilot do VS Code
  (`.vscode/mcp.json`).
- **Projeto a partir de um template que funciona:** `forja project:new pedidos --template clean-arch`
  parte de um boilerplate com instalação, build, testes e lint provados no CI. Boilerplates ainda não
  validados ficam como referência, e o `--template` os recusa dizendo por quê
  (`forja project:templates` mostra qual é qual).
- **O backend gerado roda o que anuncia:** segue o padrão do NestJS 12 (ESM, Vitest, oxlint). Antes,
  compilava, mas `npm test` não carregava, o lint nunca tinha rodado e o painel `/api/ops` lia um banco
  que não existia. Agora ele mostra as specs, os handoffs em aberto e a memória do projeto.
- **Handoffs com dono:** `forja agent:route list --mine` lista os handoffs do projeto em que você está,
  cada um com o projeto de origem, e o `tools:doctor` avisa quando sobra um handoff órfão.
- **Dependências em dia e sem vulnerabilidades:** NestJS 12, TypeScript 7, better-sqlite3 13 (que traz
  o binário pronto e não depende de script de instalação, bloqueado por padrão no npm 11), Next 16.4 e
  React 19.3. O `npm audit` sai zerado.
- **Nenhuma versão sai com essa desconexão de novo.** A jornada inteira do usuário (workspace →
  projeto → memória, contexto, specs, gates, hooks, MCP, handoff) roda no `npm test` e no
  `release:check` contra o pacote instalado, e reprova se qualquer comando escrever dentro do pacote.
- **Repositório mais limpo:** sai o dashboard congelado (`dashboard/`), PNGs soltos, aliases
  duplicados e branches antigas. O dashboard opcional é o `apps/dashboard`
  (`npm run dashboard:api` + `npm run dashboard:dev`).

### Mudança de contrato (breaking)

- **Node ≥ 22** (`engines`).
- Projetos novos não recebem `.ia-instructions/`; a cadeia de fallback entre IAs vai para
  `.forja/models.json`. O backend gerado perde `memory:db:init`; `memory:db:sync`/`query` chamam o
  `forja`. Migração: `forja project:upgrade --apply` dentro do projeto.
- Comandos removidos: `init:project` (use `project:new`) e os aliases npm `ops:plan`,
  `ops:handoff`, `ops:check`, `ops:sprint` (use `gsd:*` e `sprint:status`). A flag `--interactive`
  do gerador, que só simulava um modo interativo, saiu.
- `dashboard/` removido (ADR-0087).
- Backend gerado em ESM (`"type": "module"`, imports com `.js`), Vitest no lugar do Jest e oxlint no
  lugar do ESLint. Projetos existentes não são migrados.
- Hooks e MCP de um projeto chamam o binário `forja`: instale com `npm i -g forjajs`.

### Adicionado

- `lib/paths.ts`: `pkgRoot`/`codeRoot`/`script()` — raízes resolvidas num lugar só; `test/paths.test.js`
  vigia a classe "raiz via `__dirname`" e "extensão cravada em spawn" (ADR-0086).
- `lib/project-wiring.ts`, `templates/project/` e os comandos `project:wire`,
  `hook:session-start` e `hook:user-prompt`.
- `lib/core/journey.ts` + `test/journey.test.js` + check `consumer-journey` no `release:check`;
  `test/project-adoption.test.js`.
- `currentProjectName()` (`lib/workspace.ts`) e carimbo `project` nos handoffs.
- `npm run dashboard:api` (API do `apps/server` compilada).
- `lib/templates.ts`, `forja project:templates`, `project:new --template` e
  `project:smoke --template`. Novo job de CI `project-smoke-full` (padrão + cada template), coberto por
  `test/templates.test.js` (ADR-0088).
- `project:upgrade --all [--apply] [--json]`; `agent:route list --project/--mine`; check
  `handoff-orphans` no doctor; check `mcp-ias` no `project:wire`.
- `project:smoke --full` roda `test`, `test:e2e` e `lint` além do build.

### Corrigido

- Vinte scripts que no pacote instalado resolviam a raiz em `dist/` (`setup`, `project:new`,
  `project:upgrade`, gates de drift/arquitetura, health, release etc.).
- `lib/core/model-pricing.json` não chegava ao pacote: preços passam a ser lidos da raiz do pacote.
- `sync:universal` no modo embedded indexava specs/boilerplates do framework e gravava os nós do
  projeto como globais; `ContextBuilder` lançava em todo modo task (`MATCH` dentro de `OR`) e
  quebrava com termos como `pix-qr` (agora `ftsQuery`).
- `query:universal` saía 0 em erro e quebrava com hífen/dois-pontos.
- `project:check` sem argumento tratava qualquer projeto como o repo do framework (64% num
  projeto recém-gerado).
- `spec:new` numerava a primeira spec como SPEC-002 (contava a pasta recém-criada).
- `hermes:handoff`/`gsd:handoff` e `code:*` rodavam no diretório do pacote;
  `project:dashboard`, `memory:extract` e a auditoria sem workspace gravavam dentro do pacote.
- MCP anunciava a versão `2.0.3` fixa; agora a do pacote.
- Template de ADR do projeto ganhou Status/Data (antes `adr:list` mostrava "status desconhecido").
- `demo:workspace` gera um projeto conectado e indexado, e a instrução de uso aponta para a CLI.
- Mensagens de uso citam `forja <comando>`, não scripts internos.

### Notas

- ADRs: [0086](memory/90-decisions/0086-projeto-conectado-e-jornada-como-gate.md),
  [0087](memory/90-decisions/0087-remover-dashboard-legado.md) (supersede a 0022),
  [0088](memory/90-decisions/0088-templates-validados.md).
- Handoffs #1–#14 arquivados: #1–#13 eram do framework (SPEC-030, 043–050, entregues na 4.1.x); o #14
  era de um projeto que não existe mais no workspace.
- Próximos templates: 02-saas e 03-ecommerce (exigem refazer a camada de dados), 04 e 05 (topologia
  própria). Entram quando passarem no `project-smoke-full`.

## [4.1.2] — 2026-09-18 — Correção: status reconhece specs e indexador suporta symlinks de projetos

### O que melhorou

- **`forja status` e `forja next` passam a reconhecer as specs do projeto corretamente.** Quando executado a partir de um projeto consumidor (modo embedded ou via CLI), o status não mais reporta falsamente "nenhuma spec" nem lista as specs do próprio framework Forja. A raiz do repositório/projeto é resolvida dinamicamente, permitindo também consultar um projeto específico (`forja status <projeto>`).
- **O parser de status das specs agora é flexível e tolerante.** Suporta cabeçalhos de status com ou sem negrito/bullets, remove backticks (ex.: `` `approved` ``) e reconhece termos em português (`em implementação` → `implementing`, `concluído` → `done`, `aprovado` → `approved`).
- **Indexador da memória universal (`sync:universal`) e `project:list` passam a reconhecer vínculos simbólicos (symlinks).** Diretórios de projetos linkados via symlink em `projects/` (como em `~/forja-workspace/projects/`) deixam de ser ignorados por `Dirent.isDirectory()`, sendo totalmente descobertos, listados e indexados com seus diretórios de `specs/`, `memory/`, `docs/` e `design-md/`.

### Corrigido

- `scripts/forja-status.ts`, `scripts/hook-session-start.ts` e `scripts/sprint-manager.ts`: substituída a resolução estática baseada em `__dirname` por resolução dinâmica (`resolveRepoRoot` / `getWorkspaceRoot` / `process.cwd()`), eliminando o bug em que o caminho apontava para `node_modules/forjajs/dist` ou a raiz do framework (#70).
- `lib/specs-index.ts`: regex e normalizador flexíveis para cabeçalhos de status SDD em specs (#70).
- `lib/workspace.ts`: `listProjects()` atualizado para inspecionar `entry.isSymbolicLink()` via `fs.statSync()`, permitindo listar diretórios linkados por symlinks (#70).
- `scripts/sync-universal-memory.ts`: `walk()` atualizado para seguir links simbólicos de diretórios, uso de `listProjects()` na varredura de projetos e inclusão de `projectPath/specs` na indexação (#70).


## [4.1.1] — 2026-09-08 — Disciplina de release: README + "O que melhorou" acompanham toda versão

### O que melhorou

- **Toda versão nova passa a dizer, em linguagem de produto, o que melhorou.** Cada entrada do
  `CHANGELOG.md` abre por uma subseção `### O que melhorou` — o diff observável vs. a versão
  anterior — antes das seções técnicas. É esse bloco que vira a nota de release no GitHub.
- **O README não fica mais para trás.** Reconciliar `README.md` e `README.pt-BR.md` com o
  comportamento da versão virou passo obrigatório do runbook de release, não um "se lembrar".

### Alterado

- `CHANGELOG.md` ganha a seção **"Como escrever uma entrada de versão"** e um esqueleto em
  `[Unreleased]`; a entrada da 4.1.0 foi retroalimentada com sua subseção `### O que melhorou`.
- `docs/publishing.md` — "Preparar uma versão" reescrito como checklist de 6 passos: reconciliar
  README (passo 2) e escrever o `### O que melhorou` (passo 3) são explícitos; a etapa de tag no
  GitHub aponta para esse bloco como corpo da release.
- `docs/agent-operating-contract.md` (§Entrega) e `CLAUDE.md` (§Convenções → Releases) registram
  a regra: README reconciliado + subseção `### O que melhorou` são parte da entrega de qualquer
  bump de versão / tag / publicação.
- `README.md` / `README.pt-BR.md` — nova convenção **Releases** / **Releases**.

### Notas

- Sem mudança de código nem de contrato de CLI. Nenhum comando, flag ou saída `--json` muda.

## [4.1.0] — 2026-09-08 — Roadmap v4.1: menos erros, mais intuitivo, mais funcional com LLMs

### O que melhorou

- **Menos erros na CLI.** `--json` agora sempre devolve um único objeto com chave `status`
  (`ok`/`error`/`rejected`) e exit codes previsíveis (0/1/2/127); comando com argumento
  obrigatório faltando imprime o `Uso:` e falha limpo, sem stack trace; `simulate` com
  recomendação `discard` passa a sinalizar rejeição (exit 2) em vez de fingir sucesso.
- **Operação mais intuitiva.** `forja help <comando>` (e `--help`) explica uso, exemplos e
  próximos passos; `forja setup` cobre o primeiro uso num comando; `forja status` dá o retrato
  único do estado e `forja next` diz a próxima ação e o comando exato; erro de digitação
  (`forja plan`) sugere o comando certo (`spec:plan`); o `help` sem argumento mostra só o núcleo,
  agrupado por domínio.
- **Mais funcional com LLMs.** Adaptador **Claude** com retomada de sessão (`llm:run --resume`,
  `llm:sessions`), paridade com o Codex; `llm:run --engineer` injeta o contexto de engenharia no
  prompt; `llm:recommend` passa a pesar latência e custo com evidência por candidato; `llm:eval`
  reporta p50/p95 e custo por tarefa aceita; o fluxo SDD roda por MCP (cobertura 6 → 18 comandos).
- **Gerador de projeto mais confiável.** `project:smoke --ai <lista>` exercita o caminho real
  multi-IA (memória + instruções nativas por IA) e o CI roda isso em matriz a cada PR.
- **Drift sentinel utilizável.** `forja drift:check --all` roda o sentinela uma vez por projeto
  do workspace — o modo lote para retomar projetos parados há meses (SPEC-030 fecha em `done`).

**Roadmap v4.1 concluído** ([`docs/roadmap-v4.1.md`](docs/roadmap-v4.1.md)): as 12 workstreams
(W1–W12) — menos erros, operação mais intuitiva, mais funcional com LLMs — foram implementadas
pelo pipeline SDD do próprio Forja e merjadas em `main` (PRs #61–#69). Specs SPEC-043 a SPEC-050
em `done`; `drift-sentinel` (SPEC-030) segue `implementing` por desenho (ADR-0084, janela de
observação até 2026-10-08). ADRs estruturais: 0082 (contrato de saída CLI), 0083 (cobertura MCP
declarativa), 0084 (fecho do drift-sentinel), 0085 (adaptador Claude). Detalhe de cada frente
nas entradas abaixo.

### Adicionado

- `forja llm:run --engineer "<objetivo>"` — monta o contexto pelo façade `engineer` (ADRs, risco,
  fluxo, …) e o embute no prompt. O hash cobre o prompt transmitido; em `contextRefs` fica só a
  referência `engineer:<objetivo>`, nunca o conteúdo. Falha do façade → `errorCode:
  "ENGINEER_FAILED"` antes de chamar o provedor. (SPEC-048)
- `forja llm:sessions list|show` — leitura das sessões LLM registradas (`llm_session`) para
  recuperar o `SESSION_ID` que `llm:run --resume` exige. Somente leitura. (SPEC-048)
- `forja llm:eval` reporta `durationMsP50`/`durationMsP95` e `costPerAcceptedTask`
  (`totalCost / tarefas aceitas`; 0 quando nenhuma). As métricas anteriores não mudam. (SPEC-049)
- `forja llm:recommend` pondera **latência e custo** além do fit declarado e do sucesso local
  (bônus limitado — nunca inverte um fit) e devolve `evidence` por candidato
  (`samples`, `medianDurationMs`, `meanCostUsd`, `successRate`) + `reasons` com `latency:p50=…` /
  `cost:$…/run`. Nenhum percentual de ganho é afirmado antes de um baseline de 30 dias. (SPEC-049)
- Adaptador **Claude** com paridade de retomada e formato: `llm:run --profile claude` invoca
  `claude -p "<prompt>" --output-format json [--resume <id>]` (`shell:false`, sem ler API keys),
  normaliza o objeto JSON único do provedor (`result`/`session_id`/`usage`) e trata
  `is_error`/`subtype` como erro visível. `RESUME_PROVIDERS = { codex, claude }` — `--resume` e
  `llm:sessions` passam a valer para Claude. `--output-schema` com o perfil `claude` é validação
  **local (Ajv)**, não geração garantida pelo provedor; `llm:probe claude` reporta
  `features.resume: true` / `features.outputSchema: false`. (SPEC-050, ADR-0085)
- `forja help <comando>` — uso, argumentos posicionais, exemplos e próximos passos de cada
  comando, a partir de campos novos e opcionais do registry (`usage`, `cliArgs`, `examples`,
  `next`, `spec`, `tier`). `forja <comando> --help` faz o mesmo inline. (SPEC-043)
- `forja setup` — rotina de primeiro uso (`workspace:init` + `sync:universal`) atrás de
  confirmação; `--yes` para uso não-interativo; aborta sem efeito quando não há TTY. (SPEC-043)
- `forja status` — retrato único do estado: workspace, sprint, corrida orchestrate aberta,
  specs por status, últimos runs, handoffs em aberto. `--json` estável; cada seção degrada com
  `indisponível: <motivo>`. (SPEC-044)
- `forja next` — a próxima ação recomendada e o comando exato, por prioridade determinística
  (workspace ausente → `setup`; memória crua → `sync:universal`; corrida travada → parecer +
  `orchestrate:advance`; spec `approved` sem plan → `spec:plan`; …). `--json` →
  `{ action, command, reason }`. (SPEC-044)
- `suggest()` passou a casar por substring **e** distância de edição sobre o nome completo:
  `forja plan` sugere `spec:plan`. Toda mensagem de comando desconhecido termina com
  `forja help <palpite>`. (SPEC-043)
- Argumento posicional obrigatório em falta falha **antes** de invocar o script-filho, imprimindo
  o `Uso:` do comando — sem stack trace. (SPEC-043)
- **Contrato de saída da CLI** ([ADR-0082](memory/90-decisions/0082-contrato-saida-cli.md),
  [`docs/contrato-saida-cli.md`](docs/contrato-saida-cli.md)): `--json` emite um único objeto com
  chave `status` (`ok`|`error`|`rejected`); exit codes 0/1/2/127. `lib/cli-output.ts`
  (`emitOk`/`emitError`/`emitRejected`) impõe o formato; `test/cli-output-contract.test.js` itera
  o registry e reprova qualquer `json: true` que desvie. Conjunto conformado: `status`, `next`,
  `engineer`, `simulate`, `cost:economy`, `token:economy`. (SPEC-045)
- **Cobertura MCP de 6 → 18 comandos** ([ADR-0083](memory/90-decisions/0083-mcp-cobertura-declarativa.md)):
  `spec:new`, `spec:plan`, `spec:tasks`, `query:universal`, `engineer`, `risk:assess`,
  `orchestrate:status`, `orchestrate:advance`, `drift:check`, `code:context`, `status`, `next`
  viram capabilities tipadas — `forja mcp:start` → `tools/list` passa a expô-las e o fluxo SDD
  roda por `tools/call`. Mapeamento argv↔payload declarativo (`apps/cli/src/params.ts`,
  `parseArgv`/`argvFor` inversos com round-trip test); o `if/else` por comando some. `spec:check`
  e `tools:doctor` fecham o débito D7 de SPEC-045 (agora `json: true`). (SPEC-046)
- `forja project:smoke --ai <lista>` — o gate do projeto gerado passa a exercitar o caminho real
  do `--ai` (memória + instruções nativas por IA), gerado só-memória e sem rede. (SPEC-047)
- Check `ai-instructions` no `project:smoke`: quando `--ai` é pedido, prova que cada
  `.ia-instructions/<ai>.md` deriva da mesma fonte (corpo byte-idêntico entre IAs, só o cabeçalho
  muda) e que `models.json` bate com a lista. É o análogo do `agent-topology`, na saída do gerador. (SPEC-047)
- `.github/workflows/ci.yml` — job `project-smoke-ai` em matriz (`claude` · `copilot` ·
  `claude,copilot,gemini,codex`), tier barato, a cada PR e push. (SPEC-047)
- `lib/multi-ai-instructions.ts` — a escrita das instruções nativas por IA vira função `lib/`
  testada, compartilhada por `bin/init-project.ts` e pelo smoke. (SPEC-047)
- `forja drift:check --all` — roda o sentinela de drift uma vez por projeto do workspace, cada um
  num grafo isolado e persistente (`<projeto>/.context/drift-graph.db`). É o modo lote que a
  SPEC-030 §3 previa: rodar antes de retomar um projeto parado há meses. (SPEC-030, ADR-0084)

### Alterado

- **SPEC-030 (Drift Sentinel) fecha** ([ADR-0084](memory/90-decisions/0084-drift-sentinel-fecha.md)):
  a métrica de sucesso do §8 (drift real encontrado no mundo) era infalsificável como bloqueio de
  `done` — foi reformulada para um aceite verificável agora (determinismo, zero falso positivo no
  monorepo, `--all` completa), e "drift real no mundo" virou janela de observação até 2026-10-08.
  `drift:check` segue como gate opt-in (`check:all --with-drift`), inalterado. Status → `done`.
- **`--json` de comando-capability** (`spec:check`, `tools:doctor`, `code:impact`, `spec:new`, …)
  deixa de emitir o `ExecutionResult` cru e passa a seguir o contrato de saída (`{ status, … }`)
  via o adaptador `toContract` em `bin/forja.ts`. O consumo por MCP (`tools/call`) não muda.
  (SPEC-046, ADR-0083)
- **`token:economy --json`** deixa de emitir um array cru — passa a `{ "status": "ok",
  "rows": [...] }`. Quebra do JSON desse comando (ADR-0082). (SPEC-045)
- **`simulate`** com recomendação `discard`: exit code passa de `0` para **`2`** e, com `--json`,
  `status: "rejected"` — é um gate negativo, não sucesso (ADR-0082). (SPEC-045)
- **`cost:economy --json`** deixava de ser parseável (avisos de texto iam no stdout); agora o
  stdout é só o objeto, avisos vão para o stderr. (SPEC-045)

- `forja help` (sem argumentos) lista só os comandos do núcleo (`tier: 'core'`), agrupados por
  domínio, com rodapé para `forja help --all`. `forja help --all` preserva a saída completa
  anterior; os sufixos `(SPEC-0XX)` saíram das descrições do núcleo para o detalhe de `help <cmd>`. (SPEC-043)
- `orchestrate` e os comandos de estado (`status`, `next`) abrem o bloco GSD no `forja help` —
  o caminho feliz em primeiro lugar. (SPEC-044)
- `tools:doctor` e o bloco `<framework-status>` do SessionStart agrupam os checks em três blocos
  rotulados — **Bloqueia o fluxo**, **Rotina de primeiro uso**, **Opcional (ferramentas)**. O
  exit code do gate é inalterado. Mudança aditiva. (SPEC-043)
- `listSpecs` e `openHandoffs` saíram de `scripts/hook-session-start.ts` para
  `lib/specs-index.ts` / `lib/handoffs-index.ts`, compartilhados com `forja status`. `listRuns`
  novo em `lib/orchestrate.ts`. (SPEC-044)

### Notas de contrato

- Decidido no plan (`specs/cli-intuitiva-v1/`): o `--fix` da spec original virou o comando
  dedicado `forja setup` — `tools:doctor` continua só diagnóstico, por desenho. O campo de args
  posicionais no registry chama-se `cliArgs` (não `args`, que é o prefixo fixo do spawn).
- `spec:check` e `tools:doctor` entraram no contrato de saída via SPEC-046: o envelope da
  capability MCP é convertido pelo adaptador `toContract` em `bin/forja.ts` (fecha o débito D7
  de SPEC-045).

## [4.0.0] — 2026-09-05 — Integrações LLM, sessões e validação

- Prompts, skill de roteamento, instruções nativas e templates SDD alinhados ao contrato comum de execução e evidências.

### Mudança de contrato

`llm:run` retorna `costUsd: null` e `costSource: "unknown"` quando não existe preço local para o
modelo; antes retornava zero. Consumidores do JSON precisam tratar null. Major version por essa
mudança de contrato. Sem schema ou checks explícitos, uma execução concluída continua retornando
exit zero e validação inconclusiva.

### Adicionado

- Perfil configurável para GPT-6 Astra via Codex, com esforço de raciocínio e timeout opcionais.
- Eventos JSONL do Codex normalizados em resposta, sessão, tokens e uso de cache informado.
- Retomada por ID registrado no Forja, vinculada ao projeto e à identidade declarada do perfil.
- JSON Schema validado localmente com Ajv antes e depois da chamada; geração estruturada no Codex.
- Checks independentes escolhidos em manifest local, executados sem shell e com timeout.
- Evidências por hashes e métricas que distinguem conclusão do modelo de resultado aprovado.
- Visão de produto, specs e ADRs para as duas etapas entregues.

### Corrigido

- Arquivos de contexto selecionados são enviados ao modelo e cobertos pelo hash do prompt.
- Argumentos posicionais preservam ordem, flags repetidas e espaços.
- Aprovação do Codex usa configuração compatível com exec; prompt enviado por stdin.
- Falhas de protocolo ou provedor não são tratadas como sucesso por terem exit zero.

### Validação e limites

472 testes locais aprovados, tipos e build aprovados. Integrações testadas por executáveis fixture,
sem chamadas reais a LLM. Acesso ao GPT-6 depende da conta autenticada no provedor. Retomada não
oferece garantia de exactly-once no agente. Validação aprova somente os checks configurados.
Veja [guia de integração](docs/llm-fit-loop.md) para comandos e migração.

---

## [3.0.0] — 2026-09-01 — Engineering Control Plane

Fundação inteira da visão ForjaJS 3.0 (ADR-0078): a Forja passa a responder, de forma estruturada
e com evidência, *por que* um código existe, *se* uma mudança viola a arquitetura pretendida,
*qual o risco* de uma mudança antes dela acontecer, e *quem/o quê* a produziu. Major version pelo
critério já registrado no ADR-0078 — mudança de modelo mental, não quebra de compatibilidade:
**nenhum comando/contrato existente muda de assinatura ou comportamento**; toda extensão é aditiva.

### Adicionado

**Fundação P0 — Engineering Graph, Architecture Constitution, Change Risk Engine, Evidence Ledger**
- `adr:list`/`:show`/`:impact`/`:graph` — ADRs/SPECs como nós de primeira classe do Engineering
  Graph, extração determinística (sem LLM).
- `architecture:compile`/`:check`/`:status`/`:explain`/`:approve` — decisões de ADR (`##
  Constraints`) viram regras executáveis, checadas contra o código real.
- `risk:assess`/`:explain` — score de risco 0-100 explicável, 7 fatores nomeados com evidência.
- `evidence:show`, `forja engineer "<objetivo>"` — view agregada por run e façade única que compõe
  contexto + ADRs relevantes + arquitetura + risco + fluxo recomendado.

**Fase 3 — Agent Identity, Reputation, Smart Routing**
- `agent:register`/`:list`/`:show`/`:score`/`:history`/`:recommend` — identidade de agente
  persistente com reputação derivada de comportamento real (nunca auto-declarada), e recomendação
  de agente por adequação a papel/domínio.

**Fase 4 — Predictive Change Simulation**
- `forja simulate <ref>` — testa+arquitetura+risco de um ref num worktree git isolado, nunca
  promove automaticamente.

**Fase 5 — AI Code Provenance, Runtime Monitoring**
- `forja blame <file>`, `forja sbom`, `provenance:record` — proveniência de código gerado por IA
  (granularidade de arquivo).
- `agent:monitor` — compara comportamento recente de um agente contra sua própria linha de base,
  informação para `PolicyEngine` consultar (`riskScoreRange`/`anomalyScoreRange`), nunca decisão
  automática.

**Fase 6 — Learning Loop**
- `incident:record`/`:list`/`:similar` — registro de incidentes e sugestão por palavra-chave,
  nunca aplicação automática.

**`forja engineer` estendida** — passa a compor também agentes recomendados e incidentes parecidos
conforme essas capacidades passaram a existir.

**Fase 7 — Autonomous Maintenance**: documentada em ADR-0079 como prontidão arquitetural
("arquitetura preparatória, nunca habilitação automática", por desenho explícito da visão
original) — os guardrails que qualquer manutenção autônoma real precisará respeitar.

### Corrigido

Achados reais descobertos e corrigidos ao longo da implementação, não deixados como dívida:
- `SqliteGraphStore` gravava nó a nó sem transação — reindexação do Engineering Graph 2,8× mais
  rápida (7,65s → 2,75s medido contra este repositório), tempo de sistema caindo ~36×.
- `memory-db` (gate de saúde) reportava "corrompido" quando na verdade só faltava sincronizar uma
  tabela — diagnóstico corrigido.
- `sandboxEnvironment` (isolamento de sandbox) não passava `HOME`/`USERPROFILE`, travando `npm`
  indefinidamente dentro de um worktree isolado.
- `security_sensitivity` (fator de risco) não reconhecia auth/session/shutdown como sensíveis —
  vocabulário expandido, limitação estrutural remanescente documentada.

### Validação

461 testes, `tsc --noEmit`, `check:all`, `spec:check` e `release:check` verdes. 15 PRs (#45-#59),
cada sprint seguindo o próprio processo SDD da Forja (spec → plan → tasks → implementação → testes)
e validado contra dado real ou sintético explicitamente documentado como tal.

## [2.0.4] — 2026-08-17 — Auditoria de release e handoffs confiáveis

### Alterado
- **Release Auditor consome a saúde canônica** (SPEC-022): executa `tools:doctor` antes de
  `release:check --publish`, interrompe a auditoria em falha crítica e preserva avisos no parecer.
  A prova estrita do tarball continua separada e `npm publish` permanece um ato humano.

### Corrigido
- **`gsd:handoff` voltou a registrar handoffs após a migração TypeScript**: o harness ainda tentava
  executar `scripts/agent-router.mjs`, inexistente no repositório atual. Agora usa `resolveScript`
  para resolver `.ts` em desenvolvimento e `.js` no pacote publicado, com teste de regressão.

### Validação
- 313 testes, `types:check`, `project:check`, `gsd:check` e `tools:doctor` verdes.
- `npm audit --omit=dev`: zero vulnerabilidades de produção.

## [2.0.2] — 2026-08-01 — Integração operacional das Sprints 1–11

Consolida a evolução do ForjaJS 2.x após a fundação 2.0.1, conectando a CLI,
Capability Registry, Runtime, MCP, SQLite, GraphLoop e Context Engine em um
fluxo persistente, auditável e testado.

### Adicionado
- Adapter da CLI sobre o Capability Registry com `ExecutionResult` estruturado.
- Persistência SQLite para runtime, aprovações, eventos e GraphLoop.
- MCP dinâmico derivado das capabilities registradas.
- Context Engine integrado ao GraphLoop, com cache por checksum e orçamento.
- Extractors determinísticos e capability `graph.sync` para CLI/MCP.
- Testes de recuperação, autonomia E2E, contratos e integração.
- ADRs, auditoria de implementação e handoffs das Sprints 1–11.

## [2.0.1] — 2026-08-01 — Higiene de dependências do pacote

Move as dependências de NestJS e dashboard para os manifests das aplicações e
para `devDependencies` do repositório. O tarball do framework agora carrega
somente `better-sqlite3` como dependência de runtime, eliminando peso morto sem
alterar os ambientes oficiais de server e dashboard.

## [2.0.0] — 2026-08-01 — Fundação programável local-first

Primeira release da plataforma ForjaJS 2.0. A versão mantém a
CLI-first e adiciona um núcleo programável por agentes, com contratos
versionados, capabilities, runtime controlado, políticas, memória, GraphLoop,
contexto orçamentado, MCP, SDK, adapters oficiais, observabilidade e dashboard.

### Adicionado
- Monorepo modular com `apps/server`, `apps/dashboard`, `apps/worker` e pacotes
  de domínio/adaptação independentes de framework.
- Contracts, Capability Registry, Policy Engine, Runtime, Sprint/Task/Handoff,
  Event Bus, Scheduler, Sandbox, Planner, Validator, GraphLoop e Context Engine.
- MCP, SDK, Plugin SDK, adapters SQLite/Git/NestJS, Control Plane e Evaluation
  Engine.
- Dashboard Next.js com consultas, GraphLoop, aprovações e ações supervisionadas.
- Auditoria de segurança, release e migração documentada.

### Validação do candidato
- TypeScript, builds e 267 testes determinísticos aprovados.
- `npm audit --offline --omit=dev --audit-level=high`: zero vulnerabilidades.
- Gitleaks: zero achados após limpeza dos artefatos de build.
- Release validada após merge da PR #40 e execução do gate de publicação sobre
  o commit/tag limpos.

## [1.7.3] — 2026-07-23 — Doctor: permissão/lock não é corrupção

O check `memory-db` (consumido por `tools:doctor` e pelo `SessionStart`) tratava **qualquer** falha
de abertura do `universal.db` como corrupção e prescrevia `sync:universal`. Num ambiente sem escrita
(sandbox, FS read-only, diretório protegido) o driver lança `SQLITE_CANTOPEN` — e a prescrição é
ativamente errada: `sync:universal` *escreve* no banco, reencenaria o mesmo erro sem curar nada, e
levaria o operador a "reindexar" um banco íntegro. Reportado a partir de uma sessão real em sandbox.

### Corrigido
- **`memory-db` classifica a falha de abertura por `err.code`** em vez de colapsar tudo em
  "corrompido" (ADR-0033):
  - `SQLITE_CANTOPEN` / `EACCES` → **permissão/sandbox**, não corrupção; o fix orienta garantir
    leitura no path e **desaconselha** `sync:universal`.
  - `SQLITE_BUSY` → `warn` (lock temporário de outro processo; não trava o gate); o fix é aguardar.
  - `SQLITE_CORRUPT` / `SQLITE_NOTADB` / resto → corrupção; fix `npm run sync:universal`.
  O `err.code` já vinha impresso no `detail`, mas não decidia nada — a informação existia, faltava
  ramificar. É a mesma classe do bug de ABI que motivou a SPEC-009, sobrevivendo dentro do arquivo
  escrito para fechá-la.

### Adicionado
- **ADR-0033** e quatro casos em `test/health.test.js` (CANTOPEN, EACCES, BUSY, NOTADB): a distinção
  vira invariante que roda.

---

## [1.7.2] — 2026-07-22 — Fechando a classe: superfícies do projeto usam `cwd`

A auditoria sistemática dos comandos consumer-facing (o passo estrutural após os fixes caso-a-caso
de `spec:new`/`project:check`) achou **mais três instâncias vivas** da mesma classe — todas escondidas
num `const root = __dirname/..` que misturava "recurso do framework" com "projeto do usuário". Agora a
regra é explícita e tem gate (ADR-0032).

### Corrigido
- **`gsd:plan`/`gsd:handoff`/`gsd:check`** (agent-harness) gravavam o runbook e liam `specs/` dentro
  do pacote no consumidor; o `gsd:check` ainda spawava o `spec:check` com `cwd` do pacote e caminho
  `.mjs` cravado (inexistente no dist). Agora operam em `process.cwd()` e resolvem o script via
  `resolveScript` (`.ts` no dev, `.js` no dist).
- **`context:budget`/`agent:brief`/`context:sprint`** (context-ops) resolviam `.context/`, `specs/`,
  `memory/` e o `.memoryrc.json` no pacote; o `cmdBudget` ainda validava travessia contra a raiz do
  pacote e rejeitava arquivos do projeto. Agora usam `projectRoot = process.cwd()`; `catalog:*`
  (recurso do framework) segue em `root`.
- **`design:check`** rejeitava o brief do consumidor ("caminho fora do projeto") por ancorar a
  travessia no pacote — agora ancora no projeto.

### Adicionado
- **Gate `consumer-project-surfaces`** no `release:check`: executa `gsd:plan` + `context:budget` no
  cwd de um consumidor instalado e prova que o runbook cai em `<cwd>/.context/` e que o budget o lê de
  lá. Testemunha cruzada, independente do banco — reprova a classe inteira antes do publish.
- **ADR-0032** e `test/consumer-project-surfaces.test.js`: a regra `projectRoot` (cwd) vs `root`
  (framework) como invariante que roda. `sprint-manager` foi auditado e está são (opera pelo workspace).

---

## [1.7.1] — 2026-07-22 — Correção: `project:check` em projetos consumidores

### Corrigido
- **`forja project:check` num projeto consumidor auditava `node_modules/forjajs/dist/`** em vez do
  projeto (raiz cravada em `__dirname/..`), reportando os arquivos obrigatórios como faltando (score
  0%) — o que travava o gate `implement` do `orchestrate`. Agora audita `process.cwd()` (propagado
  pelo dispatcher desde a 1.6.2). Mesma classe do `spec-cli` (v1.6.2); o `check-standards` ficou de
  fora. O `check:all` **não** é afetado (agrega health/smoke/release, não `project:check`).

### Adicionado
- **Gate `consumer-project-check`** no `release:check`: planta um arquivo só no cwd e prova que
  `project:check` audita o projeto do consumidor, não o pacote. Provado com dentes (reprova o bug).

---

## [1.7.0] — 2026-07-22 — O motor de orquestração: o namesake executando

O nome do framework sempre foi orquestração multiagente; até aqui, a topologia era coerente
(SPEC-019) mas o fluxo vivia por disciplina. Esta release o faz **rodar**.

### Adicionado
- **`orchestrate` / `orchestrate:status` / `orchestrate:advance`** (SPEC-021, ADR-0031): a cadeia
  SDD/GSD (spec→plan→tasks→implement→review) como **máquina de estados guardada por gates**. Cada
  etapa abre com um handoff ADR-0005 para o dono do papel; `advance` só fecha a etapa se o artefato
  SDD estiver aprovado **e** o gate da transição sair verde — pular etapa é bloqueado pela máquina,
  não pela memória. O framework orquestra e guarda; o agente (IA ou humano) executa. Estado em
  `<cwd>/.context/orchestrate-<slug>.json`; roda no framework e em projetos consumidores.
- `commands-documented` ganha fallback para comandos **sem dois-pontos** (grep literal de nome
  conhecido) — `orchestrate` é o primeiro do registry.

### Corrigido
- **Backend gerado compila em Node 26**: o template pinava `better-sqlite3 ^11` (sem prebuild para
  Node novo); alinhado ao do framework (`^12`). Fecha o caveat da v1.6.0 — `check:all --full` verde.
- **Roadmap defasado**: o `release-auditor` já consumia o gate (ADR-0024); refresh da tabela
  (+ `consumer-spec-new`) e checkboxes marcados nos READMEs.

---

## [1.6.2] — 2026-07-21 — Correção: `spec:new` em projetos consumidores

### Corrigido
- **`forja spec:new` num projeto consumidor escrevia a spec DENTRO de `node_modules/forjajs/dist`**
  e falhava com "template ausente". Duas causas: o dispatcher spawnava os filhos com `cwd` = raiz do
  pacote (agora usa o cwd de quem invocou — uma CLI opera onde é chamada), e o `spec-cli` resolvia
  templates e destino por uma raiz só (agora separa `pkgRoot`, de onde vêm os templates, de
  `targetRoot`, onde as specs nascem). Framework inalterado.
- Sem `.gitignore` ou sem bloco de allowlist: silêncio em vez de aviso — num consumidor esse é o
  estado saudável (specs versionadas normalmente).

### Adicionado
- **Gate `consumer-spec-new`** no `release:check`: roda `spec:new` na instalação limpa e reprova se a
  spec não nascer no projeto do consumidor ou vazar para dentro do pacote. O smoke pegava "não
  carrega"; este pega "opera no mundo errado".

---

## [1.6.1] — 2026-07-20 — Correção: `project:upgrade` no pacote publicado

### Corrigido
- **`project:upgrade` quebrava com `Cannot find module .../create-memory-nest-kit.ts`** no pacote
  instalado. O spawn do gerador cravava a extensão `.ts`; em dev funciona, mas o `dist/` publicado
  tem `.js`. Agora resolve dinamicamente via `resolveScript` (`.ts` em dev, `.js` no publicado). O
  `project:smoke` tinha o mesmo defeito, também corrigido. Teste de regressão guarda a classe.

---

## [1.6.0] — 2026-07-20 — A orquestração coerente e a governança num comando

A governança do framework ganha um ponto de entrada e o namesake — orquestração multiagente — deixa
de viver por prosa.

### Adicionado
- **`check:all`** (SPEC-020): roda a **bateria inteira de gates** e dá um veredito só. Tier barato:
  coerência (`tools:doctor`) + `project:smoke`; `--full`: + tarball (`release:check`) + build do
  gerado. Compõe os runners existentes — zero check reimplementado. "A casa está coerente?" num
  comando, não num checklist lembrado.
- **`agent-topology`** (check no `tools:doctor`, SPEC-019): a topologia de orquestração é descrita em
  três fontes (`VALID_AGENTS`, `.claude/agents/*.md`, `AGENTS.md`) e pode divergir em silêncio. O
  check as cruza e reprova quando não concordam. Pegou o `release-auditor` (sub-agent executável sem
  rota) na 1ª execução — agora first-class no router e documentado (AGENTS.md §7).

### Corrigido / interno
- **`generators.test` migrado para `node:test`**: o harness custom legado não contava suas falhas no
  tally do CI e vazava um `/tmp` por execução (588 diretórios acumulados). Agora é `node:test` com
  cleanup — falha derruba o CI de verdade.

---

## [1.5.0] — 2026-07-19 — A memória como sistema fechado: medir → entregar → proteger → propagar

A economia de token do Forja sempre foi a memória persistente (ADR-0009), mas era uma promessa. Esta
release a torna um ciclo completo e verificável — cada peça fecha um elo.

### Adicionado
- **`code:context <domínio>`** (SPEC-016): **entrega** o mapa da memória como pacote pronto para
  colar (o `context.md`), com `--code` para o código da fatia e o custo em token à mostra. É o −61%
  medido no `token:economy` virado ferramenta. Compõe com `code:impact` para o blast radius.
- **`memory:audit`** (SPEC-017): **protege** o mapa nas duas direções — reprova se um `context.md`
  cita código que não existe (mapa que mente é pior que mapa nenhum) e avisa sobre módulo de código
  sem mapa (economia perdida em silêncio). O `adr-refs` aplicado aos mapas de memória.
- **`token:economy --project <path>`**: mede o eixo memória nos **domínios reais do usuário** (mapa
  vs código, por domínio) — o número fica dele, não da fixture.
- **`project:upgrade`** (SPEC-018): a metade que faltava do scaffolder. Traz peças novas de scaffold
  para um projeto já gerado — **aditivo, nunca sobrescreve** (o código do usuário é intocável).
  Dry-run por padrão; `--apply` copia.
- **O projeto gerado herda o gate** (ADR-0030): o gerador emite `scripts/check-memory-maps.mjs`, um
  `memory:audit` self-contained (Node puro, zero dep), e o `project:smoke` prova a propagação. O
  invariante da coerência mapa↔código passa a viajar com cada projeto.

### Nota
- Comandos e gates novos do framework; nada muda para projetos já gerados até rodarem `project:upgrade`.

---

## [1.4.0] — 2026-07-19 — Governança que mede: gate do gerador, economia de token e integridade de ADR

Três fronteiras que viviam por disciplina viram harness — e cada uma provou seu valor pegando um
problema real na estreia.

### Adicionado
- **`project:smoke`** (SPEC-015, ADR-0029): o gate do projeto gerado. Gera um projeto num tmp isolado
  e prova que é coerente — zero placeholder `{{...}}` vazado, `package.json` válido, estrutura íntegra
  (reusa o `structure-validator`). Tier `--full` (opt-in): `npm install` + `npm run build` do backend
  gerado. É o `release:check` da saída do gerador, um nível acima do tarball.
- **`token:economy`** (fecha a dívida do ADR-0027; mede ADR-0009): mede a economia de token em dois
  eixos, com file-sets explícitos. **Eixo arquitetura** (clean vs flat, mesma feature): camadas
  custam **+56%** numa feature pequena — a versão ingênua de "Clean Architecture economiza tokens"
  não se sustenta. **Eixo memória** (frio vs quente): o `context.md` (mapa) faz o contexto mínimo
  custar **−61%** vs varrer a fatia no frio — e isso **compõe** a cada tarefa. A economia do Forja é
  da memória persistente, amortizada no tempo, não das camadas. Narrativa corrigida no
  `WHEN-CLEAN-WHEN-LEAN.md` e no ADR-0027.
- **`adr-refs`** (check no `tools:doctor`, ADR-0025): toda citação `ADR-NNNN` aponta para um ADR que
  existe. Na 1ª execução pegou o `ADR-0026` pendurado (citado pela SPEC-012, nunca escrito) — fechado
  escrevendo o **ADR-0026** (arquitetura da migração TS: resolver, runtime duplo, gate-builda-dist).

### Nota
- Nada muda para quem já tem projetos gerados; são comandos e gates novos do framework.

---

## [1.3.2] — 2026-07-19 — Migração TypeScript concluída (interno)

**Sem mudança para quem instala** — o `dist/*.js` publicado é idêntico ao da 1.3.1. Fecha a SPEC-012.

### Alterado (interno)
- **Fonte 100% TypeScript**: os 16 `.js` restantes (entries públicos `init-project`/
  `create-memory-nest-kit`, generators, validators, `context-builder`, scaffolding) viraram `.ts`.
- **`noImplicitAny: true`** — o ratchet está armado: daqui pra frente todo parâmetro novo precisa de
  tipo explícito. Os ~285 params existentes foram anotados (tipo real onde agrega, `any` explícito
  onde o valor é dinâmico). Os checks de `health`/`release` viram `Check[]` de verdade.
- Shim `lib/vendor.d.ts` para o `better-sqlite3` (sem tipos publicados); `lib/templates` fora do
  type-check (é conteúdo copiado, não código do framework).
- Correção pega pelo `release:check`: um sed havia corrompido o array de fallback do `resolveScript`
  (`['.ts','.js','.mjs']`→`['.ts','.ts','.ts']`), quebrando a resolução do `dist/*.js`.

---

## [1.3.1] — 2026-07-19 — Migração TypeScript dos módulos do framework (interno)

**Sem mudança para quem instala** — o `dist/*.js` publicado é idêntico ao da 1.3.0. A conversão é
interna: fecha a renomeação leaf-first da SPEC-012 Fase 2.

### Alterado (interno)
- **Todos os 21 módulos `.mjs` do framework** (`bin/forja`, `lib/{audit,governance-report,workspace}`,
  todos os `scripts/` incluindo os 4 hooks) convertidos para `.ts`, com ~130 anotações de tipo. Os
  typedefs JSDoc viraram `interface`; os casts-comentário `/** @type */ (x)` viraram `as`.
- Dev e CI rodam a fonte `.ts` (Node ≥22.6); o `ci.yml` invoca `bin/forja.ts`. O publicado segue
  `dist/*.js` (Node ≥20), provado pelo `release-gate`.
- **Fora desta fatia** (deliberado): os 16 `.js` (entries públicos + generators + scaffolding), que
  seguem no checkJs, e `noImplicitAny: true` (endurecimento final).

---

## [1.3.0] — 2026-07-19 — Governança visível e o núcleo em TypeScript

Duas frentes que amadurecem o framework: a governança sai do arquivo que ninguém abre para
**consultável e visível**, e o motor de invariantes (`lib/core/`) passa a ser **TypeScript de
verdade**, com o pacote publicando `dist/` compilado.

### Adicionado
- **Auditoria consultável + painel de governança** (SPEC-014, ADR-0028): `audit:sync` projeta o
  `.context/forja-runs.jsonl` na tabela `audit_runs` (idempotente por `line_hash` — o `.jsonl` segue
  sendo a fonte de verdade); `audit:query` filtra a trilha por `--failed`/`--cmd`/`--since`/`--gate`;
  `governance:dashboard` gera um HTML **estático e self-contained** (sem servidor — a lição do
  ADR-0022) com o estado de specs, ADRs, gates e métricas.
- **`lib/core/` em TypeScript** (SPEC-012 Fase 2, leaf-first): `checks`, `health`, `release`,
  `doc-graph` e `registry` viram `.ts` com `interface Check/Probe/Result` reais. Dev roda `.ts`
  nativo (Node ≥22.6); o publicado embarca `dist/*.js` (Node ≥20).

### Alterado
- **O pacote publica `dist/` compilado** (SPEC-012 Fase 3): `bin`/`files[]` apontam para `dist/`. O
  `release:check` **builda o `dist/` antes de empacotar**, então o tarball provado é exatamente o
  publicado — sem step de build no CI, sem `dist/` no git, sem janela de staleness.
- **CI**: o job `test` roda em Node 22.x/24.x (a fonte `.ts` exige strip-types ≥22.6). O suporte a
  Node 20 do pacote publicado (que é `dist/*.js`) segue provado pelo job `release-gate`.

---

## [1.2.0] — 2026-07-18 — Boilerplate Clean Architecture, coerência de doc e correções

Feature nova (um boilerplate), o terceiro gate de invariante (coerência da documentação), e
**correções de dois bugs vivos na 1.1.6** que o TypeScript achou. A migração TS avançou até o
pipeline de build provado — mas continua publicando a fonte `.mjs` (a troca para `dist/` é interna
e fica para uma release futura).

### Corrigido
- **`npm run dev` estava quebrado** na 1.1.6: `scripts/dev.mjs` chamava `spawn()` sem importar —
  `ReferenceError` em três caminhos (agent-harness, compress-memory, create-memory-nest-kit).
- **`context:budget` / `catalog:assets` estavam quebrados** na 1.1.6: `scripts/context-ops.mjs`
  importava `dbPath` (inexistente; só há `getDbPath`) e o usava em `new Database(dbPath)`.
- Typedefs `Check`/`Result` duplicados e divergentes em `health.mjs` (resíduo da extração do runner).
- 22 links relativos quebrados em docs legadas (personas, quick-reference, structure).

### Adicionado
- **Boilerplate `06-clean-arch`** (SPEC-013, ADR-0027): DDD por camadas onde se paga, caminho enxuto
  onde não. Fatia rica (Orders) com inversão de dependência e invariante testável sem subir o Nest;
  caminho enxuto (Products) lado a lado; `WHEN-CLEAN-WHEN-LEAN.md` com o critério; memória por
  bounded context. A economia de token é reportada com honestidade (argumentada, não provada — o
  benchmark é follow-up).
- **Gate de coerência da documentação** (SPEC-011, ADR-0025): `lib/core/doc-graph.mjs` + três checks
  no `health.mjs` — `docs-commands` (critical: todo `forja <cmd>` citado existe no registry),
  `commands-documented` e `docs-links` (warn). Rodam no `tools:doctor` e no CI.
- **Resolver de script agnóstico de extensão** (SPEC-012): `resolveScript` desacopla o registry da
  extensão (`.ts → .js → .mjs`), preparando a migração TS. Backward-compatible.

### Interno
- **TypeScript como gate** (SPEC-012, Fases 0-1): `checkJs` estrito sobre a fonte `.mjs`,
  `types:check` no CI, contratos do núcleo (`Check`/`Probe`/`Result`) tipados. Pipeline de build
  (`tsc → dist`) provado; a publicação de `dist/` e a renomeação `.mjs → .ts` ficam para depois.

### Nota
- O `docs-links` pegou o **próprio autor**: um erro de profundidade relativa (`../../` vs `../../../`)
  na correção dos links foi detectado pelo doctor antes do commit. E o `release:check` pegou o
  acoplamento do dist-publish (código em `dist/scripts`, não `scripts/`) antes de qualquer publish.

## [1.1.6] — 2026-07-14 — README em inglês

A vitrine do pacote passa a ter versão em inglês, para alcançar quem chega pelo npm.

### Adicionado
- `README.en.md` — adaptação fiel do README em português, no estilo canônico `forja <comando>`.
  Seletor de idioma no topo dos dois arquivos. Incluído no `files[]` do pacote.

### Nota
- A **documentação** (`docs/`) permanece em pt-BR — é parte da identidade do projeto. Só a capa
  ganhou inglês. O README inglês foi verificado contra o registry: zero comandos inexistentes,
  zero links quebrados.

## [1.1.5] — 2026-07-14 — O comando é forja

A documentação pública ainda falava a língua interna do repo: `npm run x -- args` onde o usuário
do pacote tem `forja x args`. Esta versão alinha o que o README promete com o que o binário faz.

### Corrigido

- **README inteiro migrado para `forja` como forma canônica** — os scripts npm continuam
  existindo como aliases do repo clonado, mas deixam de ser a vitrine.
- **Exemplos do "60 segundos" estavam quebrados**: `forja gsd:handoff -- plan …` passa o `--`
  cru para o script (o core não filtra separador) e o comando falha. O `--` só era necessário
  na forma `npm run`; removido dos exemplos diretos.
- **Comando errado na lista de essenciais**: validar projeto do workspace é
  `workspace:project:check <nome>`, não `project:check <nome>` (que é o standards check do framework).
- **Links mortos**: `projects/ai-engineering-from-scratch-main/` não existe no repo;
  `docs/capacidades-externas.md` agora aponta para as fontes upstream (ADR-0016) e a
  reinstalação segue a prescrição do `tools:doctor` (`npm i -g @codegraph/cli`) em vez do
  symlink manual antigo.
- **`package-lock.json` preso em 1.1.3** desde o bump da 1.1.4; sincronizado.

### Adicionado

- Seção "Comandos essenciais" do README ampliada com o que já existia no registry mas não
  aparecia: `gsd:plan`/`gsd:check`, `code:check`/`code:impact`, `memory:compress`,
  `tools:doctor`, `release:check --publish`.
- `allowScripts` no `package.json`: instalações com política allow-scripts ativa deixam de
  bloquear silenciosamente o prebuild do `better-sqlite3` — exatamente o modo de falha que
  matava a memória (ADR-0023).

---

## [1.1.4] — 2026-07-14 — Os gates

Duas fronteiras do framework funcionavam por disciplina, e a disciplina falhou nas duas. Esta versão
as fecha com gates executáveis — e, pela primeira vez, com **prova**: os bugs históricos foram
reintroduzidos um a um, e o gate reprovou cada um deles.

> "Uma regra que depende de memória não é uma regra; é uma sugestão." — ADR-0021

### O que muda para quem usa

- **`npm publish` está bloqueado** se a instalação limpa não funcionar (`prepublishOnly` → ADR-0024).
- **`tools:doctor` reprova** (exit 1) quando o núcleo está quebrado — antes ele auditava só
  ferramentas opcionais e saía com 0 mesmo com a memória morta (ADR-0023).
- Quando algo quebra, a saída traz **o comando que corrige**, não um stack trace.

### Adicionado

- **`lib/core/health.mjs`** — saúde do núcleo como dados: ABI do `better-sqlite3`, memória, índice,
  workspace, `engines`, deps de runtime, `.mcp.json`. Fonte única do `tools:doctor` e do hook
  `SessionStart` (ADR-0023).
- **`lib/core/release.mjs` + `release:check`** — o gate do tarball. Empacota, instala num diretório
  isolado e **executa** os comandos. Grep não prova ausência; instalação prova (ADR-0024).
- **`lib/core/checks.mjs`** — runner compartilhado. Uma máquina, dois catálogos: um guarda o repo,
  outro guarda o pacote publicado.
- **CI**: `tools:doctor` na matriz de Nodes e `release:check` em job próprio. A evidência do release
  passa a viver no log do CI, não na memória de quem publica.
- `spec:new` mantém a allow-list do `.gitignore` — toda spec nova do framework nascia invisível ao git.

### Corrigido

- **A memória morria em silêncio.** Com o `better-sqlite3` compilado contra outra major do Node,
  `query:universal`, `sync:universal`, `context:smart`, `agent:route` e `memory:compress` ficavam
  todos inoperantes — e o `SessionStart` prescrevia `npm install`, que **não** recompila binário
  nativo. A correção é `npm rebuild better-sqlite3`, e agora é isso que o framework diz.
- **`docs/token-optimization.md` mandava rodar quatro comandos inexistentes** (`context:build`,
  `memory:db:reindex`, `memory:db:stats`, `cache:clear`) e linkava um `DEPLOYMENT.md` que nunca
  existiu. É o documento que ensina a economia de tokens (ADR-0009) — um agente obediente executava
  fantasmas.
- **O Governance não conhecia os gates**: descrevia o `tools:doctor` pela definição anterior ao
  ADR-0023 e ignorava o `release:check`.
- `runtime-deps` passava por sorte: os geradores emitem `import … from '@nestjs/common'` dentro de
  template literal, e o parser contava como dependência do framework.

### Evidência

| Bug histórico | Reintroduzido → |
|---|---|
| `better-sqlite3` como `devDependency` (ADR-0021) | reprovado por **dois** checks independentes |
| `dashboard/` fora do `files[]` (v1.1.3) | reprovado: 4 comandos mortos, 19 imports sem destino |
| `otplib`/`qrcode` publicados sem existir no git (v1.1.1) | reprovado sob `--publish`; `npm publish` aborta |

**88 testes** (eram 28). ADR-0023 e ADR-0024. SPEC-009 e SPEC-010.

## [1.1.3] — 2026-07-09 — Dashboard congelado

SPEC-002 (`specs/agent-dashboard/`) passa a `abandoned`. O código permanece em `dashboard/`,
versionado e com os 68 testes verdes, mas deixa de ser superfície pública. Ver
ADR-0022 (`memory/90-decisions/0022-congelar-dashboard-web.md`) para rationale e condições de retomada.

### Corrigido
- **Bug de release**: `docs/dashboard.md` e o script `npm run dashboard` eram publicados no npm,
  mas a pasta `dashboard/` nunca esteve no `files[]`. Quem instalava o pacote recebia a documentação
  e o comando, sem o código. Ambos saíram do tarball.
- `README.md` descrevia o dashboard como "visão opcional read-only"; ele expõe rotas que executam
  processos (`POST /api/workflow/:project/run/:role`). Descrição corrigida.
- `scripts/spec-cli.mjs` — `abandoned` é status válido, mas o `check` o rejeitava como incoerente
  quando havia `plan.md`/`tasks.md`, derrubando o gate com exit 1. Agora é tratado como terminal,
  junto de `done`.

### Removido
- Scripts `dashboard`, `dashboard:dev`, `dashboard:install`, `dashboard:web:dev` e
  `dashboard:web:build` do `package.json` do root.
- `docs/dashboard.md` e `specs/agent-dashboard/` do `files[]` do pacote npm.

## [Unreleased] — Workspace separado

SPEC-028 (`specs/reestruturacao-forja-v2/`): separação do framework Forja do workspace de produção.

- `lib/workspace.mjs` — resolução centralizada do workspace (`FORJA_WORKSPACE` > `~/.forjarc.json` > `~/forja-workspace`).
- `bin/init-project.js` — projetos de produto obrigatoriamente em `~/forja-workspace/projects/<nome>`.
- `scripts/sync-universal-memory.js`, `query-universal-memory.js`, `build-smart-context.js`, `memory-schema.mjs` — memória universal (SQLite) movida para o workspace.
- `scripts/check-standards.js` — `npm run project:check <nome>` resolve projeto no workspace.
- `scripts/agent-harness.mjs` + `package.json` — comandos `workspace:init`, `project:new`, `project:list`, `workspace:project:check`.
- Documentação atualizada: `README.md`, `AGENTS.md`, `docs/init-project.md`, `docs/structure.md`.
- ADR-0019 (`memory/90-decisions/0019-workspace-separado.md`) documenta a decisão.
- `.gitignore` reforça que projetos de produto não entram no repo do framework.

## [Unreleased] — Dashboard local

SPEC-002 (`specs/agent-dashboard/`) implementada em 12 tasks (T1-T12).

- `dashboard/server/` — Fastify 5 com 7 rotas (specs, handoffs, projects, tokens, commands SSE, briefing, health)
- `dashboard/web/` — Vite + React + Tailwind + Recharts; 6 telas; bundle 166KB gzip (NFR < 500KB ✓)
- `dashboard/server/lib/` — allowlist hard-coded, run-command, spec-parser, briefing-parser, token-estimator
- Scripts: `npm run dashboard`, `dashboard:dev`, `dashboard:install`, `dashboard:web:build`
- **60 testes verde** (55 dashboard + 5 root)
- `docs/dashboard.md` cobre uso, allowlist, troubleshooting, segurança

## [v1.1] — 2026-05-10 — Refator SDD + Orquestração

### Frente 1 — Cleanup + ADRs
- 13 relatórios históricos movidos para `docs/archive/`
- 4 guias úteis migrados para `docs/{structure,init-project,examples,publishing}.md`
- 2 exemplos antigos arquivados em `docs/archive/examples/`
- Monolito bin (1486 LOC) preservado em `docs/archive/legacy-bin/`
- `DOC-MAP.md` reescrito (204 → 50 linhas)
- 6 ADRs criados a partir de decisões dispersas (`memory/90-decisions/0001-0006`)

### Frente 2 — Bins e exemplos consolidados
- `bin/create-memory-nest-kit-v2.js` promovido a oficial (substituiu monolito)
- `package.json`: bin secundário, novos scripts `spec:*`, `agent:route`, `memory:vacuum`
- `exemplo-v3` mantido como exemplo canônico

### Frente 3 — Pipeline SDD
- `specs/_templates/{spec,plan,tasks}.md`
- `scripts/spec-cli.mjs` com `new`/`plan`/`tasks`/`check` (4/4 testes verdes)
- ADR-0007 estabelece SDD como obrigatório para features não-triviais
- SPEC-001 (`specs/pipeline-sdd-e-orquestracao/`) é a meta-spec deste refator

### Frente 4 — Sub-agents executáveis
- 6 sub-agents em `.claude/agents/`: orchestrator, context-engineer, sdd-architect, product, marketing, governance
- 3 prompts portáveis novos em `prompts/`
- `scripts/agent-router.mjs` persiste handoffs em `universal.db.handoffs` (7 campos validados)
- ADR-0008 documenta migração handoff markdown → SQLite
- `AGENTS.md` reescrito

### Frente 5 — Hooks token-economy
- `.claude/settings.json` com hooks `SessionStart` e `UserPromptSubmit`
- `scripts/hook-session-start.mjs` injeta status de specs + handoffs abertos
- `scripts/hook-user-prompt.mjs` opt-in (`FRAMEWORK_HOOK_INJECT=1`), cache 30min, cap 4KB
- `scripts/pre-commit.sh` agora roda `spec:check` + `check-standards`
- ADR-0009 documenta trade-offs
- `.memoryrc.json` ganha seção `hooks`; `handoff` aponta para SQLite

---

## [v1.0] — 2026-05-02 — 4 Fases Estruturais

Detalhes completos em `docs/archive/PROJETO-COMPLETO.md`.

### Fase 1 — Arquitetura
- Monolito `bin/create-memory-nest-kit.js` (1486 LOC) refatorado em 5 módulos em `lib/`
- Orquestrador final: 125 LOC (redução de 91%)
- 1.820 LOC reutilizáveis em `lib/generators/`, `lib/validators/`, `lib/utils/`, `lib/context-builder.js`
- 7/7 testes passando; backward compatible

### Fase 2 — Documentação por Persona
- `docs/personas/{executive,architect,developer,qa}/` — guias estruturados
- `docs/quick-reference.md`, `docs/glossary.md`, `DOC-MAP.md`
- Onboarding reduzido em ~83% (medido em tempo de leitura)

### Fase 3 — Economia de Tokens
- `lib/context-builder.js` — API com 3 modos (`global`, `domain`, `task`), FTS5, cache LRU
- `scripts/compress-memory.mjs` — archive de runs > 30 dias, VACUUM
- `.memoryrc.json` — configuração centralizada
- `docs/token-optimization.md`, `scripts/token-benchmark.mjs`
- Redução estimada: 40-60% em tokens enviados ao modelo

### Fase 4 — Dev Workflow
- `scripts/dev.mjs` — CLI unificada (health/build-context/sprint/check)
- `scripts/pre-commit.sh` — validação automática
- `scripts/check-standards.js`, `scripts/generate-dashboard.js`
- 100% das operações cobertas por scripts npm

---

## [v0.x] — 2026-04 — Bootstrap

- Estrutura inicial `memory/` hierárquica (00-global a 90-decisions)
- `bin/create-memory-nest-kit.js` — scaffold inicial monolítico
- SQLite universal (`.memory/sqlite/universal.db`) com FTS5
- Scripts `sprint-manager.js`, `sync-universal-memory.js`, `query-universal-memory.js`
- AGENTS.md com topologia de 6 papéis
- `exemplo-projeto/`, `exemplo-v2/`, `exemplo-v3/` — outputs de referência
