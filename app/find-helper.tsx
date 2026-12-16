import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { type ReactNode, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import { BigButton } from '@/components/BigButton';
import { Chip } from '@/components/Bits';
import { HelperPhoto } from '@/components/HelperPhoto';
import { Screen } from '@/components/Screen';
import { type Contact, content } from '@/content/types';
import { demo, matchable } from '@/lib/demo';
import { type Match, matchHelpers, type MatchRequest, type Mode } from '@/lib/helperMatch';
import { type LiveHelper, liveHelpers, serverReady } from '@/lib/server';
import { colors, fonts, radius, space, text, type } from '@/theme';

// "Today" and "16:00" (or "Thu"), on the phone's clock.
function whenParts(d: Date, now: Date) {
  const f = content.findHelper;
  const days = Math.round(
    (new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() -
      new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) /
      86_400_000,
  );
  const day = days === 0 ? f.today : days === 1 ? f.tomorrow : f.days[(d.getDay() + 6) % 7];
  return { day, time: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` };
}
const when = (d: Date, now: Date) => {
  const { day, time } = whenParts(d, now);
  return `${day} ${time}`;
};

// Abel's plan, section 6: a few quick questions, then up to three people with their next free times.
// c: the category the student reached (pre-fills the topic). h: the classifier's heavy tier.
export default function FindHelper() {
  const f = content.findHelper;
  const cats = content.classifier.categories.filter((cat) => cat.id !== 'okay');
  const params = useLocalSearchParams<{ c?: string; h?: string }>();
  const heavy = params?.h === '1';
  const [about, setAbout] = useState(cats.some((cat) => cat.id === params?.c) ? params!.c! : '');
  const [who, setWho] = useState<MatchRequest['role']>('either');
  const [how, setHow] = useState<Mode | 'any'>('any');
  const [found, setFound] = useState<{ people: Match<Contact>[]; widened: boolean; now: Date } | null>(null);
  const [booked, setBooked] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [offline, setOffline] = useState(false);

  // The people to match: approved helpers with their real Calendly times when the server is set up, plus the
  // made-up examples in demo mode. Matching runs here on the phone; the server is never told the topic.
  const find = async () => {
    const req: MatchRequest = { category: about || 'other', role: who, mode: how, heavy };
    let people: Contact[] = matchable();
    setOffline(false);
    if (serverReady()) {
      setLoading(true);
      try {
        people = [...(await liveHelpers()), ...people];
      } catch {
        setOffline(true);
      }
      setLoading(false);
    }
    const now = new Date();
    setFound({ ...matchHelpers(req, people, now, f.config), now });
    setBooked(null);
  };
  // A real helper's time opens their Calendly page for that time; an example only says what would happen.
  const book = (person: Contact, slot: Date, now: Date) => {
    const calendly = 'bookAt' in person ? (person as LiveHelper).bookAt[slot.getTime()] : undefined;
    if (calendly) {
      AccessibilityInfo.announceForAccessibility(f.bookOnCalendly.replace('{name}', person.name));
      WebBrowser.openBrowserAsync(calendly);
      return;
    }
    const message = f.booked.replace('{name}', person.name).replace('{time}', when(slot, now));
    setBooked(message);
    AccessibilityInfo.announceForAccessibility(message);
  };
  const topic = (id: string) => cats.find((cat) => cat.id === id)?.label.toLowerCase() ?? '';

  return (
    <Screen back>
      {/* One line on every phone: shrinks a little rather than wrapping. */}
      <Text
        accessibilityRole="header"
        style={text.heading}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {f.title}
      </Text>
      {(demo.on || !serverReady()) && <Text style={text.note}>{f.demoNote}</Text>}
      {heavy && <Text style={text.body}>{f.heavyNote}</Text>}

      {!found && (
        <>
          <Question label={f.aboutQ}>
            {cats.map((cat) => (
              <Chip key={cat.id} label={cat.label} selected={about === cat.id} onPress={() => setAbout(cat.id)} />
            ))}
            <Chip label={f.otherTopic} selected={about === 'other'} onPress={() => setAbout('other')} />
          </Question>
          {/* Heavy: licensed counsellors only, so there is nothing to choose here. */}
          {!heavy && (
            <Question label={f.whoQ}>
              {(['either', 'pastor', 'counsellor'] as const).map((r) => (
                <Chip key={r} label={f.who[r]} selected={who === r} onPress={() => setWho(r)} />
              ))}
            </Question>
          )}
          <Question label={f.howQ}>
            {(['any', 'video', 'phone', 'inPerson', 'chat'] as const).map((m) => (
              <Chip key={m} label={f.modes[m]} selected={how === m} onPress={() => setHow(m)} />
            ))}
          </Question>
          <BigButton label={loading ? f.loading : f.find} disabled={!about || loading} onPress={find} />
        </>
      )}

      {found && !booked && (
        <>
          {offline && <Text style={text.body}>{f.offline}</Text>}
          <Text style={text.body} accessibilityLiveRegion="polite">
            {found.people.length ? (found.widened ? f.widened : f.results) : f.none}
          </Text>
          {found.people.length > 0 && (
            <BigButton
              label={f.firstAvailable.replace('{time}', when(earliest(found.people).slot, found.now))}
              onPress={() => {
                const first = earliest(found.people);
                book(first.helper, first.slot, found.now);
              }}
            />
          )}
          {found.people.map(({ helper, slots, fit }) => (
            <View key={helper.id} style={styles.card}>
              {/* Who: the face, round and centred on it, beside their name. */}
              <View style={styles.who}>
                <HelperPhoto round photo={helper.photo} name={helper.name} height={76} />
                <View style={styles.whoText}>
                  <Text accessibilityRole="header" style={styles.name}>
                    {helper.name}
                  </Text>
                  <Text style={text.note}>
                    {content.talkToSomeone.roles[helper.role] ?? helper.role}
                    {helper.church ? ` · ${helper.church}` : ''}
                  </Text>
                </View>
              </View>
              <Chip
                label={
                  fit === 1
                    ? f.knowsAbout.replace('{topic}', topic(about))
                    : fit >= 0.6
                      ? f.canHelpWith.replace('{topic}', topic(about))
                      : f.generalSupport
                }
              />
              <View style={styles.line} />
              <Text style={styles.label}>{f.nextFree}</Text>
              <View style={styles.times}>
                {slots.map((slot) => (
                  <Pressable
                    key={slot.getTime()}
                    onPress={() => book(helper, slot, found.now)}
                    accessibilityRole="button"
                    accessibilityLabel={f.timeLabel
                      .replace('{name}', helper.name)
                      .replace('{time}', when(slot, found.now))}
                    style={({ pressed }) => [styles.time, pressed && styles.pressed]}
                  >
                    <Text style={styles.timeDay}>{whenParts(slot, found.now).day}</Text>
                    <Text style={styles.timeText}>{whenParts(slot, found.now).time}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
          <QuietLink label={f.change} onPress={() => setFound(null)} />
        </>
      )}

      {booked && (
        <>
          <Text style={text.body} accessibilityLiveRegion="polite">
            {booked}
          </Text>
          <BigButton secondary label={f.again} onPress={() => setBooked(null)} />
        </>
      )}
      <BigButton secondary label={content.talkToSomeone.needHelpNow} onPress={() => router.push('/need-help')} />
    </Screen>
  );
}

const earliest = (people: Match<Contact>[]) =>
  people.map((p) => ({ helper: p.helper, slot: p.slots[0] })).sort((a, b) => a.slot.getTime() - b.slot.getTime())[0];

function Question({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.question}>
      <Text style={text.body}>{label}</Text>
      <View style={styles.row}>{children}</View>
    </View>
  );
}

function QuietLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={styles.quiet}>
      <Text style={styles.quietText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  question: { gap: space.gap / 2 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.gap / 2 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 28,
    padding: space.screen - 4,
    gap: 12,
    alignItems: 'flex-start',
    shadowColor: '#2B3A34',
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  who: { flexDirection: 'row', alignItems: 'center', gap: 14, alignSelf: 'stretch' },
  whoText: { flex: 1, gap: 2 },
  name: { fontSize: type.body + 2, fontFamily: fonts.medium, color: colors.text },
  line: { alignSelf: 'stretch', height: 1, backgroundColor: colors.line },
  // Times share the row evenly, three across.
  times: { flexDirection: 'row', gap: 8, alignSelf: 'stretch' },
  time: {
    flex: 1,
    minHeight: space.tap,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    paddingVertical: 8,
  },
  timeDay: { fontSize: 13, fontFamily: fonts.regular, color: colors.muted },
  timeText: { fontSize: type.body, fontFamily: fonts.medium, color: colors.primary },
  pressed: { opacity: 0.85 },
  label: { fontSize: 13, fontFamily: fonts.medium, color: colors.muted, marginBottom: -4 },
  quiet: { minHeight: 44, justifyContent: 'center', alignSelf: 'center' },
  quietText: { fontSize: type.small, fontFamily: fonts.medium, color: colors.muted, textDecorationLine: 'underline' },
});
