import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { BigButton } from '@/components/BigButton';
import { Chip } from '@/components/Bits';
import { Screen } from '@/components/Screen';
import { FadeIn, StoryBubbles } from '@/components/StoryBubbles';
import { content, type StoryNode, type StoryTarget } from '@/content/types';
import { understand } from '@/lib/classifier';
import { isCrisis } from '@/lib/matching';
import { fill, storyById, targetRoute } from '@/lib/stories';
import { colors, fonts, radius, space, text, type } from '@/theme';

// The web can only share where the browser offers it; phones always have a share menu.
const canShare = Platform.OS !== 'web' || (typeof navigator !== 'undefined' && typeof navigator.share === 'function');

// Typed words that should open Need help now: the exact phrases, then the model's safety net.
const crisis = (v: string) => !!v && (isCrisis(v) || understand(v).kind === 'crisis');

// Motion is reduced, or a screen reader is on: every line and the buttons at once.
function useInstant(): boolean | null {
  const [instant, setInstant] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    Promise.all([
      AccessibilityInfo.isReduceMotionEnabled().catch(() => false),
      AccessibilityInfo.isScreenReaderEnabled().catch(() => false),
    ]).then(([reduce, reader]) => live && setInstant(reduce || reader));
    return () => {
      live = false;
    };
  }, []);
  return instant;
}

// Walk through a story with Maya and Pip, one step at a time (Abel's stories.js).
// Where they are and what they typed live only in this screen's memory: never saved, never sent.
export default function StoryWalk() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const story = storyById(id);
  const ui = content.stories.ui;
  const instant = useInstant();
  const [cur, setCur] = useState(story?.start ?? '');
  const [history, setHistory] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [typed, setTyped] = useState(''); // the last answer, for "You wrote"
  const [ready, setReady] = useState(false); // the last line is showing, so the buttons can come in
  const message = useRef(''); // the message box as they left it on this step, checked before moving on

  if (!story) return <Redirect href="/stories" />;
  const node: StoryNode | undefined = story.nodes[cur];
  if (!node) return <Redirect href="/stories" />;

  const go = (next: string) => {
    setHistory((h) => [...h, cur]);
    setCur(next);
    setDraft('');
    setReady(false);
    message.current = '';
  };

  const back = () => {
    if (!history.length) return router.back();
    setCur(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
    setDraft('');
    setReady(false);
    message.current = '';
  };

  const follow = (to: StoryTarget) => {
    // A message they rewrote is checked like any typed answer, and never kept or passed on.
    const edited = node.copy && message.current.trim() !== node.copy.trim() ? message.current.trim() : '';
    if (crisis(edited)) return router.push('/need-help');
    const t = targetRoute(to);
    if (t.kind === 'node') return go(t.id);
    if (t.kind === 'home') return router.dismissTo('/home');
    // '@tool:<step>': open the tool, and be at that step when they come back (as in Abel's walk-through).
    const ret = /^@[a-z]+:(.+)$/.exec(to)?.[1];
    if (ret && !ret.startsWith('@') && story.nodes[ret]) go(ret);
    router.push(t.path);
  };

  // Next and Skip both check what was typed before the story moves on; Skip just doesn't keep it.
  const submit = (keep: boolean) => {
    const v = draft.trim();
    setDraft('');
    if (crisis(v)) return router.push('/need-help');
    if (keep && v) setTyped(v);
    if (node.input) go(node.input.to);
  };

  const i = story.beats.indexOf(node.beat);
  const show = instant === true || ready;

  // The buttons, in Abel's order of precedence: typing, then choices or the end, then one Continue.
  let actions: ReactNode = null;
  if (show) {
    if (node.input) {
      const optional = !!node.input.optional;
      actions = (
        <>
          <BigButton label={ui.next} onPress={() => submit(true)} />
          {optional && <BigButton secondary label={ui.skip} onPress={() => submit(false)} />}
        </>
      );
    } else {
      const list = node.choices ?? node.end ?? (node.next ? [[ui.continue, node.next] as [string, string]] : []);
      actions = list.map(([label, to], n) => {
        const tool = /^@([a-z]+)/.exec(to)?.[1];
        const hint = tool === 'talk' ? ui.toolTalk : tool && tool !== 'home' && tool !== 'help' ? ui.toolStart : undefined;
        return <BigButton key={`${n}${label}`} secondary={n > 0} label={label} hint={hint} onPress={() => follow(to)} />;
      });
    }
  }

  return (
    <Screen key={`${story.id}:${cur}`} back={back} actions={actions || undefined}>
      <Chip label={story.title} />
      {i >= 0 && (
        <View style={styles.progress} accessible accessibilityLabel={fill(ui.step, { i: i + 1, n: story.beats.length })}>
          <View style={styles.dots}>
            {story.beats.map((b, j) => (
              <View key={b} style={[styles.dot, j <= i && styles.dotOn]} />
            ))}
          </View>
          <Text style={text.note}>{fill(ui.step, { i: i + 1, n: story.beats.length })}</Text>
        </View>
      )}

      {node.verse && (
        <View style={styles.verse} accessible>
          <Text style={styles.verseRef}>{node.verse.ref}</Text>
          {node.verse.quote && <Text style={styles.verseQuote}>{`“${node.verse.quote}”`}</Text>}
        </View>
      )}
      {node.echo && typed ? <Text style={text.note}>{fill(ui.youWrote, { text: typed })}</Text> : null}

      {instant !== null && (
        <StoryBubbles
          key={`${story.id}:${cur}`}
          say={node.say}
          scene={node.scene}
          instant={instant}
          onDone={() => setReady(true)}
        />
      )}

      {show && (
        <FadeIn instant={!!instant}>
          <View style={styles.after}>
            {node.copy && <CopyBox key={cur} initial={node.copy} onChange={(m) => (message.current = m)} />}
            {node.breathe ? <BreathCircle count={node.breathe} still={!!instant} /> : null}
            {node.input && (
              <>
                <TextInput
                  accessibilityLabel={node.input.placeholder}
                  placeholder={node.input.placeholder}
                  placeholderTextColor={colors.muted}
                  value={draft}
                  onChangeText={setDraft}
                  multiline
                  maxLength={300}
                  style={styles.input}
                />
                <Text style={text.note}>{ui.inputNote}</Text>
              </>
            )}
          </View>
        </FadeIn>
      )}
    </Screen>
  );
}

