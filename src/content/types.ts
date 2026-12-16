import type { HelperProfile, MatchConfig, Mode } from '@/lib/helperMatch';
import data from './content.json';

export type Contact = {
  id: string;
  name: string;
  role: 'pastor' | 'counsellor';
  church: string;
  canHelpWith: string;
  cannotHelpWith: string;
  phone: string; // empty until the reviewer verifies it
  verified: boolean;
  photo?: string; // a bundled photo's name (see HelperPhoto); none shows their initial instead
  match?: HelperProfile; // only people signed up for matching (demo for now)
};

export type BreathPhase = { label: string; seconds: number; motion: 'grow' | 'hold' | 'shrink'; short?: string }; // short: "In", "Hold", "Out"

export type FinishedOption = { label: string; next: 'home' | 'talkToSomeone'; hint?: string };

export type Topic = { id: string; label: string; opening: string; tips: string[]; faith: string };

// Abel's feelings-to-content taxonomy. Matching only ever uses these ids.
export type Tag = { id: string; label: string; definition: string; examplePhrases: string[] };
export type Taxonomy = {
  feelings: Tag[];
  themes: Tag[];
  needs: Tag[];
  intensity: { id: string; label: string }[]; // filtering only, never shown
};

export type LibraryItem = {
  id: string;
  type: 'tool' | 'reading' | 'scripture' | 'video' | 'audio';
  title: string;
  summary: string;
  forWhom: string; // in the student's own words; drives matching quality
  opens: { topic?: string; screen?: 'breathing' }; // exactly one
  tags: { feelings: string[]; themes: string[]; needs: string[]; intensity: string[] };
  durationMinutes: number;
  scriptureRefs: string[];
  status: 'draft' | 'inReview' | 'approved' | 'published' | 'retired';
};

export type ToolId = 'breathe' | 'untangle' | 'reachOut';

// A category the feeling classifier can choose (besides 'suicidal' and 'none', which are never shown).
// feelings: taxonomy feeling ids, which pick the feeling page and readings. content: STEADY-Content #1 titles.
// subtopics: the kinds of writing inside a feeling; writing is a STEADY-Content title, or null when not written yet.
export type Subtopic = { id: string; label: string; writing: string | null };
export type ClassifierCategory = {
  id: string;
  label: string;
  soundsLike: string;
  feelings: string[];
  content: string[];
  subtopics: Subtopic[];
  faithWriting?: string | null; // a "God loves you" piece shown alongside (Abel, 2026-11-20); null until written
};

export type FeelingGroup = {
  id: string;
  tag: string;
  heading: string;
  body: string;
  tools: ToolId[]; // first is "Try this first"
  feelings: string[]; // taxonomy feeling ids that open this page
};

export type HelpNumber = { label: string; number: string; verified: boolean; when?: string }; // when: who should call it

export type ReachOutNeed = { id: string; label: string; sub: string; casual: string[]; open: string[] };

// Stories from Abel's interactive-stories branch (js/stories-content.js, js/reads-content.js), wording word for word.
// A target is a node id in the same story, '@home', '@help', or '@<tool>' / '@<tool>:<return>'
// with tool untangle | breathe | talk | reach (the ':<return>' part is Abel's resume step; see src/lib/stories.ts).
export type StoryTarget = string;
export type StorySpeaker = 'companion' | 'pip';
export type StoryNode = {
  beat: string; // one of the story's beats; drives "Step i of n"
  say: [StorySpeaker, string][];
  choices?: [string, StoryTarget][];
  end?: [string, StoryTarget][]; // the final buttons
  next?: StoryTarget; // one "Continue" button
  input?: { placeholder: string; to: StoryTarget; optional?: boolean }; // typed answer, memory only; optional adds Skip
  echo?: boolean; // shows ui.youWrote with the last typed answer
  copy?: string; // a message the student can edit and share
  verse?: { ref: string; quote?: string };
  breathe?: number; // breaths for the inline orb
  pause?: boolean;
  scene?: boolean; // full figures instead of faces
};
// Abel's review-only node fields (primary, added) and story field (optional beats) are dropped.
// Abel's plain-string blocks become { text }. Button labels in btns, safe.btns and the third twig item are
// Abel's labels ("Talk to someone", "I don't feel safe right now", "Open Untangle", "Breathe ..."); readButtonTarget in
// src/lib/stories.ts maps them. verse.open is in Abel's data ("Read Psalm 13") but his page never shows it.
export type ReadBlock =
  | { text: string }
  | { ask: string }
  | { twigs: ([string, string] | [string, string, string])[] } // label, text, optional button label
  | { try: { label: string; list?: string[]; lines?: string[]; breathe?: boolean } }
  | { say: { before?: string; msg: string } }
  | { verse: { label: string; ref?: string; quote?: string; lines?: string[]; always?: boolean; open?: string } }
  | { pull: string }
  | { safe: { label: string; lines: string[]; btns: string[] } }
  | { pip: string }
  | { btns: string[] };
