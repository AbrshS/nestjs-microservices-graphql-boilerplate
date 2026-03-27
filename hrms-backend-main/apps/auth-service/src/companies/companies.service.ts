import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CompanyStatus } from '../prisma-client';
import { CreateCompanyDto, UpdateCompanyDto } from './dto/company.dto';
import { TenantProvisioningService } from '../tenancy/tenant-provisioning.service';
import {
  CompanyNotFoundException,
  CompanyAlreadyExistsException,
  CompanySuspendedException,
  CompanyInactiveException,
} from '@app/shared-exceptions';

@Injectable()
export class CompaniesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantProvisioning: TenantProvisioningService,
  ) { }

  async create(createCompanyDto: CreateCompanyDto) {
    const existingCompany = await this.prisma.company.findFirst({
      where: {
        OR: [
          { name: createCompanyDto.name },
          { slug: createCompanyDto.slug },
        ],
      },
    });

    if (existingCompany) {
      throw new CompanyAlreadyExistsException();
    }

    const company = await this.prisma.company.create({
      data: createCompanyDto,
    });

    // Provision a dedicated database for this tenant (non-blocking on failure)
    this.tenantProvisioning.provisionTenant(company.id, company.slug).catch((err) => {
      // Log but don't fail the create — provisioning can be retried
      console.error(`Tenant provisioning failed for ${company.slug}:`, err);
    });

    return company;
  }

  async findAll() {
    return await this.prisma.company.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string) {
    const company = await this.prisma.company.findFirst({
      where: { id, deletedAt: null },
    });

    if (!company) {
      throw new CompanyNotFoundException();
    }

    return company;
  }

  async findBySlug(slug: string) {
    const company = await this.prisma.company.findFirst({
      where: { slug, deletedAt: null },
    });

    if (!company) {
      throw new CompanyNotFoundException();
    }

    return company;
  }

  async update(id: string, updateCompanyDto: UpdateCompanyDto) {
    await this.findById(id);

    if (updateCompanyDto.name || updateCompanyDto.slug) {
      const existingCompany = await this.prisma.company.findFirst({
        where: {
          OR: [
            { name: updateCompanyDto.name },
            { slug: updateCompanyDto.slug },
          ],
          NOT: { id },
        },
      });

      if (existingCompany) {
        throw new CompanyAlreadyExistsException();
      }
    }

    return await this.prisma.company.update({
      where: { id },
      data: updateCompanyDto,
    });
  }

  async delete(id: string): Promise<void> {
    const company = await this.findById(id);

    await this.prisma.company.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    // Deprovision tenant DB asynchronously
    this.tenantProvisioning.deprovisionTenant(company.id, company.slug).catch((err) => {
      console.error(`Tenant deprovisioning failed for ${company.slug}:`, err);
    });
  }

  async activate(id: string) {
    return await this.prisma.company.update({
      where: { id },
      data: { status: CompanyStatus.active },
    });
  }

  async suspend(id: string) {
    return await this.prisma.company.update({
      where: { id },
      data: { status: CompanyStatus.suspended },
    });
  }

  async deactivate(id: string) {
    return await this.prisma.company.update({
      where: { id },
      data: { status: CompanyStatus.inactive },
    });
  }

  async isCompanyActive(companyId: string): Promise<boolean> {
    const company = await this.findById(companyId);
    return company.status === CompanyStatus.active;
  }

  async validateCompanyAccess(companyId: string): Promise<void> {
    const company = await this.findById(companyId);

    if (company.status === CompanyStatus.suspended) {
      throw new CompanySuspendedException();
    }

    if (company.status === CompanyStatus.inactive) {
      throw new CompanyInactiveException();
    }
  }
}
