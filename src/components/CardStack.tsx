import { Children, type ReactNode, useRef } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import { space } from '@/theme';

// Cards of one kind stacked like a deck (Arrange a time to talk): the current card in front, the next two
// peeking out behind it on the right, a little smaller. Swipe left for the next, right to go back; it snaps
// one card at a time. Plain React Native Animated on the native thread, so no extra library.
// Every card stays in the screen reader's order, so nothing is hidden from it.

const PEEK = 22; // how far each card behind shows on the right
const GAP = 12; // between a card that has gone by and the one in front

export function CardStack({ children }: { children: ReactNode }) {
  const cards = Children.toArray(children);
  const { width } = useWindowDimensions();
  const x = useRef(new Animated.Value(0)).current;
  const behind = Math.min(2, cards.length - 1); // room for up to two cards peeking out
  const cardWidth = Math.min(width, 640) - space.screen * 2 - behind * PEEK;
  const step = cardWidth + GAP;

  return (
    <Animated.ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={step}
      decelerationRate="fast"
      disableIntervalMomentum
      scrollEnabled={cards.length > 1}
      scrollEventThrottle={16}
      onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], { useNativeDriver: true })}
      style={styles.bleed}
      contentContainerStyle={[styles.row, { paddingRight: space.screen + behind * PEEK }]}
    >
      {cards.map((card, i) => {
        // d = how many cards this one is behind the front one (negative once it has gone by).
        // Behind: pulled back over the front card, offset by PEEK each, a little smaller; the third and later hidden.
        const at = (d: number) => (i - d) * step;
        const translateX = x.interpolate({
          inputRange: [at(3), at(2), at(1), at(0)],
          outputRange: [-3 * (step - PEEK), -2 * (step - PEEK), -(step - PEEK), 0],
          extrapolate: 'clamp',
        });
        const scale = x.interpolate({
          inputRange: [at(3), at(2), at(1), at(0)],
          outputRange: [0.82, 0.88, 0.94, 1],
          extrapolate: 'clamp',
        });
        const opacity = x.interpolate({
          inputRange: [at(3), at(2)],
          outputRange: [0, 1],
          extrapolate: 'clamp',
        });
        return (
          <Animated.View
            key={i}
            style={[
              { width: cardWidth, marginRight: i < cards.length - 1 ? GAP : 0, zIndex: cards.length - i },
              { transform: [{ translateX }, { scale }], transformOrigin: 'right center', opacity },
            ]}
          >
            <View style={styles.fill}>{card}</View>
          </Animated.View>
        );
      })}
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  // Edge to edge, so a card that has gone by slides off the screen rather than being cut at the padding.
  bleed: { marginHorizontal: -space.screen, flexGrow: 0 },
  row: { paddingLeft: space.screen, paddingVertical: 10, alignItems: 'stretch' },
  fill: { flex: 1 },
});
