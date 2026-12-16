import { content } from '@/content/types';
import { categoriesForPage, readButtonTarget, storiesFor, targetRoute } from './stories';

// A wrong match sends a student to a story that isn't about them; a broken target strands them mid-story.
const ids = (list: { id: string }[]) => list.map((s) => s.id);

describe('storiesFor', () => {
  test('main matches come first, then the stories that also help', () => {
    expect(ids(storiesFor(['anxious']))).toEqual(['worry', 'grades']);
  });

  test('faith only finds the faith story', () => {
    expect(ids(storiesFor(['faith']))).toEqual(['faith']);
  });

  test('a feeling with no story finds nothing', () => {
    expect(storiesFor(['grief'])).toEqual([]);
  });

  test('several ids keep their order and never repeat a story', () => {
    expect(ids(storiesFor(['lonely', 'rejected']))).toEqual(['lonely', 'down']);
    expect(ids(storiesFor(['stressed', 'anxious']))).toEqual(['grades', 'worry']);
  });
});

describe('categoriesForPage', () => {
  test('uses the category and close categories the classifier chose', () => {
    expect(categoriesForPage({ c: 'lonely', r: 'rejected' })).toEqual(['lonely', 'rejected']);
  });

  test('falls back to every category holding one of the feelings', () => {
    const cats = categoriesForPage({ f: 'sad' });
    expect(cats).toContain('down');
    expect(cats).toContain('rejected');
  });

  test('ignores unknown ids and returns nothing for no params', () => {
    expect(categoriesForPage({ c: 'nope', r: 'lonely,also-nope' })).toEqual(['lonely']);
    expect(categoriesForPage({})).toEqual([]);
  });
});

describe('targetRoute', () => {
  test('maps every kind of target', () => {
    expect(targetRoute('@help')).toEqual({ kind: 'route', path: '/need-help' });
    expect(targetRoute('@talk:l.check')).toEqual({ kind: 'route', path: '/talk-to-someone' });
    expect(targetRoute('@breathe:@home')).toEqual({ kind: 'route', path: '/breathing' });
    expect(targetRoute('@untangle')).toEqual({ kind: 'route', path: '/untangle' });
    expect(targetRoute('@reach:w.check')).toEqual({ kind: 'route', path: '/reach-out' });
    expect(targetRoute('@home')).toEqual({ kind: 'home' });
    expect(targetRoute('w.start')).toEqual({ kind: 'node', id: 'w.start' });
  });

  test("Read through buttons go where Abel's page sends them", () => {
    expect(readButtonTarget('Talk to someone')).toBe('@talk');
    expect(readButtonTarget("I don't feel safe right now")).toBe('@help');
    expect(readButtonTarget('Open Untangle')).toBe('@untangle');
    expect(readButtonTarget("Draft: I don’t feel safe right now")).toBe('@help');
    expect(readButtonTarget('Something new')).toBeNull();
  });

  test.each(content.stories.list.map((s) => [s.id, s] as const))(
    '%s: every Read through button label leads somewhere, and every safety box has a button',
    (_, story) => {
      const blocks = story.read.secs.flatMap((sec) => sec.blocks);
      const labels = blocks.flatMap((b) => [
        ...('btns' in b ? b.btns : []),
        ...('safe' in b ? b.safe.btns : []),
        ...('twigs' in b ? b.twigs.flatMap((t) => (t[2] ? [t[2]] : [])) : []),
      ]);
      if (labels.some((l) => /feel safe/i.test(l))) expect(labels.map(readButtonTarget)).toContain('@help');
      for (const label of labels) {
        const t = readButtonTarget(label);
        expect({ label, route: t && targetRoute(t).kind }).toEqual({ label, route: 'route' });
      }
      for (const b of blocks) {
        if ('safe' in b) expect(b.safe.btns.length).toBeGreaterThan(0);
      }
    },
  );
});

describe('stories content', () => {
  const { stories, classifier } = content;
  const categories = new Set(classifier.categories.map((c) => c.id));
  const subtopics = new Set(classifier.categories.flatMap((c) => c.subtopics.map((s) => s.id)));
  const validAt = /^@(home|help|(untangle|breathe|talk|reach)(:.+)?)$/;

  test("has Abel's five stories in his order", () => {
    expect(ids(stories.list)).toEqual(['worry', 'down', 'faith', 'lonely', 'grades']);
  });

  test.each(stories.list.map((s) => [s.id, s] as const))('%s: every target leads somewhere real', (_, story) => {
    const ok = (t: string) => {
      if (t in story.nodes) return true;
      if (!validAt.test(t)) return false;
      const ret = t.split(':')[1];
      return ret === undefined || ret === '@home' || ret in story.nodes;
    };
    expect(story.start in story.nodes).toBe(true);
    for (const [id, n] of Object.entries(story.nodes)) {
      const targets = [
        ...(n.choices ?? []).map((c) => c[1]),
        ...(n.end ?? []).map((c) => c[1]),
        ...(n.next ? [n.next] : []),
        ...(n.input ? [n.input.to] : []),
      ];
      expect({ id, count: targets.length > 0 }).toEqual({ id, count: true });
      for (const t of targets) expect({ id, t, ok: ok(t) }).toEqual({ id, t, ok: true });
      if (n.breathe) expect(n.next).toBeDefined();
    }
  });

  test.each(stories.list.map((s) => [s.id, s] as const))('%s: feelings, speakers and beats are known', (_, story) => {
    for (const f of [...story.feelings.main, ...story.feelings.also]) expect(categories).toContain(f);
    for (const w of story.feelings.writings) expect(subtopics).toContain(w);
    for (const n of Object.values(story.nodes)) {
      expect(story.beats).toContain(n.beat);
      expect(n.say.length).toBeGreaterThan(0);
      for (const [who, text] of n.say) {
        expect(['companion', 'pip']).toContain(who);
        expect(text.length).toBeGreaterThan(0);
      }
    }
  });

  test('titles and fixed wording are marked Draft until reviewed', () => {
    for (const s of stories.list) expect(s.title.startsWith('Draft: ')).toBe(true);
    for (const v of Object.values(stories.ui)) expect(v.startsWith('Draft: ')).toBe(true);
  });
});
