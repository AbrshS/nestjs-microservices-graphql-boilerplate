import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GqlExecutionContext } from '@nestjs/graphql';
import { UserRole } from '../../prisma-client';
import { ROLES_KEY, PERMISSIONS_KEY } from '@app/shared/auth';

import type { FastifyRequest } from 'fastify';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) { }

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);


    if (!requiredRoles && !requiredPermissions) {
      return true;
    }

    const request = this.getRequest(context);
    const user = (request as any)?.user;

    if (!user) {
      return false;
    }

    // 1. Check permissions if required
    if (requiredPermissions && requiredPermissions.length > 0) {
      const userPermissions = user.roleProfile?.permissions?.map((p: any) => p.action) || [];
      const hasPermission = requiredPermissions.every((permission) =>
        userPermissions.includes(permission),
      );
      if (hasPermission) return true;
    }

    // 2. Check hierarchical roles if required
    if (requiredRoles && requiredRoles.length > 0) {
      // Check legacy enum role
      const hasLegacyRole = requiredRoles.includes(user.role);
      if (hasLegacyRole) return true;

      // Check hierarchical role level
      if (user.roleProfile) {
        // We assume UserRole enum corresponds to levels 1-4 for now as a fallback
        // But the new system uses Role.level (1-10)
        // For simplicity: if user has a roleProfile, we check its level against required roles' implicit levels
        // or just check if the roleProfile.name is in requiredRoles
        if (requiredRoles.includes(user.roleProfile.name)) return true;
      }
    }

    return false;
  }


  private getRequest(context: ExecutionContext): FastifyRequest {
    const gqlContext = GqlExecutionContext.create(context);
    const ctx = gqlContext.getContext();

    if (ctx?.req) {
      return ctx.req as FastifyRequest;
    }

    return context.switchToHttp().getRequest<FastifyRequest>();
  }
}