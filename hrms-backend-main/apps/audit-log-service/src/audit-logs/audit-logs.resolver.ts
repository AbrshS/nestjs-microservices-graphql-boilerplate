import { Resolver, Query, Mutation, Args, ID } from '@nestjs/graphql';
import { AuditLogsService } from './audit-logs.service';
import { AuditLog, EmployeeTransferHistory, SalaryHistory } from './dto/history.types';
import { CreateAuditLogInput, RecordTransferInput } from './dto/history.inputs';
import { JwtAuthGuard, Roles, UserRole } from '@app/shared/auth';
import { UseGuards } from '@nestjs/common';

@Resolver()
export class AuditLogsResolver {
  constructor(private readonly auditLogsService: AuditLogsService) { }

  @Mutation(() => AuditLog)
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.ADMIN)
  async createAuditLog(@Args('input') input: CreateAuditLogInput) {
    return this.auditLogsService.createLog(input);
  }

  @Mutation(() => EmployeeTransferHistory)
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.ADMIN, UserRole.HR_MANAGER)
  async recordTransfer(@Args('input') input: RecordTransferInput) {
    return this.auditLogsService.recordTransfer(input);
  }

  @Query(() => [AuditLog])
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.ADMIN, UserRole.HR_MANAGER)
  async auditLogs(
    @Args('companyId', { type: () => ID }) companyId: string,
    @Args('entityType', { nullable: true }) entityType?: string,
    @Args('entityId', { nullable: true }) entityId?: string,
  ) {
    return this.auditLogsService.getAuditLogs(companyId, entityType, entityId);
  }

  @Query(() => [EmployeeTransferHistory])
  @UseGuards(JwtAuthGuard)
  async employeeTransferHistory(@Args('employeeId', { type: () => ID }) employeeId: string) {
    return this.auditLogsService.getTransferHistory(employeeId);
  }

  @Query(() => [SalaryHistory])
  @UseGuards(JwtAuthGuard)
  async employeeSalaryHistory(@Args('employeeId', { type: () => ID }) employeeId: string) {
    return this.auditLogsService.getSalaryHistory(employeeId);
  }
}
