/**
 * Multi-Node FMCG Inventory & Stock Visibility System (Nepal)
 * Data Dictionary TypeScript Definitions
 * 
 * Strict mapping to the Data Dictionary specifications.
 */

// 1. Business
export interface Business {
  Business_ID: string; // PK: Unique identifier. Every tenant record points back to it
  Name: string; // Company name shown in the app and on reports
  PAN_VAT: string; // Tax registration number, stored for documents
  Currency: string; // Currency for prices, NPR by default
  Timezone: string; // Asia/Kathmandu. Decides what "today" means
  Created_At: string; // DateTime ISO
}

// 2. User
export type UserRole =
  | 'org_admin'
  | 'principal_manager'
  | 'area_manager'
  | 'distributor_owner'
  | 'distributor_staff'
  | 'distributor_salesman';

export type UserStatus = 'active' | 'disabled';

export interface User {
  User_ID: string; // PK
  First_Name: string;
  Last_Name: string;
  Email: string; // UK
  Role: UserRole | string;
  Status: UserStatus | string;
  Created_At: string; // DateTime ISO
  Business_ID: string; // FK
}

// 3. User Scope
export interface UserScope {
  Scope_ID: string; // PK
  User_ID: string; // FK
  Distributor_ID: string; // FK
  Location_ID?: string | null; // FK: Optional warehouse limit
}

// 4. Distributor
export type DistributorStatus = 'active' | 'inactive';

export interface Distributor {
  Distributor_ID: string; // PK
  Business_ID: string; // FK
  Code: string; // Short internal code used in imports and reports
  Name: string; // Name shown in screens and reports
  PAN_VAT: string; // Distributor's tax registration number
  Contact: string; // Phone or contact person for follow-up
  Status: DistributorStatus | string;
  Territory?: string; // Assigned FMCG sales territory
  Address?: string; // Registered office / commercial address
  Email?: string; // Billing / orders contact email
}

// 5. Location
export type LocationType =
  | 'central_warehouse'
  | 'depot'
  | 'distributor_warehouse'
  | 'in_transit';

export type LocationStatus = 'active' | 'inactive';

export interface Location {
  Location_ID: string; // PK
  Business_ID: string; // FK
  Distributor_ID?: string | null; // FK: Filled for distributor warehouse, empty for principal
  Code: string; // Short code for imports and reports
  Name: string; // Name shown in stock views
  Type: LocationType | string;
  Address: string; // Physical location description
  Status: LocationStatus | string;
  Is_System: boolean; // True for system-created in-transit location
  City?: string; // City / Municipality
  Capacity_Cases?: number; // Total physical storage capacity in wholesale cases
  Supervisor_Name?: string; // In-charge godown supervisor
  Supervisor_Contact?: string; // Contact number for dispatch/gate queries
}

// 5b. Category
export interface Category {
  Category_ID: string; // PK
  Business_ID: string; // FK
  Name: string; // e.g., "Instant Food", "Beverages"
  Code: string; // e.g., "INST-FOOD"
  Description?: string;
  Status: 'active' | 'inactive' | string;
  Product_Count?: number;
  Created_At: string; // DateTime ISO
}

// 6. Product
export type ProductStatus = 'draft' | 'active' | 'discontinued' | 'archived';

export interface Product {
  Product_ID: string; // PK
  Business_ID: string; // FK
  Category_ID?: string; // FK to Category entity
  Name: string; // Full product name shared by all its variants (e.g., Maggi Noodles)
  Brand: string; // Grouping reports by brand (e.g., Nestlé)
  Category: string; // Display name or fallback
  Tracks_Batch: boolean; // Turns on batch entry for every variant
  Tracks_Expiry: boolean; // Turns on expiry dates for every variant
  Status: ProductStatus | string;
  Created_At: string; // DateTime ISO
}

// 7. Product Variant (Sellable SKU)
export type VariantStatus = 'active' | 'discontinued' | 'archived';

export interface ProductVariant {
  Variant_ID: string; // PK
  Business_ID: string; // FK
  Product_ID: string; // FK: Which parent product this variant belongs to
  SKU_Code: string; // UK: Unique within business (e.g., MAG-MAS-70G)
  Variant_Name: string; // e.g., Masala 70g
  Size_Value?: number | null; // Optional pack size number, such as 70
  Size_Unit?: string | null; // Optional unit of pack size (e.g., g, ml, kg, L)
  Barcode?: string | null; // UK within business
  Base_Unit: string; // Unit stock is counted in (e.g., piece, packet)
  Shelf_Life_Days?: number | null; // Days from mfg to expiry
  MRP?: number | null; // Printed retail price
  Trade_Price?: number | null; // Price to distributor
  Tax_Code?: string | null; // Tax or HSN code
  Status: VariantStatus | string;
  Created_At: string; // DateTime ISO
}

