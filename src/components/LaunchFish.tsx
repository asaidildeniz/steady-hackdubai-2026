import {
  Atlas,
  BlurMask,
  Canvas,
  Circle,
  createPicture,
  Group,
  Oval,
  Path,
  Picture,
  Skia,
  TileMode,
  useColorBuffer,
  useRectBuffer,
  useRSXformBuffer,
  useTexture,
  vec,
} from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

// The opening scene (once per app start, under three seconds), in the style of the team's "Vortex" breathing
// design (new_material/youiki_breathing_exercise.html, light theme). It begins exactly as the splash ends: the
// YOUiKI "i" in the middle. The yellow dot becomes a golden fish, which divides again and again (1, 2, 4 … 176);
// each newborn swims out from its parent to its place in the vortex, and the turning vortex widens until it fills
// the screen. Then it breathes out, as in Vortex: the rings draw in, the gold fades, and the first screen shows.
// Drawn by Skia, fully offline. Decorative only: hidden from screen readers, and every tap goes straight through to
// the screen underneath, so Need help now stays one tap away even while the fish swim.

export const SPLASH_BG = '#F4F7FA'; // app.json splash backgroundColor
const STEM = '#005C5C'; // the colours of assets/images/splash-icon.png
const DOT = '#FCCC00';

// The "i" in splash-icon.png (456 px square, drawn 76 dp wide, centred), from its centre.
const ICON = 76 / 456;
const DOT_Y = -152 * ICON;
const DOT_R = 59 * ICON;
const STEM_W = 100 * ICON;
const STEM_TOP = -79 * ICON;
const STEM_H = 288 * ICON;

// The storybook palette: three teals, and the gold fish's orange to yellow. Kept as tints for the grey sprites
// below: the wanted body colour divided by the sprites' body grey.
const BODY = 0.9;
const tint = (hex: string) => [1, 3, 5].map((i) => Math.min(1, parseInt(hex.slice(i, i + 2), 16) / 255 / BODY));
const INK = ['#2F7C78', '#3D8F8A', '#5AA29D'].map(tint);
const WARM = ['#E07A3A', '#EFA23A', '#F4C75A'].map(tint);
// Halfway from teal to gold a straight mix turns brown, so the change goes by a pale sunny yellow instead:
// teal, then sage, pale yellow, then the fish's own gold.
const MID = tint('#F2DC8C');

// Timeline, in seconds.
const DOT_GOES = [0.1, 0.35]; // the dot shrinks into the first fish
const STEM_GOES = [0.3, 0.85];
const FIRST_SPLIT = 0.4;
const SPLIT_GAP = 0.14;
const TRAVEL = 0.7;
const WIDEN = [0.15, 1.95]; // breathing in: the vortex widens to fill the screen
const GOLD_IN = [1.2, 1.8]; // a golden wave through the inner rings, as on Vortex's hold
const EXHALE = [1.95, 2.65]; // breathing out: the rings draw in and the gold drains away
const FADE = [2.15, 2.65];
export const LAUNCH_SECONDS = FADE[1];
const ORBIT = 0.55; // radians a second; inner rings turn faster, as in Vortex
const GOLD_PEAK = 0.34; // the golden wave reaches the inner rings only

