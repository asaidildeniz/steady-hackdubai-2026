import { content, type Story, type StoryTarget } from '@/content/types';

// Pure helpers for Abel's stories. Nothing here is stored or sent.
const { stories, classifier } = content;
const categoryIds = new Set(classifier.categories.map((c) => c.id));
const list = (s?: string) => (s ? s.split(',').filter(Boolean) : []);

export const storyById = (id?: string): Story | undefined => stories.list.find((s) => s.id === id);

// Stories made for these categories first (in the order given), then the ones that also help. No repeats.
export function storiesFor(categories: string[]): Story[] {
  const out: Story[] = [];
  const add = (s: Story) => !out.includes(s) && out.push(s);
  for (const c of categories) stories.list.filter((s) => s.feelings.main.includes(c)).forEach(add);
  for (const c of categories) stories.list.filter((s) => s.feelings.also.includes(c)).forEach(add);
  return out;
}

// The classifier categories a results page stands for: its category and close ones (c, r),
// or else every category holding one of its feeling ids (f).
export function categoriesForPage(params: { c?: string; r?: string; f?: string }): string[] {
  const chosen = [...list(params.c), ...list(params.r)].filter((id) => categoryIds.has(id));
  if (chosen.length) return [...new Set(chosen)];
  const feelings = list(params.f);
  return classifier.categories.filter((c) => c.feelings.some((f) => feelings.includes(f))).map((c) => c.id);
}

export type ToolPath = '/need-help' | '/breathing' | '/untangle' | '/talk-to-someone' | '/reach-out';
export type TargetRoute = { kind: 'node'; id: string } | { kind: 'home' } | { kind: 'route'; path: ToolPath };

const toolPaths: Record<string, ToolPath> = {
  help: '/need-help',
  breathe: '/breathing',
  untangle: '/untangle',
  talk: '/talk-to-someone',
  reach: '/reach-out',
};

// '@tool:<return>': the return step is where Abel's walk-through picks up again; the route ignores it.
export function targetRoute(target: StoryTarget): TargetRoute {
  if (target === '@home') return { kind: 'home' };
  const tool = /^@([a-z]+)(?::.*)?$/.exec(target);
  if (tool && toolPaths[tool[1]]) return { kind: 'route', path: toolPaths[tool[1]] };
  return { kind: 'node', id: target };
}

// Read through buttons carry Abel's labels; his page links them by label (js/reads.js LINKS).
// The one place these labels are mapped: StoryRead uses it, and a test checks every label in content.json
// still resolves (a reviewer's "Draft: " prefix is ignored). An unknown label gets null and shows as plain text.
const readButtons: Record<string, StoryTarget> = {
  'talk to someone': '@talk',
  "i don't feel safe right now": '@help',
  'open untangle': '@untangle',
};
export function readButtonTarget(label: string): StoryTarget | null {
  const key = label.replace(/^draft:\s*/i, '').replace(/[\u2018\u2019]/g, "'").trim().toLowerCase();
  return readButtons[key] ?? (/^breathe\b/.test(key) ? '@breathe' : null);
}

// Fills {name} placeholders in the stories' fixed wording.
export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));