// 8. Variant Unit (Packaging Hierarchy)
export interface VariantUnit {
  Unit_ID: string; // PK
  Variant_ID: string; // FK
  Unit_Name: string; // e.g., Case, Box, Carton
  Factor_To_Base: number; // e.g., 24 (1 Case = 24 Pieces)
}

// 9. Batch
export interface Batch {
  Batch_ID: string; // PK
  Business_ID: string; // FK
  Variant_ID: string; // FK
  Batch_Code: string; // Lot number printed on pack
  Mfg_Date: string; // Date (YYYY-MM-DD)
  Expiry_Date: string; // Date (YYYY-MM-DD)
}

// 10. Stock Movement (Immutable Ledger)
export type MovementType =
  | 'opening_balance'
  | 'dispatch'
  | 'receipt'
  | 'sale'
  | 'return'
  | 'damage'
  | 'adjustment'
  | 'reversal';

export interface StockMovement {
  Movement_ID: string; // PK
  Business_ID: string; // FK
  Variant_ID: string; // FK
  Batch_ID?: string | null; // FK: Required for batch-tracked items
  Quantity: number; // Positive decimal in base units
  From_Location_ID?: string | null; // FK: Empty when stock enters from outside
  To_Location_ID?: string | null; // FK: Empty when stock leaves (sale/damage)
  Movement_Type: MovementType | string;
  Movement_Date: string; // Business date (YYYY-MM-DD)
  Counterparty?: string | null; // Retailer name on sale (hidden from principal)
  Reference_No?: string | null; // Invoice or challan number
  Reason_Code?: string | null; // Reason for damages, returns, adjustments
  Transfer_ID?: string | null; // FK: Links dispatch/receipt to transfer
  Retailer_Order_ID?: string | null; // FK: Links sale to retailer order
  Reverses_Movement_ID?: string | null; // FK: Points to movement being corrected
  Idempotency_Key?: string | null; // Stops duplicate imports/sync
  Created_By: string; // FK
  Created_At: string; // DateTime ISO
}

// 11. Transfer (Two-Phase Dispatch & Receipt)
export type TransferStatus =
  | 'pending'
  | 'completed'
  | 'completed_with_exception'
  | 'cancelled';

export interface Transfer {
  Transfer_ID: string; // PK
  Business_ID: string; // FK
  From_Location_ID: string; // FK: Source location
  To_Location_ID: string; // FK: Destination location
  Distributor_Order_ID?: string | null; // FK: Fulfilled order if any
  Reference_No: string; // Challan / Vehicle slip / Dispatch No
  Status: TransferStatus | string;
  Dispatched_At: string; // DateTime ISO: Starts in-transit clock
  Completed_At?: string | null; // DateTime ISO
  Created_By: string; // FK
}

// 12. Transfer Line
export type ExceptionReason =
  | 'short_received'
  | 'damaged_in_transit'
  | 'wrong_item';

export interface TransferLine {
  Transfer_Line_ID: string; // PK
  Transfer_ID: string; // FK
  Variant_ID: string; // FK
  Batch_ID?: string | null; // FK
  Dispatched_Qty: number; // Base units sent
  Received_Qty?: number | null; // Base units acknowledged
  Exception_Qty?: number | null; // Recorded discrepancy (Dispatched = Received + Exception)
  Exception_Reason?: ExceptionReason | string | null;
}

// 13. Stock Count (Closing Snapshot)
export interface StockCount {
  Count_ID: string; // PK
  Business_ID: string; // FK
  Location_ID: string; // FK
  Variant_ID: string; // FK
  Batch_ID?: string | null; // FK
  As_Of: string; // Date (YYYY-MM-DD)
  Quantity: number; // Counted in base units
  Created_By: string; // FK
  Created_At: string; // DateTime ISO
}

// 14. Adjustment Request
export type AdjustmentStatus = 'pending' | 'approved' | 'rejected';
export type AdjustmentDirection = 'add' | 'remove';

export interface AdjustmentRequest {
  Request_ID: string; // PK
  Business_ID: string; // FK
  Location_ID: string; // FK
  Variant_ID: string; // FK
  Batch_ID?: string | null; // FK
  Direction: AdjustmentDirection | string;
  Quantity: number; // Base units
  Reason_Code: string;
  Status: AdjustmentStatus | string;
  Requested_By: string; // FK
  Decided_By?: string | null; // FK
  Decided_At?: string | null; // DateTime ISO
  Movement_ID?: string | null; // FK: Populated upon approval
}

