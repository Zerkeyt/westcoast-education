
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { format, getFileInfo, resolveConfig } from 'prettier';

const root = fileURLToPath(new URL('../', import.meta.url));
const check = process.argv.includes('--check');
const excludedDirectories = new Set(['node_modules', '.git']);
const sourceExtensions = new Set(['.js', '.css', '.html']);
let changes = 0;

function applySourceStyle(source, extension) {
  if (extension === '.js') {
    source = source.replace(
      /^import\s*\{([^}]+)\}\s*from\s*(['"][^'"]+['"]);/gm,
      (statement, names, module) => {
        if (/\/[/\*]/.test(names)) return statement;
        const imports = names
          .split(',')
          .map((name) => name.trim())
          .filter(Boolean);
        return `import { ${imports.join(', ')} } from ${module};`;
      },
    );
  }

  return sourceExtensions.has(extension) ? `\n${source.trimStart()}` : source;
}

async function formatDirectory(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!excludedDirectories.has(entry.name)) await formatDirectory(path);
      continue;
    }
    if (!entry.isFile()) continue;

    const info = await getFileInfo(path, { ignorePath: join(root, '.prettierignore') });
    if (info.ignored || !info.inferredParser) continue;

    const original = await readFile(path, 'utf8');
    const options = await resolveConfig(path);
    const formatted = await format(original, { ...options, filepath: path });
    const result = applySourceStyle(formatted, extname(path));
    if (original === result) continue;

    changes += 1;
    console.log(relative(root, path));
    if (!check) await writeFile(path, result);
  }
}

await formatDirectory(root);
console.log(
  check
    ? changes
      ? `${changes} filer behöver formateras.`
      : 'Alla filer följer kodstilen.'
    : `${changes} filer formaterade.`,
);
if (check && changes) process.exitCode = 1;
