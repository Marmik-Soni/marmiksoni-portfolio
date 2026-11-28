/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('fs');
const path = require('path');

// Configuration
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_FILE = path.join(ROOT_DIR, 'codebase-context.md');

// Directories to completely ignore
const IGNORE_DIRS = new Set([
  'node_modules',
  '.git',
  '.next',
  '.husky',
  'public',
  'scripts', // Optionally ignore this script itself
]);

// Extensions to ignore (binaries, images, fonts, etc.)
const IGNORE_EXTS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp',
  '.svg',
  '.ico',
  '.woff',
  '.woff2',
  '.ttf',
  '.eot',
  '.mp4',
  '.webm',
  '.pdf',
  '.zip',
]);

// Specific files to ignore
const IGNORE_FILES = new Set([
  'package-lock.json',
  'yarn.lock',
  '.DS_Store',
  'codebase-context.md',
]);

function buildTree(dir, prefix = '') {
  let treeOutput = '';
  const items = fs.readdirSync(dir, { withFileTypes: true });

  // Sort: directories first, then files, both alphabetically
  items.sort((a, b) => {
    if (a.isDirectory() === b.isDirectory()) return a.name.localeCompare(b.name);
    return a.isDirectory() ? -1 : 1;
  });

  const filteredItems = items.filter((item) => {
    if (item.isDirectory() && IGNORE_DIRS.has(item.name)) return false;
    if (item.isFile()) {
      if (IGNORE_FILES.has(item.name)) return false;
      const ext = path.extname(item.name).toLowerCase();
      if (IGNORE_EXTS.has(ext)) return false;
    }
    return true;
  });

  filteredItems.forEach((item, index) => {
    const isLast = index === filteredItems.length - 1;
    const connector = isLast ? '└── ' : '├── ';

    treeOutput += `${prefix}${connector}${item.name}\n`;

    if (item.isDirectory()) {
      const newPrefix = prefix + (isLast ? '    ' : '│   ');
      treeOutput += buildTree(path.join(dir, item.name), newPrefix);
    }
  });

  return treeOutput;
}

function gatherFileContents(dir) {
  let contentOutput = '';
  const items = fs.readdirSync(dir, { withFileTypes: true });

  for (const item of items) {
    if (item.isDirectory()) {
      if (!IGNORE_DIRS.has(item.name)) {
        contentOutput += gatherFileContents(path.join(dir, item.name));
      }
    } else {
      if (IGNORE_FILES.has(item.name)) continue;

      const ext = path.extname(item.name).toLowerCase();
      if (IGNORE_EXTS.has(ext)) continue;

      const fullPath = path.join(dir, item.name);
      const relativePath = path.relative(ROOT_DIR, fullPath).replace(/\\/g, '/');

      try {
        const content = fs.readFileSync(fullPath, 'utf8');
        contentOutput += `\n\n=== FILE: ${relativePath} ===\n\n`;
        contentOutput += content;
      } catch (_err) {
        contentOutput += `\n\n=== FILE: ${relativePath} ===\n[Error reading file]\n`;
      }
    }
  }

  return contentOutput;
}

function generateContext() {
  console.log('Generating codebase context...');

  let output = '# Codebase Tree Structure\n\n```text\n.\n';
  output += buildTree(ROOT_DIR);
  output += '```\n\n';

  output += '# File Contents\n';
  output += gatherFileContents(ROOT_DIR);

  fs.writeFileSync(OUTPUT_FILE, output, 'utf8');
  console.log(`\nSuccessfully bundled codebase to: ${OUTPUT_FILE}`);
}

generateContext();
