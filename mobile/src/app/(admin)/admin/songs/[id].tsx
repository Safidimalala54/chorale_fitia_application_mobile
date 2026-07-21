import { useLocalSearchParams } from 'expo-router';
import { SongFormScreen } from '@/components/admin/song-form-screen';
export default function EditSongScreen() { const { id } = useLocalSearchParams<{ id: string }>(); return <SongFormScreen songId={id} />; }
