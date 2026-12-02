import {
  BlendMode,
  BlurStyle,
  Canvas,
  createPicture,
  Picture,
  Skia,
  type SkCanvas,
  type SkPaint,
  TileMode,
  vec,
} from '@shopify/react-native-skia';
import { useEffect } from 'react';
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

const FISH_TONES = ['#084C4C', '#0F6363', '#1C8080', '#2E9A96'];
const GOLD = '#E5A900';
const EYE = '#EFECE4';
const LEAD_EYE = '#063B3B';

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

// One leaf-shaped fish, head forward, its tail swaying with the wag.
function drawFish(
  canvas: SkCanvas,
  paint: SkPaint,
  l: number,
  u: number,
  fx: number,
  fy: number,
  frx: number,
  fry: number,
  size: number,
  wag: number,
  lead: boolean,
  alpha: number,
  color: string,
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
  const w = size * 0.34;
  const tail = wag * size * 0.24;
  const mid = wag * size * 0.06;
  canvas.save();
  canvas.translate(p.x, p.y);
  canvas.rotate((heading * 180) / Math.PI, 0, 0);

  if (lead && l > 0.02) {
    const glow = Skia.Paint();
    glow.setAntiAlias(true);
    glow.setColor(Skia.Color('#F7CA18'));
    glow.setAlphaf(Math.min(1, l * 0.9));
    glow.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, (14 + l * 20) / 2, true));
    canvas.drawOval(Skia.XYWHRect(-size * 0.55, -w, size * 1.1, w * 2), glow);
  }

  const path = Skia.PathBuilder.Make();
  path.moveTo(size * 0.52, 0);
  path.cubicTo(size * 0.26, -w * 1.05 + mid, -size * 0.08, -w * 0.8 + tail * 0.25, -size * 0.34, tail * 0.42);
  path.quadTo(-size * 0.5, -w * 0.85 + tail * 0.88, -size * 0.68, -w * 0.96 + tail);
  path.quadTo(-size * 0.54, tail * 0.78, -size * 0.5, tail * 0.72);
  path.quadTo(-size * 0.54, tail * 0.78, -size * 0.68, w * 0.96 + tail);
  path.quadTo(-size * 0.5, w * 0.85 + tail * 0.88, -size * 0.34, tail * 0.42);
  path.cubicTo(-size * 0.08, w * 0.8 + tail * 0.25, size * 0.26, w * 1.05 + mid, size * 0.52, 0);
  path.close();
  const body = path.detach();

  if (lead) {
    const s = size / 32;
    paint.setShader(
      Skia.Shader.MakeLinearGradient(
        vec(-22 * s, -10 * s),
        vec(24 * s, 10 * s),
        [Skia.Color('#E86A24'), Skia.Color('#F59E0B'), Skia.Color('#F7CA18')],
        [0, 0.55, 1],
        TileMode.Clamp,
      ),
    );
  } else {
    paint.setColor(Skia.Color(color));
  }
  paint.setAlphaf(alpha);
  canvas.drawPath(body, paint);
  paint.setShader(null);

  // The eye stays on the upper side of the head, whichever way the fish swims.
  const eyeY = -w * 0.14 * Math.tanh(Math.cos(heading) * 3);
  paint.setColor(Skia.Color(lead ? LEAD_EYE : EYE));
  paint.setAlphaf(alpha * 0.85);
  canvas.drawCircle(size * 0.27, eyeY, Math.max(1.2, size * 0.055), paint);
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

  const picture = useDerivedValue(() => {
    const W = width;
    const H = height;
    const k = Math.min(W / 390, 1.1);
    const b = breath.value;
    const l = lift.value;
    const amp = wagAmp.value;
    const paint = Skia.Paint();
    paint.setAntiAlias(true);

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

        // Motes drifting up in the light.
        paint.setColor(Skia.Color(GOLD));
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
            paint,
            l,
            loop.value + f.uOffset + 1,
            cx + (f.offX * rx) / 0.25,
            cy + f.offY * spreadY,
            rx * f.rxScale,
            ry * f.ryScale,
            f.size * k * lerp(0.92, 1.08, b),
            Math.sin(swim.value + f.phaseOffset) * amp,
            false,
            f.opacity,
            FISH_TONES[f.tone],
            rise,
            up,
          );
        }
        drawFish(
          canvas,
          paint,
          l,
          loop.value,
          cx,
          cy,
          rx,
          ry,
          32 * k * lerp(0.94, 1.14, Math.max(b, l * 0.9)),
          Math.sin(swim.value * 1.04) * amp,
          true,
          1,
          '',
          rise,
          up,
        );

        // Soften the top and bottom edges, so the light never ends in a hard line.
        const fade = Skia.Paint();
        fade.setBlendMode(BlendMode.DstIn);
        fade.setShader(
          Skia.Shader.MakeLinearGradient(
            vec(0, 0),
            vec(0, H),
            full
              ? [Skia.Color('black'), Skia.Color('black'), Skia.Color('rgba(0,0,0,0)')]
              : [Skia.Color('rgba(0,0,0,0)'), Skia.Color('black'), Skia.Color('black'), Skia.Color('rgba(0,0,0,0)')],
            full ? [0, 0.58, 0.74] : [0, 0.16, 0.84, 1],
            TileMode.Clamp,
          ),
        );
        canvas.drawRect(Skia.XYWHRect(0, 0, W, H), fade);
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
