/// <reference types="node" /> // comes with @types/jest; no new dependency
import { readdirSync, readFileSync } from 'fs';
import { join, relative } from 'path';

// Section 12, check 7: nothing in the app can send data away or log what someone chose.
const FORBIDDEN = /\bfetch\(|\baxios\b|XMLHttpRequest|WebSocket|analytics|console\./;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

// The one exception (developer's decision, 2 Dec 2026): src/lib/server.ts talks to the helper server, so
// pastors and counsellors can sign in and students can see their Calendly times. Nothing else may.
const SERVER = join('src', 'lib', 'server.ts');

test('app code has no network calls, analytics or console logging (except the helper server file)', () => {
  const root = join(__dirname, '..', '..');
  const files = [...sourceFiles(join(root, 'app')), ...sourceFiles(join(root, 'src'))];
  expect(files.length).toBeGreaterThan(10);
  const hits = files
    .filter((file) => !file.endsWith(SERVER))
    .flatMap((file) =>
      readFileSync(file, 'utf8')
        .split('\n')
        .flatMap((line, i) => (FORBIDDEN.test(line) ? [`${relative(root, file)}:${i + 1}: ${line.trim()}`] : [])),
    );
  expect(hits).toEqual([]);
});

test('only the helper server file loads the server library, and it logs nothing', () => {
  const root = join(__dirname, '..', '..');
  const files = [...sourceFiles(join(root, 'app')), ...sourceFiles(join(root, 'src'))];
  const users = files.filter((file) => /@supabase\//.test(readFileSync(file, 'utf8')));
  expect(users.map((f) => relative(root, f))).toEqual([SERVER]);
  expect(readFileSync(join(root, SERVER), 'utf8')).not.toMatch(/console\.|analytics/);
});
