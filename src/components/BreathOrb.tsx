import { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, TurboModuleRegistry, useWindowDimensions, View } from 'react-native';
import { space } from '@/theme';
import type { BreathPhase } from '@/content/types';
import { Droplet } from './Droplet';
import { LiquidOrb } from './LiquidOrb';

type Props = {
  motion: BreathPhase['motion'];
  seconds: number;
  step: string;
  paused?: boolean;
  size: number;
  ambient?: boolean;
};

// The water shader needs Skia's native part (in Expo Go and new builds, not in older development builds)
// and a phone that compiles the shader. Otherwise the SVG droplet stands in, so Breathe never breaks.
function loadShaderOrb(): ((p: Props) => React.JSX.Element | null) | null {
  try {
    if (!TurboModuleRegistry.get('RNSkiaModule')) return null;
    const mod = require('./ShaderOrb');
    return mod.water ? mod.ShaderOrb : null;
  } catch {
    return null;
  }
}

const Shader = loadShaderOrb();

// The "Light" breathing scene (LightSchool.tsx) also needs Skia's native part; null where it can't run.
function loadLight(): typeof import('./LightSchool').LightSchool | null {
  try {
    if (!TurboModuleRegistry.get('RNSkiaModule')) return null;
    return require('./LightSchool').LightSchool;
  } catch {
    return null;
  }
}

export const Light = loadLight();

export function BreathOrb(props: Props) {
  return Shader ? <Shader {...props} /> : <LiquidOrb {...props} />;
}

// Reduce motion, read once and followed if it changes.
function useStill() {
  const [still, setStill] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((on) => alive && setStill(on))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setStill);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return still;
}

// The droplet on calm screens (Welcome, Home…): living water that floats on its own.
// A still droplet with reduce motion on, or where the shader can't run.
export function LivingDroplet({ size }: { size: number }) {
  const still = useStill();
  if (still || !Shader) return <Droplet size={size} />;
  return <Shader ambient motion="hold" seconds={1} step="ambient" size={size} />;
}

// A few of the Breathe fish drifting under soft light (Welcome, Home, How do you feel now…), echoing the exercise.
// The same size and place on every calm screen, right under the top row, so moving between screens the fish stay
// where they were; they also carry on swimming from the same spot (LightSchool's shared clock).
// The still droplet with reduce motion on; the living droplet where Skia can't run.
export const FISH_HEIGHT = 200;

export function LivingFish({ dropletSize = 130, onGoldTap }: { dropletSize?: number; onGoldTap?: () => void }) {
  const still = useStill();
  const { width } = useWindowDimensions();
  return (
    <View style={[fishStyles.band, { height: FISH_HEIGHT }]}>
      {still ? (
        <Droplet size={dropletSize} />
      ) : Light ? (
        <Light
          ambient
          motion="hold"
          seconds={1}
          step="ambient"
          width={width}
          height={FISH_HEIGHT}
          onGoldTap={onGoldTap}
        />
      ) : (
        <LivingDroplet size={dropletSize} />
      )}
    </View>
  );
}

// Edge to edge (the screen's side padding is space.screen), so the light runs off the screen.
const fishStyles = StyleSheet.create({
  band: { alignSelf: 'stretch', marginHorizontal: -space.screen, alignItems: 'center', justifyContent: 'center' },
});