const clamp01 = (v: number) => {
  'worklet';
  return Math.min(1, Math.max(0, v));
};
const easeInOut = (v: number) => {
  'worklet';
  const x = clamp01(v);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const span = (t: number, [a, b]: number[]) => {
  'worklet';
  return easeInOut((t - a) / (b - a));
};
const lerp = (a: number, b: number, t: number) => {
  'worklet';
  return a + (b - a) * t;
};
// Breath, 0 (out) to 1 (in), as Vortex uses it to size the rings.
const breathAt = (t: number) => {
  'worklet';
  return span(t, WIDEN) * (1 - 0.7 * span(t, EXHALE));
};

// The same fixed seed as the team's design, so the vortex always looks the same.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Vortex's 176 fish in six rings (the team's own data), inner rings first.
const RINGS = [
  { count: 14, rMin: 0.085, rMax: 0.125, scale: 0.72 },
  { count: 22, rMin: 0.135, rMax: 0.18, scale: 0.82 },
  { count: 30, rMin: 0.19, rMax: 0.24, scale: 0.9 },
  { count: 36, rMin: 0.248, rMax: 0.302, scale: 0.98 },
  { count: 40, rMin: 0.31, rMax: 0.368, scale: 1.04 },
  { count: 34, rMin: 0.375, rMax: 0.43, scale: 0.95 },
];
const OUTER = 0.43;

type Vortex = {
  angle: number[];
  radius: number[];
  scale: number[];
  opacity: number[];
  phase: number[];
  colorOrder: number[];
  warm: number[];
  gold: boolean[];
  birth: number[];
  sx: number[];
  sy: number[];
};

function vortexFish(): Vortex {
  const rand = rng(40421);
  const v: Vortex = {
    angle: [],
    radius: [],
    scale: [],
    opacity: [],
    phase: [],
    colorOrder: [],
    warm: [],
    gold: [],
    birth: [],
    sx: [],
    sy: [],
  };
  RINGS.forEach((ring, r) => {
    for (let i = 0; i < ring.count; i++) {
      v.angle.push((i / ring.count) * Math.PI * 2 + r * 0.41 + (rand() - 0.5) * 0.18);
      v.radius.push(lerp(ring.rMin, ring.rMax, rand()));
      v.colorOrder.push(Math.max(0, Math.min(0.82, (r / 5.6) * 0.74 + rand() * 0.12)));
      v.gold.push(r === 0 && (i === 0 || i === 5 || i === 10)); // Vortex keeps three golden fish
      v.scale.push(ring.scale * lerp(0.88, 1.14, rand()));
      v.opacity.push(lerp(0.68, 0.96, rand()));
      v.phase.push(rand() * Math.PI * 2);
      v.warm.push(Math.floor(rand() * 3));
    }
  });
  return v;
}
const FISH = vortexFish();

type Frame = { cx: number; cy: number; ax: number; ay: number };

// A fish's own place in the vortex at time t (turning and breathing), and the way it swims there.
function slot(v: Vortex, f: Frame, i: number, t: number) {
  'worklet';
  const k = lerp(0.66, 1.14, breathAt(t)); // Vortex's expandFactor
  const angle = v.angle[i] - ORBIT * t * (1.15 - v.radius[i] * 0.9);
  const rx = v.radius[i] * f.ax * k;
  const ry = v.radius[i] * f.ay * k;
  return {
    x: f.cx + Math.cos(angle) * rx,
    y: f.cy + Math.sin(angle) * ry,
    heading: Math.atan2(-Math.cos(angle) * ry, Math.sin(angle) * rx),
  };
}

// Where fish i is: from where its parent was when it was born, out to its own place.
function place(v: Vortex, f: Frame, i: number, t: number) {
  'worklet';
  const s = slot(v, f, i, t);
  const u = easeInOut((t - v.birth[i]) / TRAVEL);
  return { x: lerp(v.sx[i], s.x, u), y: lerp(v.sy[i], s.y, u), heading: s.heading, u };
}

// Fish i is born in round floor(log2 i) + 1, from fish i - 2^floor(log2 i): every fish divides each round.
function schoolFor(f: Frame): Vortex {
  const v: Vortex = { ...FISH, birth: [], sx: [], sy: [] };
  const rand = rng(31357);
  for (let i = 0; i < FISH.angle.length; i++) {
    if (i === 0) {
      v.birth[0] = 0.15;
      v.sx[0] = f.cx;
      v.sy[0] = f.cy + DOT_Y;
      continue;
    }
    const round = Math.floor(Math.log2(i));
    const parent = i - 2 ** round;
    v.birth[i] = FIRST_SPLIT + round * SPLIT_GAP + rand() * 0.04;
    const p = place(v, f, parent, v.birth[i]);
    v.sx[i] = p.x;
    v.sy[i] = p.y;
  }
  return v;
}

// The storybook fish (the approved hand-drawn look, to sit with Abel's Maya and Pip), in its own units: about 124
// long, nose at x = 54, head pointing right. t is the tail's sway in those units (wag * 24, as in the app).
type Pt = [number, number];
type Seg = [Pt, Pt, Pt, Pt];
function bodySegs(t: number): Seg[] {
  const m = t * 0.25;
  const raw: [Pt | null, Pt, Pt, Pt][] = [
    [[54, m * 0.2], [51, -9 + m * 0.3], [36, -26.5 + m * 0.5], [14, -27 + m * 0.6]],
    [null, [-6, -27.5 + m], [-22, -16 + t * 0.25], [-33, -3.5 + t * 0.42]],
    [null, [-44, -19 + t * 0.7], [-55, -30 + t * 0.9], [-66, -32 + t]],
    [null, [-69, -32.5 + t], [-70.5, -30 + t], [-69.5, -28 + t * 0.98]],
    [null, [-63, -12 + t * 0.85], [-56, -2 + t * 0.75], [-51, t * 0.72]],
    [null, [-56, 2 + t * 0.75], [-63, 12 + t * 0.85], [-69.5, 28 + t * 0.98]],
    [null, [-70.5, 30 + t], [-69, 32.5 + t], [-66, 32 + t]],
    [null, [-55, 30 + t * 0.9], [-44, 19 + t * 0.7], [-33, 3.5 + t * 0.42]],
    [null, [-22, 16 + t * 0.25], [-6, 27.5 + m], [14, 27 + m * 0.6]],
    [null, [36, 26.5 + m * 0.5], [51, 9 + m * 0.3], [54, m * 0.2]],
  ];
  let prev: Pt = raw[0][0]!;
  return raw.map(([p0, c1, c2, p3]) => {
    const seg: Seg = [p0 ?? prev, c1, c2, p3];
    prev = p3;
    return seg;
  });
}

function bodyPath(segs: Seg[]) {
  const b = Skia.PathBuilder.Make();
  b.moveTo(segs[0][0][0], segs[0][0][1]);
  for (const [, c1, c2, p3] of segs) b.cubicTo(c1[0], c1[1], c2[0], c2[1], p3[0], p3[1]);
  b.close();
  return b.detach();
}

// A point on a cubic and its direction.
function bez([p0, p1, p2, p3]: Seg, u: number) {
  const a = (1 - u) ** 3;
  const b = 3 * (1 - u) ** 2 * u;
  const c = 3 * (1 - u) * u * u;
  const d = u ** 3;
  return {
    x: a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0],
    y: a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1],
    dx: 3 * (1 - u) ** 2 * (p1[0] - p0[0]) + 6 * (1 - u) * u * (p2[0] - p1[0]) + 3 * u * u * (p3[0] - p2[0]),
    dy: 3 * (1 - u) ** 2 * (p1[1] - p0[1]) + 6 * (1 - u) * u * (p2[1] - p1[1]) + 3 * u * u * (p3[1] - p2[1]),
  };
}

