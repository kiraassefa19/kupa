import { router } from 'expo-router';
import { Linking, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, G, Text as SvgText } from 'react-native-svg';

import { Button, ErrorNote, Screen, Txt } from '../components/ui';
import { useAuth } from '../lib/auth';
import { useAction } from '../lib/useLoad';
import { colors, fonts } from '../theme';

export default function Welcome() {
  const { startTelegram } = useAuth();
  const { busy, error, run } = useAction();
  const { height } = useWindowDimensions();
  const art = Math.min(200, height * 0.24);

  const telegram = () => run(async () => {
    const login = await startTelegram();
    router.push('/telegram');
    await Linking.openURL(login.botUrl);
  });

  return (
    <Screen
      dark
      footer={(
        <>
          <ErrorNote dark message={error} />
          <Button label="Continue with Telegram" icon="paper-plane" busy={busy} onPress={telegram} />
          <Button kind="outline" label="I have an invite code" onPress={() => router.push('/invite')} />
        </>
      )}
    >
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <Svg width={art} height={art} viewBox="0 0 200 200">
          <Circle cx={100} cy={100} r={78} fill="none" stroke="#2F7A58" strokeWidth={2} strokeDasharray="4 8" />
          <Circle cx={100} cy={100} r={46} fill={colors.gold} />
          <SvgText x={100} y={115} textAnchor="middle" fontSize={40} fontFamily={fonts.ethiopic} fill={colors.ink}>እ</SvgText>
          <G fill={colors.mint}>
            {[[100, 22], [168, 61], [168, 139], [100, 178], [32, 139], [32, 61]].map(([x, y]) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={16} />)}
          </G>
        </Svg>
        <Txt size={48} weight="heavy" color={colors.gold}>Kupa</Txt>
        <Txt size={16} weight="ethiopic" color={colors.onGreen}>ዘመናዊ እቁብ</Txt>
        <Txt size={26} weight="heavy" color="#FFFFFF" center>Save together, take turns</Txt>
        <Txt size={15} color={colors.onGreen} center>Every payment, turn and draw in one record your whole group can see.</Txt>
      </View>
    </Screen>
  );
}
