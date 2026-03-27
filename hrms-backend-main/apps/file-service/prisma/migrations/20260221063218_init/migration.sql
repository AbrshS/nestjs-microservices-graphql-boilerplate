-- CreateTable
CREATE TABLE "document_metadata" (
    "id" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" BIGINT NOT NULL,
    "description" TEXT,
    "expiryDate" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'active',
    "ownerId" TEXT NOT NULL,
    "tags" JSONB,
    "sharedWith" JSONB[] DEFAULT ARRAY[]::JSONB[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "document_metadata_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "document_metadata_ownerId_idx" ON "document_metadata"("ownerId");

-- CreateIndex
CREATE INDEX "document_metadata_status_idx" ON "document_metadata"("status");

-- CreateIndex
CREATE INDEX "document_metadata_expiryDate_idx" ON "document_metadata"("expiryDate");