// The pencil outline, as a filled ring: it thins near the nose, the tail notch and the tail tips, and its width
// drifts a little, like a hand-drawn line. The small dots fill the gaps where the tail curves meet.
function pencilLine(segs: Seg[], width: number, seed: number, t: number) {
  const keys = [
    [54, 0, 0.6],
    [-51, t * 0.72, 0.6],
    [-68, -31 + t, 0.7],
    [-68, 31 + t, 0.7],
  ];
  const rand = rng(seed);
  const ph = [rand() * 6.283, rand() * 6.283];
  const outer: { x: number; y: number }[] = [];
  const inner: { x: number; y: number }[] = [];
  const dots = Skia.PathBuilder.Make();
  let len = 0;
  let last: { x: number; y: number } | null = null;
  const N = 36;
  for (const seg of segs) {
    for (let i = 0; i < N; i++) {
      const { x, y, dx, dy } = bez(seg, i / N);
      if (last) len += Math.hypot(x - last.x, y - last.y);
      last = { x, y };
      const l = Math.hypot(dx, dy) || 1;
      const nx = -dy / l;
      const ny = dx / l;
      let taper = 1;
      for (const [kx, ky, k] of keys) {
        taper = Math.min(taper, 1 - (1 - k) * Math.exp(-((Math.hypot(x - kx, y - ky) / 7) ** 2)));
      }
      const wobble = Math.sin(len / 9 + ph[0]) * 0.6 + Math.sin(len / 4.1 + ph[1]) * 0.4;
      const w = (width * taper * (1 + 0.16 * wobble)) / 2;
      outer.push({ x: x + nx * w, y: y + ny * w });
      inner.push({ x: x - nx * w, y: y - ny * w });
      if (i === 0 && keys.slice(1).some(([kx, ky]) => Math.hypot(x - kx, y - ky) < 3)) dots.addCircle(x, y, w);
    }
  }
  const ring = Skia.PathBuilder.Make();
  ring.addPoly(outer, true);
  ring.addPoly(inner.reverse(), true);
  return { ring: ring.detach(), dots: dots.detach() };
}

