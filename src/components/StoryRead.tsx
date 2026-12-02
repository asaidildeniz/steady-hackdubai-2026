import { type Href, router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { BigButton } from '@/components/BigButton';
import { Icon } from '@/components/Icon';
import { content, type ReadBlock, type Story } from '@/content/types';
import { readButtonTarget, targetRoute } from '@/lib/stories';
import { colors, fonts, radius, space, text, type } from '@/theme';

// Read through: one of Abel's stories as a calm page (his js/reads.js). Nothing typed, nothing stored or sent.
const ui = content.stories.ui;
const cast = content.stories.cast;
const pipFace = require('../../assets/images/characters/pip-face.webp');
const companionFace = require('../../assets/images/characters/companion-face.webp');

// Abel's button labels in the read-throughs (btns, safe.btns, a twig's third item), mapped in one place
// (readButtonTarget). A label it doesn't know is shown as plain text, never as a button that goes nowhere.
function labelHref(label: string): Href | null {
  const target = readButtonTarget(label);
  if (!target) return null;
  const route = targetRoute(target);
  return route.kind === 'route' ? route.path : null;
}

// The web can only share where the browser offers it; phones always have a share menu (as Reach Out).
const canShare = Platform.OS !== 'web' || (typeof navigator !== 'undefined' && typeof navigator.share === 'function');
const nativeDriver = Platform.OS !== 'web';

// Reduce motion, read once and followed if it changes. null until known.
function useReduceMotion() {
  const [reduce, setReduce] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((on) => alive && setReduce(on))
      .catch(() => alive && setReduce(true));
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

function LabelButtons({ labels }: { labels: string[] }) {
  return (
    <View style={styles.btns}>
      {labels.map((label) => {
        const href = labelHref(label);
        return href ? (
          <BigButton key={label} secondary label={label} onPress={() => router.push(href)} />
        ) : (
          <Text key={label} style={text.body}>
            {label}
          </Text>
        );
      })}
    </View>
  );
}

// A soft dot that grows and shrinks with the breath; still under reduce motion.
function BreathDot({ still }: { still: boolean }) {
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (still) return scale.setValue(1);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.6, duration: 4000, easing: Easing.inOut(Easing.sin), useNativeDriver: nativeDriver }),
        Animated.timing(scale, { toValue: 1, duration: 4000, easing: Easing.inOut(Easing.sin), useNativeDriver: nativeDriver }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [still, scale]);
  return (
    <View style={styles.dotBox} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Animated.View style={[styles.dot, { transform: [{ scale }] }]} />
    </View>
  );
}

function Verse({ v }: { v: Extract<ReadBlock, { verse: unknown }>['verse'] }) {
  const [open, setOpen] = useState(!!v.always);
  const inner = (
    <View style={styles.inner}>
      {v.quote ? <Text style={styles.quote}>“{v.quote}”</Text> : null}
      {v.ref ? <Text style={styles.ref}>{v.ref}</Text> : null}
      {(v.lines ?? []).map((l) => (
        <Text key={l} style={text.body}>
          {l}
        </Text>
      ))}
    </View>
  );
  // Always open: Abel shows only the words (its label repeats the section heading, e.g. faith's "Remember").
  if (v.always) return <View style={styles.card}>{inner}</View>;
  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityLabel={v.label}
        accessibilityHint={open ? ui.verseClose : ui.verseOpen}
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [styles.fold, pressed && styles.pressed]}
      >
        <Text style={[styles.label, styles.foldLabel]}>{v.label}</Text>
        <View style={{ transform: [{ rotate: open ? '90deg' : '-90deg' }] }}>
          <Icon name="back" size={18} color={colors.muted} />
        </View>
      </Pressable>
      {open && inner}
    </View>
  );
}

