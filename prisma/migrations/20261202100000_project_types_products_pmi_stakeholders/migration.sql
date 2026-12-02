-- CreateEnum
CREATE TYPE "ProjectMainRefKind" AS ENUM ('ORGANISATION', 'PRODUCT', 'NONE');

-- CreateEnum
CREATE TYPE "StakeholderClassification" AS ENUM ('INTERNAL', 'EXTERNAL');

-- CreateEnum
CREATE TYPE "InfluenceLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "EngagementLevel" AS ENUM ('UNAWARE', 'RESISTANT', 'NEUTRAL', 'SUPPORTIVE', 'LEADING');

-- CreateTable
CREATE TABLE "ProjectType" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "mainRefKind" "ProjectMainRefKind" NOT NULL DEFAULT 'NONE',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "organisationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrganisationTypeTag" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrganisationTypeTag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrganisationTypeTagLink" (
    "organisationId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrganisationTypeTagLink_pkey" PRIMARY KEY ("organisationId","tagId")
);

-- AlterTable Project
ALTER TABLE "Project" ADD COLUMN "projectTypeId" TEXT;
ALTER TABLE "Project" ADD COLUMN "organisationId" TEXT;
ALTER TABLE "Project" ADD COLUMN "productId" TEXT;

-- AlterTable Stakeholder
ALTER TABLE "Stakeholder" ADD COLUMN "classification" "StakeholderClassification" NOT NULL DEFAULT 'EXTERNAL';

-- AlterTable ProjectStakeholder
ALTER TABLE "ProjectStakeholder" ADD COLUMN "power" "InfluenceLevel" NOT NULL DEFAULT 'MEDIUM';
ALTER TABLE "ProjectStakeholder" ADD COLUMN "interest" "InfluenceLevel" NOT NULL DEFAULT 'MEDIUM';
ALTER TABLE "ProjectStakeholder" ADD COLUMN "currentEngagement" "EngagementLevel" NOT NULL DEFAULT 'NEUTRAL';
ALTER TABLE "ProjectStakeholder" ADD COLUMN "desiredEngagement" "EngagementLevel" NOT NULL DEFAULT 'SUPPORTIVE';
ALTER TABLE "ProjectStakeholder" ADD COLUMN "strategy" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "ProjectType_name_key" ON "ProjectType"("name");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectType_slug_key" ON "ProjectType"("slug");

-- CreateIndex
CREATE INDEX "Product_organisationId_idx" ON "Product"("organisationId");

-- CreateIndex
CREATE INDEX "Product_name_idx" ON "Product"("name");

-- CreateIndex
CREATE UNIQUE INDEX "OrganisationTypeTag_name_key" ON "OrganisationTypeTag"("name");

-- CreateIndex
CREATE INDEX "OrganisationTypeTagLink_tagId_idx" ON "OrganisationTypeTagLink"("tagId");

-- CreateIndex
CREATE INDEX "Project_projectTypeId_idx" ON "Project"("projectTypeId");

-- CreateIndex
CREATE INDEX "Project_organisationId_idx" ON "Project"("organisationId");

-- CreateIndex
CREATE INDEX "Project_productId_idx" ON "Project"("productId");

-- CreateIndex
CREATE INDEX "Stakeholder_classification_idx" ON "Stakeholder"("classification");

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_projectTypeId_fkey" FOREIGN KEY ("projectTypeId") REFERENCES "ProjectType"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganisationTypeTagLink" ADD CONSTRAINT "OrganisationTypeTagLink_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganisationTypeTagLink" ADD CONSTRAINT "OrganisationTypeTagLink_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "OrganisationTypeTag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Seed default project types
INSERT INTO "ProjectType" ("id", "name", "slug", "description", "mainRefKind", "sortOrder", "createdAt", "updatedAt") VALUES
  ('pt_internal', 'Internal', 'internal', 'Internal initiatives owned by the delivery organisation.', 'ORGANISATION', 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('pt_customer', 'Customer', 'customer', 'Customer delivery projects linked to a customer organisation.', 'ORGANISATION', 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('pt_product_dev', 'Product Development', 'product-development', 'Product development work linked to a product.', 'PRODUCT', 30, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Seed organisation type tags
INSERT INTO "OrganisationTypeTag" ("id", "name", "description", "createdAt", "updatedAt") VALUES
  ('ott_internal', 'Internal', 'Internal / delivery organisation', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('ott_customer', 'Customer', 'Customer or client organisation', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('ott_vendor', 'Vendor', 'Supplier or vendor', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('ott_partner', 'Partner', 'Delivery or business partner', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('ott_regulatory', 'Regulatory', 'Regulator or compliance body', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Seed default internal organisation (TS Technologies)
INSERT INTO "Organisation" ("id", "name", "description", "website", "createdAt", "updatedAt") VALUES
  ('org_ts_technologies', 'TS Technologies', 'Default internal delivery organisation.', NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO "OrganisationTypeTagLink" ("organisationId", "tagId", "createdAt") VALUES
  ('org_ts_technologies', 'ott_internal', CURRENT_TIMESTAMP);

-- Seed a sample product for Product Development projects
INSERT INTO "Product" ("id", "name", "description", "organisationId", "createdAt", "updatedAt") VALUES
  ('prod_tstppm', 'TSTPPM', 'IT Portfolio Project Management platform.', 'org_ts_technologies', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
