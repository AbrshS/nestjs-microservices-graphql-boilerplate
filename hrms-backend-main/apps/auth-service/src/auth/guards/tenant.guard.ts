import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { CompaniesService } from '../../companies/companies.service';
import { NoCompanyContextException, CompanyAccessDeniedException } from '@app/shared-exceptions';

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    private companiesService: CompaniesService,
  ) { }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || !user.companyId) {
      throw new NoCompanyContextException();
    }

    try {
      await this.companiesService.validateCompanyAccess(user.companyId);

      const company = await this.companiesService.findById(user.companyId);
      request.company = company;

      return true;
    } catch (error) {
      throw new CompanyAccessDeniedException();
    }
  }
}
