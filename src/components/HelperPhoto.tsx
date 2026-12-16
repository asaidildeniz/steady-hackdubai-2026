import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/theme';
import FACES from './helperFaces.json';

// Helper photos are bundled with the app, so they show offline and nothing is downloaded.
// content.json names one by key ("photo": "helper-1"); an unknown or missing key shows the person's initial.
// The demo photos are generated placeholders, not real people (see reviewNotes).
const PHOTOS: Record<string, number> = {
  'helper-1': require('../../assets/images/helpers/helper-1.jpg'),
  'helper-2': require('../../assets/images/helpers/helper-2.jpg'),
  'helper-3': require('../../assets/images/helpers/helper-3.jpg'),
  'helper-4': require('../../assets/images/helpers/helper-4.jpg'),
  'helper-5': require('../../assets/images/helpers/helper-5.jpg'),
};

// Where each photo's face is, found on a Mac by scripts/helper-faces.swift (fractions of the photo, from the top left).
type Face = { x: number; y: number; w: number; h: number };
const faces: Record<string, Face | undefined> = FACES;

// Fill the frame like "cover", but slide the photo so the whole head shows: forehead and hair above the face box
// (Vision's box starts around the eyebrows), the chin below. A photo without a known face is centred.
// round: a small avatar, zoomed in so the head fills most of the circle.
function crop(face: Face | undefined, imgW: number, imgH: number, frameW: number, frameH: number, round = false) {
  const cover = Math.max(frameW / imgW, frameH / imgH);
  const head = face ? face.h * 1.68 * imgH : 0; // forehead and hair to chin, in photo pixels
  const scale = round && face ? Math.max(cover, (frameH * 0.82) / head) : cover;
  const w = imgW * scale;
  const h = imgH * scale;
  const fit = (start: number, size: number, frame: number) => Math.min(0, Math.max(frame - size, -start * size));
  if (!face) return { width: w, height: h, left: (frameW - w) / 2, top: (frameH - h) / 2 };
  const view = frameH / h; // how much of the photo's height the frame shows
  const headTop = face.y - face.h * 0.6;
  const chin = face.y + face.h * 1.08;
  // Room left over is shared above the head and below the chin, a little more above.
  const spare = view - (chin - headTop);
  const top = spare > 0 ? headTop - spare * 0.4 : headTop;
  const left = face.x + face.w / 2 - frameW / w / 2; // face centred across
  return { width: w, height: h, left: fit(left, w, frameW), top: fit(top, h, frameH) };
}

// height: the photo's height (full width of the card), or with round, the avatar's size.
export function HelperPhoto({
  photo,
  name,
  height,
  round,
}: {
  photo?: string;
  name: string;
  height: number;
  round?: boolean;
}) {
  const [measured, setWidth] = useState(0);
  const width = round ? height : measured;
  const shape = round ? { width: height, borderRadius: height / 2 } : null;
  const source = photo ? PHOTOS[photo] : undefined;
  if (source) {
    const { width: iw = 0, height: ih = 0 } = Image.resolveAssetSource(source) ?? {};
    return (
      <View
        style={[styles.frame, { height }, shape]}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        accessible={false}
      >
        {width > 0 && iw > 0 && ih > 0 && (
          <Image
            source={source}
            style={[styles.photo, crop(faces[photo!], iw, ih, width, height, round)]}
            accessibilityIgnoresInvertColors
            accessible={false}
          />
        )}
      </View>
    );
  }
  return (
    <View style={[styles.frame, styles.blank, { height }, shape]} accessible={false}>
      <Text style={[styles.initial, round && { fontSize: height * 0.4 }]}>
        {name.trim().charAt(0).toUpperCase() || '·'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', borderRadius: 22, overflow: 'hidden', backgroundColor: colors.chip },
  photo: { position: 'absolute' },
  blank: { alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: 56, fontFamily: fonts.medium, color: colors.chipText },
});
