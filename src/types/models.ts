export type UserRole = 'ADMIN' | 'MEMBRE';

export type MediaType = 'PDF' | 'AUDIO';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  role: UserRole;
}

export interface Categorie {
  id: number;
  nom: string;
  description?: string;
}

export interface ChantMedia {
  id: number;
  type: MediaType;
  fileName: string;
  fileUrl: string;
  label?: string;
}

export interface Chant {
  id: number;
  titre: string;
  paroles?: string;
  categorieId: number;
  categorieNom: string;
  medias: ChantMedia[];
}

export interface EvenementChant {
  id?: number;
  chantId: number;
  chantTitre?: string;
  ordre?: number;
}

export interface Evenement {
  id: number;
  titre: string;
  dateEvenement: string;
  description?: string;
  chants: EvenementChant[];
}

export interface CreateChantPayload {
  id?: number;
  titre: string;
  paroles?: string;
  categorieId: number;
}

export interface SaveCategoriePayload {
  id?: number;
  nom: string;
  description?: string;
}

export interface SaveEvenementPayload {
  id?: number;
  titre: string;
  dateEvenement: string;
  description?: string;
  chants: EvenementChant[];
}
