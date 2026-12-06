import { describe, expect, it } from 'vitest';

import { controllersOf } from '#test/support/controllers.js';

import { HttpInterfaceModule } from '../http-interface.module.js';
import { RESPONSE_SCHEMA } from './response-validation.interceptor.js';

// Fitness function: a handler without a response schema would skip response validation silently.

/** Internal to @nestjs/common: where `@Get()`, `@Post()`... keep their path. */
const PATH_METADATA = 'path';

describe('Every HTTP handler', () => {
  describe('given every controller', () => {
    it('should declare its success response schema with @ApiSuccessResponse', () => {
      const handlers = controllersOf(HttpInterfaceModule).flatMap((controller) => {
        const prototype = controller.prototype as Record<string, object | undefined>;
        return Object.getOwnPropertyNames(prototype)
          .filter((name) => name !== 'constructor')
          .flatMap((name) => {
            const handler = prototype[name];
            return handler ? [{ name: `${controller.name}.${name}`, handler }] : [];
          })
          .filter(({ handler }) => Reflect.getMetadata(PATH_METADATA, handler) !== undefined);
      });
      expect(handlers.length).toBeGreaterThan(0);

      const undeclared = handlers.filter(({ handler }) => Reflect.getMetadata(RESPONSE_SCHEMA, handler) === undefined);

      expect(undeclared.map(({ name }) => name)).toStrictEqual([]);
    });
  });
});
