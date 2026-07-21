import { z } from 'zod';

import type { ChoirEventType } from '@/types/admin';

const HEX_COLOR = /^#[0-9A-F]{6}$/i;
const eventTypes = [
  'GENERAL_REHEARSAL',
  'SECTION_REHEARSAL',
  'MASS',
  'CONCERT',
  'MEETING',
  'TRAVEL',
  'OTHER',
] as const satisfies readonly ChoirEventType[];

const nullableText = z.string().nullable();
const nullableColor = z
  .string()
  .nullable()
  .refine((value) => !value || HEX_COLOR.test(value), 'La couleur doit utiliser le format #RRGGBB.');

export const loginSchema = z.object({
  email: z.string().trim().email('Saisissez une adresse e-mail valide.'),
  password: z.string().min(1, 'Le mot de passe est obligatoire.'),
  rememberMe: z.boolean(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const songFormSchema = z.object({
  title: z.string().trim().min(1, 'Le titre est obligatoire.').max(180),
  composer: nullableText,
  lyrics: nullableText,
  notes: nullableText,
  published: z.boolean(),
  offlineEnabled: z.boolean(),
  categoryId: z.string().uuid('Sélectionnez une catégorie valide.'),
});

export const categoryFormSchema = z.object({
  name: z.string().trim().min(1, 'Le nom est obligatoire.').max(120),
  description: nullableText,
  icon: nullableText,
  color: nullableColor,
  displayOrder: z.number().int().min(0, 'L’ordre doit être positif.'),
  active: z.boolean(),
});

export const eventFormSchema = z
  .object({
    title: z.string().trim().min(1, 'Le titre est obligatoire.').max(180),
    eventType: z.enum(eventTypes),
    description: nullableText,
    location: nullableText,
    color: nullableColor,
    icon: nullableText,
    startDateTime: z.string().refine(isValidDate, 'La date de début est invalide.'),
    endDateTime: z.string().refine(isValidDate, 'La date de fin est invalide.'),
    published: z.boolean(),
    songIds: z.array(z.string().uuid('Un chant sélectionné est invalide.')),
  })
  .refine((value) => new Date(value.endDateTime) >= new Date(value.startDateTime), {
    message: 'La fin doit suivre le début.',
    path: ['endDateTime'],
  });

export function firstValidationMessage(error: z.ZodError) {
  return error.issues[0]?.message ?? 'Certains champs sont invalides.';
}

function isValidDate(value: string) {
  return !Number.isNaN(new Date(value).getTime());
}