export type StoryRead = {
  tab: string;
  kicker: string; // Abel's "Read through · about N min"
  minutes: number; // N from the kicker
  pip: string | null; // Pip's opening line; null on faith (Pip stays out)
  lede: string[];
  secs: { h: string; optional?: boolean; blocks: ReadBlock[] }[];
  end: string[]; // Maya's closing bubble
};
export type Story = {
  id: string;
  title: string;
  intro: string;
  feelings: { main: string[]; also: string[]; writings: string[] }; // classifier category / subtopic ids
  beats: string[];
  start: string;
  nodes: Record<string, StoryNode>;
  read: StoryRead;
};
export type StoriesUiKey =
  | 'tag' | 'listHeading' | 'listIntro' | 'draftNote' | 'forFeeling' | 'forWhen' | 'howQ'
  | 'readTitle' | 'readBody' | 'readMeta' | 'walkTitle' | 'walkBody' | 'walkMeta'
  | 'allStories' | 'allTools' | 'walkInstead' | 'welcomeBack' | 'carryOnQ' | 'carryOn' | 'chooseAgain'
  | 'step' | 'backStep' | 'continue' | 'next' | 'skip' | 'imBack' | 'inputNote' | 'youWrote'
  | 'messageLabel' | 'shareMessage' | 'shareHint' | 'toolStart' | 'toolTalk'
  | 'getReady' | 'breatheIn' | 'breatheOut' | 'breatheDone' | 'youCouldSay' | 'breathHint' | 'verseOpen' | 'verseClose'
  | 'resultsHeading'; // resultsHeading: the Stories block on a feeling page
export type Stories = {
  ui: Record<StoriesUiKey, string>; // placeholders: {companion} {pip} {feelings} {min} {i} {n} {text}
  cast: Record<StorySpeaker, { name: string; alt: string }>;
  list: Story[];
};

export type DemoRoute =
  | '/check-in'
  | '/topics'
  | '/untangle'
  | '/reach-out'
  | '/breathing'
  | '/finished'
  | '/talk-to-someone'
  | '/need-help'
  | '/adults-only';

