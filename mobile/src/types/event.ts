export type ChoirEventType =
  | 'GENERAL_REHEARSAL'
  | 'SECTION_REHEARSAL'
  | 'MASS'
  | 'CONCERT'
  | 'MEETING'
  | 'TRAVEL'
  | 'OTHER';

export type ChoirEvent = {
  id: string;
  title: string;
  eventType: ChoirEventType;
  description: string | null;
  location: string | null;
  color: string | null;
  icon: string | null;
  startDateTime: string;
  endDateTime: string;
  songCount: number;
  version: number;
  updatedAt: string;
};

export type ChoirEventSong = {
  id: string;
  title: string;
  composer: string | null;
  coverImageUrl: string | null;
  categoryName: string;
};

export type ChoirEventDetail = ChoirEvent & {
  songs: ChoirEventSong[];
};