// The fish are drawn once into a sheet of sprites (one per tail position), then stamped 176 times a frame in a
// single draw, each turned, sized and tinted. Far lighter than drawing every fish, so it stays smooth.
// The sprites are greys, and the tint multiplies them: the body is light grey, the belly white (so it comes out
// lighter than the body), the pencil line mid-grey (a darker shade of the fish's colour) and the eye near black.
// The eye's highlight is white in the sheet, so on screen it is a glint of the fish's own colour.
const SPRITE = 96; // fish length in the sheet
const CELL_W = SPRITE * 1.12;
const CELL_H = SPRITE * 0.9;
const WAGS = 9; // tail positions, from -0.78 to 0.78 (Vortex's tail beat)
const WAG_AMP = 0.78;
const wagOf = (k: number) => -WAG_AMP + (2 * WAG_AMP * k) / (WAGS - 1);
const UNIT = SPRITE / 124.5; // the storybook fish is 124.5 units long, nose to tail tips
const grey = (v: number) => {
  const g = Math.round(v * 255);
  return `rgb(${g}, ${g}, ${g})`;
};
// The small-fish look (the opening's fish are 21 to 39 points long): a thicker line, no eye ring, a bigger eye with
// one highlight, no gill, fin or paper texture. The line is a little thicker than the 48-point reference, so it
// still reads at this size.
const LINE_W = 3.2;
const EYE_R = 6.4 * 1.1 * 1.12;

function SpriteSheet() {
  return (
    <Group>
      {Array.from({ length: WAGS }, (_, k) => {
        const t = wagOf(k) * 24;
        const segs = bodySegs(t);
        const body = bodyPath(segs);
        const line = pencilLine(segs, LINE_W, 11 + k, t);
        return (
          <Group
            key={k}
            transform={[
              { translateX: k * CELL_W + CELL_W / 2 },
              { translateY: CELL_H / 2 },
              { scale: UNIT },
              { translateX: 8.25 }, // centre the fish in its cell
            ]}
          >
            <Path path={body} color={grey(BODY)} />
            {/* Watercolour inside the body: colour pooled at the edge, and a soft lighter belly. */}
            <Group clip={body}>
              <Path path={body} style="stroke" strokeWidth={8} color={grey(0.72)} opacity={0.45}>
                <BlurMask blur={2} style="normal" />
              </Path>
              <Oval x={6 - 34} y={14 - 8.5} width={68} height={17} color="white" opacity={0.6}>
                <BlurMask blur={7} style="normal" />
              </Oval>
            </Group>
            <Path path={line.ring} color={grey(0.5)} />
            <Path path={line.dots} color={grey(0.5)} />
            <Circle cx={30} cy={-7} r={EYE_R} color={grey(0.12)} />
            <Circle cx={32.1} cy={-9.3} r={EYE_R * 0.34} color="white" />
          </Group>
        );
      })}
    </Group>
  );
}

type Props = { width: number; height: number; onDone: () => void };

