import { db } from '../db/index.ts';
import { auditLogs } from '../db/schema.ts';

export async function recordAuditLog(params: {
  actorUid?: string;
  actorEmail?: string;
  action: string;
  resourceType: string;
  resourceId?: string | number;
  metadata?: Record<string, unknown>;
}) {
  try {
    await db.insert(auditLogs).values({
      actorUid: params.actorUid || 'system',
      actorEmail: params.actorEmail || 'system',
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId !== undefined ? String(params.resourceId) : '',
      metadata: params.metadata || {},
    });
  } catch (error) {
    console.error('Failed to write audit log:', error);
  }
}
