import { Injectable } from '@nestjs/common';
import { TenantConnectionService, requireTenantId } from '@app/shared-database';
import { PrismaClient } from '../../../node_modules/.prisma/client-notification-service';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

const OBJECT_PROTO_KEYS = new Set(Object.getOwnPropertyNames(Object.prototype));

const NESTJS_LIFECYCLE_HOOKS = new Set([
  'onModuleInit',
  'onApplicationBootstrap',
  'onModuleDestroy',
  'onApplicationShutdown',
  'beforeApplicationShutdown',
]);

function isModelAccessor(prop: string): boolean {
  return (
    prop !== 'constructor' &&
    prop !== 'then' &&
    !NESTJS_LIFECYCLE_HOOKS.has(prop) &&
    !OBJECT_PROTO_KEYS.has(prop) &&
    prop[0] !== '_' &&
    prop[0] !== '$' &&
    /^[a-z]/.test(prop)
  );
}

@Injectable()
export class PrismaService extends PrismaClient {
  constructor(private readonly tenantConn: TenantConnectionService) {
    const placeholderPool = new Pool({ connectionString: 'postgresql://localhost/placeholder' });
    super({ adapter: new PrismaPg(placeholderPool as any) as any });

    return new Proxy(this, {
      get(target, prop, receiver) {
        if (typeof prop !== 'string' || !isModelAccessor(prop)) {
          return Reflect.get(target, prop, receiver);
        }
        const tenantId = requireTenantId();
        const client = target.tenantConn.getClientSync(tenantId) as unknown as PrismaClient;
        const value = (client as any)[prop];
        return typeof value === 'function' ? value.bind(client) : value;
      },
    });
  }
}
