import { useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, Linking, StyleSheet, Text, TextInput, View } from 'react-native';
import { BigButton } from '@/components/BigButton';
import { Chip } from '@/components/Bits';
import { Screen } from '@/components/Screen';
import { content } from '@/content/types';
import type { Mode } from '@/lib/helperMatch';
import { HELPER_LINK, serverReady, signInFromLink, supabase } from '@/lib/server';
import { colors, fonts, radius, space, text, type } from '@/theme';

type Profile = {
  name: string;
  role: 'pastor' | 'counsellor';
  church: string;
  helps: string[];
  also_helps: string[];
  modes: Mode[];
  approved?: boolean;
  calendly_connected?: boolean;
  scheduling_url?: string | null;
};
const empty: Profile = { name: '', role: 'pastor', church: '', helps: [], also_helps: [], modes: [] };
const MODES: Mode[] = ['video', 'phone', 'inPerson', 'chat'];

// For pastors and counsellors: sign in with an email code, fill in a profile, connect Calendly.
// Students never come here. The sign-in is kept in memory only, so nothing is stored on the phone.
export default function HelperLogin() {
  const h = content.helperLogin;
  const params = useLocalSearchParams<{ calendly?: string }>();
  const [step, setStep] = useState<'email' | 'code' | 'profile'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [profile, setProfile] = useState<Profile>(empty);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const say = (m: string | null) => {
    setMessage(m);
    if (m) AccessibilityInfo.announceForAccessibility(m);
  };
  const attempt = async (work: () => Promise<void>) => {
    setBusy(true);
    say(null);
    try {
      await work();
    } catch (e) {
      say(h.error.replace('{message}', e instanceof Error ? e.message : String(e)));
    } finally {
      setBusy(false);
    }
  };

  const load = useCallback(async () => {
    const { data: user } = await supabase().auth.getUser();
    if (!user.user) return;
    const { data } = await supabase().from('helpers').select('*').eq('id', user.user.id).maybeSingle();
    if (data) {
      setProfile(data as Profile);
      setSaved(true);
    }
    setStep('profile');
  }, []);

  useEffect(() => {
    if (!serverReady()) return;
    supabase()
      .auth.getSession()
      .then(({ data }) => data.session && load());
    if (params?.calendly === 'failed') say(h.connectFailed);
  }, [load, params?.calendly, h.connectFailed]);

  // The sign-in email's link opens the app here, carrying the sign-in (when the app was closed, or already open).
  useEffect(() => {
    if (!serverReady()) return;
    const handle = (link: string | null | undefined) =>
      signInFromLink(link)
        .then((result) => {
          if (result === 'signed-in') load();
          if (result === 'failed') say(h.linkFailed);
        })
        .catch(() => say(h.linkFailed));
    Linking.getInitialURL().then(handle);
    const sub = Linking.addEventListener('url', (e) => handle(e.url));
    return () => sub.remove();
  }, [load, h.linkFailed]);

  if (!serverReady()) {
    return (
      <Screen back>
        <Text accessibilityRole="header" style={text.heading}>
          {h.title}
        </Text>
        <Text style={text.body}>{h.notSetUp}</Text>
      </Screen>
    );
  }

  const sendCode = () =>
    attempt(async () => {
      const { error } = await supabase().auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: HELPER_LINK },
      });
      if (error) throw error;
      setStep('code');
    });
  const signIn = () =>
    attempt(async () => {
      const { error } = await supabase().auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
      if (error) throw error;
      setCode('');
      await load();
    });
  const save = () =>
    attempt(async () => {
      const { data: user } = await supabase().auth.getUser();
      if (!user.user) throw new Error('not signed in');
      const fields = {
        name: profile.name.trim(),
        role: profile.role,
        church: profile.church.trim(),
        helps: profile.helps,
        also_helps: profile.also_helps.filter((x) => !profile.helps.includes(x)),
        modes: profile.modes,
      };
      const { error } = saved
        ? await supabase().from('helpers').update(fields).eq('id', user.user.id)
        : await supabase()
            .from('helpers')
            .insert({ id: user.user.id, ...fields });
      if (error) throw error;
      await load();
      say(h.saved);
    });
  const connect = () =>
    attempt(async () => {
      const { data, error } = await supabase().functions.invoke('calendly-start');
      if (error) throw error;
      const result = await WebBrowser.openAuthSessionAsync(data.url, 'steady://helper');
      if (result.type === 'success' && result.url.includes('calendly=connected')) await load();
      else if (result.type === 'success') say(h.connectFailed);
    });
  const signOut = () =>
    attempt(async () => {
      await supabase().auth.signOut();
      setProfile(empty);
      setSaved(false);
      setEmail('');
      setStep('email');
    });

  const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const topics = [
    ...content.classifier.categories.filter((c) => c.id !== 'okay').map((c) => ({ id: c.id, label: c.label })),
    { id: 'general', label: h.generalLabel },
  ];

  return (
    <Screen back>
      <Text accessibilityRole="header" style={text.heading}>
        {h.title}
      </Text>
      {step !== 'profile' && <Text style={text.body}>{h.intro}</Text>}

      {step === 'email' && (
        <>
          <Field label={h.emailLabel} value={email} onChange={setEmail} email />
          <BigButton label={h.sendCode} disabled={busy || !/.+@.+\..+/.test(email.trim())} onPress={sendCode} />
        </>
      )}

      {step === 'code' && (
        <>
          <Text style={text.body}>{h.codeSent.replace('{email}', email.trim())}</Text>
          <Field label={h.codeLabel} value={code} onChange={setCode} code />
          <BigButton label={h.signIn} disabled={busy || code.trim().length < 6} onPress={signIn} />
          <BigButton secondary label={h.otherEmail} onPress={() => setStep('email')} />
        </>
      )}

      {step === 'profile' && (
        <>
          {saved && (
            <View style={styles.box}>
              <Text accessibilityRole="header" style={styles.boxHeading}>
                {h.statusHeading}
              </Text>
              <Text style={text.body}>{profile.approved ? h.approved : h.pending}</Text>
              <Text accessibilityRole="header" style={styles.boxHeading}>
                {h.calendlyHeading}
              </Text>
              <Text style={text.note}>{h.calendlyIntro}</Text>
              <Text style={text.body}>{profile.calendly_connected ? h.connected : h.notConnected}</Text>
              {!!profile.scheduling_url && (
                <Text selectable style={text.note}>
                  {profile.scheduling_url}
                </Text>
              )}
              <BigButton
                secondary={profile.calendly_connected}
                label={profile.calendly_connected ? h.reconnect : h.connect}
                disabled={busy}
                onPress={connect}
              />
            </View>
          )}

          <Text accessibilityRole="header" style={text.title}>
            {h.profileHeading}
          </Text>
          <Field label={h.nameLabel} value={profile.name} onChange={(name) => setProfile({ ...profile, name })} />
          <Choice label={h.roleQ}>
            {(['pastor', 'counsellor'] as const).map((r) => (
              <Chip
                key={r}
                label={content.talkToSomeone.roles[r]}
                selected={profile.role === r}
                onPress={() => setProfile({ ...profile, role: r })}
              />
            ))}
          </Choice>
          <Field
            label={h.churchLabel}
            value={profile.church}
            onChange={(church) => setProfile({ ...profile, church })}
          />
          <Choice label={h.helpsQ}>
            {topics.map((t) => (
              <Chip
                key={t.id}
                label={t.label}
                selected={profile.helps.includes(t.id)}
                onPress={() => setProfile({ ...profile, helps: toggle(profile.helps, t.id) })}
              />
            ))}
          </Choice>
          <Choice label={h.alsoQ}>
            {topics
              .filter((t) => t.id !== 'general' && !profile.helps.includes(t.id))
              .map((t) => (
                <Chip
                  key={t.id}
                  label={t.label}
                  selected={profile.also_helps.includes(t.id)}
                  onPress={() => setProfile({ ...profile, also_helps: toggle(profile.also_helps, t.id) })}
                />
              ))}
          </Choice>
          <Choice label={h.modesQ}>
            {MODES.map((m) => (
              <Chip
                key={m}
                label={content.findHelper.modes[m]}
                selected={profile.modes.includes(m)}
                onPress={() => setProfile({ ...profile, modes: toggle(profile.modes, m) as Mode[] })}
              />
            ))}
          </Choice>
          <BigButton
            label={h.save}
            disabled={busy || !profile.name.trim() || !profile.helps.length || !profile.modes.length}
            onPress={save}
          />
          <BigButton secondary label={h.signOut} disabled={busy} onPress={signOut} />
        </>
      )}

      {!!message && (
        <Text style={text.body} accessibilityLiveRegion="polite">
          {message}
        </Text>
      )}
    </Screen>
  );
}

function Field(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  email?: boolean;
  code?: boolean;
}) {
  const { label, value, onChange, email, code } = props;
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        autoCapitalize={email || code ? 'none' : 'words'}
        autoCorrect={false}
        keyboardType={email ? 'email-address' : code ? 'number-pad' : 'default'}
        textContentType={email ? 'emailAddress' : code ? 'oneTimeCode' : 'none'}
        maxLength={code ? 10 : 120}
        style={styles.input}
      />
    </View>
  );
}

function Choice({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 8 },
  label: { fontSize: type.small, fontFamily: fonts.medium, color: colors.muted },
  input: {
    minHeight: space.tap,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    paddingHorizontal: space.screen - 4,
    fontSize: type.body,
    fontFamily: fonts.regular,
    color: colors.text,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.gap / 2 },
  box: { backgroundColor: colors.surface, borderRadius: 28, padding: space.screen - 4, gap: 10 },
  boxHeading: { fontSize: type.body, fontFamily: fonts.medium, color: colors.text },
});
