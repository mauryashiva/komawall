import type { Config } from 'jest';
import { createDefaultEsmPreset, pathsToModuleNameMapper } from 'ts-jest';
import ts from 'typescript';

const { config: tsconfig } = ts.readConfigFile(
  './tsconfig.json',
  (filePath) => ts.sys.readFile(filePath),
);
const paths = tsconfig?.compilerOptions?.paths ?? {};
const esmPreset = createDefaultEsmPreset();

const config: Config = {
  ...esmPreset,
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '..',
  testEnvironment: 'node',
  testRegex: '.e2e-spec.ts$',
  moduleNameMapper: {
    '^@/(.*)\\.js$': '<rootDir>/src/$1',
    '^@common/(.*)\\.js$': '<rootDir>/src/common/$1',
    '^@config/(.*)\\.js$': '<rootDir>/src/config/$1',
    '^@modules/(.*)\\.js$': '<rootDir>/src/modules/$1',
    '^(\\.{1,2}/.*)\\.js$': '$1',
    ...pathsToModuleNameMapper(paths, { prefix: '<rootDir>/', useESM: true }),
  },
};

export default config;
