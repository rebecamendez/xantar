/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    // Architecture: the repo-api-architecture rules
    {
      name: 'repo-api-architecture.pure-domain',
      comment: 'A module domain depends only on itself and the shared domain: no frameworks, no I/O, no other layers.',
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/domain/' },
      to: { pathNot: ['^src/modules/$1/domain/', '^src/shared/domain/'] },
    },
    {
      name: 'repo-api-architecture.pure-shared-domain',
      comment: 'The shared domain depends on nothing else.',
      severity: 'error',
      from: { path: '^src/shared/domain/' },
      to: { pathNot: '^src/shared/domain/' },
    },
    {
      name: 'repo-api-architecture.inward',
      comment:
        'Application depends on its own module domain and application, the shared domain, and Nest DI decorators only.',
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/application/' },
      to: {
        pathNot: [
          '^src/modules/$1/(application|domain)/',
          '^src/shared/domain/',
          // pnpm resolves to node_modules/.pnpm/<pkg>/node_modules/@nestjs/common/, so no ^ anchor.
          'node_modules/@nestjs/common/',
        ],
      },
    },
    {
      name: 'repo-api-architecture.thin-interfaces',
      comment: 'Interfaces call use cases: they never reach into a module domain or infrastructure.',
      severity: 'error',
      from: { path: '^src/interfaces/' },
      to: { path: '^src/modules/[^/]+/(domain|infrastructure)/' },
    },
    {
      name: 'repo-api-architecture.shared-is-a-leaf',
      comment: 'Shared code never depends on modules or interfaces.',
      severity: 'error',
      from: { path: '^src/shared/' },
      to: { path: '^src/(modules|interfaces)/' },
    },
    {
      name: 'repo-api-architecture.modules-ignore-interfaces',
      comment: 'Modules never know which channels call them.',
      severity: 'error',
      from: { path: '^src/modules/' },
      to: { path: '^src/interfaces/' },
    },
    {
      name: 'repo-api-architecture.no-reach-in',
      comment: "A module never imports another module's domain or infrastructure. Use a port in your own domain.",
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/' },
      to: { path: '^src/modules/([^/]+)/(domain|infrastructure)/', pathNot: '^src/modules/$1/' },
    },
    {
      name: 'repo-api-architecture.adapter-calls-use-case',
      comment: "Only a module's infrastructure (its cross-module adapters) may call another module's use cases.",
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/(domain|application)/' },
      to: { path: '^src/modules/[^/]+/application/', pathNot: '^src/modules/$1/' },
    },
    {
      name: 'repo-api-architecture.prisma-in-repositories',
      comment: 'Only repositories (and the shared module that provides it) touch Prisma.',
      severity: 'error',
      from: { pathNot: ['^src/modules/[^/]+/infrastructure/postgres/', '^src/shared/'] },
      to: { path: '^src/shared/infrastructure/postgres/' },
    },
    // Logging: the repo-api-logging rules
    {
      name: 'repo-api-logging.use-cases-debug-only',
      comment:
        'Domain and application log only through the DebugLogger port in the shared domain, never the typed logger or Pino.',
      severity: 'error',
      from: { path: '^src/modules/[^/]+/(domain|application)/' },
      // pnpm resolves to node_modules/.pnpm/<pkg>/node_modules/pino/, so no ^ anchor.
      to: { path: ['^src/shared/infrastructure/logging/', 'node_modules/pino/'] },
    },
    // Packages: what package.json declares
    {
      name: 'not-to-dev-dep',
      comment: 'Production code never imports a devDependency: it is not installed in production. Types are fine.',
      severity: 'error',
      from: { path: '^src/' },
      to: { dependencyTypes: ['npm-dev'], dependencyTypesNot: ['type-only'], pathNot: 'node_modules/@types/' },
    },
    {
      name: 'no-non-package-json',
      comment: 'Every package imported is declared in package.json, not borrowed from another package.',
      severity: 'error',
      from: {},
      to: { dependencyTypes: ['npm-no-pkg', 'npm-unknown'] },
    },
    {
      name: 'no-duplicate-dep-types',
      comment: 'A package is a dependency or a devDependency, never both.',
      severity: 'error',
      from: {},
      to: { moreThanOneDependencyType: true, dependencyTypesNot: ['type-only'] },
    },
    // Imports
    {
      name: 'not-to-unresolvable',
      comment: 'Every import resolves to a file or an installed package.',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true },
    },
    {
      name: 'no-circular',
      comment: 'Circular dependencies hide the real layering.',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: ['\\.test\\.ts$', '^src/shared/infrastructure/postgres/generated/'] },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['xantar:source', 'import', 'require', 'node', 'default', 'types'],
    },
  },
};
