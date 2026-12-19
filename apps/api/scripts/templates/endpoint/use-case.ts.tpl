import { Injectable } from '@nestjs/common';

import type { {{Pascal}}{{Kind}}, {{Pascal}}Result } from './{{kebab}}.{{kind}}.js';

@Injectable()
export class {{Pascal}}UseCase {
  public execute({{kind}}: {{Pascal}}{{Kind}}): Promise<{{Pascal}}Result> {
    return Promise.resolve({ id: {{kind}}.restaurantId{{pageResult}} });
  }
}
