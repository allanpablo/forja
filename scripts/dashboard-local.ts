import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pkgRoot } from '../lib/paths.ts';
import { bootstrap } from '../apps/server/src/main.ts';

function port(name: string, fallback: number): number {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    throw new Error(`${name} deve ser uma porta entre 1 e 65535.`);
  }
  return value;
}

const frameworkRoot = pkgRoot;

async function start(): Promise<void> {
  const apiPort = port('FORJA_PORT', 3000);
  const webPort = port('FORJA_DASHBOARD_PORT', 3001);
  if (apiPort === webPort) throw new Error('Escolha portas diferentes para a API e o painel.');

  // Resolve Next like the dashboard itself, including when only the root lock was installed.
  const dashboard = path.join(frameworkRoot, 'apps/dashboard');
  const next = createRequire(path.join(dashboard, 'package.json')).resolve('next/dist/bin/next');
  const apiToken = process.env.FORJA_AUTH_TOKEN || randomBytes(32).toString('hex');
  const suppliedToken = process.env.FORJA_DASHBOARD_TOKEN;
  const dashboardToken = suppliedToken || randomBytes(18).toString('base64url');
  process.env.FORJA_AUTH_TOKEN = apiToken;
  const workspace = process.env.FORJA_PROJECT_ROOT ?? process.env.FORJA_WORKSPACE;
  if (workspace !== undefined) process.chdir(path.resolve(workspace));
  const api = await bootstrap(apiPort);

  const web = spawn(process.execPath, [next, 'dev', '--hostname', '127.0.0.1', '--port', String(webPort)], {
    cwd: dashboard,
    stdio: 'inherit',
    env: {
      ...process.env,
      FORJA_API_URL: `http://127.0.0.1:${apiPort}`,
      FORJA_API_TOKEN: apiToken,
      FORJA_DASHBOARD_TOKEN: dashboardToken,
      NEXT_TELEMETRY_DISABLED: '1',
    },
  });
  const stopWeb = () => { web.kill(); };
  process.once('exit', stopWeb);
  try {
    console.log(`Painel local em http://127.0.0.1:${webPort}`);
    console.log(suppliedToken ? 'Entre com seu FORJA_DASHBOARD_TOKEN.' : `Token temporário do painel: ${dashboardToken}`);
    const [code, signal] = await once(web, 'exit');
    if (code !== 0 && signal !== 'SIGINT' && signal !== 'SIGTERM') process.exitCode = code ?? 1;
  } finally {
    process.removeListener('exit', stopWeb);
    await api.close();
  }
}

start().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