// 15. Distributor Order (Primary Sales Order)
export type DistributorOrderStatus =
  | 'submitted'
  | 'approved'
  | 'rejected'
  | 'partly_dispatched'
  | 'dispatched'
  | 'completed'
  | 'cancelled';

export interface DistributorOrder {
  Distributor_Order_ID: string; // PK
  Business_ID: string; // FK
  Distributor_ID: string; // FK
  Status: DistributorOrderStatus | string;
  Requested_Date: string; // Date (YYYY-MM-DD)
  Rejection_Reason?: string | null;
  Linked_Transfer_ID?: string | null;
  Created_By: string; // FK
  Created_At: string; // DateTime ISO
}

// 16. Distributor Order Line
export interface DistributorOrderLine {
  Order_Line_ID: string; // PK
  Distributor_Order_ID: string; // FK
  Variant_ID: string; // FK
  Ordered_Qty: number; // Base units
}

// 17. Retailer
export interface Retailer {
  Retailer_ID: string; // PK
  Business_ID: string; // FK
  Distributor_ID: string; // FK
  Code: string;
  Name: string;
  Proprietor?: string;
  Phone: string;
  Area: string;
  Beat?: string;
  Address: string;
  Landmark?: string;
  PAN_VAT?: string;
  Total_Orders?: number;
  Created_At?: string;
  Status: 'active' | 'inactive' | string;
}

// 18. Retailer Order
export type RetailerOrderStatus =
  | 'new'
  | 'partly_invoiced'
  | 'invoiced'
  | 'cancelled';

export interface RetailerOrder {
  Retailer_Order_ID: string; // PK
  Business_ID: string; // FK
  Distributor_ID: string; // FK
  Retailer_ID: string; // FK
  Salesman_ID: string; // FK
  Order_Date: string; // Date
  Status: RetailerOrderStatus | string;
  Created_At: string; // DateTime ISO
}

// 19. Retailer Order Line
export interface RetailerOrderLine {
  Order_Line_ID: string; // PK
  Retailer_Order_ID: string; // FK
  Variant_ID: string; // FK
  Ordered_Qty: number;
  Invoiced_Qty?: number | null;
}

// UI & Aggregated Types for Frontend Views
export interface ProductWithVariants extends Product {
  variants: (ProductVariant & {
    units?: VariantUnit[];
    batches?: Batch[];
  })[];
}

export interface NodeStockBreakdown {
  locationId: string;
  locationName: string;
  locationCode: string;
  locationType: "central_warehouse" | "depot" | "distributor_warehouse" | "in_transit";
  operatingEntity: string;
  city: string;
  quantity: number; // in base units
  reservedQuantity?: number; // in base units
  availableQuantity?: number; // in base units
  cases: number; // in cases
  reorderCases: number;
  status: "available" | "low_stock" | "out_of_stock" | "in_transit";
}

export interface InventoryLedgerRow {
  variantId: string;
  skuCode: string;
  productName: string;
  variantName: string;
  brand: string;
  category: string;
  baseUnit: string;
  caseFactor: number;
  caseUnitName: string;
  centralQty: number;
  depotQty: number;
  inTransitQty: number;
  distributorQuantities: Record<string, number>; // distributorId -> qty
  totalQty: number;
  reservedQty?: number;
  availableQty?: number;
  unitCost?: number | null;
  mrp?: number | null;
  reorderPointCases?: number;
  primaryLocation?: string;
  status?: "available" | "low_stock" | "out_of_stock";
  nodeStocks?: NodeStockBreakdown[];
  stockedNodeCount?: number;
  totalNodeCount?: number;
  hasLocalizedStockout?: boolean;
  hasLocalizedLowStock?: boolean;
  tracksBatch: boolean;
  tracksExpiry: boolean;
}

export interface OpeningStockInput {
  variantId: string;
  skuCode: string;
  variantName: string;
  locationId: string;
  locationName: string;
  batchCode: string;
  mfgDate: string;
  expiryDate: string;
  cases: number;
  quantityBase: number;
  reorderLevelCases?: number | null;
  referenceNo: string;
  remarks?: string;
}

// Phase 4 Dashboard & Report Aggregated Types
export interface SalesComparisonData {
  period: string; // e.g. "Jun 2026", "Jul 2026", etc.
  primaryValue: number; // In NPR
  secondaryValue: number; // In NPR
  primaryCases: number;
  secondaryCases: number;
  varianceRate: number; // Percentage
}

export interface LowStockAlert {
  variantId: string;
  skuCode: string;
  productName: string;
  variantName: string;
  locationId: string;
  locationName: string;
  currentStockBase: number;
  minThresholdBase: number;
  deficitBase: number;
  caseFactor: number;
  caseUnit: string;
  baseUnit: string;
  severity: "critical" | "warning";
  reorderSuggestionCases: number;
}

