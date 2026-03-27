import {
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { UserRole, UserStatus } from '../prisma-client';
import { plainToClass } from 'class-transformer';

import { UpdateUserDto, UpdateUserRoleDto, UpdateUserStatusDto } from './dto/update-user.dto';
import { UserResponseDto } from '../auth/dto/auth-response.dto';
import { UserNotFoundException } from '@app/shared-exceptions';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
  ) { }

  async findAll(): Promise<UserResponseDto[]> {
    const users = await this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return users.map(user =>
      plainToClass(UserResponseDto, user, {
        excludeExtraneousValues: true,
      }),
    );
  }

  async findOne(id: string): Promise<UserResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new UserNotFoundException();
    }

    return plainToClass(UserResponseDto, user, {
      excludeExtraneousValues: true,
    });
  }

  async updateProfile(
    userId: string,
    updateUserDto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UserNotFoundException();
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: updateUserDto,
    });

    return plainToClass(UserResponseDto, updatedUser, {
      excludeExtraneousValues: true,
    });
  }

  async updateUserRole(
    adminUserId: string,
    targetUserId: string,
    updateUserRoleDto: UpdateUserRoleDto,
  ): Promise<UserResponseDto> {
    const adminUser = await this.prisma.user.findUnique({
      where: { id: adminUserId },
    });

    if (!adminUser || adminUser.role !== UserRole.admin) {
      throw new ForbiddenException('Only admins can update user roles');
    }

    const targetUser = await this.prisma.user.findUnique({
      where: { id: targetUserId },
    });

    if (!targetUser) {
      throw new UserNotFoundException();
    }

    if (adminUserId === targetUserId) {
      throw new ForbiddenException('Cannot change your own role');
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: targetUserId },
      data: { role: updateUserRoleDto.role },
    });

    return plainToClass(UserResponseDto, updatedUser, {
      excludeExtraneousValues: true,
    });
  }

  async updateUserStatus(
    adminUserId: string,
    targetUserId: string,
    updateUserStatusDto: UpdateUserStatusDto,
  ): Promise<UserResponseDto> {
    const adminUser = await this.prisma.user.findUnique({
      where: { id: adminUserId },
    });

    if (!adminUser || adminUser.role !== UserRole.admin) {
      throw new ForbiddenException('Only admins can update user status');
    }

    const targetUser = await this.prisma.user.findUnique({
      where: { id: targetUserId },
    });

    if (!targetUser) {
      throw new UserNotFoundException();
    }

    if (adminUserId === targetUserId) {
      throw new ForbiddenException('Cannot change your own status');
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: targetUserId },
      data: { status: updateUserStatusDto.status },
    });

    return plainToClass(UserResponseDto, updatedUser, {
      excludeExtraneousValues: true,
    });
  }

  async deleteUser(
    adminUserId: string,
    targetUserId: string,
  ): Promise<void> {
    const adminUser = await this.prisma.user.findUnique({
      where: { id: adminUserId },
    });

    if (!adminUser || adminUser.role !== UserRole.admin) {
      throw new ForbiddenException('Only admins can delete users');
    }

    const targetUser = await this.prisma.user.findUnique({
      where: { id: targetUserId },
    });

    if (!targetUser) {
      throw new UserNotFoundException();
    }

    if (adminUserId === targetUserId) {
      throw new ForbiddenException('Cannot delete your own account');
    }

    await this.prisma.user.delete({
      where: { id: targetUserId },
    });
  }

  async getUsersByRole(role: UserRole): Promise<UserResponseDto[]> {
    const users = await this.prisma.user.findMany({
      where: { role },
      orderBy: { createdAt: 'desc' },
    });

    return users.map(user =>
      plainToClass(UserResponseDto, user, {
        excludeExtraneousValues: true,
      }),
    );
  }

  async getUsersByStatus(status: UserStatus): Promise<UserResponseDto[]> {
    const users = await this.prisma.user.findMany({
      where: { status },
      orderBy: { createdAt: 'desc' },
    });

    return users.map(user =>
      plainToClass(UserResponseDto, user, {
        excludeExtraneousValues: true,
      }),
    );
  }
}