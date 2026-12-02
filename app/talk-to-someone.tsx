import { router } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import { BigButton } from '@/components/BigButton';
import { CardStack } from '@/components/CardStack';
import { Chip } from '@/components/Bits';
import { HelperPhoto } from '@/components/HelperPhoto';
import { Icon, type IconName } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { type Contact, content } from '@/content/types';
import { demo, demoContacts, matchable } from '@/lib/demo';
import { callableNumber, openPhone } from '@/lib/phone';
import { colors, fonts, radius, space, text, type } from '@/theme';

const numberOf = (p: Contact) => callableNumber({ number: p.phone, verified: p.verified });

// S8
export default function TalkToSomeone() {
  const c = content.talkToSomeone;
  // Demo mode swaps the placeholders for example contacts; a normal start shows content.json as written.
  const contacts = demo.on ? demoContacts() : (c.contacts ?? []);
  const nonePending = contacts.length > 0 && contacts.every((p) => !numberOf(p));
  return (
    <Screen>
      <Text accessibilityRole="header" style={text.heading}>
        {c.title}
      </Text>
      <Text style={text.body}>{c.note}</Text>
      {/* Safety guidance reads as body text, not as a muted aside. */}
      {nonePending && <Text style={text.body}>{c.pendingWhatNow}</Text>}
      {contacts.length === 0 && <Text style={text.note}>{c.noContacts}</Text>}
      {/* Abel's matching (demo): a few questions, then the people free soonest who know about it. */}
      {matchable().length > 0 && (
        <BigButton
          label={content.findHelper.entry}
          hint={content.findHelper.entryHint}
          onPress={() => router.push('/find-helper')}
        />
      )}
      {/* One swipeable stack per role: pastors together, counsellors together. */}
      {groupByRole(contacts).map(([role, people]) => (
        <View key={role} style={styles.group}>
          <Text accessibilityRole="header" style={styles.groupTitle}>
            {c.groups[role as Contact['role']] ?? c.roles[role as Contact['role']] ?? role}
          </Text>
          <CardStack>
            {people.map((contact, i) => (
              <ContactCard
                key={`${contact.id}-${i}`}
                contact={contact}
                demoOnly={demo.on && 'tappable' in contact && contact.tappable === true}
              />
            ))}
          </CardStack>
          {people.length > 1 && <Text style={text.note}>{c.swipeHint}</Text>}
        </View>
      ))}
      {/* Quiet on purpose: the next calm step stays the main action, the crisis route stays in reach. */}
      <BigButton secondary label={c.needHelpNow} onPress={() => router.push('/need-help')} />
    </Screen>
  );
}

// Known roles in their set order (pastors, then counsellors), then any other role as written.
function groupByRole(contacts: Contact[]): [string, Contact[]][] {
  const order = Object.keys(content.talkToSomeone.roles);
  const groups = new Map<string, Contact[]>();
  for (const p of contacts) groups.set(p.role, [...(groups.get(p.role) ?? []), p]);
  const rank = (r: string) => (order.includes(r) ? order.indexOf(r) : order.length);
  return [...groups].sort(([a], [b]) => rank(a) - rank(b));
}

