import { Injectable } from '@nestjs/common';

import type { {{Pascal}}Command, {{Pascal}}Result } from './{{kebab}}.command.js';

@Injectable()
export class {{Pascal}}UseCase {
  public execute(command: {{Pascal}}Command): Promise<{{Pascal}}Result> {
    return Promise.resolve({ id: command.restaurantId });
  }
}
