/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    // Architecture: the repo-web-architecture rules
    {
      name: 'repo-web-architecture.layers-point-down',
      comment: 'app > pages > features > shared. A layer imports only the layers below it.',
      severity: 'error',
      from: { path: '^src/shared/' },
      to: { path: '^src/(app|pages|features)/' },
    },
    {
      name: 'repo-web-architecture.features-do-not-know-pages',
      comment: 'A feature is used by pages, so it never imports a page or the app.',
      severity: 'error',
      from: { path: '^src/features/' },
      to: { path: '^src/(app|pages)/' },
    },
    {
      name: 'repo-web-architecture.pages-do-not-know-app',
      comment: 'The app mounts the pages, so a page never imports the app.',
      severity: 'error',
      from: { path: '^src/pages/' },
      to: { path: '^src/app/' },
    },
    {
      name: 'repo-web-architecture.features-are-independent',
      comment: 'A feature never imports another feature: compose them in a page.',
      severity: 'error',
      from: { path: '^src/features/([^/]+)/' },
      to: { path: '^src/features/([^/]+)/', pathNot: '^src/features/$1/' },
    },
    {
      name: 'repo-web-architecture.pages-are-independent',
      comment: 'A page never imports another page: share it through a feature.',
      severity: 'error',
      from: { path: '^src/pages/([^/]+)/' },
      to: { path: '^src/pages/([^/]+)/', pathNot: '^src/pages/$1/' },
    },
    {
      name: 'repo-web-architecture.generated-client-only-in-api',
      comment:
        'Only shared/api and the api segment of a feature know the shapes Orval generates. UI works with the feature model.',
      severity: 'error',
      from: { path: '^src/', pathNot: '^src/(shared/api|features/[^/]+/api)/' },
      to: { path: '/generated/' },
    },
    {
      name: 'repo-web-architecture.atoms-do-not-know-molecules',
      comment: 'A molecule is built from atoms, never the other way around.',
      severity: 'error',
      from: { path: '^src/shared/ui/atoms/' },
      to: { path: '^src/shared/ui/molecules/' },
    },
    {
      name: 'repo-web-architecture.design-system-knows-nothing-of-the-app',
      comment: 'The design system imports only packages and itself, so it can be moved out whole.',
      severity: 'error',
      from: { path: '^src/shared/ui/' },
      to: { path: '^src/', pathNot: '^src/shared/ui/' },
    },
    // Packages: what package.json declares
    {
      name: 'not-to-dev-dep',
      comment: 'Production code never imports a devDependency: it is not installed in production. Types are fine.',
      severity: 'error',
      from: { path: '^src/', pathNot: '\\.d\\.ts$' },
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
    tsConfig: { fileName: 'tsconfig.json' },
    doNotFollow: { path: 'node_modules' },
    exclude: { path: ['\\.(test|stories)\\.tsx?$', '\\.msw\\.ts$'] },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
    },
  },
};
