import { Screen } from '@/components/ui/Screen';
import { JoinCodeForm } from '@/components/room/JoinCodeForm';
import { RoomsOff } from '@/components/room/RoomsOff';
import { ROOMS_ENABLED } from '@/lib/flags';

export default function JoinRoomPage() {
  if (!ROOMS_ENABLED) return <RoomsOff />;
  return (
    <Screen tone="violet">
      <JoinCodeForm />
    </Screen>
  );
}