function Block({ b, still }: { b: ReadBlock; still: boolean }) {
  if ('text' in b) return <Text style={text.body}>{b.text}</Text>;
  if ('ask' in b) return <Text style={[text.body, styles.ask]}>{b.ask}</Text>;
  if ('twigs' in b) {
    return (
      <View style={styles.twigs}>
        {b.twigs.map(([label, body, go]) => {
          const href = go ? labelHref(go) : null;
          return (
            <View key={label} style={styles.twig}>
              <Text style={styles.twigLabel}>{label}</Text>
              <Text style={text.body}>{body}</Text>
              {go && href ? (
                <Pressable
                  onPress={() => router.push(href)}
                  accessibilityRole="button"
                  accessibilityLabel={go}
                  hitSlop={6}
                  style={({ pressed }) => [styles.link, pressed && styles.pressed]}
                >
                  <Text style={styles.linkText}>{go} →</Text>
                </Pressable>
              ) : go ? (
                <Text style={text.note}>{go}</Text>
              ) : null}
            </View>
          );
        })}
      </View>
    );
  }
  if ('try' in b) {
    const t = b.try;
    return (
      <View style={[styles.card, styles.soft]}>
        <Text style={styles.label}>{t.label}</Text>
        {(t.list ?? []).map((item) => (
          <View key={item} style={styles.bullet}>
            <Text style={text.body}>•</Text>
            <Text style={[text.body, styles.fill]}>{item}</Text>
          </View>
        ))}
        {t.breathe && (
          <View style={styles.breath}>
            <BreathDot still={still} />
            <Text style={[text.note, styles.fill]}>{ui.breathHint}</Text>
          </View>
        )}
        {(t.lines ?? []).map((l) => (
          <Text key={l} style={text.body}>
            {l}
          </Text>
        ))}
        {t.breathe && (
          <BigButton compact secondary label={content.topics.breathe} onPress={() => router.push('/breathing')} />
        )}
      </View>
    );
  }
  if ('say' in b) {
    const msg = b.say.msg;
    return (
      <View style={styles.card}>
        <Text style={styles.label}>{ui.youCouldSay}</Text>
        {b.say.before ? <Text style={text.body}>{b.say.before}</Text> : null}
        <Text style={styles.quote} accessibilityLabel={`${ui.messageLabel}: ${msg}`}>
          “{msg}”
        </Text>
        {canShare && (
          <BigButton
            compact
            label={ui.shareMessage}
            a11yLabel={`${ui.shareMessage} ${ui.messageLabel}`}
            hint={ui.shareHint}
            onPress={() => {
              // The student picks the app and the person; dismissing the menu is fine too.
              Share.share({ message: msg }).catch(() => {});
            }}
          />
        )}
      </View>
    );
  }
  if ('verse' in b) return <Verse v={b.verse} />;
  if ('pull' in b) return <Text style={styles.pull}>{b.pull}</Text>;
  // Safety lines: a plain bordered box, no colour and no pictures (Abel's plan §3).
  if ('safe' in b) {
    return (
      <View style={styles.safe}>
        <Text style={styles.label}>{b.safe.label}</Text>
        {b.safe.lines.map((l) => (
          <Text key={l} style={text.body}>
            {l}
          </Text>
        ))}
        <LabelButtons labels={b.safe.btns} />
      </View>
    );
  }
  if ('pip' in b) return <Aside face={pipFace} name={cast.pip.name} line={b.pip} />;
  if ('btns' in b) return <LabelButtons labels={b.btns} />;
  return null;
}

function Aside({ face, name, line }: { face: number; name: string; line: string }) {
  return (
    <View style={styles.aside} accessible accessibilityLabel={`${name}: ${line}`}>
      <Image source={face} style={styles.face} accessibilityIgnoresInvertColors />
      <Text style={[styles.asideText, styles.fill]}>
        <Text style={styles.name}>{name}: </Text>
        {line}
      </Text>
    </View>
  );
}

