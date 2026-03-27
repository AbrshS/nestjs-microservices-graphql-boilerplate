import { AsyncLocalStorage } from 'async_hooks';

export interface TenantStore {
  tenantId: string;
}

/**
 * AsyncLocalStorage that carries the current tenant ID through the entire
 * request lifecycle — no need to pass companyId through every method call.
 */
export const tenantStorage = new AsyncLocalStorage<TenantStore>();

export function getCurrentTenantId(): string | undefined {
  return tenantStorage.getStore()?.tenantId;
}

export function requireTenantId(): string {
  const tenantId = getCurrentTenantId();
  if (!tenantId) {
    throw new Error(
      'No tenant context found. Ensure TenantMiddleware is registered for this route.',
    );
  }
  return tenantId;
}
