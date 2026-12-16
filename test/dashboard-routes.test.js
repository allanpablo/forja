import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDashboardRouteAllowed } from '../apps/dashboard/app/api/forja/guard.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const controller = fs.readFileSync(path.join(root, 'apps/server/src/forja-nest.module.ts'), 'utf8');

/** Rotas que o controller Nest realmente mapeia, normalizadas para `/api/...`. */
function mappedRoutes() {
  return [...controller.matchAll(/@(?:Get|Post|Sse)\('([^']+)'\)/g)].map((match) => `/${match[1]}`);
}

// O proxy libera apenas os endpoints utilizados pelo dashboard. Os exemplos reais precisam existir
// no controller Nest, e rotas parecidas ou métodos que a UI não usa devem permanecer bloqueados.
test('dashboard: a allowlist explícita do proxy coincide com as rotas do controller Nest', () => {
  const routes = mappedRoutes();
  assert.ok(routes.length > 20, `esperava o catálogo de rotas do controller, obtive ${routes.length}`);
  /** @type {Array<['GET' | 'POST', string, string]>} */
  const allowed = [
    ['GET', '/control-plane/metrics', '/api/control-plane/metrics'],
    ['GET', '/observability/observations', '/api/observability/observations'],
    ['GET', '/events', '/api/events'],
    ['GET', '/graph/query', '/api/graph/query'],
    ['GET', '/graph/impact', '/api/graph/impact'],
    ['GET', '/approvals', '/api/approvals'],
    ['GET', '/capabilities', '/api/capabilities'],
    ['POST', '/approvals/approval-1/decide', '/api/approvals/:id/decide'],
    ['POST', '/executions/run-1/pause', '/api/executions/:id/pause'],
    ['POST', '/executions/run-1/cancel', '/api/executions/:id/cancel'],
    ['POST', '/capabilities/capability-1/execute', '/api/capabilities/:id/execute'],
  ];
  for (const [method, pathname, backend] of allowed) {
    assert.equal(isDashboardRouteAllowed(method, pathname), true, `${method} ${pathname} precisa estar liberada`);
    assert.ok(routes.includes(backend), `proxy libera ${pathname} mas o controller não mapeia ${backend}`);
  }
  /** @type {Array<['GET' | 'POST', string]>} */
  const denied = [
    ['GET', '/executions/run-1'],
    ['POST', '/executions/run-1/execute'],
    ['POST', '/tasks'],
    ['GET', '/control-plane/metrics-extra'],
    ['POST', '/executions/%2e%2e/executions'],
  ];
  for (const [method, pathname] of denied) assert.equal(isDashboardRouteAllowed(method, pathname), false, `${method} ${pathname} deve permanecer bloqueada`);
});

test('dashboard: as rotas de leitura que a aba Operação consome estão mapeadas', () => {
  const routes = mappedRoutes();
  for (const required of ['/api/control-plane/metrics', '/api/observability/observations', '/api/approvals', '/api/events', '/api/graph/query', '/api/graph/impact']) {
    assert.ok(routes.includes(required), `controller não mapeia ${required}`);
  }
});

// Nest casa rota na ordem de declaração: `api/approvals/:id` antes de `api/approvals` capturaria a
// lista com id="..." e a coleção nunca responderia.
test('dashboard: a lista de aprovações é declarada antes da rota com :id', () => {
  const list = controller.indexOf("@Get('api/approvals')");
  const byId = controller.indexOf("@Get('api/approvals/:id')");
  assert.ok(list >= 0, 'rota de lista de aprovações ausente');
  assert.ok(byId >= 0, 'rota de aprovação por id ausente');
  assert.ok(list < byId, 'a lista precisa vir antes de /:id para não ser capturada por ela');
});
