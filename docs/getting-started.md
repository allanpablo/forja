# Getting started

This guide takes you from installation to a project connected to your coding
agent. For existing repositories, see [this project guide](init-project.md).

## Prerequisites

- Node.js 22 or later and npm.
- Internet access to install the package and project dependencies.
- A supported coding agent installed and configured, such as Claude Code,
  Codex, Gemini CLI, or GitHub Copilot.

## 1. Install Forja

```bash
npm install -g forjajs
forja help
```

The package is named `forjajs`; the installed command is `forja`.

## 2. Set up your workspace

```bash
forja setup
```

Confirm the interactive steps. This prepares your workspace and indexes
universal memory. To accept the defaults without confirmation (for example, in
automation), run `forja setup --yes`.

Projects are created in `~/forja-workspace/projects/` by default. Customize the
location with `FORJA_WORKSPACE` or `~/.forjarc.json`.

## 3. Create your first project

Choose the agents you already use:

```bash
forja project:new my-project -- --ai claude,copilot
cd ~/forja-workspace/projects/my-project
```

The `--` separates Forja's arguments from those passed to the generator. Valid
`--ai` values are `claude`, `codex`, `gemini`, and `copilot`. Forja generates
the project, prepares its memory, and connects the selected tools. The backend
installs dependencies with npm. If that fails because the network is
unavailable, finish the installation later from the `backend/` directory.

## 4. Check the connection and open your agent

```bash
forja project:wire --check
forja status
```

Resolve any item marked `FAIL` before you start. Then open your selected agent
in the project directory; it will find the instructions, hooks, and MCP tools
configured by Forja.

## Common issues

- **`forja: command not found`:** make sure npm's global binary directory is
  on your `PATH`, then open a new terminal.
- **Workspace not found:** run `forja setup` and confirm the steps.
- **`forja-bin` reports `WARN`:** install the global package with
  `npm install -g forjajs`, then open a new terminal.
- **`project:wire --check` reports `FAIL`:** run `forja project:wire` inside
  the project and check the agents selected with `--ai`.
- **Backend install failed:** when the network is available, run `npm install`
  inside `backend/`.

To connect an existing repository, start with the [existing-repository quick
start](../README.md#already-have-a-repository). For templates, upgrades, and
file-preservation details, see [Creating a project (pt-BR)](init-project.md).
The [CLI-first operation guide (pt-BR)](cli-first-operacao.md) covers daily
commands.