// A message they could send: they can change it, and Send opens the phone's share menu. Nothing is kept.
function CopyBox({ initial, onChange }: { initial: string; onChange: (message: string) => void }) {
  const ui = content.stories.ui;
  const [message, setText] = useState(initial);
  const setMessage = (m: string) => {
    setText(m);
    onChange(m);
  };
  return (
    <View style={styles.copy}>
      <Text style={styles.label}>{ui.messageLabel}</Text>
      <TextInput
        accessibilityLabel={ui.messageLabel}
        value={message}
        onChangeText={setMessage}
        multiline
        maxLength={600}
        style={styles.input}
      />
      {canShare && (
        <BigButton
          secondary
          compact
          label={ui.shareMessage}
          hint={ui.shareHint}
          disabled={!message.trim()}
          onPress={() => {
            Share.share({ message: message.trim() }).catch(() => {});
          }}
        />
      )}
    </View>
  );
}

// A small circle to breathe with: 4 s in as it grows, 6 s out as it shrinks, `count` times (Abel's rhythm).
// It stays still when motion is reduced; the words still count the breaths. Continue is always there.
function BreathCircle({ count, still }: { count: number; still: boolean }) {
  const ui = content.stories.ui;
  const scale = useRef(new Animated.Value(0.6)).current;
  const [phase, setPhase] = useState(ui.getReady);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const to = (v: number, duration: number) => {
      if (!still) Animated.timing(scale, { toValue: v, duration, useNativeDriver: true }).start();
    };
    const breath = (n: number) => {
      if (n > count) {
        setPhase(ui.breatheDone);
        return;
      }
      setPhase(fill(ui.breatheIn, { i: n, n: count }));
      to(1, 4000);
      timers.push(
        setTimeout(() => {
          setPhase(ui.breatheOut);
          to(0.6, 6000);
        }, 4000),
      );
      timers.push(setTimeout(() => breath(n + 1), 10000));
    };
    timers.push(setTimeout(() => breath(1), 800));
    return () => {
      timers.forEach(clearTimeout);
      scale.stopAnimation();
    };
  }, [count, still, scale, ui]);

  // Screen readers hear each phase as it changes (Android reads the live region, iOS the announcement).
  useEffect(() => {
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(phase);
  }, [phase]);

  return (
    <View style={styles.breath}>
      <View style={styles.orbBox} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Animated.View style={[styles.orb, { transform: [{ scale: still ? 0.8 : scale }] }]} />
      </View>
      <Text style={styles.phase} accessibilityLiveRegion="polite">
        {phase}
      </Text>
      <Text style={[text.note, styles.centred]}>{ui.breathHint}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  progress: { gap: 6 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.line },
  dotOn: { backgroundColor: colors.primary },
  verse: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: space.gap + 4,
    gap: 4,
  },
  verseRef: { fontSize: type.small, lineHeight: 20, fontFamily: fonts.medium, color: colors.chipText },
  verseQuote: { fontSize: type.body, lineHeight: 26, fontFamily: fonts.regular, color: colors.text },
  after: { gap: space.gap },
  copy: { gap: space.gap / 2 },
  label: { fontSize: type.small, fontFamily: fonts.medium, color: colors.text },
  input: {
    minHeight: 120,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: space.gap + 4,
    fontSize: type.body,
    lineHeight: 24,
    fontFamily: fonts.regular,
    color: colors.text,
    textAlignVertical: 'top',
  },
  breath: { alignItems: 'center', gap: space.gap / 2, paddingVertical: space.gap },
  orbBox: { width: 160, height: 160, alignItems: 'center', justifyContent: 'center' },
  orb: { width: 160, height: 160, borderRadius: 80, backgroundColor: colors.breathe, borderWidth: 2, borderColor: colors.primary },
  phase: { fontSize: type.title, lineHeight: 28, fontFamily: fonts.medium, color: colors.text, textAlign: 'center' },
  centred: { textAlign: 'center' },
});
