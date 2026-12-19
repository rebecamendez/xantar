import { RequestMethod } from '@nestjs/common';
import { connectMcpClient } from '@nestjs/mcp/testing';
import { DECORATORS } from '@nestjs/swagger';
import { describe, expect, it } from 'vitest';

import { AppModule } from '#app.module.js';
import { controllersOf } from '#test/support/controllers.js';
import { useTestApp } from '#test/support/e2e.js';
import type { LogLine } from '#test/support/logs.js';
import { label, type ServedRoute, servedRoutes } from '#test/support/routes.js';

// Fitness function: walks every HTTP route and MCP tool, so a new one is checked without editing this file.
// Anonymous calls are enough: a refusal writes its wide event like any other end, and needs no database.

/** The MCP transport. Its wide events are written per tool call, which the second half checks. */
const TRANSPORT_ROUTES = ['/mcp'];

const LEVEL_BY_OUTCOME: Record<string, string> = { ok: 'info', refused: 'warn', failed: 'error' };

/** Internal to @nestjs/common: where `@Get()`, `@Post()`... keep their path and method. */
const PATH_METADATA = 'path';
const METHOD_METADATA = 'method';

/** A valid value for a string the schema only describes with a pattern. Add the field when a tool has a new one. */
const PATTERNED_STRINGS: Record<string, string> = {
  date: '2030-06-15',
  time: '21:00',
  opensAt: '13:00',
  closesAt: '16:00',
  code: 'T1',
};

interface JsonSchema {
  readonly type?: string;
  readonly format?: string;
  readonly pattern?: string;
  readonly enum?: readonly unknown[];
  readonly minimum?: number;
  readonly properties?: Record<string, JsonSchema>;
  readonly required?: readonly string[];
}

/** What each HTTP handler is named, by `METHOD /path`: the `@ApiOperation` summary its wide event must carry. */
function actionsByRoute(): Map<string, string> {
  const actions = new Map<string, string>();
  for (const controller of controllersOf(AppModule)) {
    const prefix = String(Reflect.getMetadata(PATH_METADATA, controller));
    const prototype = controller.prototype as Record<string, object | undefined>;
    for (const name of Object.getOwnPropertyNames(prototype)) {
      const handler = prototype[name];
      if (!handler || Reflect.getMetadata(PATH_METADATA, handler) === undefined) continue;

      const path = `/${[prefix, String(Reflect.getMetadata(PATH_METADATA, handler))].join('/')}`.replaceAll(
        /\/+/g,
        '/',
      );
      const method = RequestMethod[Reflect.getMetadata(METHOD_METADATA, handler) as RequestMethod];
      const operation = Reflect.getMetadata(DECORATORS.API_OPERATION, handler) as { summary?: string } | undefined;
      if (operation?.summary) actions.set(`${method} ${path.replace(/\/$/, '') || '/'}`, operation.summary);
    }
  }
  return actions;
}

function sampleValue(property: string, schema: JsonSchema): unknown {
  if (schema.enum?.[0] !== undefined) return schema.enum[0];
  if (schema.type === 'integer' || schema.type === 'number') return schema.minimum ?? 1;
  if (schema.type === 'boolean') return true;
  if (schema.type === 'string' && schema.format === 'uuid') return '01900000-0000-7000-8000-000000000001';
  const patterned = PATTERNED_STRINGS[property];
  if (schema.type === 'string' && patterned !== undefined) return patterned;
  throw new Error(`No sample for the tool input "${property}": add it to PATTERNED_STRINGS`);
}

function sampleInput(schema: JsonSchema): Record<string, unknown> {
  return Object.fromEntries(
    (schema.required ?? []).map((property) => [property, sampleValue(property, schema.properties?.[property] ?? {})]),
  );
}

function problemsOf(events: LogLine[], expected: { message: string; status?: number }): string[] {
  const [event, ...rest] = events;
  if (!event || rest.length > 0) return [`wrote ${String(events.length)} wide events, expected exactly one`];

  const problems: string[] = [];
  if (event.msg !== expected.message) problems.push(`message "${event.msg}", expected "${expected.message}"`);
  if (LEVEL_BY_OUTCOME[String(event['outcome'])] !== event.level) {
    problems.push(`level ${event.level} does not match outcome ${String(event['outcome'])}`);
  }
  if (typeof event['durationMs'] !== 'number') problems.push('no durationMs');
  if (
    event['outcome'] === 'refused' &&
    typeof event['error.type'] !== 'string' &&
    event['http.response.status_code'] !== 404
  ) {
    problems.push('refused without error.type');
  }
  if (typeof event['requestId'] !== 'string') problems.push('no requestId');
  if (!/^[0-9a-f]{32}$/.test(String(event['trace_id']))) problems.push('no trace_id');
  if (expected.status !== undefined && event['http.response.status_code'] !== expected.status) {
    problems.push(`status ${String(event['http.response.status_code'])}, expected ${String(expected.status)}`);
  }
  return problems;
}

describe('Every HTTP route', () => {
  const api = useTestApp();

  describe('given an anonymous call', () => {
    it('should write exactly one wide event, named after its summary, with the fields every event carries', async () => {
      const actions = actionsByRoute();
      const routes = servedRoutes(api.app).filter((route) => !TRANSPORT_ROUTES.includes(route.path));
      // An empty walk would make the check below pass without checking anything.
      expect(routes.length).toBeGreaterThan(0);

      const failures: string[] = [];
      for (const route of routes) {
        const action = actions.get(label(route));
        if (!action) {
          failures.push(`${label(route)}: has no @ApiOperation summary, so its wide event has no name`);
          continue;
        }

        api.logs.clear();
        const path = pathOf(route);
        const response = await api.request(route.method, path, route.method === 'GET' ? {} : { body: {} });
        const events = api.logs.wideEvents();
        const problems = problemsOf(events, { message: action, status: response.status });
        if (events[0]?.['http.route'] !== route.path) problems.push(`http.route is not "${route.path}"`);
        if (events[0]?.['url.path'] !== path) problems.push(`url.path is not "${path}"`);
        if (api.logs.lines().some((line) => line['url.path'] !== undefined && line['url.path'] !== path)) {
          problems.push('a line has a url.path other than the one called');
        }
        failures.push(...problems.map((problem) => `${label(route)}: ${problem}`));
      }

      expect(failures).toStrictEqual([]);
    });
  });

  function pathOf(route: ServedRoute): string {
    return route.path.replaceAll(/:[A-Za-z]+/g, '01900000-0000-7000-8000-000000000001');
  }
});

describe('Every MCP tool', () => {
  const api = useTestApp();

  describe('given an anonymous call', () => {
    it('should write exactly one wide event, named after its title, with the fields every event carries', async () => {
      const client = await connectMcpClient(api.app);
      const { tools } = await client.listTools();
      await client.close();
      expect(tools.length).toBeGreaterThan(0);

      const failures: string[] = [];
      for (const tool of tools) {
        if (!tool.title) {
          failures.push(`${tool.name}: has no title, so its wide event has no name`);
          continue;
        }

        api.logs.clear();
        await api.callTool(tool.name, sampleInput(tool.inputSchema as JsonSchema));
        const events = api.logs.wideEvents();
        const problems = problemsOf(events, { message: tool.title });
        if (events[0]?.['gen_ai.tool.name'] !== tool.name) problems.push('gen_ai.tool.name is not the tool');
        if (events[0]?.['mcp.method.name'] !== 'tools/call') problems.push('mcp.method.name is not tools/call');
        failures.push(...problems.map((problem) => `${tool.name}: ${problem}`));
      }

      expect(failures).toStrictEqual([]);
    });
  });
});
