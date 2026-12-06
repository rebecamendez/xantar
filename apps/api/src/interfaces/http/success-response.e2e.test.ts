import { describe, expect, it } from 'vitest';

import { controllersOf } from '#test/support/controllers.js';

import { HttpInterfaceModule } from './http-interface.module.js';

// Fitness function: a handler without a response schema would skip response validation silently.

/** Internal to @nestjs/common: where `@Get()`, `@Post()`... and `@SerializeOptions()` keep their metadata. */
const PATH_METADATA = 'path';
const SERIALIZER_OPTIONS_METADATA = 'class_serializer:options';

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

      const undeclared = handlers.filter(
        ({ handler }) =>
          (Reflect.getMetadata(SERIALIZER_OPTIONS_METADATA, handler) as { schema?: unknown } | undefined)?.schema ===
          undefined,
      );

      expect(undeclared.map(({ name }) => name)).toStrictEqual([]);
    });
  });
});
