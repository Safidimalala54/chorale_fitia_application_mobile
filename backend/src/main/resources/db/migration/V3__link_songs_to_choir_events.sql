CREATE TABLE choir_event_songs (
    event_id UUID NOT NULL REFERENCES choir_events (id) ON DELETE CASCADE,
    song_id UUID NOT NULL REFERENCES songs (id) ON DELETE CASCADE,
    display_order INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (event_id, song_id),
    CONSTRAINT ck_choir_event_songs_display_order CHECK (display_order >= 0)
);

CREATE INDEX idx_choir_event_songs_song ON choir_event_songs (song_id);
