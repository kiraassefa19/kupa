import { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';

import { colors } from '../theme';
import { Txt } from './ui';

/** Four digits. Calls onDone with the PIN, then clears. */
export function PinPad({ onDone, disabled }: { onDone: (pin: string) => void; disabled?: boolean }) {
  const [pin, setPin] = useState('');
  const { height } = useWindowDimensions();
  const key = Math.max(48, Math.min(68, height * 0.08));

  const press = (digit: string) => {
    if (disabled) return;
    const next = (pin + digit).slice(0, 4);
    if (next.length === 4) {
      setPin('');
      onDone(next);
    } else setPin(next);
  };

  return (
    <View style={{ gap: 20 }}>
      <View accessible accessibilityLabel={`${pin.length} of 4 digits entered`} style={{ flexDirection: 'row', justifyContent: 'center', gap: 18 }}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: colors.green, backgroundColor: i < pin.length ? colors.green : 'transparent' }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k) => (
          <View key={k || 'empty'} style={{ width: '33.33%', padding: 5 }}>
            {k ? (
              <Pressable
                accessibilityRole="button" accessibilityLabel={k === 'del' ? 'Delete digit' : k}
                onPress={() => (k === 'del' ? setPin(pin.slice(0, -1)) : press(k))}
                style={({ pressed }) => ({ height: key, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: k === 'del' ? 'transparent' : colors.card, opacity: pressed ? 0.6 : 1 })}
              >
                <Txt size={k === 'del' ? 14 : 24} weight="bold">{k === 'del' ? 'Delete' : k}</Txt>
              </Pressable>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}
