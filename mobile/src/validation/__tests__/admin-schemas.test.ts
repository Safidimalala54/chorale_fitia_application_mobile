import {
  categoryFormSchema,
  eventFormSchema,
  loginSchema,
  songFormSchema,
} from '@/validation/admin-schemas';

describe('admin schemas', () => {
  it('normalizes a valid administrator email', () => {
    const result = loginSchema.parse({
      email: '  admin@fitia.mg ',
      password: 'secret',
      rememberMe: true,
    });

    expect(result.email).toBe('admin@fitia.mg');
  });

  it('rejects an incomplete song', () => {
    expect(songFormSchema.safeParse({
      title: '',
      composer: null,
      lyrics: null,
      notes: null,
      published: false,
      offlineEnabled: false,
      categoryId: '',
    }).success).toBe(false);
  });

  it('rejects invalid category colors', () => {
    expect(categoryFormSchema.safeParse({
      name: 'Louange',
      description: null,
      icon: null,
      color: 'turquoise',
      displayOrder: 1,
      active: true,
    }).success).toBe(false);
  });

  it('requires an event to end after it starts', () => {
    const result = eventFormSchema.safeParse({
      title: 'Répétition',
      eventType: 'GENERAL_REHEARSAL',
      description: null,
      location: null,
      color: '#25C6B7',
      icon: null,
      startDateTime: '2026-07-21T20:00:00.000Z',
      endDateTime: '2026-07-21T18:00:00.000Z',
      published: true,
      songIds: ['20000000-0000-0000-0000-000000000001'],
    });

    expect(result.success).toBe(false);
  });
});
