import type { OpenAPIObject } from '@nestjs/swagger';

export interface Schema {
  readonly $ref?: string;
  readonly type?: string;
  readonly properties?: Record<string, Schema>;
}

export interface Operation {
  readonly method: string;
  readonly path: string;
  readonly operationId: string;
  readonly parameters: readonly string[];
  /** The schema of the `200` JSON response, with its `$ref` followed. */
  readonly success: Schema | undefined;
}

interface RawOperation {
  readonly operationId: string;
  readonly parameters?: readonly { readonly name?: string }[];
  readonly responses: Record<string, { readonly content?: Record<string, { readonly schema?: Schema }> }>;
}

const METHODS = ['get', 'post', 'put', 'patch', 'delete'] as const;

export function resolveSchema(document: OpenAPIObject, schema: Schema | undefined): Schema | undefined {
  const name = schema?.$ref?.split('/').pop();
  return name ? (document.components?.schemas?.[name] as Schema | undefined) : schema;
}

/** Every operation the API documents, as the generated clients see it. */
export function operationsOf(document: OpenAPIObject): Operation[] {
  return Object.entries(document.paths).flatMap(([path, item]) =>
    METHODS.flatMap((method) => {
      const raw = item[method] as RawOperation | undefined;
      if (!raw) return [];
      return [
        {
          method: method.toUpperCase(),
          path,
          operationId: raw.operationId,
          parameters: (raw.parameters ?? []).flatMap(({ name }) => (name ? [name] : [])),
          success: resolveSchema(document, raw.responses['200']?.content?.['application/json']?.schema),
        },
      ];
    }),
  );
}