export type Content = {
  reviewStatus: string;
  reviewNotes: string[];
  stories: Stories;
  home: { title: string };
  common: { back: string; needHelpLink: string; needHelpLinkHint: string };
  welcome: {
    title: string;
    body: string;
    basis?: string;
    notEmergency: string;
    continue: string;
    ageTag: string;
    ageQuestion: string;
    ageBody: string;
    adult: string;
    underAge: string;
    inDanger: string;
    answerStays: string;
    back: string;
  };
  adultsOnly: { message: string; whereToGetHelp: string; cardTitle: string; inDanger?: string; goBack: string };
  checkIn: {
    prompt: string;
    feelingsHint: string;
    typeLabel: string;
    typePlaceholder: string;
    typeNote: string;
    find: string;
    unsafe: string;
    unsafeHint: string;
    chips: { label: string; feeling: string }[]; // feeling: a taxonomy feeling id
  };
  topics: {
    prompt: string;
    intro: string;
    tryThis: string;
    faithShow: string;
    faithHint: string;
    breathe: string;
    talk: string;
    other: string;
    otherHint: string;
    reachOut: string;
    urgent: string;
    disclaimer: string;
    list: Topic[];
  };
  tools: Record<ToolId, { title: string; body: string }>;
  feelingPages: {
    tryFirst: string;
    orTry: string;
    start: string;
    readingMeta: string;
    noWriting: string; // {label}: what the classifier heard
    noWritingGeneral: string;
    groups: FeelingGroup[];
  };
  untangle: {
    title: string;
    intro: string;
    begin: string;
    next: string;
    done: string;
    another: string;
    stepOf: string;
    steps: { title: string; body: string }[]; // one card per step on the intro
    useExample: string;
    name: {
      title: string;
      body: string;
      label: string;
      placeholder: string;
      examplesLabel: string;
      examples: string[];
      note: string;
    };
    stepBack: {
      title: string;
      body: string;
      prefix: string;
      further: string;
      prefix2: string;
      note: string;
      button: string;
    };
    knowGuess: {
      title: string;
      body: string;
      know: string;
      guess: string;
      moreLabel: string;
      morePlaceholder: string;
      allKnown: string;
      guessOne: string;
      guessMany: string;
    };
    friend: { title: string; body: string; label: string; placeholder: string; example: string };
    balanced: { title: string; body: string; label: string; placeholder: string; example: string };
    nextStep: {
      title: string;
      body: string;
      label: string;
      placeholder: string;
      example: string;
      whenLabel: string;
      when: string[];
      see: string;
    };
    summary: { heading: string; thought: string; balanced: string; step: string; returns: string; help: string };
  };
  // Reach Out: a short kind moment, then help with the words. Nothing written is saved; Send opens the phone's share menu.
  reachOut: {
    title: string;
    moment: {
      heading: string;
      body: string;
      lines: { text: string; note: string }[];
      lineOf: string;
      next: string;
      continue: string;
      skip: string;
    };
    needs: { heading: string; body: string; options: ReachOutNeed[] };
    message: {
      heading: string;
      body: string;
      label: string;
      toneLabel: string;
      casual: string;
      open: string;
      wordingOf: string;
      another: string;
      send: string;
      sendHint: string;
      who: string;
      help: string;
      talk: string;
      back: string;
      note: string;
    };
  };

  taxonomy: Taxonomy;
  library: LibraryItem[];
  safety: { crisisPhrases: string[]; crisisEndings: string[] }; // reviewed by a qualified professional before launch; endings count only at the end of a sentence
  matching: {
    calmFirst: string[]; // feeling ids that put the quick tool before any reading
    goodFeelings: string[]; // feeling ids that get a kind reply instead of help options
    good: { heading: string; message: string; done: string };
    headingFeeling: string;
    headingFeelingTheme: string;
    headingTheme: string;
    headingNone: string;
    more: string;
    notReplacement: string;
    noMatch: string;
    closest: string; // nothing recognised at all: ask for the closest feeling
    meaningThreshold: number; // 0..1, how close in meaning a typed sentence must be to add a tag
    breathe: string;
    talk: string;
    browse: string;
    types: Record<LibraryItem['type'], string>;
    minutes: string;
  };
  classifier: {
    confidence: number; // 0..1, below this the student is asked which feeling is closest
    suicideNet: number; // 0..1, a 'suicidal' score at or above this opens Need help now
    sureEnough: number; // 0..1, below this a match also shows the other close feelings, closest first
    alsoClose: string;
    faithWritingPlaceholder: string;
    heavyNet: number; // 0..1, a 'suicidal' score from here up to suicideNet marks a match heavy
    heavyPhrases: string[]; // phrases at the limit ("cant take", "cant live with"); reviewed like the crisis phrases
    heavyLine: string;
    heavyLink: string;
    soundsLike: string; // "{label}" is a category's soundsLike
    notQuite: string;
    notQuiteHint: string;
    closest: string;
    categories: ClassifierCategory[];
  };
  breathing: {
    title: string;
    intro: string;
    phases: BreathPhase[];
    minutes: number[]; // the lengths offered, in minutes
    defaultMinutes: number;
    pause: string;
    resume: string;
    stop: string;
    length: string;
    lengthOption: string; // "{n} min"
    lengthHint: string;
    timeLeft: string; // "{time} left"
    seconds: string; // "{n}s"
    patternLabel: string; // "{label} {n} seconds", read out once for the whole pattern
  };

  finished: { message?: string; prompt: string; options: FinishedOption[] };
  talkToSomeone: {
    title: string;
    note: string;
    roles: Record<Contact['role'], string>;
    groups: Record<Contact['role'], string>; // the heading over each role's stack: "Pastors"
    swipeHint: string;
    canHelpWith: string;
    cannotHelpWith: string;
    call: string;
    message: string;
    pending: string;
    pendingWhatNow: string;
    noContacts: string;
    openFailed: string;
    needHelpNow: string;
    contacts: Contact[];
  };
  demo: {
    title: string;
    note: string;
    firstTime: string;
    startHome: string;
    jumpHeading: string;
    screens: { label: string; route: DemoRoute }[];
    breathingSeconds: number[];
    breathingCycles?: number;
    callNote: string;
    testNumber: string; // "{number}" is the demo contact's obviously fake test number
    modelCheck: {
      heading: string;
      states: Record<'idle' | 'loading' | 'off' | 'ready' | 'failed', string>;
      refresh: string;
      tryLabel: string;
      run: string;
      tags: string;
      top: string;
      none: string;
      unavailable: string;
      golden: string;
      goldenRow: string;
      missesHeading: string;
      alarmsHeading: string;
      current: string;
    };
    contacts: (Contact & { tappable?: boolean })[]; // tappable: shows a note instead of dialling
  };
  needHelp: {
    title: string;
    message: string;
    emergencyHeading: string;
    helplinesHeading: string;
    peopleHeading: string;
    emergencyNumbers: HelpNumber[];
    helplines: HelpNumber[];
    pendingMessage: string;
    call: string;
    callHint: string;
    talk: string;
    home: string;
  };
  // Sign-in for pastors and counsellors (Supabase + Calendly), app/helper.tsx.
  helperLogin: Record<
    | 'entry'
    | 'title'
    | 'intro'
    | 'notSetUp'
    | 'emailLabel'
    | 'sendCode'
    | 'codeSent'
    | 'codeLabel'
    | 'linkFailed'
    | 'signIn'
    | 'otherEmail'
    | 'profileHeading'
    | 'nameLabel'
    | 'roleQ'
    | 'churchLabel'
    | 'helpsQ'
    | 'alsoQ'
    | 'generalLabel'
    | 'modesQ'
    | 'save'
    | 'saved'
    | 'statusHeading'
    | 'pending'
    | 'approved'
    | 'calendlyHeading'
    | 'calendlyIntro'
    | 'connect'
    | 'reconnect'
    | 'connected'
    | 'notConnected'
    | 'connectFailed'
    | 'signOut'
    | 'error',
    string
  >;
  // Find someone for me: the phone-only demo of Abel's matching plan (src/lib/helperMatch.ts).
  findHelper: {
    entry: string;
    entryHint: string;
    fromFeeling: string;
    title: string;
    demoNote: string;
    aboutQ: string;
    otherTopic: string;
    whoQ: string;
    who: Record<'either' | 'pastor' | 'counsellor', string>;
    howQ: string;
    modes: Record<Mode | 'any', string>;
    find: string;
    heavyNote: string;
    results: string;
    widened: string;
    none: string;
    firstAvailable: string; // {time}
    nextFree: string;
    knowsAbout: string; // {topic}
    canHelpWith: string; // {topic}
    generalSupport: string;
    today: string;
    tomorrow: string;
    days: string[]; // Mon … Sun
    timeLabel: string; // {name}, {time}
    booked: string; // {name}, {time}
    again: string;
    change: string;
    loading: string;
    offline: string;
    bookOnCalendly: string; // {name}
    config: MatchConfig;
  };
};

// JSON widens "kind" etc. to string, so a cast is needed. Keep this type in step with content.json.
// JSON also reads the stories' [speaker, text] pairs as string[][], so stories needs its own cast.
export const content = { ...data, stories: data.stories as unknown as Stories } as Content;
