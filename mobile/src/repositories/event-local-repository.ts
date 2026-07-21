import type { SQLiteDatabase } from 'expo-sqlite';

import type { ChoirEvent, ChoirEventDetail, ChoirEventSong, ChoirEventType } from '@/types/event';

type EventRow = {
  id: string;
  title: string;
  event_type: ChoirEventType;
  description: string | null;
  location: string | null;
  color: string | null;
  icon: string | null;
  start_date_time: string;
  end_date_time: string;
  version: number;
  updated_at: string;
  song_count: number;
};

export async function listLocalEvents(db: SQLiteDatabase): Promise<ChoirEvent[]> {
  const rows = await db.getAllAsync<EventRow>(`
    SELECT event.id, event.title, event.event_type, event.description, event.location,
           event.color, event.icon, event.start_date_time, event.end_date_time,
           event.version, event.updated_at,
           (SELECT COUNT(*)
              FROM choir_event_songs event_song
              JOIN songs song ON song.id = event_song.song_id
              JOIN categories category ON category.id = song.category_id
             WHERE event_song.event_id = event.id
               AND song.published = 1
               AND category.active = 1) AS song_count
    FROM choir_events event
    WHERE event.published = 1
    ORDER BY start_date_time ASC, id ASC
  `);

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    eventType: row.event_type,
    description: row.description,
    location: row.location,
    color: row.color,
    icon: row.icon,
    startDateTime: row.start_date_time,
    endDateTime: row.end_date_time,
    songCount: row.song_count,
    version: row.version,
    updatedAt: row.updated_at,
  }));
}

type EventSongRow = {
  id: string;
  title: string;
  composer: string | null;
  cover_image_url: string | null;
  category_name: string;
};

export async function getLocalEvent(db: SQLiteDatabase, id: string): Promise<ChoirEventDetail | null> {
  const row = await db.getFirstAsync<EventRow>(`
    SELECT event.id, event.title, event.event_type, event.description, event.location,
           event.color, event.icon, event.start_date_time, event.end_date_time,
           event.version, event.updated_at,
           (SELECT COUNT(*)
              FROM choir_event_songs event_song
              JOIN songs song ON song.id = event_song.song_id
              JOIN categories category ON category.id = song.category_id
             WHERE event_song.event_id = event.id
               AND song.published = 1
               AND category.active = 1) AS song_count
      FROM choir_events event
     WHERE event.id = ? AND event.published = 1
  `, id);

  if (!row) {
    return null;
  }

  const songRows = await db.getAllAsync<EventSongRow>(`
    SELECT song.id, song.title, song.composer, song.cover_image_url,
           category.name AS category_name
      FROM choir_event_songs event_song
      JOIN songs song ON song.id = event_song.song_id
      JOIN categories category ON category.id = song.category_id
     WHERE event_song.event_id = ?
       AND song.published = 1
       AND category.active = 1
     ORDER BY event_song.display_order ASC, song.title ASC
  `, id);

  return {
    id: row.id,
    title: row.title,
    eventType: row.event_type,
    description: row.description,
    location: row.location,
    color: row.color,
    icon: row.icon,
    startDateTime: row.start_date_time,
    endDateTime: row.end_date_time,
    songCount: row.song_count,
    version: row.version,
    updatedAt: row.updated_at,
    songs: songRows.map<ChoirEventSong>((song) => ({
      id: song.id,
      title: song.title,
      composer: song.composer,
      coverImageUrl: song.cover_image_url,
      categoryName: song.category_name,
    })),
  };
}