export function StoryRead({ story }: { story: Story }) {
  const r = story.read;
  const reduce = useReduceMotion();
  // Sections after the first fade in gently, one after another. A section with safety lines never hides.
  const hides = r.secs.map((sec, i) => i > 0 && !sec.blocks.some((b) => 'safe' in b));
  const fades = useRef(hides.map((h) => new Animated.Value(h ? 0 : 1))).current;
  useEffect(() => {
    if (reduce === null) return;
    if (reduce) return fades.forEach((f) => f.setValue(1));
    const anim = Animated.stagger(
      90,
      fades.map((f) => Animated.timing(f, { toValue: 1, duration: 320, easing: Easing.out(Easing.quad), useNativeDriver: nativeDriver })),
    );
    anim.start();
    return () => anim.stop();
  }, [reduce, fades]);
  const still = reduce !== false;

  return (
    <View style={styles.page}>
      {r.pip ? <Aside face={pipFace} name={cast.pip.name} line={r.pip} /> : null}
      <Text style={text.note}>{r.kicker}</Text>
      <Text accessibilityRole="header" style={text.heading}>
        {story.title}
      </Text>
      {r.lede.map((l) => (
        <Text key={l} style={text.body}>
          {l}
        </Text>
      ))}

      {r.secs.map((sec, i) => (
        <Animated.View
          key={sec.h}
          style={[
            styles.sec,
            {
              opacity: fades[i],
              transform: [{ translateY: fades[i].interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
            },
          ]}
        >
          <Text accessibilityRole="header" style={text.title}>
            {sec.h}
          </Text>
          {sec.blocks.map((b, j) => (
            <Block key={j} b={b} still={still} />
          ))}
        </Animated.View>
      ))}

      <View style={styles.end}>
        <Image source={companionFace} style={styles.bigFace} accessibilityIgnoresInvertColors />
        <View style={styles.bubble} accessible accessibilityLabel={`${cast.companion.name}: ${r.end.join(' ')}`}>
          <Text style={styles.name}>{cast.companion.name}</Text>
          {r.end.map((l) => (
            <Text key={l} style={text.body}>
              {l}
            </Text>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: space.gap },
  sec: { gap: space.gap - 4, marginTop: space.gap },
  fill: { flex: 1 },
  pressed: { opacity: 0.8 },
  ask: { fontFamily: fonts.medium },
  label: { fontSize: type.small, lineHeight: 22, fontFamily: fonts.bold, color: colors.text },
  twigs: { gap: space.gap - 6 },
  twig: { backgroundColor: colors.surface, borderRadius: radius.row, padding: space.gap, gap: 6 },
  twigLabel: { fontSize: type.body, lineHeight: 26, fontFamily: fonts.bold, color: colors.text },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  linkText: { fontSize: type.small, fontFamily: fonts.medium, color: colors.primary, textDecorationLine: 'underline' },
  card: { backgroundColor: colors.surface, borderRadius: radius.card, padding: space.gap + 4, gap: space.gap - 6 },
  soft: { backgroundColor: colors.chip },
  bullet: { flexDirection: 'row', gap: 10 },
  breath: { flexDirection: 'row', alignItems: 'center', gap: space.gap },
  dotBox: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primary, opacity: 0.35 },
  quote: { fontSize: type.body, lineHeight: 26, fontFamily: fonts.medium, color: colors.text },
  ref: { fontSize: type.small, lineHeight: 22, fontFamily: fonts.medium, color: colors.muted },
  inner: { gap: space.gap - 6 },
  fold: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.gap },
  foldLabel: { flex: 1 },
  pull: {
    fontSize: type.title,
    lineHeight: 30,
    fontFamily: fonts.medium,
    color: colors.text,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
    paddingLeft: space.gap,
  },
  safe: { borderWidth: 1, borderColor: colors.text, borderRadius: radius.row, padding: space.gap + 4, gap: space.gap - 6 },
  btns: { gap: space.gap - 6, marginTop: 4 },
  aside: { flexDirection: 'row', alignItems: 'center', gap: space.gap - 4 },
  face: { width: 44, height: 44, borderRadius: 22 },
  asideText: { fontSize: type.small, lineHeight: 22, fontFamily: fonts.regular, color: colors.text },
  name: { fontFamily: fonts.bold, color: colors.text, fontSize: type.small },
  end: { flexDirection: 'row', alignItems: 'flex-start', gap: space.gap - 4, marginTop: space.gap },
  bigFace: { width: 56, height: 56, borderRadius: 28 },
  bubble: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.card, padding: space.gap, gap: 6 },
});
