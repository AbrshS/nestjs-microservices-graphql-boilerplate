import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateRoleInput, UpdateRoleInput } from './dto/role.input';
import { ConflictException, NotFoundException } from '@app/shared-exceptions';

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) { }

  async create(input: CreateRoleInput) {
    const existing = await this.prisma.role.findFirst({
      where: {
        name: input.name,
        companyId: input.companyId || null,
      },
    });

    if (existing) {
      throw new ConflictException('ROLE_ALREADY_EXISTS');
    }

    return this.prisma.role.create({
      data: input,
      include: { permissions: true },
    });
  }

  async findAll(companyId?: string) {
    return this.prisma.role.findMany({
      where: companyId ? { OR: [{ companyId }, { companyId: null }] } : {},
      include: { permissions: true },
      orderBy: { level: 'asc' },
    });
  }

  async findOne(id: string) {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: { permissions: true },
    });

    if (!role) {
      throw new NotFoundException('ROLE_NOT_FOUND');
    }

    return role;
  }

  async update(id: string, input: UpdateRoleInput) {
    await this.findOne(id);
    return this.prisma.role.update({
      where: { id },
      data: input,
      include: { permissions: true },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.role.delete({ where: { id } });
  }

  async findByName(name: string, companyId?: string) {
    return this.prisma.role.findFirst({
      where: {
        name,
        OR: companyId ? [{ companyId }, { companyId: null }] : [{ companyId: null }],
      },
      include: { permissions: true },
    });
  }
}
