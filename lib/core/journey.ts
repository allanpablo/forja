/**
 * lib/core/journey.ts — a jornada do usuário, executada de verdade (ADR-0086).
 *
 * Os checks de consumidor do release (spec:new, project:check, gsd:*) nasceram um por bug e
 * provavam cada peça isolada. Nenhum provava o que o usuário de fato faz: criar um projeto e
 * trabalhar nele com uma IA. Foi nessa lacuna que a v4 saiu com `project:new` gerando projetos
 * sem instruções, scripts apontando para arquivos ausentes e `context:smart` sem modo task.
 *
 * `runJourney` cria workspace e projeto num HOME descartável e percorre o caminho feliz dentro do
 * projeto — memória, contexto, specs, gates, hooks e MCP —, conferindo o EFEITO de cada passo, não
 * só o exit code. Roda contra o fonte (`npm test`) e contra o pacote instalado (`release:check`).
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

export interface JourneyStep {
  readonly id: string;
  readonly ok: boolean;
  readonly detail: string;
}

/** Assinatura (caminho → mtime+tamanho) dos arquivos do pacote — para provar que a jornada não o tocou. */
function snapshot(dir: string): Map<string, string> {
  const out = new Map<string, string>();
  const walk = (d: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name === 'node_modules' || e.name === '.git' || e.name === '.context' || e.name === '.next') continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.isFile()) { const st = fs.statSync(p); out.set(path.relative(dir, p), `${st.mtimeMs}:${st.size}`); }
    }
  };
  walk(dir);
  return out;
}

export interface JourneyOptions {
  /** Entry point do forja: `bin/forja.ts` (fonte) ou `<pkg>/dist/bin/forja.js` (instalado). */
  readonly bin: string;
  /** Raiz do pacote do Forja em teste: nada nela pode mudar durante a jornada. */
  readonly pkgDir: string;
  /** Versão esperada no handshake do MCP. */
  readonly version: string;
  /** Diretório base descartável; criado e removido se omitido. */
  readonly baseDir?: string;
  /** Mantém o diretório para inspeção (debug). */
  readonly keep?: boolean;
}

const LOADER_ERRORS = /ERR_MODULE_NOT_FOUND|ERR_DLOPEN_FAILED|Cannot find module|ERR_PACKAGE_PATH_NOT_EXPORTED|TypeError|ReferenceError/;

