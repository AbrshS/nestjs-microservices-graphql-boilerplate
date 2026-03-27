import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { CompaniesService } from '../companies.service';
import { CreateCompanyDto, UpdateCompanyDto } from '../dto/company.dto';
import { CreateCompanyInput, UpdateCompanyInput } from './types/company.input';
import { CompanyResponse } from './types/company-response.type';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles, Public } from '@app/shared/auth';
import { UserRole } from '../../prisma-client';

@Resolver(() => CompanyResponse)
@UseGuards(JwtAuthGuard, RolesGuard)
export class CompaniesResolver {
  constructor(private readonly companiesService: CompaniesService) { }

  @Public()
  @Mutation(() => CompanyResponse, { name: 'createCompany' })
  async create(@Args('input') input: CreateCompanyInput): Promise<any> {
    const createCompanyDto: CreateCompanyDto = {
      name: input.name,
      slug: input.slug,
      description: input.description,
      website: input.website,
      logo: input.logoUrl,
      address: input.address,
      city: input.city,
      state: input.state,
      country: input.country,
      postalCode: input.postalCode,
      phone: input.phoneNumber,
      email: input.email,
    };
    return this.companiesService.create(createCompanyDto);
  }

  @Query(() => [CompanyResponse], { name: 'companies' })
  @Roles(UserRole.admin)
  async findAll(): Promise<any[]> {
    return this.companiesService.findAll();
  }

  @Query(() => CompanyResponse, { name: 'company' })
  async findById(@Args('id') id: string): Promise<any> {
    return this.companiesService.findById(id);
  }

  @Public()
  @Query(() => CompanyResponse, { name: 'companyBySlug' })
  async findBySlug(@Args('slug') slug: string): Promise<any> {
    return this.companiesService.findBySlug(slug);
  }

  @Mutation(() => CompanyResponse, { name: 'updateCompany' })
  @Roles(UserRole.admin)
  async update(
    @Args('id') id: string,
    @Args('input') input: UpdateCompanyInput,
  ): Promise<any> {
    const updateCompanyDto: UpdateCompanyDto = {
      name: input.name,
      slug: input.slug,
      description: input.description,
      website: input.website,
      logo: input.logoUrl,
      address: input.address,
      city: input.city,
      state: input.state,
      country: input.country,
      postalCode: input.postalCode,
      phone: input.phoneNumber,
      email: input.email,
    };
    return this.companiesService.update(id, updateCompanyDto);
  }

  @Mutation(() => Boolean, { name: 'deleteCompany' })
  @Roles(UserRole.admin)
  async delete(@Args('id') id: string): Promise<boolean> {
    await this.companiesService.delete(id);
    return true;
  }

  @Mutation(() => CompanyResponse, { name: 'activateCompany' })
  @Roles(UserRole.admin)
  async activate(@Args('id') id: string): Promise<any> {
    return this.companiesService.activate(id);
  }

  @Mutation(() => CompanyResponse, { name: 'suspendCompany' })
  @Roles(UserRole.admin)
  async suspend(@Args('id') id: string): Promise<any> {
    return this.companiesService.suspend(id);
  }

  @Mutation(() => CompanyResponse, { name: 'deactivateCompany' })
  @Roles(UserRole.admin)
  async deactivate(@Args('id') id: string): Promise<any> {
    return this.companiesService.deactivate(id);
  }
}
