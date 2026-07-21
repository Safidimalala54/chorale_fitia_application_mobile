INSERT INTO categories (
    id, name, slug, description, icon, color, display_order, active, version, created_at, updated_at
) VALUES
    ('10000000-0000-0000-0000-000000000001', 'Louange', 'louange',
     'Chants de louange et d''adoration.', 'music-note', '#25C6B7', 10, TRUE, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('10000000-0000-0000-0000-000000000002', 'Messe', 'messe',
     'Chants pour les célébrations liturgiques.', 'church', '#2F6FA3', 20, TRUE, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('10000000-0000-0000-0000-000000000003', 'Noël', 'noel',
     'Répertoire du temps de Noël.', 'star', '#B47A2A', 30, TRUE, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('10000000-0000-0000-0000-000000000004', 'Pâques', 'paques',
     'Chants du temps pascal.', 'sun', '#8C5AA8', 40, TRUE, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO songs (
    id, title, slug, composer, lyrics, notes, cover_image_url, published, offline_enabled,
    category_id, version, created_at, updated_at
) VALUES
    ('20000000-0000-0000-0000-000000000001', 'À Toi la Gloire', 'a-toi-la-gloire',
     'Georg Friedrich Händel / Edmond Budry', NULL,
     'Chant de victoire traditionnellement interprété au temps pascal.', NULL, TRUE, TRUE,
     '10000000-0000-0000-0000-000000000004', 0, CURRENT_TIMESTAMP - INTERVAL '12 days', CURRENT_TIMESTAMP),
    ('20000000-0000-0000-0000-000000000002', 'Béni soit ton Nom', 'beni-soit-ton-nom',
     'Matt Redman', NULL,
     'Chant de louange contemporain.', NULL, TRUE, TRUE,
     '10000000-0000-0000-0000-000000000001', 0, CURRENT_TIMESTAMP - INTERVAL '10 days', CURRENT_TIMESTAMP),
    ('20000000-0000-0000-0000-000000000003', 'Peuple de lumière', 'peuple-de-lumiere',
     'Jean-Paul Lécot', NULL,
     'Chant d''envoi pour les célébrations.', NULL, TRUE, FALSE,
     '10000000-0000-0000-0000-000000000002', 0, CURRENT_TIMESTAMP - INTERVAL '8 days', CURRENT_TIMESTAMP),
    ('20000000-0000-0000-0000-000000000004', 'Il est né le divin Enfant', 'il-est-ne-le-divin-enfant',
     'Traditionnel français', NULL,
     'Chant traditionnel du répertoire de Noël.', NULL, TRUE, TRUE,
     '10000000-0000-0000-0000-000000000003', 0, CURRENT_TIMESTAMP - INTERVAL '6 days', CURRENT_TIMESTAMP),
    ('20000000-0000-0000-0000-000000000005', 'Christ est ressuscité', 'christ-est-ressuscite',
     'Traditionnel', NULL,
     'Acclamation pour le temps pascal.', NULL, TRUE, FALSE,
     '10000000-0000-0000-0000-000000000004', 0, CURRENT_TIMESTAMP - INTERVAL '4 days', CURRENT_TIMESTAMP);

INSERT INTO choir_events (
    id, title, event_type, description, location, color, icon,
    start_date_time, end_date_time, published, version, created_at, updated_at
) VALUES
    ('30000000-0000-0000-0000-000000000001', 'Répétition générale', 'GENERAL_REHEARSAL',
     'Répétition de l''ensemble du programme.', 'Salle paroissiale', '#25C6B7', 'people',
     date_trunc('day', CURRENT_TIMESTAMP) + INTERVAL '2 days 18 hours',
     date_trunc('day', CURRENT_TIMESTAMP) + INTERVAL '2 days 20 hours',
     TRUE, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('30000000-0000-0000-0000-000000000002', 'Messe dominicale', 'MASS',
     'Animation de la messe dominicale.', 'Église principale', '#2F6FA3', 'church',
     date_trunc('day', CURRENT_TIMESTAMP) + INTERVAL '5 days 9 hours',
     date_trunc('day', CURRENT_TIMESTAMP) + INTERVAL '5 days 11 hours',
     TRUE, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('30000000-0000-0000-0000-000000000003', 'Concert de la chorale', 'CONCERT',
     'Concert public du répertoire annuel.', 'Centre culturel', '#8C5AA8', 'concert',
     date_trunc('day', CURRENT_TIMESTAMP) + INTERVAL '14 days 19 hours',
     date_trunc('day', CURRENT_TIMESTAMP) + INTERVAL '14 days 21 hours 30 minutes',
     TRUE, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('30000000-0000-0000-0000-000000000004', 'Répétition pupitre soprano', 'SECTION_REHEARSAL',
     'Travail spécifique du pupitre soprano.', 'Salle de musique', '#B47A2A', 'microphone',
     date_trunc('day', CURRENT_TIMESTAMP) + INTERVAL '7 days 17 hours 30 minutes',
     date_trunc('day', CURRENT_TIMESTAMP) + INTERVAL '7 days 19 hours',
     TRUE, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO sync_changes (entity_type, entity_id, change_type, entity_version, changed_at)
SELECT 'CATEGORY', id, 'UPSERT', version, updated_at
FROM categories
WHERE deleted_at IS NULL
ORDER BY display_order;

INSERT INTO sync_changes (entity_type, entity_id, change_type, entity_version, changed_at)
SELECT 'SONG', id, 'UPSERT', version, updated_at
FROM songs
WHERE deleted_at IS NULL
ORDER BY created_at;

INSERT INTO sync_changes (entity_type, entity_id, change_type, entity_version, changed_at)
SELECT 'CHOIR_EVENT', id, 'UPSERT', version, updated_at
FROM choir_events
WHERE deleted_at IS NULL
ORDER BY start_date_time;

