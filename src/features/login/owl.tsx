import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';

export type OwlMood = 'idle' | 'watch' | 'hide' | 'peek' | 'busy' | 'error' | 'happy';

const S = 150;
const EYE = 38;
const PUPIL = 16;

/**
 * Odi, giriş ekranının baykuşu: göz kırpar, yazılan kullanıcı adını gözüyle izler,
 * şifre yazılırken kanatlarıyla gözlerini kapatır, hatada başını sallar, dokununca zıplar.
 */
export function Owl({ mood, look, onPress }: { mood: OwlMood; look: SharedValue<number>; onPress?: () => void }) {
  const blink = useSharedValue(1);
  const cover = useSharedValue(0);
  const peek = useSharedValue(0);
  const shake = useSharedValue(0);
  const hop = useSharedValue(0);
  const bob = useSharedValue(0);
  const spin = useSharedValue(0);

  useEffect(() => {
    blink.value = withRepeat(
      withSequence(
        withDelay(2600, withTiming(0.08, { duration: 90 })),
        withTiming(1, { duration: 110 }),
        withDelay(160, withTiming(0.08, { duration: 80 })),
        withTiming(1, { duration: 100 })
      ),
      -1
    );
    bob.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [blink, bob]);

  useEffect(() => {
    cover.value = withSpring(mood === 'hide' || mood === 'peek' ? 1 : 0, { damping: 13, stiffness: 140 });
    peek.value = withSpring(mood === 'peek' ? 1 : 0, { damping: 14 });
    if (mood === 'error') {
      shake.value = withSequence(...[-10, 10, -8, 8, -4, 4, 0].map((v) => withTiming(v, { duration: 60 })));
    }
    if (mood === 'happy') {
      hop.value = withSequence(withSpring(-26, { damping: 6, stiffness: 260 }), withSpring(0, { damping: 8 }));
    }
    if (mood === 'busy') {
      bob.value = withRepeat(withTiming(1, { duration: 380, easing: Easing.inOut(Easing.sin) }), -1, true);
    } else {
      bob.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), -1, true);
    }
  }, [mood, cover, peek, shake, hop, bob]);

  const press = () => {
    spin.value = withSequence(
      withTiming(360, { duration: 650, easing: Easing.out(Easing.back(1.6)) }),
      withTiming(0, { duration: 0 })
    );
    hop.value = withSequence(withSpring(-34, { damping: 5, stiffness: 300 }), withSpring(0, { damping: 7 }));
    onPress?.();
  };

  const body = useAnimatedStyle(() => ({
    transform: [
      { translateX: shake.value },
      { translateY: hop.value + bob.value * -6 },
      { rotateY: `${spin.value}deg` },
      { rotate: `${shake.value * 0.6}deg` },
    ],
  }));
  const eye = useAnimatedStyle(() => ({ transform: [{ scaleY: blink.value }] }));
  const pupil = useAnimatedStyle(() => ({
    transform: [{ translateX: look.value * 9 }, { translateY: 3 + Math.abs(look.value) * 1.5 }],
  }));
  // Kanatlar: dinlenirken yanlarda, saklanırken gözlerin üstünde; "peek" sağ kanadı biraz aralar.
  const wingL = useAnimatedStyle(() => ({
    transform: [
      { translateX: cover.value * 30 },
      { translateY: cover.value * -40 },
      { rotate: `${25 - cover.value * 50}deg` },
    ],
  }));
  const wingR = useAnimatedStyle(() => ({
    transform: [
      { translateX: cover.value * -30 + peek.value * 14 },
      { translateY: cover.value * -40 + peek.value * 16 },
      { rotate: `${-25 + cover.value * 50 - peek.value * 35}deg` },
    ],
  }));

  return (
    <Pressable onPress={press} accessibilityRole="button" accessibilityLabel="Odi baykuş">
      <Animated.View style={[{ width: S, height: S }, body]}>
        <Svg width={S} height={S} viewBox="0 0 150 150">
          <Defs>
            <SvgGradient id="owlBody" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#a78bfa" />
              <Stop offset="1" stopColor="#6d28d9" />
            </SvgGradient>
          </Defs>
          <Path d="M34 46 L28 14 L58 34 Z" fill="#7c3aed" />
          <Path d="M116 46 L122 14 L92 34 Z" fill="#7c3aed" />
          <Ellipse cx="75" cy="86" rx="52" ry="56" fill="url(#owlBody)" />
          <Ellipse cx="75" cy="108" rx="30" ry="30" fill="#ede9fe" opacity={0.9} />
          <Path d="M62 100 q4 5 8 0 M72 108 q4 5 8 0 M82 100 q4 5 8 0" stroke="#c4b5fd" strokeWidth={2.4} fill="none" />
          <Path d="M68 84 L82 84 L75 96 Z" fill="#f59e0b" />
          <Path
            d="M58 140 l-6 8 M64 141 l0 8 M86 141 l0 8 M92 140 l6 8"
            stroke="#f59e0b"
            strokeWidth={4}
            strokeLinecap="round"
          />
        </Svg>
        {[34, 78].map((x) => (
          <Animated.View
            key={x}
            style={[
              {
                position: 'absolute',
                left: x,
                top: 50,
                width: EYE,
                height: EYE,
                borderRadius: EYE / 2,
                backgroundColor: '#fff',
                borderWidth: 3,
                borderColor: '#5b21b6',
                alignItems: 'center',
                justifyContent: 'center',
              },
              eye,
            ]}>
            <Animated.View
              style={[{ width: PUPIL, height: PUPIL, borderRadius: PUPIL / 2, backgroundColor: '#1e1b4b' }, pupil]}>
              <View
                style={{
                  position: 'absolute',
                  top: 3,
                  left: 3,
                  width: 5,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: '#fff',
                }}
              />
            </Animated.View>
          </Animated.View>
        ))}
        <Animated.View style={[wingStyle(10), wingL]} />
        <Animated.View style={[wingStyle(S - 10 - 40), wingR]} />
      </Animated.View>
    </Pressable>
  );
}

function wingStyle(left: number) {
  return {
    position: 'absolute' as const,
    left,
    top: 84,
    width: 40,
    height: 58,
    borderRadius: 22,
    backgroundColor: '#5b21b6',
    borderWidth: 2,
    borderColor: '#4c1d95',
  };
}
