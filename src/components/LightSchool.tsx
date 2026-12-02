import {
  BlendMode,
  BlurStyle,
  Canvas,
  createPicture,
  PaintStyle,
  Picture,
  Skia,
  type SkCanvas,
  type SkPathBuilder,
  StrokeCap,
  StrokeJoin,
  TileMode,
  vec,
} from '@shopify/react-native-skia';
import { useEffect, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import {
  cancelAnimation,
  Easing,
  useDerivedValue,
  useFrameCallback,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import type { BreathPhase } from '@/content/types';

// "Light" (the team's breathing design, 2 Dec 2026, light theme): a school of small teal fish led by one
// golden fish swims a slow loop under a patch of sunlight. Breathing in, the light widens and the motes rise;
// on hold the light lifts and the golden fish glows; breathing out, it all settles. The school only ever swims
// forward. Drawn by Skia each frame, fully offline. Decorative only: the words and the seconds row carry the meaning.

type Props = {
  motion: BreathPhase['motion'];
  seconds: number;
  step: string;
  paused?: boolean;
  width: number;
  height: number;
  // Calm screens (How do you feel now…): a few fish drift round on their own, no breath, soft light.
  ambient?: boolean;
  // Breathe: the scene fills the whole screen behind the words, as in the team's design. The school swims
  // in the upper part, and everything fades out above the words and controls so they stay easy to read.
  full?: boolean;
  // Calm screens: called when the golden fish itself is tapped (hidden helper sign-in on Check in).
  onGoldTap?: () => void;
};

// The same fixed seed as the design, so the school always looks the same.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const lerp = (a: number, b: number, t: number) => {
  'worklet'; // also runs on the animation thread, every frame
  return a + (b - a) * t;
};

const rand = rng(55219);
const SCHOOL = Array.from({ length: 28 }, () => {
  const depth = rand();
  return {
    offX: (rand() - 0.5) * 0.34,
    offY: (rand() - 0.5) * 0.24,
    uOffset: (rand() - 0.5) * 0.14,
    rxScale: 0.78 + depth * 0.34,
    ryScale: 0.76 + depth * 0.34,
    size: lerp(15, 27, depth),
    depth,
    tone: Math.floor(rand() * 4),
    opacity: lerp(0.34, 0.86, depth),
    phaseOffset: rand() * Math.PI * 2,
  };
}).sort((a, b) => a.depth - b.depth);
const MOTES = Array.from({ length: 42 }, () => ({
  baseX: 0.52 + rand() * 0.46,
  baseY: 0.14 + rand() * 0.62,
  r: 1.0 + rand() * 2.4,
  lift: 0.04 + rand() * 0.09,
  opacity: 0.25 + rand() * 0.55,
}));

// The fish are drawn in the storybook style of Abel's Maya and Pip art (option 1, 2 Dec 2026): a soft
// watercolour body, a graphite pencil outline, a dark eye with a white highlight. Four teal tones, darkest first.
const TEAL = [
  { base: '#2F7C78', deep: '#24645F', belly: '#5E9E99', fin: '#86BAB5' },
  { base: '#3D8F8A', deep: '#2F7570', belly: '#6EAEA9', fin: '#97C7C3' },
  { base: '#5AA29D', deep: '#468782', belly: '#8CC0BB', fin: '#AFD5D2' },
  { base: '#7DB5B1', deep: '#5F9894', belly: '#A8D0CC', fin: '#C6E1DE' },
];
const TEAL_LINE = '#2E4A47';
const TEAL_EYE = '#1E2A28';
const EYE_RING = '#DCE9E4';
// The golden fish: a warm gradient from tail to nose, a light belly, a little blush.
const GOLD_BODY = ['#E07A3A', '#EFA23A', '#F4C75A'];
const GOLD_LINE = '#4A3A30';
const GOLD_EYE = '#2A1D17';
const GOLD_FIN = '#FDF1D2';
const BLUSH = '#E8907A';
const MOTE = '#E5A900';
const SAGE = '#C9D4BA'; // the painted swash behind the school, Abel's colour behind Maya

// Mix two #RRGGBB colours (here only, once, when the file loads).
function mix(a: string, b: string, t: number) {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const out = [0, 1, 2].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t));
  return `#${out.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
// Each teal body is one soft gradient: lighter at the belly, the paint pooling darker at the edges.
const TEAL_FILL = TEAL.map((c) => [mix(c.base, c.belly, 0.55), c.base, c.base, mix(c.base, c.deep, 0.65)]);

// The fish is drawn in its own units (as in the approved design): nose at x 54, tail tips near x -70,
// so a fish of `size` points is size / 104 points per unit, the same length as before.
// The body outline, one row per point: x, y, and how far that point follows the tail sway t.
const BODY = [
  54, 0, 0.05,
  51, -9, 0.075, 36, -26.5, 0.125, 14, -27, 0.15,
  -6, -27.5, 0.25, -22, -16, 0.25, -33, -3.5, 0.42,
  -44, -19, 0.7, -55, -30, 0.9, -66, -32, 1,
  -69, -32.5, 1, -70.5, -30, 1, -69.5, -28, 0.98,
  -63, -12, 0.85, -56, -2, 0.75, -51, 0, 0.72,
  -56, 2, 0.75, -63, 12, 0.85, -69.5, 28, 0.98,
  -70.5, 30, 1, -69, 32.5, 1, -66, 32, 1,
  -55, 30, 0.9, -44, 19, 0.7, -33, 3.5, 0.42,
  -22, 16, 0.25, -6, 27.5, 0.25, 14, 27, 0.15,
  36, 26.5, 0.125, 51, 9, 0.075, 54, 0, 0.05,
];
// The pencil line wanders a little off the paint, the same way for each fish every frame (four hands).
// Only the curve handles move, less near the tail tips, so the line always closes.
const HAND = [1, 1, 1, 0.3, 0.6, 0.6, 0.3, 1, 1, 1];
const JITTER = [0, 1, 2, 3].map((s) => {
  const r = rng(901 + s);
  return Array.from({ length: 40 }, () => (r() - 0.5) * 4.4);
});

// The body for tail sway t (units), with the pencil's wander when `jit` is given.
function bodyPath(t: number, jit: number[] | null) {
  'worklet';
  const b = Skia.PathBuilder.Make();
  b.moveTo(BODY[0], BODY[1] + BODY[2] * t);
  for (let s = 0; s < 10; s++) {
    const i = 3 + s * 9;
    const j = jit ? HAND[s] : 0;
    const k = s * 4;
    b.cubicTo(
      BODY[i] + (jit ? jit[k] * j : 0),
      BODY[i + 1] + BODY[i + 2] * t + (jit ? jit[k + 1] * j : 0),
      BODY[i + 3] + (jit ? jit[k + 2] * j : 0),
      BODY[i + 4] + BODY[i + 5] * t + (jit ? jit[k + 3] * j : 0),
      BODY[i + 6],
      BODY[i + 7] + BODY[i + 8] * t,
    );
  }
  b.close();
  return b.detach();
}

// A thin stroke from p to q, pointed at both ends and bowed a little (gill line, tail rays).
function addLens(b: SkPathBuilder, px: number, py: number, qx: number, qy: number, bulge: number, w: number) {
  'worklet';
  const mx = (px + qx) / 2;
  const my = (py + qy) / 2;
  const L = Math.hypot(qx - px, qy - py) || 1;
  const nx = -(qy - py) / L;
  const ny = (qx - px) / L;
  b.moveTo(px, py);
  b.quadTo(mx + nx * (bulge + w), my + ny * (bulge + w), qx, qy);
  b.quadTo(mx + nx * (bulge - w), my + ny * (bulge - w), px, py);
  b.close();
}

// The parts that never change shape, built once: the pectoral fin, its pencilled leading edge with the
// gill line, and the sheen along the golden fish's back.
function fishParts() {
  const fin = Skia.PathBuilder.Make();
  fin.moveTo(12, 12);
  fin.cubicTo(6, 13.5, -0.5, 17, -6.5, 22.5);
  fin.cubicTo(-2, 23.8, 3, 22.5, 8, 19.5);
  fin.cubicTo(10.5, 18, 11.5, 15.5, 12, 12);
  fin.close();
  const lines = Skia.PathBuilder.Make();
  lines.moveTo(12, 12);
  lines.cubicTo(6, 13.5, -0.5, 17, -6.5, 22.5);
  lines.cubicTo(-1.5, 18.2, 5.5, 14.6, 12, 13.3);
  lines.close();
  addLens(lines, 21, -12, 21, 9, -3.4, 0.6);
  const sheen = Skia.PathBuilder.Make();
  sheen.moveTo(38, -17);
  sheen.cubicTo(24, -22, 6, -22, -8, -17);
  return { fin: fin.detach(), lines: lines.detach(), sheen: sheen.detach() };
}

// A painted swash: a wobbly blob with a slightly ragged edge, like Abel's wash behind Maya.
function swash(cx: number, cy: number, rx: number, ry: number, tilt: number, seed: number) {
  const r = rng(seed);
  const ph = Array.from({ length: 5 }, () => r() * Math.PI * 2);
  const b = Skia.PathBuilder.Make();
  const N = 120;
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const k =
      1 +
      0.07 * Math.sin(3 * a + ph[0]) +
      0.05 * Math.sin(5 * a + ph[1]) +
      0.03 * Math.sin(11 * a + ph[2]) +
      0.012 * Math.sin(29 * a + ph[3]) +
      0.008 * Math.sin(53 * a + ph[4]);
    const x = rx * k * Math.cos(a);
    const y = ry * k * Math.sin(a);
    const px = cx + x * ct - y * st;
    const py = cy + x * st + y * ct;
    if (i === 0) b.moveTo(px, py);
    else b.lineTo(px, py);
  }
  b.close();
  return b.detach();
}

// Paints, gradients and colours, made once per screen and shared by every fish in every frame.
// (Skia objects are shared with the animation thread as they are, not copied.)
function makeKit() {
  const fill = Skia.Paint();
  fill.setAntiAlias(true);
  const line = Skia.Paint();
  line.setAntiAlias(true);
  line.setStyle(PaintStyle.Stroke);
  line.setStrokeJoin(StrokeJoin.Round);
  line.setStrokeCap(StrokeCap.Round);
  const soft = Skia.Paint();
  soft.setAntiAlias(true);
  soft.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, 2, true)); // in fish units
  // One ellipse over the body (fish units): its centre sits low, at the belly.
  const oval = Skia.Matrix().translate(4, 9).scale(68, 34);
  const teal = TEAL_FILL.map((c) =>
    Skia.Shader.MakeRadialGradient(vec(0, 0), 1, c.map((h) => Skia.Color(h)), [0, 0.38, 0.7, 1], TileMode.Clamp, oval),
  );
  const goldBody = Skia.Shader.MakeLinearGradient(
    vec(-69, -31),
    vec(75, 31),
    GOLD_BODY.map((h) => Skia.Color(h)),
    [0, 0.55, 1],
    TileMode.Clamp,
  );
  const goldWash = Skia.Shader.MakeRadialGradient(
    vec(0, 0),
    1,
    [
      Skia.Color('rgba(252, 231, 176, 0.6)'),
      Skia.Color('rgba(252, 231, 176, 0)'),
      Skia.Color('rgba(200, 105, 47, 0)'),
      Skia.Color('rgba(200, 105, 47, 0.42)'),
    ],
    [0, 0.42, 0.72, 1],
    TileMode.Clamp,
    oval,
  );
  const c = (h: string) => Skia.Color(h);
  return {
    fill,
    line,
    soft,
    teal,
    goldBody,
    goldWash,
    parts: fishParts(),
    ink: [c(TEAL_LINE), c(GOLD_LINE)],
    fin: [...TEAL.map((t) => c(t.fin)), c(GOLD_FIN)], // the four teals, then gold
    eye: [c(TEAL_EYE), c(GOLD_EYE)],
    ring: c(EYE_RING),
    white: c('#FFFFFF'),
    blush: c(BLUSH),
    sage: c(SAGE),
    mote: c(MOTE),
    glow: c('#F7CA18'),
    blushOval: Skia.XYWHRect(31.5, 2.3, 11, 6.4),
  };
}
type Kit = ReturnType<typeof makeKit>;

// Swimming speed and tail beat for each step, eased between so nothing jumps.
const WAG: Record<'idle' | BreathPhase['motion'], [number, number]> = {
  idle: [3.8, 0.65],
  grow: [7.0, 1.02],
  hold: [3.2, 0.44],
  shrink: [4.9, 0.78],
};
const ease = Easing.inOut(Easing.sin);

// Where a fish is on its loop (u from 0 to 1, always forward).
function loopAt(u: number, fx: number, fy: number, frx: number, fry: number) {
  'worklet';
  const n = ((u % 1) + 1) % 1;
  const p = n * Math.PI * 2 - Math.PI * 0.78;
  return { x: fx + frx * Math.cos(p), y: fy - fry * Math.sin(p) };
}

// One storybook fish, head forward, its tail swaying with the wag.
// kind 0: a small teal fish (under 24 points: no eye ring, a bigger eye, no fin or gill);
// kind 1: a larger teal fish; kind 2: the golden fish (blush, tail rays, sheen).
function drawFish(
  canvas: SkCanvas,
  kit: Kit,
  l: number,
  u: number,
  fx: number,
  fy: number,
  frx: number,
  fry: number,
  size: number,
  wag: number,
  kind: 0 | 1 | 2,
  alpha: number,
  tone: number,
  hand: number, // which of the four pencil lines
  rise: number, // how far the school has risen on hold, in points
  climb: number, // 0 swimming round the loop, 1 heading straight up (hold)
) {
  'worklet';
  const p = loopAt(u, fx, fy - rise, frx, fry);
  const q = loopAt(u + 0.005, fx, fy - rise, frx, fry);
  const along = Math.atan2(q.y - p.y, q.x - p.x);
  // On hold the fish turn to swim up: ease the heading towards straight up, the short way round.
  const turn = Math.atan2(Math.sin(-Math.PI / 2 - along), Math.cos(-Math.PI / 2 - along));
  const heading = along + turn * climb;
  const lead = kind === 2;
  const small = kind === 0;
  const w = size * 0.34;
  canvas.save();
  canvas.translate(p.x, p.y);
  canvas.rotate((heading * 180) / Math.PI, 0, 0);

  if (lead && l > 0.02) {
    const glow = Skia.Paint();
    glow.setAntiAlias(true);
    glow.setColor(kit.glow);
    glow.setAlphaf(Math.min(1, l * 0.9));
    glow.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, (14 + l * 20) / 2, true));
    canvas.drawOval(Skia.XYWHRect(-size * 0.55, -w, size * 1.1, w * 2), glow);
  }

  // Swimming leftwards the fish is drawn mirrored (and its sway mirrored too, so the body looks the same),
  // which keeps the fin and the belly underneath. Near straight up or down the fish rolls over (thins for a
  // moment) instead of jumping to the other side in one frame. Straight up on hold counts as rightwards.
  const c = Math.cos(heading);
  const roll = lerp(Math.max(-1, Math.min(1, c / 0.25)), 1, climb);
  const flip = roll < 0 ? -1 : 1;
  const sc = size / 104;
  const t = wag * 24 * flip; // the tail sway in fish units, as before (a quarter of the size)
  canvas.scale(sc, sc * flip * Math.max(0.06, Math.abs(roll)));
  const { fill, line, soft, parts } = kit;
  const body = bodyPath(t, null);

  // Body: one watercolour gradient (the golden fish adds a light belly and darker edges on top).
  fill.setShader(lead ? kit.goldBody : kit.teal[tone]);
  fill.setAlphaf(alpha);
  canvas.drawPath(body, fill);
  if (lead) {
    fill.setShader(kit.goldWash);
    fill.setAlphaf(alpha);
    canvas.drawPath(body, fill);
  }
  fill.setShader(null);
  if (lead) {
    soft.setStyle(PaintStyle.Stroke);
    soft.setStrokeWidth(4);
    soft.setColor(kit.white);
    soft.setAlphaf(alpha * 0.32);
    canvas.drawPath(parts.sheen, soft);
    soft.setStyle(PaintStyle.Fill);
  }

  // Fin, gill line and (golden fish) tail rays, all in one pencil pass.
  const ink = kit.ink[lead ? 1 : 0];
  if (!small) {
    fill.setColor(kit.fin[lead ? 4 : tone]);
    fill.setAlphaf(alpha * 0.9);
    canvas.drawPath(parts.fin, fill);
    fill.setColor(ink);
    fill.setAlphaf(alpha * 0.5);
    if (lead) {
      const rays = Skia.PathBuilder.Make();
      rays.addPath(parts.lines);
      addLens(rays, -50, -4 + t * 0.72, -63, -25 + t * 0.9, -1.2, 0.45);
      addLens(rays, -50, 4 + t * 0.72, -63, 25 + t * 0.9, 1.2, 0.45);
      addLens(rays, -47, -2 + t * 0.7, -58, -13 + t * 0.82, -0.6, 0.45);
      addLens(rays, -47, 2 + t * 0.7, -58, 13 + t * 0.82, 0.6, 0.45);
      canvas.drawPath(rays.detach(), fill);
    } else {
      canvas.drawPath(parts.lines, fill);
    }
  }

  // The pencil outline: about a point wide on screen, wandering a little off the paint on the larger fish.
  line.setColor(ink);
  line.setAlphaf(alpha * (lead ? 0.75 : 0.8));
  line.setStrokeWidth((small ? 0.95 : lead ? 1.05 : 0.85) / sc);
  canvas.drawPath(small ? body : bodyPath(t, JITTER[hand]), line);

  if (lead) {
    soft.setColor(kit.blush);
    soft.setAlphaf(alpha * 0.4);
    canvas.drawOval(kit.blushOval, soft);
  }

  // The eye stays on the upper side of the head, whichever way the fish swims (flip undoes the mirror).
  const ex = 30;
  const ey = -7 * Math.tanh(c * 3) * flip;
  const er = small ? 7.9 : 6.4;
  if (kind === 1) {
    fill.setColor(kit.ring);
    fill.setAlphaf(alpha);
    canvas.drawCircle(ex, ey, er + 0.8, fill);
  }
  fill.setColor(kit.eye[lead ? 1 : 0]);
  fill.setAlphaf(alpha);
  canvas.drawCircle(ex, ey, er, fill);
  fill.setColor(kit.white);
  fill.setAlphaf(alpha);
  canvas.drawCircle(ex + 2.2, ey - 2.5, er * 0.34, fill); // towards the nose and the top
  canvas.restore();
}

// The few fish for calm screens: every fourth of the school, so near and far ones both show.
const FEW = SCHOOL.filter((_, i) => i % 4 === 1);

export function LightSchool({ motion, seconds, step, paused, width, height, ambient, full, onGoldTap }: Props) {
  const school = ambient ? FEW : SCHOOL;
  const breath = useSharedValue(0); // 0 breathed out, 1 breathed in
  const lift = useSharedValue(0); // rises on hold
  const climb = useSharedValue(0); // the fish turn to swim up on hold
  const loop = useSharedValue(0); // where the school is on its loop, 0 → 1 over one breath
  const phase = useSharedValue<'idle' | BreathPhase['motion']>('idle');
  const swim = useSharedValue(0);
  const wagFreq = useSharedValue<number>(WAG.idle[0]);
  const wagAmp = useSharedValue<number>(WAG.idle[1]);

  useEffect(() => {
    if (ambient) {
      breath.value = 0.35; // a soft, steady light
      return;
    }
    if (paused) {
      cancelAnimation(breath);
      cancelAnimation(lift);
      cancelAnimation(loop);
      cancelAnimation(climb);
      phase.value = 'idle';
      return;
    }
    const t = { duration: seconds * 1000, easing: ease };
    const turn = { duration: Math.min(700, seconds * 400), easing: ease }; // a quick, soft turn
    phase.value = motion;
    climb.value = withTiming(motion === 'hold' ? 1 : 0, turn);
    if (motion === 'grow') {
      breath.value = 0;
      breath.value = withTiming(1, t);
      lift.value = withTiming(0, t);
      if (loop.value > 0.9) loop.value -= 1; // 1 is the same place as 0: carry on round, never back
      loop.value = withTiming(0.4, t);
    } else if (motion === 'hold') {
      breath.value = 1;
      lift.value = withTiming(1, t);
      loop.value = withTiming(0.44, t); // barely round the loop: on hold the school rises instead
    } else {
      breath.value = withTiming(0, t);
      lift.value = withTiming(0, t);
      loop.value = withTiming(1, t);
    }
  }, [motion, seconds, step, paused, ambient, breath, lift, loop, climb, phase]);

  useFrameCallback((info) => {
    if (ambient) {
      // Calm screens: place and tail beat come from the frame clock, which every screen shares, so moving
      // from one calm screen to the next the fish carry on from exactly where they were.
      const t = info.timestamp / 1000;
      loop.value = t * 0.035; // about half a minute round the loop, always forward
      swim.value = t * WAG.idle[0];
      return;
    }
    const dt = Math.min(0.05, (info.timeSincePreviousFrame ?? 16) / 1000);
    const [f, a] = WAG[phase.value];
    wagFreq.value = lerp(wagFreq.value, f, 1 - Math.exp(-3.5 * dt));
    wagAmp.value = lerp(wagAmp.value, a, 1 - Math.exp(-3.5 * dt));
    swim.value += dt * wagFreq.value;
  });

  // Built once per screen size: the fish's paints and fixed parts, the swash round the loop (same loop as
  // below) and the edge fade.
  const shapes = useMemo(() => {
    const cx = width * 0.48;
    const cy = height * (full ? 0.4 : 0.5);
    const rx = width * (full ? 0.27 : 0.25);
    const ry = height * (full ? 0.17 : 0.26);
    const fade = Skia.Paint();
    fade.setBlendMode(BlendMode.DstIn);
    fade.setShader(
      Skia.Shader.MakeLinearGradient(
        vec(0, 0),
        vec(0, height),
        full
          ? [Skia.Color('black'), Skia.Color('black'), Skia.Color('rgba(0,0,0,0)')]
          : [Skia.Color('rgba(0,0,0,0)'), Skia.Color('black'), Skia.Color('black'), Skia.Color('rgba(0,0,0,0)')],
        full ? [0, 0.58, 0.74] : [0, 0.16, 0.84, 1],
        TileMode.Clamp,
      ),
    );
    return {
      kit: makeKit(),
      fade,
      wash: [
        swash(cx + width * 0.03, cy + ry * 0.05, rx * 1.5, ry, -0.1, 4),
        swash(cx + width * 0.06, cy - ry * 0.05, rx * 1.3, ry * 0.78, -0.14, 5),
        swash(cx + width * 0.1, cy - ry * 0.3, rx * 1.05, ry * 0.45, -0.22, 7),
      ],
    };
  }, [width, height, full]);

  const picture = useDerivedValue(() => {
    const W = width;
    const H = height;
    const k = Math.min(W / 390, 1.1);
    const b = breath.value;
    const l = lift.value;
    const amp = wagAmp.value;
    const paint = Skia.Paint();
    paint.setAntiAlias(true);
    const { kit } = shapes;

    return createPicture(
      (canvas) => {
        canvas.saveLayer();

        // Sunlight from the right.
        const beamX = W * 0.94;
        const beamY = H * ((full ? 0.32 : 0.4) - l * 0.1);
        // Full screen: a smaller, gentler patch, so the whole page doesn't turn yellow.
        const beamR = Math.max(W, H) * lerp(full ? 0.34 : 0.46, full ? 0.6 : 0.82, Math.max(b, l * 0.9));
        const glow = full ? 0.7 : 1;
        paint.setShader(
          Skia.Shader.MakeRadialGradient(
            vec(beamX, beamY),
            beamR,
            [
              Skia.Color(`rgba(247, 202, 24, ${glow * (0.34 + b * 0.22 + l * 0.16)})`),
              Skia.Color(`rgba(247, 202, 24, ${glow * (0.12 + b * 0.1 + l * 0.08)})`),
              Skia.Color('rgba(247, 202, 24, 0)'),
            ],
            [0, 0.45, 1],
            TileMode.Clamp,
          ),
        );
        canvas.drawRect(Skia.XYWHRect(0, 0, W, H), paint);
        paint.setShader(null);

        // A faint painted swash behind the school: three thin glazes, so its edge reads soft.
        paint.setColor(kit.sage);
        for (const wash of shapes.wash) {
          paint.setAlphaf(0.11);
          canvas.drawPath(wash, paint);
        }

        // Motes drifting up in the light.
        paint.setColor(kit.mote);
        for (const m of MOTES) {
          paint.setAlphaf(Math.min(1, m.opacity * (0.35 + b * 0.5 + l * 0.25)));
          const y = (m.baseY - b * m.lift - l * 0.08) * H;
          canvas.drawCircle(m.baseX * W, y, m.r * k * lerp(0.85, 1.24, Math.max(b, l)), paint);
        }

        // The loop: wider than tall here, so the school fits the screen.
        const cx = W * 0.48;
        const cy = H * (full ? 0.4 : 0.5);
        const rx = W * (full ? 0.27 : 0.25);
        const ry = H * (full ? 0.11 : 0.24);
        const spreadY = full ? H * 0.62 : ry / 0.14; // how far the school spreads up and down
        const rise = l * H * (full ? 0.08 : 0.1); // on hold the school swims up, and sinks back as you breathe out
        const up = climb.value;
        for (const f of school) {
          drawFish(
            canvas,
            kit,
            l,
            loop.value + f.uOffset + 1,
            cx + (f.offX * rx) / 0.25,
            cy + f.offY * spreadY,
            rx * f.rxScale,
            ry * f.ryScale,
            f.size * k * lerp(0.92, 1.08, b),
            Math.sin(swim.value + f.phaseOffset) * amp,
            f.size < 24 ? 0 : 1,
            f.opacity,
            f.tone,
            Math.floor(f.phaseOffset * 7) % 4,
            rise,
            up,
          );
        }
        drawFish(
          canvas,
          kit,
          l,
          loop.value,
          cx,
          cy,
          rx,
          ry,
          32 * k * lerp(0.94, 1.14, Math.max(b, l * 0.9)),
          Math.sin(swim.value * 1.04) * amp,
          2,
          1,
          0,
          0,
          rise,
          up,
        );

        // Soften the top and bottom edges, so the light never ends in a hard line.
        canvas.drawRect(Skia.XYWHRect(0, 0, W, H), shapes.fade);
        canvas.restore();
      },
      Skia.XYWHRect(0, 0, W, H),
    );
  });

  const canvas = (
    <Canvas style={{ width, height }}>
      <Picture picture={picture} />
    </Canvas>
  );
  const box = { testID: 'breathing-circle', accessible: false, style: { width, height } } as const;
  if (!onGoldTap || !ambient) {
    return (
      <View {...box} importantForAccessibility="no-hide-descendants">
        {canvas}
      </View>
    );
  }
  // Same loop as the picture above (calm screens: no rise, not full screen); a finger-sized circle round the fish.
  const tapped = (x: number, y: number) => {
    const p = loopAt(loop.value, width * 0.48, height * 0.5, width * 0.25, height * 0.24);
    if (Math.hypot(x - p.x, y - p.y) < 44) onGoldTap();
  };
  return (
    <Pressable
      {...box}
      importantForAccessibility="no-hide-descendants"
      onPress={(e) => tapped(e.nativeEvent.locationX, e.nativeEvent.locationY)}
    >
      {canvas}
    </Pressable>
  );
}
