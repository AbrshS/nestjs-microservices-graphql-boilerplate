import { Resolver, Query, Mutation, Args, ID } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { RolesService } from './roles.service';
import { Role } from './dto/role.type';
import { CreateRoleInput, UpdateRoleInput } from './dto/role.input';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles, UserRole } from '@app/shared/auth';

@Resolver(() => Role)
@UseGuards(JwtAuthGuard, RolesGuard)
export class RolesResolver {
  constructor(private readonly rolesService: RolesService) { }

  @Mutation(() => Role)
  @Roles(UserRole.ADMIN)
  createRole(@Args('input') input: CreateRoleInput) {
    return this.rolesService.create(input);
  }

  @Query(() => [Role])
  @Roles(UserRole.ADMIN, UserRole.HR_MANAGER)
  roles(@Args('companyId', { type: () => ID, nullable: true }) companyId?: string) {
    return this.rolesService.findAll(companyId);
  }

  @Query(() => Role)
  @Roles(UserRole.ADMIN, UserRole.HR_MANAGER)
  role(@Args('id', { type: () => ID }) id: string) {
    return this.rolesService.findOne(id);
  }

  @Mutation(() => Role)
  @Roles(UserRole.ADMIN)
  updateRole(
    @Args('id', { type: () => ID }) id: string,
    @Args('input') input: UpdateRoleInput,
  ) {
    return this.rolesService.update(id, input);
  }

  @Mutation(() => Role)
  @Roles(UserRole.ADMIN)
  removeRole(@Args('id', { type: () => ID }) id: string) {
    return this.rolesService.remove(id);
  }
}
