import { api } from '@/api/client';
import type { AuditEvent, AuditSearchParams } from './types';

export type AuditPage = {
  content: AuditEvent[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

export async function searchAudit(params: AuditSearchParams): Promise<AuditPage> {
  const query: Record<string, string> = {};
  if (params.entityType) query.entityType = params.entityType;
  if (params.entityId != null) query.entityId = String(params.entityId);
  if (params.action) query.action = params.action;
  if (params.actorEmail) query.actorEmail = params.actorEmail;
  if (params.from) query.from = params.from;
  if (params.to) query.to = params.to;
  query.page = String(params.page ?? 0);
  query.size = String(params.size ?? 25);

  const { data } = await api.get<{ data: AuditPage }>('/audit', { params: query });
  return data.data;
}
