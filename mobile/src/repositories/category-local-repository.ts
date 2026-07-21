import type { SQLiteDatabase } from 'expo-sqlite';

import type { Category } from '@/types/song';

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  display_order: number;
  active: number;
  version: number;
  updated_at: string;
};

export async function listLocalCategories(db: SQLiteDatabase): Promise<Category[]> {
  const rows = await db.getAllAsync<CategoryRow>(`
    SELECT id, name, slug, description, icon, color, display_order, active, version, updated_at
    FROM categories
    WHERE active = 1
    ORDER BY display_order ASC, name COLLATE NOCASE ASC
  `);

  return rows.map(toCategory);
}

export function toCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    icon: row.icon,
    color: row.color,
    displayOrder: row.display_order,
    active: row.active === 1,
    version: row.version,
    updatedAt: row.updated_at,
    deletedAt: null,
  };
}
