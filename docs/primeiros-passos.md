# Primeiros passos

Este guia leva da instalação até um projeto conectado ao seu agente de codificação.
Para conectar um repositório existente, consulte
[Criar um projeto](init-project.md).

## Pré-requisitos

- Node.js 22 ou superior e npm.
- Acesso à internet para instalar o pacote e as dependências do projeto.
- Um agente compatível instalado e configurado, como Claude Code, Codex,
  Gemini CLI ou GitHub Copilot.

## 1. Instale o Forja

```bash
npm install -g forjajs
forja help
```

O nome do pacote é `forjajs`; o comando instalado é `forja`.

## 2. Prepare seu workspace

```bash
forja setup
```

Confirme as etapas interativas. O comando prepara o workspace e indexa a memória
universal. Para aceitar os padrões sem confirmação (por exemplo, em automação),
use `forja setup --yes`.

Por padrão, projetos são criados em `~/forja-workspace/projects/`. Personalize o
caminho com `FORJA_WORKSPACE` ou em `~/.forjarc.json`.

## 3. Crie seu primeiro projeto

Escolha os agentes que você já usa:

```bash
forja project:new meu-projeto -- --ai claude,copilot
cd ~/forja-workspace/projects/meu-projeto
```

O `--` separa os argumentos do Forja daqueles enviados ao gerador. Os nomes
aceitos para `--ai` são `claude`, `codex`, `gemini` e `copilot`. O Forja gera o
projeto, prepara a memória e conecta as ferramentas selecionadas. O backend
instala dependências com npm. Se isso falhar por falta de rede, conclua a
instalação depois dentro da pasta `backend/`.

## 4. Confira a conexão e abra o agente

```bash
forja project:wire --check
forja status
```

Resolva qualquer item marcado como `FAIL` antes de começar. Em seguida, abra o
agente escolhido na pasta do projeto; ele encontrará as instruções, os hooks e
as ferramentas MCP configuradas pelo Forja.

## Problemas comuns

- **`forja: command not found`:** confira se o diretório global de binários do
  npm está no `PATH`; depois, abra um novo terminal.
- **Workspace não encontrado:** execute `forja setup` e confirme as etapas.
- **`forja-bin` aparece como `WARN`:** instale o pacote globalmente com
  `npm install -g forjajs` e abra um novo terminal.
- **`project:wire --check` mostra `FAIL`:** rode `forja project:wire` dentro
  do projeto e confira os agentes selecionados em `--ai`.
- **Instalação do backend falhou:** com rede disponível, execute `npm install`
  dentro de `backend/`.

Para entender templates, upgrades e preservação de arquivos, consulte
[Criar um projeto](init-project.md). Para comandos e operação diária, veja
[Operação CLI-first](cli-first-operacao.md).
