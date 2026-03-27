import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateAuditLogInput, RecordTransferInput } from './dto/history.inputs';

@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async createLog(input: CreateAuditLogInput) {
    return this.prisma.auditLog.create({
      data: input,
    });
  }

  async recordTransfer(input: RecordTransferInput) {
    return this.prisma.employeeTransferHistory.create({
      data: input,
    });
  }

  async recordSalaryChange(data: {
    employeeId: string;
    companyId: string;
    oldBasicSalary: number;
    newBasicSalary: number;
    changeReason?: string;
    processedBy: string;
  }) {
    return this.prisma.salaryHistory.create({
      data,
    });
  }

  async getAuditLogs(companyId: string, entityType?: string, entityId?: string) {
    return this.prisma.auditLog.findMany({
      where: {
        companyId,
        ...(entityType && { entityType }),
        ...(entityId && { entityId }),
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async getTransferHistory(employeeId: string) {
    return this.prisma.employeeTransferHistory.findMany({
      where: { employeeId },
      orderBy: { transferDate: 'desc' },
    });
  }

  async getSalaryHistory(employeeId: string) {
    const history = await this.prisma.salaryHistory.findMany({
      where: { employeeId },
      orderBy: { effectiveDate: 'desc' },
    });
    return history.map(h => ({
      ...h,
      oldBasicSalary: Number(h.oldBasicSalary),
      newBasicSalary: Number(h.newBasicSalary),
    }));
  }
}
