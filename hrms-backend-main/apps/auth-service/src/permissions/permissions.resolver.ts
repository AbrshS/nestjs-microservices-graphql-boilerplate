import { Resolver, Mutation, Args, ID } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { PermissionsService } from './permissions.service';
import { Permission } from './dto/permission.type';
import { CreatePermissionInput } from './dto/permission.input';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles, UserRole } from '@app/shared/auth';

@Resolver(() => Permission)
@UseGuards(JwtAuthGuard, RolesGuard)
export class PermissionsResolver {
  constructor(private readonly permissionsService: PermissionsService) { }

  @Mutation(() => Permission)
  @Roles(UserRole.ADMIN)
  createPermission(@Args('input') input: CreatePermissionInput) {
    return this.permissionsService.create(input);
  }

  @Mutation(() => Permission)
  @Roles(UserRole.ADMIN)
  removePermission(@Args('id', { type: () => ID }) id: string) {
    return this.permissionsService.remove(id);
  }
}
