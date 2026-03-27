import { Injectable } from '@nestjs/common';
import { ICurrentUser } from '@app/shared/auth';
import type { DocumentMetadata } from '../prisma-client';

@Injectable()
export class AccessPolicyService {
    async canAccess(user: ICurrentUser, document: DocumentMetadata): Promise<boolean> {
        if (user.role === 'admin') {
            return true;
        }

        if (user.id === document.ownerId) {
            return true;
        }

        return document.sharedWith?.includes(user.id) || false;
    }

    async canModify(user: ICurrentUser, document: DocumentMetadata): Promise<boolean> {
        if (user.role === 'admin') {
            return true;
        }
        return user.id === document.ownerId;
    }
}
