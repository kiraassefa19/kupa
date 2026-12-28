import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import type { Member } from '../lib/api';
import { initials } from '../lib/format';
import { colors, fonts, MAX_WIDTH } from '../theme';
import { Txt } from './ui';

function useWheelSize() {
  const { width, height } = useWindowDimensions();
  return Math.min(Math.min(width, MAX_WIDTH) - 72, height * 0.45, 320);
}

/** Members placed round a circle: green has received, gold is you, grey is waiting. */
export function TurnWheel({ members, me, centre }: { members: Member[]; me: number; centre: string }) {
  const size = useWheelSize();
  const node = Math.min(42, (Math.PI * size) / members.length - 6);
  const radius = (size - node) / 2;
  const received = members.filter((m) => m.receivedRound !== null).length;
  return (
    <View
      accessible accessibilityLabel={`${members.length} members, ${received} have received the pot`}
      style={{ width: size, height: size, alignSelf: 'center' }}
    >
      {members.map((m, i) => {
        const angle = (i / members.length) * 2 * Math.PI - Math.PI / 2;
        const done = m.receivedRound !== null;
        return (
          <View
            key={m.userId}
            style={{
              position: 'absolute', width: node, height: node, borderRadius: node / 2,
              left: size / 2 + radius * Math.cos(angle) - node / 2, top: size / 2 + radius * Math.sin(angle) - node / 2,
              backgroundColor: done ? colors.green : m.userId === me ? colors.gold : colors.line,
              alignItems: 'center', justifyContent: 'center',
            }}
          >
            {node >= 24 ? <Txt size={node * 0.3} weight="heavy" color={done ? '#FFFFFF' : colors.ink}>{initials(m.name)}</Txt> : null}
          </View>
        );
      })}
      <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Txt size={11} color={colors.mute}>Pot</Txt>
        <Txt size={22} weight="heavy">{centre}</Txt>
        <Txt size={11} color={colors.mute}>ETB</Txt>
      </View>
    </View>
  );
}

const SEGMENTS = [colors.gold, colors.mint, '#55B98B', colors.sand, '#8CC7A8', '#FFFFFF', '#E0A24A'];

/** Only shows a result: the server has already picked the winner when `winner` is set. */
export function DrawWheel({ names, winner, onStopped }: { names: string[]; winner: number | null; onStopped: () => void }) {
  const size = useWheelSize();
  const turn = useRef(new Animated.Value(0)).current;
  const [reduceMotion, setReduceMotion] = useState(false);
  const stopped = useRef(onStopped);
  stopped.current = onStopped;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  useEffect(() => {
    if (winner === null) return;
    const target = 360 * 5 - ((winner + 0.5) * 360) / names.length;
    const animation = Animated.timing(turn, {
      toValue: target, duration: reduceMotion ? 0 : 3500, easing: Easing.out(Easing.cubic), useNativeDriver: true,
    });
    animation.start(({ finished }) => { if (finished) stopped.current(); });
    return () => animation.stop();
  }, [winner, names.length, reduceMotion, turn]);

  const r = 100;
  const point = (fraction: number) => {
    const a = fraction * 2 * Math.PI - Math.PI / 2;
    return `${r + r * Math.cos(a)} ${r + r * Math.sin(a)}`;
  };
  return (
    <View accessible accessibilityLabel={`Draw wheel with ${names.length} names`} style={{ width: size, height: size + 10, alignSelf: 'center' }}>
      <Animated.View style={{ marginTop: 10, transform: [{ rotate: turn.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '360deg'] }) }] }}>
        <Svg width={size} height={size} viewBox="-4 -4 208 208">
          <Circle cx={r} cy={r} r={r + 3} fill="#FFFFFF" />
          {names.length === 1 ? <Circle cx={r} cy={r} r={r} fill={colors.gold} /> : names.map((name, i) => (
            <Path
              key={i} fill={SEGMENTS[i % SEGMENTS.length]}
              d={`M${r} ${r}L${point(i / names.length)}A${r} ${r} 0 0 1 ${point((i + 1) / names.length)}Z`}
            />
          ))}
          {names.length <= 14 ? names.map((name, i) => (
            <G key={i} rotation={((i + 0.5) * 360) / names.length} origin={`${r}, ${r}`}>
              <SvgText x={r} y={28} textAnchor="middle" fontSize={11} fontFamily={fonts.heavy} fill={colors.ink}>{name.slice(0, 8)}</SvgText>
            </G>
          )) : null}
        </Svg>
      </Animated.View>
      {/* The hub sits outside the turning view so its word stays upright. */}
      <View style={{ position: 'absolute', top: 10 + size * 0.37, left: size * 0.37, width: size * 0.26, height: size * 0.26, borderRadius: size * 0.13, backgroundColor: colors.deep, alignItems: 'center', justifyContent: 'center' }}>
        <Txt size={size * 0.08} weight="ethiopic" color={colors.gold}>እጣ</Txt>
      </View>
      <View style={{ position: 'absolute', top: 0, left: size / 2 - 13, borderLeftWidth: 13, borderRightWidth: 13, borderTopWidth: 26, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: colors.gold }} />
    </View>
  );
}
