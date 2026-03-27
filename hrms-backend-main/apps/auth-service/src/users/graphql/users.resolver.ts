import { Resolver, Query, Mutation, Args, Context } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { UsersService } from '../users.service';
import { UpdateUserDto, UpdateUserRoleDto, UpdateUserStatusDto } from '../dto/update-user.dto';
import { UserResponse } from '../../auth/graphql/types/user-response.type';
import { UpdateUserInput, UpdateUserRoleInput, UpdateUserStatusInput } from './types/update-user.input';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '@app/shared/auth';
import { UserRole, UserStatus } from '../../prisma-client';
import { UserNotAuthenticatedException } from '@app/shared-exceptions';

@Resolver(() => UserResponse)
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersResolver {
  constructor(private readonly usersService: UsersService) { }

  @Query(() => [UserResponse], { name: 'users' })
  @Roles(UserRole.admin)
  async findAll(): Promise<any[]> {
    return this.usersService.findAll();
  }

  @Query(() => [UserResponse], { name: 'usersByRole' })
  @Roles(UserRole.admin)
  async getUsersByRole(@Args('role', { type: () => String }) role: UserRole): Promise<any[]> {
    return this.usersService.getUsersByRole(role);
  }

  @Query(() => [UserResponse], { name: 'usersByStatus' })
  @Roles(UserRole.admin)
  async getUsersByStatus(@Args('status', { type: () => String }) status: UserStatus): Promise<any[]> {
    return this.usersService.getUsersByStatus(status);
  }

  @Query(() => UserResponse, { name: 'userProfile' })
  async getOwnProfile(@Context() context: { req: FastifyRequest & { user?: any } }): Promise<any> {
    const user = context.req.user;
    if (!user) {
      throw new UserNotAuthenticatedException();
    }
    return this.usersService.findOne(user.id);
  }

  @Query(() => UserResponse, { name: 'user' })
  @Roles(UserRole.admin)
  async findOne(@Args('id') id: string): Promise<any> {
    return this.usersService.findOne(id);
  }

  @Mutation(() => UserResponse, { name: 'updateProfile' })
  async updateOwnProfile(
    @Context() context: { req: FastifyRequest & { user?: any } },
    @Args('input') input: UpdateUserInput,
  ): Promise<any> {
    const user = context.req.user;
    if (!user) {
      throw new UserNotAuthenticatedException();
    }
    const updateUserDto: UpdateUserDto = {
      firstName: input.firstName,
      lastName: input.lastName,
      phoneNumber: input.phoneNumber,
    };
    return this.usersService.updateProfile(user.id, updateUserDto);
  }

  @Mutation(() => UserResponse, { name: 'updateUserRole' })
  @Roles(UserRole.admin)
  async updateUserRole(
    @Context() context: { req: FastifyRequest & { user?: any } },
    @Args('userId') targetUserId: string,
    @Args('input') input: UpdateUserRoleInput,
  ): Promise<any> {
    const adminUser = context.req.user;
    if (!adminUser) {
      throw new UserNotAuthenticatedException();
    }
    const updateUserRoleDto: UpdateUserRoleDto = {
      role: input.role,
    };
    return this.usersService.updateUserRole(adminUser.id, targetUserId, updateUserRoleDto);
  }

  @Mutation(() => UserResponse, { name: 'updateUserStatus' })
  @Roles(UserRole.admin)
  async updateUserStatus(
    @Context() context: { req: FastifyRequest & { user?: any } },
    @Args('userId') targetUserId: string,
    @Args('input') input: UpdateUserStatusInput,
  ): Promise<any> {
    const adminUser = context.req.user;
    if (!adminUser) {
      throw new UserNotAuthenticatedException();
    }
    const updateUserStatusDto: UpdateUserStatusDto = {
      status: input.status,
    };
    return this.usersService.updateUserStatus(adminUser.id, targetUserId, updateUserStatusDto);
  }

  @Mutation(() => Boolean, { name: 'deleteUser' })
  @Roles(UserRole.admin)
  async deleteUser(
    @Context() context: { req: FastifyRequest & { user?: any } },
    @Args('userId') targetUserId: string,
  ): Promise<boolean> {
    const adminUser = context.req.user;
    if (!adminUser) {
      throw new UserNotAuthenticatedException();
    }
    await this.usersService.deleteUser(adminUser.id, targetUserId);
    return true;
  }
}