export interface ExpiryRiskItem {
  batchId: string;
  batchCode: string;
  variantId: string;
  skuCode: string;
  productName: string;
  variantName: string;
  locationName: string;
  mfgDate: string;
  expiryDate: string;
  daysRemaining: number;
  quantityBase: number;
  caseFactor: number;
  caseUnit: string;
  baseUnit: string;
  unitTradePrice: number;
  totalRiskValueNPR: number;
  riskLevel: "critical" | "warning" | "safe";
}

export interface DistributorPerformance {
  distributorId: string;
  distributorName: string;
  distributorCode: string;
  region: string;
  panVat: string;
  primaryCases: number;
  primaryValueNPR: number;
  secondaryCases: number;
  secondaryValueNPR: number;
  inventoryCases: number;
  sellThroughRate: number; // %
  stockCoverDays: number;
  healthStatus: "Healthy" | "Overstocked" | "Understocked";
}

// Distributor Inbound Receipt (Goods Receipt Note - GRN)
export interface DistributorReceiptLine {
  Variant_ID: string;
  Variant_Name: string;
  SKU_Code: string;
  Batch_Code: string;
  Dispatched_Cases: number;
  Received_Cases?: number;
  Exception_Cases?: number;
  Exception_Reason?: "damaged_in_transit" | "short_delivery" | "short_delivered" | "wrong_item" | "packaging_leakage" | null;
}

export interface DistributorReceipt {
  Receipt_ID: string;
  Transfer_ID: string;
  Reference_No: string; // e.g. "DC-2026-00898"
  From_Location_Name: string;
  From_City: string;
  Dispatched_Date: string;
  Received_Date?: string | null;
  Vehicle_No: string;
  Driver_Name: string;
  Driver_Phone: string;
  Status: "in_transit" | "completed" | "exception";
  Total_Cases: number;
  SKU_Count: number;
  Items: DistributorReceiptLine[];
}

export interface DistributorPrimaryOrderView {
  orderId: string;
  orderNumber: string;
  orderDate: string;
  requiredDeliveryDate?: string;
  destinationWarehouse?: string;
  remarks?: string;
  skuCount: number;
  totalCases: number;
  orderValueNPR: number;
  status: "submitted" | "approved" | "dispatched" | "completed" | "rejected";
  linkedTransferId?: string | null;
  items: {
    variantId: string;
    variantName: string;
    skuCode: string;
    cases: number;
    unitPriceNPR: number;
  }[];
}

export interface DistributorGodownStockItem {
  variantId: string;
  skuCode: string;
  variantName: string;
  brand: string;
  category: string;
  caseUnitName: string;
  caseFactor: number;
  baseUnit: string;
  cases: number;
  quantityBase: number;
  batchCode: string;
  batchCount?: number;
  tracksBatch?: boolean;
  tracksExpiry?: boolean;
  mfgDate: string;
  expiryDate: string;
  reorderLevelCases: number;
  status: "healthy" | "low_stock" | "out_of_stock";
  warehouseId?: string;
  warehouseName?: string;
  warehouseCode?: string;
  ratePerCase?: number;
  lastUpdated?: string;
}

// Distributor Secondary Sale / Retailer Invoice
export interface SecondaryInvoiceLine {
  Variant_ID: string;
  Variant_Name: string;
  SKU_Code: string;
  Batch_Code: string;
  Cases: number;
  Base_Qty: number;
  Unit_Price_NPR: number;
  Line_Total_NPR: number;
}

export interface SecondaryInvoice {
  Invoice_ID: string;
  Invoice_No: string; // e.g. "INV-2026-00341"
  Invoice_Date: string;
  Retailer_ID: string;
  Retailer_Name: string;
  Retailer_Code: string;
  Beat: string;
  Total_Cases: number;
  SKU_Count: number;
  Total_Amount_NPR: number;
  Status: "invoiced"; // Strictly "Invoiced" as required
  Lines: SecondaryInvoiceLine[];
}

// Field Salesman Retailer Order (Awaiting Billing & Dispatch)
export interface FieldRetailerOrderItem {
  variantId: string;
  variantName: string;
  skuCode: string;
  cases: number;
  unitPriceNPR: number;
}

export interface FieldRetailerOrder {
  id: string; // e.g. "ro-101"
  orderNumber: string; // e.g. "RO-2026-101"
  retailerId: string;
  retailerName: string;
  retailerCode: string;
  route: string;
  salesmanName: string;
  salesmanPhone?: string;
  orderDate: string; // e.g. "2026-11-25"
  volumeCases: number;
  status: "pending_billing" | "billed" | "cancelled";
  items: FieldRetailerOrderItem[];
}


