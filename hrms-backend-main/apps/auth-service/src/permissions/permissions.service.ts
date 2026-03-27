import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreatePermissionInput } from './dto/permission.input';

@Injectable()
export class PermissionsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreatePermissionInput) {
    return this.prisma.permission.create({
      data: input,
    });
  }

  async findByRole(roleId: string) {
    return this.prisma.permission.findMany({
      where: { roleId },
    });
  }

  async remove(id: string) {
    return this.prisma.permission.delete({
      where: { id },
    });
  }

  async removeByRole(roleId: string) {
    return this.prisma.permission.deleteMany({
      where: { roleId },
    });
  }
}
