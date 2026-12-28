import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

interface Violation {
  file: string;
  line: number;
  rule: string;
  detail: string;
}

const SRC_DIR = join(process.cwd(), 'src');
const MAX_LINES = 200;

const FORBIDDEN_PATTERNS: ReadonlyArray<{
  rule: string;
  pattern: RegExp;
  message: string;
}> = [
  {
    rule: 'no-storage',
    pattern: /\b(localStorage|sessionStorage|indexedDB|IndexedDB)\b|document\.cookie/,
    message: 'Browser storage/cookies are forbidden; use Bridge Storage.',
  },
  {
    rule: 'no-oscillator',
    pattern: /\b(OscillatorNode|createOscillator)\b/,
    message: 'Synthesized Web Audio oscillators are forbidden.',
  },
  {
    rule: 'no-any',
    pattern: /(:\s*any\b|\bas\s+any\b|<any>|Array<any>)/,
    message: 'TypeScript any is forbidden.',
  },
  {
    rule: 'no-ts-suppression',
    pattern: /@ts-ignore|@ts-expect-error/,
    message: 'TypeScript suppression directives are forbidden.',
  },
  {
    rule: 'no-emoji',
    pattern: /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u,
    message: 'System emojis are forbidden; use custom SVG or Canvas icons.',
  },
  {
    rule: 'no-escape-bind',
    pattern: /['"`]Escape['"`]/,
    message: 'Binding Escape is forbidden (reserved for exiting browser fullscreen).',
  },
  {
    rule: 'no-external-url',
    pattern: /https?:\/\/(?!www\.w3\.org\/2000\/svg)/,
    message: 'External network URLs are forbidden inside src/.',
  },
];

const CORE_FORBIDDEN_PATTERNS: ReadonlyArray<{
  rule: string;
  pattern: RegExp;
  message: string;
}> = [
  {
    rule: 'core-boundary',
    pattern:
      /\b(window|document|requestAnimationFrame|cancelAnimationFrame|HTMLCanvasElement|CanvasRenderingContext2D|AudioContext|WebGLRenderingContext)\b|@playgama\/bridge/,
    message: 'src/core/ must stay pure deterministic logic without DOM, Canvas, or Bridge imports.',
  },
];

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return results;
  }
  for (const entry of entries) {
    const fullPath = join(dir, entry);
    const stats = statSync(fullPath);
    if (stats.isDirectory()) {
      results.push(...collectSourceFiles(fullPath));
    } else if (/\.(ts|tsx|js|mjs|mts)$/.test(entry)) {
      results.push(fullPath);
    }
  }
  return results;
}

function findCommentViolations(filePath: string, content: string): Violation[] {
  const violations: Violation[] = [];
  let line = 1;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let escaped = false;

  for (let i = 0; i < content.length; i += 1) {
    const ch = content[i];
    const next = content[i + 1];

    if (ch === '\n') {
      line += 1;
      escaped = false;
      continue;
    }

    if (inSingle) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === "'") {
        inSingle = false;
      }
      continue;
    }

    if (inDouble) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inDouble = false;
      }
      continue;
    }

    if (inTemplate) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '`') {
        inTemplate = false;
      }
      continue;
    }

    if (ch === "'") {
      inSingle = true;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      continue;
    }
    if (ch === '`') {
      inTemplate = true;
      continue;
    }

    if (ch === '/' && next === '/') {
      violations.push({
        file: filePath,
        line,
        rule: 'no-comments',
        detail: 'Line comment (//) is forbidden inside src/.',
      });
      while (i < content.length && content[i] !== '\n') {
        i += 1;
      }
      line += 1;
      continue;
    }

    if (ch === '/' && next === '*') {
      violations.push({
        file: filePath,
        line,
        rule: 'no-comments',
        detail: 'Block comment (/* */) is forbidden inside src/.',
      });
      i += 2;
      while (i < content.length - 1 && !(content[i] === '*' && content[i + 1] === '/')) {
        if (content[i] === '\n') {
          line += 1;
        }
        i += 1;
      }
      i += 1;
    }
  }

  return violations;
}

function checkFile(fullPath: string): Violation[] {
  const relPath = relative(process.cwd(), fullPath).replaceAll('\\', '/');
  const content = readFileSync(fullPath, 'utf8');
  const lines = content.split(/\r?\n/);
  const effectiveLineCount =
    lines.length > 0 && lines[lines.length - 1] === '' ? lines.length - 1 : lines.length;
  const violations: Violation[] = [];

  if (effectiveLineCount > MAX_LINES) {
    violations.push({
      file: relPath,
      line: effectiveLineCount,
      rule: 'max-lines',
      detail: `File has ${effectiveLineCount} lines (limit is ${MAX_LINES}).`,
    });
  }

  violations.push(...findCommentViolations(relPath, content));

  const isCoreFile = relPath.startsWith('src/core/');
  const activePatterns = isCoreFile
    ? [...FORBIDDEN_PATTERNS, ...CORE_FORBIDDEN_PATTERNS]
    : FORBIDDEN_PATTERNS;

  for (let i = 0; i < lines.length; i += 1) {
    const lineText = lines[i] ?? '';
    for (const check of activePatterns) {
      if (check.pattern.test(lineText)) {
        violations.push({
          file: relPath,
          line: i + 1,
          rule: check.rule,
          detail: check.message,
        });
      }
    }
  }

  return violations;
}

function main(): void {
  const files = collectSourceFiles(SRC_DIR);
  const violations: Violation[] = [];

  for (const file of files) {
    violations.push(...checkFile(file));
  }

  if (violations.length > 0) {
    console.error(`Studio constitution check failed with ${violations.length} violation(s):`);
    for (const v of violations) {
      console.error(`  ${v.file}:${v.line} [${v.rule}] ${v.detail}`);
    }
    process.exit(1);
  }

  console.log(`Studio constitution check passed across ${files.length} file(s) in src/.`);
}

main();
