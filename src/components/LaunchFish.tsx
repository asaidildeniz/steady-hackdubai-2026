import {
  Atlas,
  Canvas,
  Circle,
  createPicture,
  Group,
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

// Vortex, light theme.
const INK = [8, 76, 76]; // #084C4C
const WARM = [
  [229, 169, 0], // #E5A900
  [217, 130, 11], // #D9820B
  [240, 189, 29], // #F0BD1D
];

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

// One Vortex fish (the team's risograph shape, head pointing right, centred on 0,0) with its tail at a given wag.
function fishPath(len: number, wag: number) {
  const w = len * 0.27;
  const tail = wag * len * 0.16;
  const mid = wag * len * 0.05;
  const b = Skia.PathBuilder.Make();
  b.moveTo(len * 0.48, 0);
  b.quadTo(len * 0.12, -w + mid, -len * 0.3, tail * 0.45);
  b.lineTo(-len * 0.52, -w * 0.85 + tail);
  b.lineTo(-len * 0.4, tail * 0.72);
  b.lineTo(-len * 0.52, w * 0.85 + tail);
  b.lineTo(-len * 0.3, tail * 0.45);
  b.quadTo(len * 0.12, w + mid, len * 0.48, 0);
  b.close();
  return { body: b.detach(), mid };
}

// The fish are drawn once into a sheet of sprites (white, one per tail position), then stamped 176 times a frame
// in a single draw, each turned, sized and tinted. Far lighter than drawing every fish, so it stays smooth.
const SPRITE = 96; // fish length in the sheet
const CELL_W = SPRITE * 1.12;
const CELL_H = SPRITE * 0.8;
const WAGS = 9; // tail positions, from -0.78 to 0.78 (Vortex's tail beat)
const WAG_AMP = 0.78;
const wagOf = (k: number) => -WAG_AMP + (2 * WAG_AMP * k) / (WAGS - 1);

function SpriteSheet() {
  return (
    <Group>
      {Array.from({ length: WAGS }, (_, k) => {
        const { body, mid } = fishPath(SPRITE, wagOf(k));
        const len = SPRITE;
        const w = len * 0.27;
        return (
          <Group key={k} transform={[{ translateX: k * CELL_W + CELL_W / 2 }, { translateY: CELL_H / 2 }]}>
            <Path path={body} color="white" />
            {/* Vortex's three risograph dots: see-through, so the paper shows through them. */}
            <Group blendMode="dstOut">
              <Circle cx={len * 0.16} cy={-w * 0.12} r={len * 0.045} color="rgba(0,0,0,0.52)" />
              <Circle cx={len * 0.02} cy={mid * 0.4} r={len * 0.04} color="rgba(0,0,0,0.52)" />
              <Circle cx={-len * 0.12} cy={mid * 0.6} r={len * 0.035} color="rgba(0,0,0,0.52)" />
            </Group>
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
    const warm = WARM[school.warm[i]];
    c[0] = lerp(INK[0], warm[0], gold) / 255;
    c[1] = lerp(INK[1], warm[1], gold) / 255;
    c[2] = lerp(INK[2], warm[2], gold) / 255;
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
