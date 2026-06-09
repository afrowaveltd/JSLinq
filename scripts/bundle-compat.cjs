/**
 * Simple bundler for the JSLinq compatibility build.
 * Concatenates Babel output into a single IIFE, exposing `JSLinq` globally.
 */

const fs = require('fs');
const path = require('path');

const projectDir = path.resolve(__dirname, '..');
const compatDir = path.join(projectDir, 'dist', 'compat');
const outputPath = path.join(compatDir, 'jslinq.js');

// Read all three modules and extract their content without import/export
function extractModule(code) {
  // Remove import statements
  code = code.replace(/^import\s+.*?from\s+['"][^'"]*['"];?\s*$/gm, '');
  // Remove re-export lines (export { ... } from '...' and export * from '...')
  code = code.replace(/^export\s+\{[^}]*\}\s+from\s+['"][^'"]*['"];?\s*$/gm, '');
  code = code.replace(/^export\s+\*\s+from\s+['"][^'"]*['"];?\s*$/gm, '');
  // Remove export prefix from declarations (export var/const/let/function/class)
  code = code.replace(/^export\s+(default\s+)?/gm, '');
  return code.trim();
}

const errorsCode = extractModule(fs.readFileSync(path.join(compatDir, 'errors.js'), 'utf8'));
const enumerableCode = extractModule(fs.readFileSync(path.join(compatDir, 'enumerable.js'), 'utf8'));
const indexCode = extractModule(fs.readFileSync(path.join(compatDir, 'index.js'), 'utf8'));

// Combine into an IIFE that exposes JSLinq globally
const bundle = `/**
 * JSLinq — LINQ-like query library for JavaScript.
 * Compatibility build (auto-generated).
 * Version: 0.1.0
 */
(function () {
  'use strict';

  // ---- errors.js ----
${errorsCode}

  // ---- enumerable.js ----
${enumerableCode}

  // ---- index.js ----
${indexCode}

  // Expose globally
  if (typeof window !== 'undefined') {
    window.JSLinq = JSLinq;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.JSLinq = JSLinq;
  }
})();
`;

fs.writeFileSync(outputPath, bundle, 'utf8');
console.log(`Bundled: ${outputPath} (${bundle.length} bytes)`);
