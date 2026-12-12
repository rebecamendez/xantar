import type { CallToolResult } from '@modelcontextprotocol/client';
import type { INestApplication } from '@nestjs/common';
import { connectMcpClient } from '@nestjs/mcp/testing';
import { afterAll, beforeAll, expect } from 'vitest';

import type { PrismaService } from '../../src/shared/infrastructure/postgres/prisma.service.js';
import type { TestLogs } from './logs.js';
import { startTestApp, type TestApp, type TestAppOptions } from './test-app.js';
import { startDatabaseContainer, type TestDatabase } from './testcontainers.setup.js';

const UNUSED_DATABASE_URL = 'postgresql://unused:unused@127.0.0.1:1/unused';

export interface E2eOptions extends Omit<TestAppOptions, 'databaseUrl'> {
  /** Starts a Postgres container with this name. Leave it out when no call reaches the database. */
  readonly database?: string;
  readonly prepare?: (prisma: PrismaService) => Promise<void>;
}

export interface RequestOptions {
  readonly body?: unknown;
  readonly token?: string;
}

export type ToolCallOptions = Pick<RequestOptions, 'token'>;

export interface E2eApp {
  readonly app: INestApplication;
  readonly prisma: PrismaService;
  readonly serviceAccountKey: string;
  readonly logs: TestLogs;
  request(method: string, path: string, options?: RequestOptions): Promise<Response>;
  get(path: string, options?: RequestOptions): Promise<Response>;
  post(path: string, body: unknown, options?: RequestOptions): Promise<Response>;
  /** Calls an MCP tool through the app's MCP server, in memory, with its guards and filters. */
  callTool(name: string, args: Record<string, unknown>, options?: ToolCallOptions): Promise<CallToolResult>;
}

/** Starts the app (and its database, if asked) before the suite and stops them after it. */
export function useTestApp(options: E2eOptions = {}): E2eApp {
  const { database: databaseName, prepare, ...appOptions } = options;
  let database: TestDatabase | undefined;
  let testApp: TestApp | undefined;

  beforeAll(async () => {
    if (databaseName) database = await startDatabaseContainer(databaseName);
    testApp = await startTestApp({ ...appOptions, databaseUrl: database?.databaseUrl ?? UNUSED_DATABASE_URL });
    if (database && prepare) await prepare(database.prisma);
  });

  afterAll(async () => {
    try {
      await testApp?.app.close();
    } finally {
      await database?.stop();
    }
  });

  function started(): TestApp {
    if (!testApp) throw new Error('Test app has not been started');
    return testApp;
  }

  function request(method: string, path: string, { body, token }: RequestOptions = {}): Promise<Response> {
    return fetch(`${started().baseUrl}${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  }

  async function callTool(
    name: string,
    args: Record<string, unknown>,
    { token }: ToolCallOptions = {},
  ): Promise<CallToolResult> {
    const client = await connectMcpClient(started().app, {
      headers: token ? { authorization: `Bearer ${token}` } : {},
    });
    try {
      return await client.callTool({ name, arguments: args });
    } finally {
      await client.close();
    }
  }

  return {
    get app(): INestApplication {
      return started().app;
    },
    get prisma(): PrismaService {
      if (!database) throw new Error('This suite has no database: pass `database` to useTestApp');
      return database.prisma;
    },
    get serviceAccountKey(): string {
      return started().serviceAccountKey;
    },
    get logs(): TestLogs {
      return started().logs;
    },
    request,
    get: (path, requestOptions) => request('GET', path, requestOptions),
    post: (path, body, requestOptions) => request('POST', path, { ...requestOptions, body }),
    callTool,
  };
}

/** An RFC 9457 problem with this status and stable `code`. */
export async function expectProblem(response: Response, status: number, code: string): Promise<void> {
  expect(response.status).toBe(status);
  expect(response.headers.get('content-type')).toContain('application/problem+json');
  expect(await response.json()).toMatchObject({ code });
}

/** A tool error the model reads (`isError`), with this stable `code`. */
export function expectToolError(result: CallToolResult, code: string): void {
  expect(result.isError).toBe(true);
  const [content] = result.content;
  if (content?.type !== 'text') throw new Error('A tool error must be a JSON text');
  expect(JSON.parse(content.text)).toMatchObject({ code });
}