export function LaunchFish({ width, height, onDone }: Props) {
  // The vortex is stretched to the screen, so at full breath its outer ring reaches the corners.
  const frame = useMemo<Frame>(
    () => ({
      cx: width / 2,
      cy: height / 2,
      ax: (width * 0.71) / (OUTER * 1.14),
      ay: (height * 0.71) / (OUTER * 1.14),
    }),
    [width, height],
  );
  const school = useMemo(() => schoolFor(frame), [frame]);
  const unit = Math.min(1.35, Math.max(1, Math.min(width, height) / 330));
  const n = school.angle.length;
  const time = useSharedValue(0);
  const finished = useSharedValue(false);
  const sheet = useTexture(<SpriteSheet />, { width: CELL_W * WAGS, height: CELL_H });

  useFrameCallback((info) => {
    time.value = (info.timeSinceFirstFrame ?? 0) / 1000;
    if (time.value >= LAUNCH_SECONDS && !finished.value) {
      finished.value = true;
      scheduleOnRN(onDone);
    }
  });

  // Each fish: which tail position, where and which way (with its size), and its colour.
  const sprites = useRectBuffer(n, (r, i) => {
    'worklet';
    const wag = Math.sin(time.value * 6.2 + school.phase[i]);
    const k = Math.round(((wag + 1) / 2) * (WAGS - 1));
    r.setXYWH(k * CELL_W, 0, CELL_W, CELL_H);
  });

  const transforms = useRSXformBuffer(n, (x, i) => {
    'worklet';
    const t = time.value;
    const age = t - school.birth[i];
    if (age <= 0) {
      x.set(0, 0, -SPRITE, -SPRITE);
      return;
    }
    const b = breathAt(t);
    // Breathing in, the fish lean outwards; breathing out, inwards (Vortex's pitch).
    const pitch = Math.max(-0.34, Math.min(0.34, ((breathAt(t + 0.02) - b) / 0.02) * 0.85));
    const p = place(school, frame, i, t);
    // Out from the parent first, then turning to swim round with the rest.
    const along = p.heading + pitch;
    const dx = p.x - school.sx[i];
    const dy = p.y - school.sy[i];
    let h = along;
    if (p.u < 0.98 && Math.hypot(dx, dy) > 2) {
      const out = Math.atan2(dy, dx);
      h = out + Math.atan2(Math.sin(along - out), Math.cos(along - out)) * p.u;
    }
    const len = (14 + school.scale[i] * 11) * unit * lerp(0.88, 1.08, b) * lerp(0.6, 1, clamp01(age / 0.25));
    const scale = len / SPRITE;
    const sc = Math.cos(h) * scale;
    const ss = Math.sin(h) * scale;
    // The sprite's centre goes to the fish's place.
    x.set(sc, ss, p.x - (sc * CELL_W - ss * CELL_H) / 2, p.y - (ss * CELL_W + sc * CELL_H) / 2);
  });

  const colors = useColorBuffer(n, (c, i) => {
    'worklet';
    const t = time.value;
    const age = t - school.birth[i];
    const wave = GOLD_PEAK * span(t, GOLD_IN) * (1 - span(t, EXHALE));
    const gold = school.gold[i] ? 1 : clamp01((wave - school.colorOrder[i]) / 0.24);
    const ink = INK[school.warm[i]];
    const warm = WARM[school.warm[i]];
    const from = gold < 0.5 ? ink : MID;
    const to = gold < 0.5 ? MID : warm;
    const k = gold < 0.5 ? gold * 2 : gold * 2 - 1;
    c[0] = lerp(from[0], to[0], k);
    c[1] = lerp(from[1], to[1], k);
    c[2] = lerp(from[2], to[2], k);
    c[3] = age <= 0 ? 0 : school.opacity[i] * clamp01(age / 0.15);
  });

  // Under the fish: Vortex's soft golden glow, and the "i" (its stem fades, its dot shrinks into the first fish).
  const picture = useDerivedValue(() => {
    const t = time.value;
    const { cx, cy } = frame;
    const b = breathAt(t);
    const wave = GOLD_PEAK * span(t, GOLD_IN) * (1 - span(t, EXHALE));
    const paint = Skia.Paint();
    paint.setAntiAlias(true);
    return createPicture((canvas) => {
      const glowR = Math.min(width, height) * lerp(0.2, 0.5, Math.max(b, wave));
      paint.setShader(
        Skia.Shader.MakeRadialGradient(
          vec(cx, cy),
          glowR,
          [Skia.Color(`rgba(247, 202, 24, ${0.16 * (0.25 * b + 0.75 * wave)})`), Skia.Color('rgba(247, 202, 24, 0)')],
          null,
          TileMode.Clamp,
        ),
      );
      canvas.drawCircle(cx, cy, glowR, paint);
      paint.setShader(null);
      const stem = 1 - span(t, STEM_GOES);
      if (stem > 0.01) {
        paint.setColor(Skia.Color(STEM));
        paint.setAlphaf(stem);
        canvas.drawRRect(
          Skia.RRectXY(Skia.XYWHRect(cx - STEM_W / 2, cy + STEM_TOP, STEM_W, STEM_H), STEM_W / 2, STEM_W / 2),
          paint,
        );
      }
      const dot = 1 - span(t, DOT_GOES);
      if (dot > 0.01) {
        paint.setColor(Skia.Color(DOT));
        paint.setAlphaf(1);
        canvas.drawCircle(cx, cy + DOT_Y, DOT_R * dot, paint);
      }
    });
  });

  const fade = useAnimatedStyle(() => ({ opacity: 1 - span(time.value, FADE) }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: SPLASH_BG }, fade]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <Canvas style={{ width, height }}>
        <Picture picture={picture} />
        <Atlas image={sheet} sprites={sprites} transforms={transforms} colors={colors} colorBlendMode="modulate" />
      </Canvas>
    </Animated.View>
  );
}
