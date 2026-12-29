export default {
  entry: { index: './src/index.ts' },
  clean: true,
  dts: true,
  format: 'esm',
  target: 'es2022',
  // Keep the existing index.js and index.d.ts entry points.
  fixedExtension: false,
  outDir: 'dist',
  sourcemap: true,
  outputOptions: { sourcemapExcludeSources: true },
};
