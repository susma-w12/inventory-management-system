-- Indexes for the live change check (src/lib/live/version.ts).
-- The check asks for max("updatedAt")/max("createdAt") per organization. Without
-- an index on the filter column plus the time column, each of those reads the
-- whole table. These indexes let the check read only the last entry.

-- CreateIndex
CREATE INDEX "User_organizationId_updatedAt_idx" ON "User"("organizationId", "updatedAt");

-- CreateIndex
CREATE INDEX "UserWarehouseScope_organizationId_createdAt_idx" ON "UserWarehouseScope"("organizationId", "createdAt");

-- CreateIndex
CREATE INDEX "UserInvitation_organizationId_updatedAt_idx" ON "UserInvitation"("organizationId", "updatedAt");

-- CreateIndex
CREATE INDEX "CompanyDistributorConnection_companyId_updatedAt_idx" ON "CompanyDistributorConnection"("companyId", "updatedAt");

-- CreateIndex
CREATE INDEX "CompanyDistributorConnection_distributorId_updatedAt_idx" ON "CompanyDistributorConnection"("distributorId", "updatedAt");

-- CreateIndex
CREATE INDEX "Category_organizationId_updatedAt_idx" ON "Category"("organizationId", "updatedAt");

-- CreateIndex
CREATE INDEX "UnitOfMeasurement_organizationId_updatedAt_idx" ON "UnitOfMeasurement"("organizationId", "updatedAt");

-- CreateIndex
CREATE INDEX "Product_organizationId_updatedAt_idx" ON "Product"("organizationId", "updatedAt");

-- CreateIndex
CREATE INDEX "ProductVariant_organizationId_updatedAt_idx" ON "ProductVariant"("organizationId", "updatedAt");

-- CreateIndex
CREATE INDEX "ProductShare_companyId_updatedAt_idx" ON "ProductShare"("companyId", "updatedAt");

-- CreateIndex
CREATE INDEX "ProductShare_distributorId_updatedAt_idx" ON "ProductShare"("distributorId", "updatedAt");

-- CreateIndex
CREATE INDEX "DistributorProductLink_companyId_updatedAt_idx" ON "DistributorProductLink"("companyId", "updatedAt");

-- CreateIndex
CREATE INDEX "DistributorProductLink_distributorId_updatedAt_idx" ON "DistributorProductLink"("distributorId", "updatedAt");

-- CreateIndex
CREATE INDEX "Batch_organizationId_updatedAt_idx" ON "Batch"("organizationId", "updatedAt");

-- CreateIndex
CREATE INDEX "Warehouse_organizationId_updatedAt_idx" ON "Warehouse"("organizationId", "updatedAt");

-- CreateIndex
CREATE INDEX "InventoryBalance_organizationId_updatedAt_idx" ON "InventoryBalance"("organizationId", "updatedAt");

-- CreateIndex
CREATE INDEX "StockMovement_organizationId_createdAt_idx" ON "StockMovement"("organizationId", "createdAt");

-- CreateIndex
CREATE INDEX "StockCount_organizationId_createdAt_idx" ON "StockCount"("organizationId", "createdAt");

-- CreateIndex
CREATE INDEX "StockAdjustmentRequest_organizationId_updatedAt_idx" ON "StockAdjustmentRequest"("organizationId", "updatedAt");

-- CreateIndex
CREATE INDEX "StockTransfer_organizationId_updatedAt_idx" ON "StockTransfer"("organizationId", "updatedAt");

-- CreateIndex
CREATE INDEX "Beat_organizationId_updatedAt_idx" ON "Beat"("organizationId", "updatedAt");

-- CreateIndex
CREATE INDEX "SalesmanProfile_organizationId_updatedAt_idx" ON "SalesmanProfile"("organizationId", "updatedAt");

-- CreateIndex
CREATE INDEX "Retailer_organizationId_updatedAt_idx" ON "Retailer"("organizationId", "updatedAt");

-- CreateIndex
CREATE INDEX "RetailerOrder_organizationId_updatedAt_idx" ON "RetailerOrder"("organizationId", "updatedAt");

-- CreateIndex
CREATE INDEX "Invoice_organizationId_updatedAt_idx" ON "Invoice"("organizationId", "updatedAt");

-- CreateIndex
CREATE INDEX "PurchaseOrder_buyerOrganizationId_updatedAt_idx" ON "PurchaseOrder"("buyerOrganizationId", "updatedAt");

-- CreateIndex
CREATE INDEX "PurchaseOrder_sellerOrganizationId_updatedAt_idx" ON "PurchaseOrder"("sellerOrganizationId", "updatedAt");

-- CreateIndex
CREATE INDEX "Dispatch_senderOrganizationId_updatedAt_idx" ON "Dispatch"("senderOrganizationId", "updatedAt");

-- CreateIndex
CREATE INDEX "Dispatch_receiverOrganizationId_updatedAt_idx" ON "Dispatch"("receiverOrganizationId", "updatedAt");

-- CreateIndex
CREATE INDEX "GoodsReceipt_receiverOrganizationId_updatedAt_idx" ON "GoodsReceipt"("receiverOrganizationId", "updatedAt");

-- CreateIndex
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");
