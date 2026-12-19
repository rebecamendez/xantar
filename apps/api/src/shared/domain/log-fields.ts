export type LogOutcome = 'ok' | 'refused' | 'failed';

/** Known and non-personal on purpose: a new field is added here, never ad hoc. */
export interface LogFields {
  // Outcome
  readonly outcome?: LogOutcome;
  readonly durationMs?: number;
  readonly 'error.type'?: string;
  readonly err?: unknown;

  // Actor
  readonly actorKind?: 'user' | 'service_account';
  readonly actorId?: string;

  // HTTP
  readonly 'http.request.method'?: string;
  readonly 'http.route'?: string;
  readonly 'http.response.status_code'?: number;
  readonly 'url.path'?: string;

  // MCP
  readonly 'mcp.method.name'?: string;
  readonly 'gen_ai.tool.name'?: string;

  // Server
  readonly 'server.port'?: number;

  // Business ids
  readonly reservationId?: string;
  readonly tableId?: string;
  readonly shiftId?: string;
  readonly shiftWeekday?: number;
  readonly customerId?: string;
  readonly partySize?: number;
  readonly maxCapacity?: number;
  readonly reservationDate?: string;
  readonly reservationTime?: string;
  readonly available?: boolean;
  readonly unavailableReason?: string | undefined;
}

export function outcomeOfStatus(status: number): LogOutcome {
  if (status < 400) return 'ok';
  return status < 500 ? 'refused' : 'failed';
}
