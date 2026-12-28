import { Avatar, Button, Card, ErrorNote, Hero, Loading, Row, Screen, Txt } from '../../components/ui';
import { api, type Me } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useLoad } from '../../lib/useLoad';
import { colors } from '../../theme';

export default function Profile() {
  const { signOut } = useAuth();
  const { data, error, loading, reload } = useLoad(() => api<Me>('GET', '/me'));
  return (
    <Screen title="Profile" subtitle="Your Kupa account" safeBottom={false}>
      <ErrorNote message={error} onRetry={reload} />
      {!data && loading ? <Loading /> : null}
      {data ? (
        <>
          <Hero style={{ alignItems: 'center' }}>
            <Avatar name={data.name} tone={colors.gold} size={72} />
            <Txt size={20} weight="heavy" color="#FFFFFF">{data.name}</Txt>
            <Txt size={12} color={colors.onGreen}>{data.phoneVerified ? 'Phone verified with Telegram' : 'Phone not verified'}</Txt>
          </Hero>
          <Card>
            <Row title="Phone" right={<Txt color={colors.mute}>{data.phone}</Txt>} />
            <Row title="Calendar" right={<Txt color={colors.mute}>Ethiopian</Txt>} />
          </Card>
        </>
      ) : null}
      <Button kind="outline" label="Sign out" onPress={signOut} />
    </Screen>
  );
}
