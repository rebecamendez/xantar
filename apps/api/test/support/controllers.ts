import type { DynamicModule, Type } from '@nestjs/common';

/** Every controller a module registers, through its imports, read from Nest's metadata. */
export function controllersOf(module: Type | DynamicModule, seen = new Set<unknown>()): Type[] {
  const moduleClass = 'module' in module ? module.module : module;
  if (seen.has(moduleClass)) return [];
  seen.add(moduleClass);

  const read = (key: string): unknown[] => (Reflect.getMetadata(key, moduleClass) as unknown[] | undefined) ?? [];
  const dynamic = 'module' in module ? module : undefined;
  const controllers = [...read('controllers'), ...(dynamic?.controllers ?? [])] as Type[];
  const imports = [...read('imports'), ...(dynamic?.imports ?? [])].filter(
    (entry): entry is Type | DynamicModule =>
      typeof entry === 'function' || (typeof entry === 'object' && entry !== null && 'module' in entry),
  );

  return [...controllers, ...imports.flatMap((imported) => controllersOf(imported, seen))];
}
