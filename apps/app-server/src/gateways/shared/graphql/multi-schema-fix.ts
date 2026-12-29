/* eslint-disable @typescript-eslint/no-var-requires */
const {
  TypeDefinitionsStorage,
} = require('@nestjs/graphql/dist/schema-builder/storages/type-definitions.storage.js');
const {
  GraphQLSchemaFactory,
} = require('@nestjs/graphql/dist/schema-builder/graphql-schema.factory.js');
const {
  TypeDefinitionsGenerator,
} = require('@nestjs/graphql/dist/schema-builder/type-definitions.generator.js');
const {
  OrphanedReferenceRegistry,
} = require('@nestjs/graphql/dist/schema-builder/services/orphaned-reference.registry.js');

type Memoized = {
  outputTypeDefinitionsLinks?: unknown;
  inputTypeDefinitionsLinks?: unknown;
};

const STORAGE_MUTATORS = [
  'addObjectTypes',
  'addInputTypes',
  'addInterfaces',
  'addEnums',
  'addUnions',
] as const;

function assertPatchTargets(): void {
  const missing: string[] = [];

  for (const name of STORAGE_MUTATORS) {
    if (typeof TypeDefinitionsStorage?.prototype?.[name] !== 'function') {
      missing.push(`TypeDefinitionsStorage.${name}`);
    }
  }
  if (typeof GraphQLSchemaFactory?.prototype?.create !== 'function') {
    missing.push('GraphQLSchemaFactory.create');
  }
  if (typeof TypeDefinitionsGenerator?.prototype?.generate !== 'function') {
    missing.push('TypeDefinitionsGenerator.generate');
  }
  if (
    typeof OrphanedReferenceRegistry?.prototype?.addToRegistryIfOrphaned !==
    'function'
  ) {
    missing.push('OrphanedReferenceRegistry.addToRegistryIfOrphaned');
  }

  if (missing.length) {
    throw new Error(
      'multi-schema-fix: البنية الداخلية لـ @nestjs/graphql اتغيّرت — ' +
      `مش لاقي: ${missing.join(', ')}. ` +
      'راجع src/gateways/shared/graphql/multi-schema-fix.ts: يا إما الإصلاح بقى مش لازم ' +
      '(امسح الملف والنداء في main.ts) يا إما محتاج تحديث للنسخة الجديدة.',
    );
  }
}

let applied = false;

// @nestjs/graphql caches type definitions globally, which breaks a second schema.
// Must run before the app is created.
export function applyMultiSchemaFix(): void {
  if (applied) return;
  assertPatchTargets();
  applied = true;

  const storageProto = TypeDefinitionsStorage.prototype as Record<string, unknown>;
  for (const name of STORAGE_MUTATORS) {
    const original = storageProto[name] as (...args: unknown[]) => unknown;
    storageProto[name] = function patched(this: Memoized, ...args: unknown[]) {
      const result = original.apply(this, args);
      this.outputTypeDefinitionsLinks = undefined;
      this.inputTypeDefinitionsLinks = undefined;
      return result;
    };
  }

  const factoryProto = GraphQLSchemaFactory.prototype as Record<string, any>;
  const originalCreate = factoryProto.create as (...args: unknown[]) => unknown;
  factoryProto.create = function patchedCreate(this: any, ...args: unknown[]) {
    const registry = this?.orphanedTypesFactory?.orphanedReferenceRegistry;
    if (registry?.registry instanceof Set) registry.registry.clear();
    return originalCreate.apply(this, args);
  };

  let generating = false;

  const generatorProto = TypeDefinitionsGenerator.prototype as Record<string, any>;
  const originalGenerate = generatorProto.generate as (...args: unknown[]) => unknown;
  generatorProto.generate = function patchedGenerate(this: any, ...args: unknown[]) {
    generating = true;
    try {
      return originalGenerate.apply(this, args);
    } finally {
      generating = false;
    }
  };

  const registryProto = OrphanedReferenceRegistry.prototype as Record<string, any>;
  const originalAdd = registryProto.addToRegistryIfOrphaned as (...a: unknown[]) => unknown;
  registryProto.addToRegistryIfOrphaned = function patchedAdd(this: any, ...args: unknown[]) {
    if (generating) return;
    return originalAdd.apply(this, args);
  };
}