// demoOnly: tappable, but shows a note instead of dialling. Its only number is the obviously fake test number.
function ContactCard({ contact, demoOnly }: { contact: Contact; demoOnly?: boolean }) {
  const c = content.talkToSomeone;
  const number = demoOnly ? null : numberOf(contact);
  const live = demoOnly || !!number;
  const [failed, setFailed] = useState<string | null>(null);
  const open = async (kind: 'tel' | 'sms') => {
    if (demoOnly) {
      setFailed(content.demo.callNote);
      return AccessibilityInfo.announceForAccessibility(content.demo.callNote);
    }
    if (!number) return;
    if (await openPhone(kind, number)) return setFailed(null);
    const message = c.openFailed.replace('{number}', number);
    setFailed(message);
    AccessibilityInfo.announceForAccessibility(message);
  };
  // A disabled button says why, so a screen reader hears the reason before the dimmed control.
  const hint = live ? undefined : c.pending;
  // An unknown role is shown as written.

  // "Listening, prayer, encouragement" shows as small chips, one per thing.
  const helps = (contact.canHelpWith ?? '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => x.charAt(0).toUpperCase() + x.slice(1)); // "prayer" reads as a tag: "Prayer"
  const role = c.roles[contact.role] ?? contact.role;

  return (
    <View style={[styles.card, styles.cardFill]}>
      <View>
        <HelperPhoto photo={contact.photo} name={contact.name} height={220} />
        {!!role && (
          <View style={styles.roleTag}>
            <Text style={styles.roleText}>{role}</Text>
          </View>
        )}
      </View>
      <View style={styles.body}>
        <View>
          <Text accessibilityRole="header" style={text.title}>
            {contact.name}
          </Text>
          {!!contact.church && <Text style={text.note}>{contact.church}</Text>}
        </View>
        {helps.length > 0 && (
          <View style={styles.helps} accessible accessibilityLabel={`${c.canHelpWith}: ${helps.join(', ')}`}>
            <Text style={styles.label}>{c.canHelpWith}</Text>
            <View style={styles.chips}>
              {helps.map((h) => (
                <Chip key={h} label={h} />
              ))}
            </View>
          </View>
        )}
        {!!contact.cannotHelpWith && (
          <Text style={text.note}>
            {c.cannotHelpWith}: {contact.cannotHelpWith}
          </Text>
        )}
        {demoOnly && !!contact.phone && (
          <Text style={text.note}>{content.demo.testNumber.replace('{number}', contact.phone)}</Text>
        )}
        {!live && <Text style={text.note}>{c.pending}</Text>}
        {/* Message first: the page is for arranging a time, and volunteers may not pick up straight away. */}
        <View style={styles.actions}>
          <ActionButton
            main
            icon="message"
            label={c.message}
            a11yLabel={`${c.message} ${contact.name}`}
            hint={hint}
            disabled={!live}
            onPress={() => open('sms')}
          />
          <ActionButton
            icon="phone"
            label={c.call}
            a11yLabel={`${c.call} ${contact.name}`}
            hint={hint}
            disabled={!live}
            onPress={() => open('tel')}
          />
        </View>
        {failed && (
          <Text selectable style={text.body}>
            {failed}
          </Text>
        )}
      </View>
    </View>
  );
}

type ActionProps = {
  icon: IconName;
  label: string;
  a11yLabel: string;
  hint?: string;
  disabled: boolean;
  main?: boolean;
  onPress: () => void;
};

function ActionButton({ icon, label, a11yLabel, hint, disabled, main, onPress }: ActionProps) {
  const ink = disabled ? colors.disabledText : main ? colors.onPrimary : colors.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.action,
        main ? styles.actionMain : styles.actionPlain,
        disabled && styles.actionDisabled,
        pressed && styles.pressed,
      ]}
    >
      <Icon name={icon} size={20} color={ink} />
      <Text style={[styles.actionText, { color: ink }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: { gap: 6 },
  groupTitle: { fontSize: type.body, fontFamily: fonts.medium, color: colors.text },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 30,
    padding: 8,
    shadowColor: '#2B3A34',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  cardFill: { flex: 1 },
  roleTag: {
    position: 'absolute',
    left: 12,
    top: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  roleText: { fontSize: 13, fontFamily: fonts.medium, color: colors.primary },
  body: { paddingHorizontal: 12, paddingTop: 14, paddingBottom: 8, gap: space.gap - 4 },
  helps: { gap: 8 },
  label: { fontSize: 13, fontFamily: fonts.medium, color: colors.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  action: {
    flex: 1,
    minHeight: space.tap,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
  actionMain: { backgroundColor: colors.primary },
  actionPlain: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.line },
  actionDisabled: { backgroundColor: colors.disabled, borderColor: colors.disabled },
  actionText: { fontSize: type.button, fontFamily: fonts.medium },
  pressed: { opacity: 0.85 },
});
