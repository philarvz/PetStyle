export type AuditEvent = {
  id: number;
  occurredAt: string;
  actorUserId: number | null;
  actorEmail: string | null;
  actorName: string | null;
  action: string;
  entityType: string;
  entityId: number | null;
  summary: string | null;
  metadata: string | null;
};

export type AuditSearchParams = {
  entityType?: string;
  entityId?: number;
  action?: string;
  actorEmail?: string;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
};
