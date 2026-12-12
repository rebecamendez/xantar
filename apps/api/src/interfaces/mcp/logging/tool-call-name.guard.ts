import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { McpExecutionContext, McpRegistry } from '@nestjs/mcp';

import { TypedLogger } from '../../../shared/infrastructure/logging/typed-logger.js';

/** A guard, not an interceptor, so a call refused before the tool runs is named too. */
@Injectable()
export class ToolCallNameGuard implements CanActivate {
  constructor(
    private readonly log: TypedLogger,
    private readonly registry: McpRegistry,
  ) {}

  public canActivate(context: ExecutionContext): boolean {
    if (context.getType<string>() !== 'mcp') return true;

    const call = McpExecutionContext.create(context);
    const tool = call.getName();
    if (call.getKind() !== 'tool' || tool === undefined) return true;

    const title = this.registry.tools.find((entry) => entry.name === tool)?.options.title;
    this.log.beginCallEvent(call.getContext(), title ?? tool, {
      'mcp.method.name': 'tools/call',
      'gen_ai.tool.name': tool,
    });
    return true;
  }
}
