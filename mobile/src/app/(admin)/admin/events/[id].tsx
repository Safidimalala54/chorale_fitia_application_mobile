import { useLocalSearchParams } from 'expo-router';
import { EventFormScreen } from '@/components/admin/event-form-screen';
export default function EditEventScreen() { const { id } = useLocalSearchParams<{ id: string }>(); return <EventFormScreen eventId={id} />; }
