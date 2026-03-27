import { Resolver, Query, Mutation, Args, Context } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { DocumentService } from '../document.service';
import { CreateDocumentInput } from './types/document.input';
import { DocumentResponse } from './types/document-response.type';
import { JwtAuthGuard } from '@app/shared/auth';
import type { ICurrentUser } from '@app/shared/auth';
import { UserNotAuthenticatedException } from '@app/shared-exceptions';

@Resolver(() => DocumentResponse)
@UseGuards(JwtAuthGuard)
export class DocumentResolver {
  constructor(private readonly documentService: DocumentService) { }

  @Mutation(() => DocumentResponse, { name: 'uploadDocument' })
  async upload(
    @Context() context: { req: FastifyRequest & { user?: ICurrentUser } },
    @Args('input') input: CreateDocumentInput,
  ): Promise<any> {
    const user = context.req.user;
    if (!user) {
      throw new UserNotAuthenticatedException();
    }

    throw new Error('File upload via GraphQL not yet implemented. Use REST endpoint for file uploads.');
  }

  @Query(() => DocumentResponse, { name: 'document' })
  async getMetadata(
    @Context() context: { req: FastifyRequest & { user?: ICurrentUser } },
    @Args('id') id: string,
  ): Promise<any> {
    const user = context.req.user;
    if (!user) {
      throw new UserNotAuthenticatedException();
    }
    return this.documentService.getDocumentMetadata(user, id);
  }

  @Query(() => String, { name: 'documentDownloadUrl' })
  async getDownloadUrl(
    @Context() context: { req: FastifyRequest & { user?: ICurrentUser } },
    @Args('id') id: string,
  ): Promise<string> {
    const user = context.req.user;
    if (!user) {
      throw new UserNotAuthenticatedException();
    }
    return this.documentService.getDownloadUrl(user, id);
  }

  @Mutation(() => Boolean, { name: 'deleteDocument' })
  async delete(
    @Context() context: { req: FastifyRequest & { user?: ICurrentUser } },
    @Args('id') id: string,
  ): Promise<boolean> {
    const user = context.req.user;
    if (!user) {
      throw new UserNotAuthenticatedException();
    }
    await this.documentService.deleteDocument(user, id);
    return true;
  }
}
