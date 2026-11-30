import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

const OWNER_EMAIL = (process.env.ADMIN_OWNER_EMAIL || 'nts4atl@gmail.com').toLowerCase().trim();

export const STAFF_ROLES = [
  'Super Administrator',
  'Administrator',
  'Sales Manager',
  'Consultant',
  'Project Manager',
  'Developer',
  'Support Agent',
  'Content Editor',
] as const;

export function isStaffRole(role: string): boolean {
  return (STAFF_ROLES as readonly string[]).includes(role);
}

export async function getOrCreateUser(uid: string, email: string, fullName?: string) {
  try {
    const normalizedEmail = email.toLowerCase().trim();
    const isOwner = normalizedEmail === OWNER_EMAIL;

    const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (existing.length > 0) {
      const current = existing[0];
      if (isOwner && current.role !== 'Super Administrator') {
        const updated = await db
          .update(users)
          .set({ role: 'Super Administrator', email: normalizedEmail, updatedAt: new Date() })
          .where(eq(users.uid, uid))
          .returning();
        return updated[0];
      }
      return current;
    }

    const result = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        fullName: fullName || normalizedEmail.split('@')[0],
        role: isOwner ? 'Super Administrator' : 'Client',
        status: 'active',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail,
          updatedAt: new Date(),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database user synchronization failed:', error);
    throw new Error('Unable to synchronize user account.', { cause: error });
  }
}
