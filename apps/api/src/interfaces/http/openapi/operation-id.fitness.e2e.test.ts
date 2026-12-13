import { describe, expect, it } from 'vitest';

import { controllersOf } from '#test/support/controllers.js';

import { HttpInterfaceModule } from '../http-interface.module.js';

// Fitness function: the operationId names the functions of every generated client, so Nest's default,
// `<Controller>_<method>`, would tie the contract to a class name.

/** Internal to @nestjs/common: where `@Get()`, `@Post()`... keep their path. */
const PATH_METADATA = 'path';
/** Internal to @nestjs/swagger: where `@ApiOperation()` keeps its options. */
const API_OPERATION_METADATA = 'swagger/apiOperation';
const CAMEL_CASE = /^[a-z][a-zA-Z]*$/;

describe('Every HTTP handler', () => {
  describe('given every controller', () => {
    it('should declare its own operationId, in camelCase, with @ApiOperation', () => {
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

      const ids = handlers.map(({ name, handler }) => {
        const operation = Reflect.getMetadata(API_OPERATION_METADATA, handler) as { operationId?: string } | undefined;
        return { name, id: operation?.operationId ?? '' };
      });
      const wrong = ids.filter(({ id }) => !CAMEL_CASE.test(id));
      const repeated = ids.filter(({ id }, index) => ids.findIndex((other) => other.id === id) !== index);

      expect(wrong.map(({ name }) => name)).toStrictEqual([]);
      // Two operations with one id would give two generated functions the same name.
      expect(repeated.map(({ name, id }) => `${name}: ${id}`)).toStrictEqual([]);
    });
  });
});
