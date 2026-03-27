import { Injectable, Logger, OnModuleInit } from '@nestjs/common';

import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../prisma.service';

@Injectable()
export class ExpiryService implements OnModuleInit {

    private readonly logger = new Logger(ExpiryService.name);

    constructor(
        private readonly eventEmitter: EventEmitter2,
        private readonly prisma: PrismaService,
    ) { }

    onModuleInit() {
        // Run scan every 24 hours. Fallback for @nestjs/schedule
        const ONE_DAY_MS = 24 * 60 * 60 * 1000;
        setInterval(() => this.checkExpirations().catch(err =>
            this.logger.warn(`Expiry scan failed: ${err.message}`)
        ), ONE_DAY_MS);

        // Also run once on startup (after a slight delay to ensure DB is ready)
        setTimeout(() => this.checkExpirations().catch(err =>
            this.logger.warn(`Startup expiry scan failed (DB may not be ready): ${err.message}`)
        ), 5000);
    }


    async trackExpiry(documentId: string, expiryDate: Date): Promise<void> {
        this.logger.debug(`Expiration tracking initialized for document ${documentId} (Target: ${expiryDate})`);
        // This is primarily for logging or initializing specific state if needed.
        // The main check happens via periodic scans.
    }

    async checkExpirations(): Promise<void> {
        this.logger.log('Running document expiry scan (90, 60, 30 day thresholds)...');

        const now = new Date();
        const thresholds = [90, 60, 30];

        for (const days of thresholds) {
            const targetDate = new Date();
            targetDate.setDate(now.getDate() + days);

            // Set time to start and end of that day for accurate range matching
            const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
            const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));

            const expiringDocs = await this.prisma.documentMetadata.findMany({
                where: {
                    expiryDate: {
                        gte: startOfDay,
                        lte: endOfDay,
                    },
                    status: 'active',
                },
            });

            for (const doc of expiringDocs) {
                this.logger.warn(`Document ${doc.fileName} (${doc.id}) expires in ${days} days!`);

                // Emit event for Notification service or Email service
                this.eventEmitter.emit('document.expiry.alert', {
                    documentId: doc.id,
                    fileName: doc.fileName,
                    category: doc.category,
                    ownerId: doc.ownerId,
                    daysRemaining: days,
                    expiryDate: doc.expiryDate,
                });

                // Update alertSentAt to prevent multiple alerts on the same day if re-run
                await this.prisma.documentMetadata.update({
                    where: { id: doc.id },
                    data: { alertSentAt: now },
                });
            }
        }
    }
}