export function runJourney(opts: JourneyOptions): JourneyStep[] {
  const base = opts.baseDir ?? fs.mkdtempSync(path.join(os.tmpdir(), 'forja-journey-'));
  const home = path.join(base, 'home');
  fs.mkdirSync(home, { recursive: true });

  // Usuário real: HOME próprio, sem FORJA_* nem npm_* herdados (o mesmo isolamento do release).
  const env: NodeJS.ProcessEnv = { ...process.env, HOME: home, USERPROFILE: home };
  for (const k of Object.keys(env)) if (k.startsWith('FORJA_') || k.startsWith('npm_') || k === 'NODE_PATH') delete env[k];

  const steps: JourneyStep[] = [];
  const add = (id: string, ok: boolean, detail: string) => steps.push({ id, ok, detail });
  const forja = (args: string[], cwd: string, input?: string) => {
    const r = spawnSync(process.execPath, [opts.bin, ...args], { cwd, env, input, encoding: 'utf8', timeout: 180_000 });
    const out = `${r.stdout || ''}${r.stderr || ''}`;
    return { code: r.status ?? 1, out, stdout: r.stdout || '' };
  };
  const firstLine = (s: string) => s.trim().split('\n').filter(Boolean).slice(-3).join(' | ').slice(0, 300);
  const clean = (r: { out: string }) => !LOADER_ERRORS.test(r.out);

  const before = snapshot(opts.pkgDir);
  try {
    const ws = path.join(home, 'forja-workspace');
    const proj = path.join(ws, 'projects', 'jornada');

    let r = forja(['workspace:init'], home);
    add('workspace:init', r.code === 0 && fs.existsSync(path.join(ws, 'projects')), firstLine(r.out));

    r = forja(['project:new', 'jornada', '--ai', 'claude,codex,gemini,copilot', '--skip-backend'], home);
    add('project:new', r.code === 0 && clean(r) && fs.existsSync(path.join(proj, 'AGENTS.md')), r.code === 0 ? 'projeto gerado' : firstLine(r.out));
    if (!fs.existsSync(proj)) return steps;

    r = forja(['project:wire', '--check', '--json'], proj);
    let wiring: any = null;
    try { wiring = JSON.parse(r.stdout); } catch { /* reportado abaixo */ }
    const wiringFails = (wiring?.checks ?? []).filter((c: any) => c.status === 'fail').map((c: any) => `${c.id}: ${c.detail}`);
    add('project:wire', r.code === 0 && wiring?.ok === true, wiring ? (wiringFails.join('; ') || `${wiring.checks.length} checks ok`) : firstLine(r.out));

    // SPEC-051: as skills chegam onde Claude e Codex as procuram.
    const skillCount = (rel: string) => { try { return fs.readdirSync(path.join(proj, rel)).filter((n) => fs.existsSync(path.join(proj, rel, n, 'SKILL.md'))).length; } catch { return 0; } };
    const claudeSkills = skillCount(path.join('.claude', 'skills'));
    const agentSkills = skillCount(path.join('.agents', 'skills'));
    add('skills', claudeSkills >= 34 && agentSkills >= 34, `${claudeSkills} em .claude/skills, ${agentSkills} em .agents/skills`);

    r = forja(['status'], proj);
    add('status', r.code === 0 && /memória indexada: sim/.test(r.out), /memória indexada: sim/.test(r.out) ? 'memória indexada de nascença' : firstLine(r.out));

    r = forja(['spec:new', 'pagamentos'], proj);
    const spec = path.join(proj, 'specs', 'pagamentos', 'spec.md');
    const specOk = fs.existsSync(spec) && /\*\*ID\*\*:\s*SPEC-001/.test(fs.readFileSync(spec, 'utf8'));
    add('spec:new', r.code === 0 && specOk, specOk ? 'specs/pagamentos/spec.md (SPEC-001)' : firstLine(r.out));

    r = forja(['sync:universal'], proj);
    add('sync:universal', r.code === 0 && clean(r), firstLine(r.out));

    r = forja(['query:universal', 'pagamentos'], proj);
    add('query:universal', r.code === 0 && /\[Projeto: jornada\]/.test(r.out), /\[Projeto: jornada\]/.test(r.out) ? 'acha a spec do projeto' : firstLine(r.out));

    r = forja(['context:smart', '--mode', 'task', '--task', 'pagamentos'], proj);
    const pack = path.join(proj, '.context', 'smart-context.md');
    const packOk = fs.existsSync(pack) && fs.readFileSync(pack, 'utf8').includes('specs/pagamentos/spec.md');
    add('context:smart', r.code === 0 && packOk, packOk ? 'modo task inclui a spec' : firstLine(r.out));

    r = forja(['spec:check'], proj);
    add('spec:check', r.code === 0 && /pagamentos/.test(r.out), firstLine(r.out));

    // SPEC-053: o rastreio critério × teste roda no projeto do consumidor e lê a spec recém-criada.
    r = forja(['spec:trace', 'pagamentos', '--json'], proj);
    let trace: any = null;
    try { trace = JSON.parse(r.stdout); } catch { /* reportado abaixo */ }
    add('spec:trace', r.code === 0 && trace?.status === 'ok' && trace.specs?.[0]?.slug === 'pagamentos', trace ? `${trace.totals.covered}/${trace.totals.criteria} critérios com teste` : firstLine(r.out));

    r = forja(['project:check'], proj);
    add('project:check', r.code === 0, firstLine(r.out));

    r = forja(['tools:doctor'], proj);
    add('tools:doctor', r.code === 0 && /Projeto —/.test(r.out), firstLine(r.out));

    r = forja(['hook:session-start'], proj, '{}');
    let ctx = '';
    try { ctx = JSON.parse(r.stdout).hookSpecificOutput.additionalContext; } catch { /* reportado abaixo */ }
    add('hook:session-start', r.code === 0 && ctx.includes('pagamentos'), ctx ? 'briefing cita a spec ativa' : firstLine(r.out));

    r = forja(['hook:user-prompt'], proj, JSON.stringify({ prompt: 'implementar a spec pagamentos' }));
    ctx = '';
    try { ctx = JSON.parse(r.stdout).hookSpecificOutput.additionalContext; } catch { /* reportado abaixo */ }
    add('hook:user-prompt', r.code === 0 && ctx.includes('specs/pagamentos/spec.md'), ctx ? 'injeta a spec citada' : firstLine(r.out));

    // SPEC-052: o checkpoint gravado no Stop/PreCompact volta no SessionStart depois da compactação.
    const sid = 'jornada0-0000-4000-8000-000000000000';
    const transcript = path.join(base, 'transcript.jsonl');
    fs.writeFileSync(transcript, [
      { type: 'assistant', timestamp: new Date().toISOString(), gitBranch: 'main', message: { content: [{ type: 'tool_use', id: 'w1', name: 'Write', input: { file_path: path.join(proj, 'specs', 'pagamentos', 'plan.md') } }] } },
      { type: 'user', timestamp: new Date().toISOString(), message: { content: [{ type: 'tool_result', tool_use_id: 'w1', content: 'ok' }] } },
    ].map((l) => JSON.stringify(l)).join('\n') + '\n');
    r = forja(['hook:session-memory'], proj, JSON.stringify({ session_id: sid, transcript_path: transcript, cwd: proj, hook_event_name: 'PreCompact' }));
    const sessions = path.join(proj, 'memory', '60-runs', 'sessions');
    const saved = fs.existsSync(sessions) && fs.readdirSync(sessions).some((n) => n.endsWith('-jornada0.md'));
    r = forja(['hook:session-start'], proj, JSON.stringify({ session_id: sid, source: 'compact' }));
    ctx = '';
    try { ctx = JSON.parse(r.stdout).hookSpecificOutput.additionalContext; } catch { /* reportado abaixo */ }
    const back = ctx.includes('specs/pagamentos/plan.md');
    add('session-memory', saved && back, saved ? (back ? 'checkpoint gravado e devolvido após compactar' : 'checkpoint gravado, mas o SessionStart não o devolveu') : 'hook:session-memory não gravou o checkpoint');

    const init = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'journey', version: '1' } } });
    r = forja(['mcp:start'], proj, `${init}\n`);
    let version = '';
    try { version = JSON.parse(r.stdout.split('\n').find((l) => l.includes('"id":1')) ?? '').result.serverInfo.version; } catch { /* reportado abaixo */ }
    add('mcp:start', version === opts.version, version ? `serverInfo.version ${version}` : firstLine(r.out));

    // Handoff (ADR-0005) registrado no projeto chega ao `next` do projeto, carimbado com ele.
    const handoff = { from: 'worker', to: 'governance', intent: 'review', context: 'specs/pagamentos', acceptance: 'ACs com evidência', constraints: 'jornada', return: 'orchestrator' };
    r = forja(['hermes:handoff', JSON.stringify(handoff)], proj);
    let hid = 0;
    try { hid = JSON.parse(r.stdout.trim().split('\n').pop() ?? '').id; } catch { /* reportado abaixo */ }
    const next = forja(['next'], proj);
    const mine = forja(['agent:route', 'list', '--mine'], proj);
    const listed = mine.out.includes(`#${hid} [open] {jornada}`);
    add('hermes:handoff', r.code === 0 && hid > 0 && next.out.includes(`agent:route show ${hid}`) && listed,
      hid ? `#${hid} → next: ${firstLine(next.out)}${listed ? '' : ` · list --mine: ${firstLine(mine.out)}`}` : firstLine(r.out));

    // Comandos que escreviam no pacote quando rodados num projeto (v4): agora gravam no projeto.
    r = forja(['project:dashboard'], proj);
    add('project:dashboard', r.code === 0 && fs.existsSync(path.join(proj, 'DASHBOARD-PROGRESSO.md')), firstLine(r.out));
    r = forja(['memory:extract'], proj);
    add('memory:extract', r.code === 0 && fs.existsSync(path.join(proj, 'memory', '00-global', 'shared-knowledge.md')), firstLine(r.out));

    return steps;
  } finally {
    // Classe de bug da v1.6.1/v1.7.0/v4: comando rodado no projeto escrevendo dentro do pacote.
    const after = snapshot(opts.pkgDir);
    const touched = [...new Set([...before.keys(), ...after.keys()])].filter((k) => before.get(k) !== after.get(k));
    add('pacote-intocado', touched.length === 0, touched.length ? `a jornada alterou o pacote: ${touched.slice(0, 8).join(', ')}` : 'nenhum arquivo do pacote mudou');
    if (!opts.keep && !opts.baseDir) fs.rmSync(base, { recursive: true, force: true });
  }
}
