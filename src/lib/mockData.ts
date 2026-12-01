import {
  Business,
  User,
  Category,
  Distributor,
  Location,
  Product,
  ProductVariant,
  VariantUnit,
  Batch,
  StockMovement,
  Transfer,
  TransferLine,
  DistributorOrder,
  DistributorOrderLine,
  Retailer,
  DistributorReceipt,
  DistributorReceiptLine,
  SecondaryInvoice,
  SecondaryInvoiceLine,
  InventoryLedgerRow,
  NodeStockBreakdown,
  SalesComparisonData,
  LowStockAlert,
  ExpiryRiskItem,
  DistributorPerformance,
  FieldRetailerOrder,
} from "@/types";

export const MOCK_BUSINESS: Business = {
  Business_ID: "bus-001",
  Name: "Himalayan Consumer Goods Ltd.",
  PAN_VAT: "601928374",
  Currency: "NPR",
  Timezone: "Asia/Kathmandu",
  Created_At: "2026-01-15T08:00:00Z",
};

export const MOCK_USERS: User[] = [
  {
    User_ID: "usr-001",
    First_Name: "Susma",
    Last_Name: "Syangdan",
    Email: "susma.syangdan@himalayanfmcg.com.np",
    Role: "principal_admin",
    Status: "active",
    Created_At: "2026-01-15T09:00:00Z",
    Business_ID: "bus-001",
  },
  {
    User_ID: "usr-002",
    First_Name: "Ramesh",
    Last_Name: "Shrestha",
    Email: "ramesh.shrestha@himalayanfmcg.com.np",
    Role: "principal_manager",
    Status: "active",
    Created_At: "2026-01-20T10:00:00Z",
    Business_ID: "bus-001",
  },
  {
    User_ID: "usr-003",
    First_Name: "Binod",
    Last_Name: "Adhikari",
    Email: "binod@ktmsuppliers.com.np",
    Role: "distributor_owner",
    Status: "active",
    Created_At: "2026-02-01T11:00:00Z",
    Business_ID: "bus-001",
  },
  {
    User_ID: "usr-004",
    First_Name: "Suman",
    Last_Name: "Thapa",
    Email: "suman.thapa@pokharadist.com.np",
    Role: "distributor_staff",
    Status: "active",
    Created_At: "2026-02-05T08:30:00Z",
    Business_ID: "bus-001",
  },
  {
    User_ID: "usr-005",
    First_Name: "Bikash",
    Last_Name: "Gurung",
    Email: "bikash.sales@ktmsuppliers.com.np",
    Role: "distributor_salesman",
    Status: "active",
    Created_At: "2026-02-10T09:15:00Z",
    Business_ID: "bus-001",
  },
];

// At least 5 Distributors
export const MOCK_DISTRIBUTORS: Distributor[] = [
  {
    Distributor_ID: "dist-001",
    Business_ID: "bus-001",
    Code: "KTM-DIST-01",
    Name: "Kathmandu Suppliers Pvt. Ltd.",
    PAN_VAT: "302194821",
    Contact: "+977-1-4261890 / Binod Adhikari",
    Status: "active",
    Territory: "Kathmandu Valley",
    Address: "Teku, Ward 12, Kathmandu",
    Email: "orders@ktmsuppliers.com.np",
  },
  {
    Distributor_ID: "dist-002",
    Business_ID: "bus-001",
    Code: "PKR-DIST-02",
    Name: "Pokhara Trade & Distribution",
    PAN_VAT: "301889211",
    Contact: "+977-61-532109 / Rajesh Sharma",
    Status: "active",
    Territory: "Gandaki & Western",
    Address: "Kundahar Industrial Estate, Pokhara",
    Email: "billing@pokharatrade.com",
  },
  {
    Distributor_ID: "dist-003",
    Business_ID: "bus-001",
    Code: "BRG-DIST-03",
    Name: "Birgunj Logistics & FMCG",
    PAN_VAT: "304551982",
    Contact: "+977-51-524890 / Anil Gupta",
    Status: "active",
    Territory: "Madhesh (Birgunj Hub)",
    Address: "Main Road, Sirsiya, Birgunj",
    Email: "anil.gupta@birgunjfmcg.np",
  },
  {
    Distributor_ID: "dist-004",
    Business_ID: "bus-001",
    Code: "BTW-DIST-04",
    Name: "Butwal Commercial House",
    PAN_VAT: "303221945",
    Contact: "+977-71-540122 / Deepak Pandey",
    Status: "active",
    Territory: "Lumbini & Terai",
    Address: "Traffic Chowk, Ward 4, Butwal",
    Email: "accounts@butwalcommercial.com",
  },
  {
    Distributor_ID: "dist-005",
    Business_ID: "bus-001",
    Code: "ITH-DIST-05",
    Name: "Itahari Central Distributors",
    PAN_VAT: "305118920",
    Contact: "+977-25-581290 / Sunita Chaudhary",
    Status: "active",
    Territory: "Koshi (Eastern Hub)",
    Address: "Dharan Road, Ward 2, Itahari",
    Email: "itahari.dist@gmail.com",
  },
];

// Master Data Storage Facilities (Facility Registry)
export const MOCK_LOCATIONS: Location[] = [
  {
    Location_ID: "loc-cen-01",
    Business_ID: "bus-001",
    Distributor_ID: null,
    Code: "WH-CEN-01",
    Name: "Birgunj Central Warehouse",
    Type: "central_warehouse",
    Address: "Dryport Corridor",
    Status: "active",
    Is_System: false,
    City: "Birgunj",
    Capacity_Cases: 50000,
    Supervisor_Name: "Sanjay Yadav",
    Supervisor_Contact: "+977-9845012345",
  },
  {
    Location_ID: "loc-dep-01",
    Business_ID: "bus-001",
    Distributor_ID: null,
    Code: "WH-DEP-01",
    Name: "Kathmandu Regional Warehouse",
    Type: "depot",
    Address: "Balaju Industrial Area",
    Status: "active",
    Is_System: false,
    City: "Kathmandu",
    Capacity_Cases: 25000,
    Supervisor_Name: "Narayan Thapa",
    Supervisor_Contact: "+977-9851023456",
  },
  {
    Location_ID: "loc-dwh-01",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "WH-DWH-01",
    Name: "Kathmandu Suppliers Warehouse",
    Type: "distributor_warehouse",
    Address: "Teku Godown",
    Status: "active",
    Is_System: false,
    City: "Kathmandu",
    Capacity_Cases: 15000,
    Supervisor_Name: "Ramesh Maharjan",
    Supervisor_Contact: "+977-9841034567",
  },
  {
    Location_ID: "loc-dwh-02",
    Business_ID: "bus-001",
    Distributor_ID: "dist-002",
    Code: "WH-DWH-02",
    Name: "Pokhara Trade Warehouse",
    Type: "distributor_warehouse",
    Address: "Pokhara",
    Status: "active",
    Is_System: false,
    City: "Pokhara",
    Capacity_Cases: 10000,
    Supervisor_Name: "Santosh Poudel",
    Supervisor_Contact: "+977-9856045678",
  },
];

// Categories
export const MOCK_CATEGORIES: Category[] = [
  {
    Category_ID: "cat-001",
    Business_ID: "bus-001",
    Name: "Instant Food",
    Code: "INST-FOOD",
    Description: "Packaged noodles, instant snacks, soups, and ready-to-eat foodstuffs",
    Status: "active",
    Product_Count: 2,
    Created_At: "2026-01-10T08:00:00Z",
  },
  {
    Category_ID: "cat-002",
    Business_ID: "bus-001",
    Name: "Beverages",
    Code: "BEV",
    Description: "Instant coffee blends, premium tea, dairy drinks, and fruit juices",
    Status: "active",
    Product_Count: 1,
    Created_At: "2026-01-10T08:30:00Z",
  },
  {
    Category_ID: "cat-003",
    Business_ID: "bus-001",
    Name: "Confectionery & Biscuits",
    Code: "CONF-BISC",
    Description: "Chocolates, cream biscuits, glucose cookies, and wafer snacks",
    Status: "active",
    Product_Count: 0,
    Created_At: "2026-01-11T09:00:00Z",
  },
  {
    Category_ID: "cat-004",
    Business_ID: "bus-001",
    Name: "Spices & Culinary",
    Code: "SPICE-CUL",
    Description: "Ground spices, seasoning mixes, cooking pastes, and table sauces",
    Status: "active",
    Product_Count: 0,
    Created_At: "2026-01-12T10:00:00Z",
  },
  {
    Category_ID: "cat-005",
    Business_ID: "bus-001",
    Name: "Personal & Home Care",
    Code: "PERS-HOME",
    Description: "Soaps, detergents, dishwashing bars, and household hygiene essentials",
    Status: "active",
    Product_Count: 0,
    Created_At: "2026-01-12T11:00:00Z",
  },
];

// Products
export const MOCK_PRODUCTS: Product[] = [
  {
    Product_ID: "prod-001",
    Business_ID: "bus-001",
    Category_ID: "cat-001",
    Name: "Maggi 2-Minute Noodles",
    Brand: "Nestlé",
    Category: "Instant Food",
    Tracks_Batch: true,
    Tracks_Expiry: true,
    Status: "active",
    Created_At: "2026-01-16T10:00:00Z",
  },
  {
    Product_ID: "prod-002",
    Business_ID: "bus-001",
    Category_ID: "cat-002",
    Name: "Bru Instant Coffee",
    Brand: "Hindustan Unilever",
    Category: "Beverages",
    Tracks_Batch: true,
    Tracks_Expiry: true,
    Status: "active",
    Created_At: "2026-01-16T11:00:00Z",
  },
  {
    Product_ID: "prod-003",
    Business_ID: "bus-001",
    Category_ID: "cat-001",
    Name: "Wai Wai Quick Noodles",
    Brand: "CG Foods",
    Category: "Instant Food",
    Tracks_Batch: true,
    Tracks_Expiry: true,
    Status: "active",
    Created_At: "2026-01-18T10:30:00Z",
  },
  {
    Product_ID: "prod-004",
    Business_ID: "bus-001",
    Category_ID: "cat-003",
    Name: "Parle-G Glucose Biscuits",
    Brand: "Parle",
    Category: "Snacks & Confectionery",
    Tracks_Batch: true,
    Tracks_Expiry: true,
    Status: "active",
    Created_At: "2026-01-19T09:00:00Z",
  },
  {
    Product_ID: "prod-005",
    Business_ID: "bus-001",
    Category_ID: "cat-003",
    Name: "Britannia Good Day Butter",
    Brand: "Britannia",
    Category: "Snacks & Confectionery",
    Tracks_Batch: true,
    Tracks_Expiry: true,
    Status: "active",
    Created_At: "2026-01-19T09:30:00Z",
  },
  {
    Product_ID: "prod-006",
    Business_ID: "bus-001",
    Category_ID: "cat-005",
    Name: "Sunsilk Black Shine Shampoo",
    Brand: "Unilever Nepal",
    Category: "Personal Care",
    Tracks_Batch: true,
    Tracks_Expiry: true,
    Status: "active",
    Created_At: "2026-01-20T10:00:00Z",
  },
  {
    Product_ID: "prod-007",
    Business_ID: "bus-001",
    Category_ID: "cat-004",
    Name: "DDC Pure Cow Ghee",
    Brand: "Dairy Development Corp",
    Category: "Dairy & Edible Oils",
    Tracks_Batch: true,
    Tracks_Expiry: true,
    Status: "active",
    Created_At: "2026-01-20T10:30:00Z",
  },
  {
    Product_ID: "prod-008",
    Business_ID: "bus-001",
    Category_ID: "cat-002",
    Name: "Tokla CTC Gold Tea",
    Brand: "Nepal Tea Corp",
    Category: "Beverages",
    Tracks_Batch: true,
    Tracks_Expiry: true,
    Status: "active",
    Created_At: "2026-01-21T11:00:00Z",
  },
  {
    Product_ID: "prod-009",
    Business_ID: "bus-001",
    Category_ID: "cat-001",
    Name: "Wai Wai Quick Veg",
    Brand: "CG Foods",
    Category: "Instant Food",
    Tracks_Batch: true,
    Tracks_Expiry: true,
    Status: "active",
    Created_At: "2026-01-21T11:30:00Z",
  },
  {
    Product_ID: "prod-010",
    Business_ID: "bus-001",
    Category_ID: "cat-002",
    Name: "Nescafé Classic Instant Coffee",
    Brand: "Nestlé",
    Category: "Beverages",
    Tracks_Batch: true,
    Tracks_Expiry: true,
    Status: "active",
    Created_At: "2026-01-22T08:00:00Z",
  },
];

// Product Variants (SKUs)
export const MOCK_VARIANTS: ProductVariant[] = [
  {
    Variant_ID: "var-001",
    Business_ID: "bus-001",
    Product_ID: "prod-001",
    SKU_Code: "MAG-MAS-70G",
    Variant_Name: "Maggi Masala 70g",
    Size_Value: 70,
    Size_Unit: "g",
    Barcode: "8901058852319",
    Base_Unit: "piece",
    Shelf_Life_Days: 270,
    MRP: 30,
    Trade_Price: 25,
    Tax_Code: "1902.30",
    Status: "active",
    Created_At: "2026-01-16T10:30:00Z",
  },
  {
    Variant_ID: "var-002",
    Business_ID: "bus-001",
    Product_ID: "prod-001",
    SKU_Code: "MAG-MAS-140G",
    Variant_Name: "Maggi Masala 140g Special",
    Size_Value: 140,
    Size_Unit: "g",
    Barcode: "8901058852326",
    Base_Unit: "piece",
    Shelf_Life_Days: 270,
    MRP: 55,
    Trade_Price: 46,
    Tax_Code: "1902.30",
    Status: "active",
    Created_At: "2026-01-16T10:35:00Z",
  },
  {
    Variant_ID: "var-003",
    Business_ID: "bus-001",
    Product_ID: "prod-002",
    SKU_Code: "BRU-INST-50G",
    Variant_Name: "Bru Instant 50g Pouch",
    Size_Value: 50,
    Size_Unit: "g",
    Barcode: "8901030381042",
    Base_Unit: "pouch",
    Shelf_Life_Days: 540,
    MRP: 120,
    Trade_Price: 100,
    Tax_Code: "2101.11",
    Status: "active",
    Created_At: "2026-01-16T11:15:00Z",
  },
  {
    Variant_ID: "var-004",
    Business_ID: "bus-001",
    Product_ID: "prod-002",
    SKU_Code: "BRU-INST-100G",
    Variant_Name: "Bru Instant 100g Glass Jar",
    Size_Value: 100,
    Size_Unit: "g",
    Barcode: "8901030381059",
    Base_Unit: "jar",
    Shelf_Life_Days: 540,
    MRP: 230,
    Trade_Price: 195,
    Tax_Code: "2101.11",
    Status: "active",
    Created_At: "2026-01-16T11:20:00Z",
  },
  {
    Variant_ID: "var-005",
    Business_ID: "bus-001",
    Product_ID: "prod-003",
    SKU_Code: "WAI-CHK-75G",
    Variant_Name: "Wai Wai Chicken 75g",
    Size_Value: 75,
    Size_Unit: "g",
    Barcode: "8901058001113",
    Base_Unit: "piece",
    Shelf_Life_Days: 360,
    MRP: 25,
    Trade_Price: 20,
    Tax_Code: "1902.30",
    Status: "active",
    Created_At: "2026-01-18T11:00:00Z",
  },
  {
    Variant_ID: "var-006",
    Business_ID: "bus-001",
    Product_ID: "prod-004",
    SKU_Code: "PAR-GLU-250G",
    Variant_Name: "Parle-G Glucose Biscuits 250g",
    Size_Value: 250,
    Size_Unit: "g",
    Barcode: "8901719101014",
    Base_Unit: "pack",
    Shelf_Life_Days: 180,
    MRP: 42,
    Trade_Price: 35,
    Tax_Code: "1905.31",
    Status: "active",
    Created_At: "2026-01-19T09:15:00Z",
  },
  {
    Variant_ID: "var-007",
    Business_ID: "bus-001",
    Product_ID: "prod-005",
    SKU_Code: "BRI-GOO-200G",
    Variant_Name: "Britannia Good Day Butter 200g",
    Size_Value: 200,
    Size_Unit: "g",
    Barcode: "8901063142010",
    Base_Unit: "pack",
    Shelf_Life_Days: 240,
    MRP: 78,
    Trade_Price: 65,
    Tax_Code: "1905.31",
    Status: "active",
    Created_At: "2026-01-19T09:45:00Z",
  },
  {
    Variant_ID: "var-008",
    Business_ID: "bus-001",
    Product_ID: "prod-006",
    SKU_Code: "SUN-SHP-180ML",
    Variant_Name: "Sunsilk Black Shine Shampoo 180ml",
    Size_Value: 180,
    Size_Unit: "ml",
    Barcode: "8901030612016",
    Base_Unit: "bottle",
    Shelf_Life_Days: 720,
    MRP: 225,
    Trade_Price: 190,
    Tax_Code: "3305.10",
    Status: "active",
    Created_At: "2026-01-20T10:15:00Z",
  },
  {
    Variant_ID: "var-009",
    Business_ID: "bus-001",
    Product_ID: "prod-007",
    SKU_Code: "DDC-GHE-1LTR",
    Variant_Name: "DDC Pure Cow Ghee 1L Tin",
    Size_Value: 1000,
    Size_Unit: "ml",
    Barcode: "8908001230018",
    Base_Unit: "tin",
    Shelf_Life_Days: 360,
    MRP: 1300,
    Trade_Price: 1150,
    Tax_Code: "0405.90",
    Status: "active",
    Created_At: "2026-01-20T10:45:00Z",
  },
  {
    Variant_ID: "var-010",
    Business_ID: "bus-001",
    Product_ID: "prod-008",
    SKU_Code: "TOK-TEA-500G",
    Variant_Name: "Tokla CTC Gold Tea 500g",
    Size_Value: 500,
    Size_Unit: "g",
    Barcode: "8906002140012",
    Base_Unit: "pack",
    Shelf_Life_Days: 360,
    MRP: 310,
    Trade_Price: 260,
    Tax_Code: "0902.30",
    Status: "active",
    Created_At: "2026-01-21T11:15:00Z",
  },
  {
    Variant_ID: "var-011",
    Business_ID: "bus-001",
    Product_ID: "prod-009",
    SKU_Code: "WAI-VEG-75G",
    Variant_Name: "Wai Wai Quick Veg 75g",
    Size_Value: 75,
    Size_Unit: "g",
    Barcode: "8901058001120",
    Base_Unit: "piece",
    Shelf_Life_Days: 360,
    MRP: 25,
    Trade_Price: 20,
    Tax_Code: "1902.30",
    Status: "active",
    Created_At: "2026-01-21T11:45:00Z",
  },
  {
    Variant_ID: "var-012",
    Business_ID: "bus-001",
    Product_ID: "prod-010",
    SKU_Code: "NES-CLA-50G",
    Variant_Name: "Nescafé Classic Instant Coffee 50g",
    Size_Value: 50,
    Size_Unit: "g",
    Barcode: "8901058863018",
    Base_Unit: "jar",
    Shelf_Life_Days: 540,
    MRP: 230,
    Trade_Price: 195,
    Tax_Code: "2101.11",
    Status: "active",
    Created_At: "2026-01-22T08:30:00Z",
  },
];

// Packaging conversion units (e.g. 1 Case = 24 Pieces)
export const MOCK_VARIANT_UNITS: VariantUnit[] = [
  {
    Unit_ID: "unit-001",
    Variant_ID: "var-001",
    Unit_Name: "Case",
    Factor_To_Base: 24, // 1 Case = 24 Pieces
  },
  {
    Unit_ID: "unit-002",
    Variant_ID: "var-002",
    Unit_Name: "Case",
    Factor_To_Base: 24, // 1 Case = 24 Pieces
  },
  {
    Unit_ID: "unit-003",
    Variant_ID: "var-003",
    Unit_Name: "Case",
    Factor_To_Base: 40, // 1 Case = 40 Pouches
  },
  {
    Unit_ID: "unit-004",
    Variant_ID: "var-004",
    Unit_Name: "Case",
    Factor_To_Base: 24, // 1 Case = 24 Jars
  },
  {
    Unit_ID: "unit-005",
    Variant_ID: "var-005",
    Unit_Name: "Case",
    Factor_To_Base: 30, // 1 Case = 30 Pieces
  },
  {
    Unit_ID: "unit-006",
    Variant_ID: "var-006",
    Unit_Name: "Case",
    Factor_To_Base: 48, // 1 Case = 48 Packs
  },
  {
    Unit_ID: "unit-007",
    Variant_ID: "var-007",
    Unit_Name: "Case",
    Factor_To_Base: 36, // 1 Case = 36 Packs
  },
  {
    Unit_ID: "unit-008",
    Variant_ID: "var-008",
    Unit_Name: "Case",
    Factor_To_Base: 36, // 1 Case = 36 Bottles
  },
  {
    Unit_ID: "unit-009",
    Variant_ID: "var-009",
    Unit_Name: "Case",
    Factor_To_Base: 12, // 1 Case = 12 Tins
  },
  {
    Unit_ID: "unit-010",
    Variant_ID: "var-010",
    Unit_Name: "Case",
    Factor_To_Base: 20, // 1 Case = 20 Packs
  },
  {
    Unit_ID: "unit-011",
    Variant_ID: "var-011",
    Unit_Name: "Case",
    Factor_To_Base: 30, // 1 Case = 30 Pieces
  },
  {
    Unit_ID: "unit-012",
    Variant_ID: "var-012",
    Unit_Name: "Case",
    Factor_To_Base: 24, // 1 Case = 24 Jars
  },
];

// Production Batches
export const MOCK_BATCHES: Batch[] = [
  {
    Batch_ID: "bat-001",
    Business_ID: "bus-001",
    Variant_ID: "var-001",
    Batch_Code: "BN-MAG-2601",
    Mfg_Date: "2026-01-10",
    Expiry_Date: "2026-10-10",
  },
  {
    Batch_ID: "bat-002",
    Business_ID: "bus-001",
    Variant_ID: "var-001",
    Batch_Code: "BN-MAG-2602",
    Mfg_Date: "2026-02-01",
    Expiry_Date: "2026-11-01",
  },
  {
    Batch_ID: "bat-003",
    Business_ID: "bus-001",
    Variant_ID: "var-003",
    Batch_Code: "BN-BRU-2511",
    Mfg_Date: "2025-11-15",
    Expiry_Date: "2026-12-15", // Expiring within ~30 days relative to late 2026
  },
  {
    Batch_ID: "bat-004",
    Business_ID: "bus-001",
    Variant_ID: "var-005",
    Batch_Code: "BN-WAI-2601",
    Mfg_Date: "2026-01-05",
    Expiry_Date: "2027-01-05",
  },
];

// Transfers
export const MOCK_TRANSFERS: Transfer[] = [
  {
    Transfer_ID: "trf-001",
    Business_ID: "bus-001",
    From_Location_ID: "loc-cen-01", // Central Birgunj
    To_Location_ID: "loc-dep-01", // KTM Depot
    Distributor_Order_ID: null,
    Reference_No: "CH-2026-00412",
    Status: "completed",
    Dispatched_At: "2026-11-10T08:00:00Z",
    Completed_At: "2026-11-11T14:30:00Z",
    Created_By: "usr-002",
  },
  {
    Transfer_ID: "trf-002",
    Business_ID: "bus-001",
    From_Location_ID: "loc-dep-01", // KTM Depot
    To_Location_ID: "loc-dwh-01", // KTM Suppliers
    Distributor_Order_ID: "ord-001",
    Reference_No: "DC-2026-00891",
    Status: "completed",
    Dispatched_At: "2026-11-12T09:00:00Z",
    Completed_At: "2026-11-12T16:00:00Z",
    Created_By: "usr-002",
  },
  {
    Transfer_ID: "trf-003",
    Business_ID: "bus-001",
    From_Location_ID: "loc-dep-01", // KTM Depot
    To_Location_ID: "loc-dwh-02", // Pokhara Trade Godown
    Distributor_Order_ID: "ord-002",
    Reference_No: "DC-2026-00898",
    Status: "pending", // Currently in transit!
    Dispatched_At: "2026-11-14T07:30:00Z", // 4 days ago -> Aging alert (> 3 days)
    Completed_At: null,
    Created_By: "usr-002",
  },
  {
    Transfer_ID: "trf-004",
    Business_ID: "bus-001",
    From_Location_ID: "loc-cen-01",
    To_Location_ID: "loc-dep-01",
    Distributor_Order_ID: null,
    Reference_No: "CH-2026-00455",
    Status: "completed_with_exception",
    Dispatched_At: "2026-11-08T10:00:00Z",
    Completed_At: "2026-11-09T18:00:00Z",
    Created_By: "usr-002",
  },
  {
    Transfer_ID: "trf-005",
    Business_ID: "bus-001",
    From_Location_ID: "loc-cen-01", // Central Birgunj
    To_Location_ID: "loc-dep-01", // KTM Regional Warehouse
    Distributor_Order_ID: null,
    Reference_No: "CH-2026-00501",
    Status: "pending",
    Dispatched_At: "2026-11-18T09:30:00Z",
    Completed_At: null,
    Created_By: "usr-002",
  },
  {
    Transfer_ID: "trf-006",
    Business_ID: "bus-001",
    From_Location_ID: "loc-dep-01", // KTM Depot
    To_Location_ID: "loc-dwh-01", // KTM Suppliers
    Distributor_Order_ID: "ord-007",
    Reference_No: "DC-2026-00912",
    Status: "completed",
    Dispatched_At: "2026-11-15T08:00:00Z",
    Completed_At: "2026-11-16T14:20:00Z",
    Created_By: "usr-002",
  },
  {
    Transfer_ID: "trf-007",
    Business_ID: "bus-001",
    From_Location_ID: "loc-cen-01", // Central Birgunj
    To_Location_ID: "loc-dwh-02", // Pokhara Trade Warehouse
    Distributor_Order_ID: null,
    Reference_No: "DC-2026-00925",
    Status: "completed_with_exception",
    Dispatched_At: "2026-11-13T07:00:00Z",
    Completed_At: "2026-11-15T15:45:00Z",
    Created_By: "usr-002",
  },
  {
    Transfer_ID: "trf-008",
    Business_ID: "bus-001",
    From_Location_ID: "loc-cen-01", // Central Birgunj
    To_Location_ID: "loc-dep-01", // KTM Depot
    Distributor_Order_ID: null,
    Reference_No: "CH-2026-00518",
    Status: "pending",
    Dispatched_At: "2026-11-14T06:00:00Z", // 5 days -> Aging Alert
    Completed_At: null,
    Created_By: "usr-002",
  },
];

// Transfer Lines
export const MOCK_TRANSFER_LINES: TransferLine[] = [
  {
    Transfer_Line_ID: "tl-001",
    Transfer_ID: "trf-001",
    Variant_ID: "var-001",
    Batch_ID: "bat-001",
    Dispatched_Qty: 720, // 30 Cases
    Received_Qty: 720,
    Exception_Qty: 0,
    Exception_Reason: null,
  },
  {
    Transfer_Line_ID: "tl-002",
    Transfer_ID: "trf-002",
    Variant_ID: "var-001",
    Batch_ID: "bat-001",
    Dispatched_Qty: 480, // 20 Cases
    Received_Qty: 480,
    Exception_Qty: 0,
    Exception_Reason: null,
  },
  {
    Transfer_Line_ID: "tl-003",
    Transfer_ID: "trf-003", // In-Transit to Pokhara
    Variant_ID: "var-001",
    Batch_ID: "bat-002",
    Dispatched_Qty: 360, // 15 Cases
    Received_Qty: null,
    Exception_Qty: null,
    Exception_Reason: null,
  },
  {
    Transfer_Line_ID: "tl-004",
    Transfer_ID: "trf-003",
    Variant_ID: "var-005",
    Batch_ID: "bat-004",
    Dispatched_Qty: 300, // 10 Cases
    Received_Qty: null,
    Exception_Qty: null,
    Exception_Reason: null,
  },
  {
    Transfer_Line_ID: "tl-005",
    Transfer_ID: "trf-004", // Completed with exception
    Variant_ID: "var-003",
    Batch_ID: "bat-003",
    Dispatched_Qty: 400, // 10 Cases
    Received_Qty: 360, // 9 Cases
    Exception_Qty: 40, // 1 Case damaged
    Exception_Reason: "damaged_in_transit",
  },
  {
    Transfer_Line_ID: "tl-006",
    Transfer_ID: "trf-005",
    Variant_ID: "var-006", // Parle-G 250g (48/case)
    Batch_ID: "bat-001",
    Dispatched_Qty: 1440, // 30 Cases
    Received_Qty: null,
    Exception_Qty: null,
    Exception_Reason: null,
  },
  {
    Transfer_Line_ID: "tl-006b",
    Transfer_ID: "trf-005",
    Variant_ID: "var-001", // Maggi 70g (24/case)
    Batch_ID: "bat-001",
    Dispatched_Qty: 480, // 20 Cases
    Received_Qty: null,
    Exception_Qty: null,
    Exception_Reason: null,
  },
  {
    Transfer_Line_ID: "tl-007",
    Transfer_ID: "trf-006",
    Variant_ID: "var-003", // Bru 50g
    Batch_ID: "bat-003",
    Dispatched_Qty: 400, // 10 Cases
    Received_Qty: 400,
    Exception_Qty: 0,
    Exception_Reason: null,
  },
  {
    Transfer_Line_ID: "tl-008",
    Transfer_ID: "trf-007",
    Variant_ID: "var-007", // Good Day Butter
    Batch_ID: "bat-001",
    Dispatched_Qty: 360, // 10 Cases
    Received_Qty: 324, // 9 Cases
    Exception_Qty: 36, // 1 Case damaged
    Exception_Reason: "damaged_in_transit",
  },
  {
    Transfer_Line_ID: "tl-009",
    Transfer_ID: "trf-008",
    Variant_ID: "var-008", // Sunsilk
    Batch_ID: "bat-001",
    Dispatched_Qty: 720, // 20 Cases
    Received_Qty: null,
    Exception_Qty: null,
    Exception_Reason: null,
  },
];

// At least 10 Stock Movements (dispatches, receipts, sales, damages, opening stock)
export const MOCK_STOCK_MOVEMENTS: StockMovement[] = [
  {
    Movement_ID: "mov-001",
    Business_ID: "bus-001",
    Variant_ID: "var-001", // Maggi 70g
    Batch_ID: "bat-001",
    Quantity: 2400, // 100 Cases at Central
    From_Location_ID: null,
    To_Location_ID: "loc-cen-01",
    Movement_Type: "opening_balance",
    Movement_Date: "2026-11-01",
    Reference_No: "OP-BAL-01",
    Reason_Code: "INITIAL_MIGRATION",
    Created_By: "usr-001",
    Created_At: "2026-11-01T06:00:00Z",
  },
  {
    Movement_ID: "mov-001b",
    Business_ID: "bus-001",
    Variant_ID: "var-001", // Maggi 70g at KTM Depot
    Batch_ID: "bat-001",
    Quantity: 1200, // 50 Cases opening balance at Depot
    From_Location_ID: null,
    To_Location_ID: "loc-dep-01",
    Movement_Type: "opening_balance",
    Movement_Date: "2026-11-01",
    Reference_No: "OP-BAL-01B",
    Reason_Code: "INITIAL_MIGRATION",
    Created_By: "usr-001",
    Created_At: "2026-11-01T06:05:00Z",
  },
  {
    Movement_ID: "mov-002",
    Business_ID: "bus-001",
    Variant_ID: "var-003", // Bru 50g
    Batch_ID: "bat-003",
    Quantity: 1200, // 30 Cases
    From_Location_ID: null,
    To_Location_ID: "loc-cen-01",
    Movement_Type: "opening_balance",
    Movement_Date: "2026-11-01",
    Reference_No: "OP-BAL-02",
    Reason_Code: "INITIAL_MIGRATION",
    Created_By: "usr-001",
    Created_At: "2026-11-01T06:15:00Z",
  },
  {
    Movement_ID: "mov-002b",
    Business_ID: "bus-001",
    Variant_ID: "var-002", // Maggi 140g Special
    Batch_ID: "bat-001",
    Quantity: 288, // 12 Cases at KTM Depot
    From_Location_ID: null,
    To_Location_ID: "loc-dep-01",
    Movement_Type: "opening_balance",
    Movement_Date: "2026-11-01",
    Reference_No: "OP-BAL-02B",
    Reason_Code: "INITIAL_MIGRATION",
    Created_By: "usr-001",
    Created_At: "2026-11-01T06:20:00Z",
  },
  {
    Movement_ID: "mov-003",
    Business_ID: "bus-001",
    Variant_ID: "var-005", // Wai Wai 75g
    Batch_ID: "bat-004",
    Quantity: 3000, // 100 Cases at Central
    From_Location_ID: null,
    To_Location_ID: "loc-cen-01",
    Movement_Type: "opening_balance",
    Movement_Date: "2026-11-01",
    Reference_No: "OP-BAL-03",
    Reason_Code: "INITIAL_MIGRATION",
    Created_By: "usr-001",
    Created_At: "2026-11-01T06:30:00Z",
  },
  {
    Movement_ID: "mov-003b",
    Business_ID: "bus-001",
    Variant_ID: "var-005", // Wai Wai 75g at KTM Depot
    Batch_ID: "bat-004",
    Quantity: 1200, // 40 Cases at Depot
    From_Location_ID: null,
    To_Location_ID: "loc-dep-01",
    Movement_Type: "opening_balance",
    Movement_Date: "2026-11-01",
    Reference_No: "OP-BAL-03B",
    Reason_Code: "INITIAL_MIGRATION",
    Created_By: "usr-001",
    Created_At: "2026-11-01T06:35:00Z",
  },
  {
    Movement_ID: "mov-003c",
    Business_ID: "bus-001",
    Variant_ID: "var-004", // Bru 100g Jar
    Batch_ID: "bat-003",
    Quantity: 144, // 6 Cases at KTM Depot
    From_Location_ID: null,
    To_Location_ID: "loc-dep-01",
    Movement_Type: "opening_balance",
    Movement_Date: "2026-11-01",
    Reference_No: "OP-BAL-03C",
    Reason_Code: "INITIAL_MIGRATION",
    Created_By: "usr-001",
    Created_At: "2026-11-01T06:40:00Z",
  },
  {
    Movement_ID: "mov-003d",
    Business_ID: "bus-001",
    Variant_ID: "var-006", // Parle-G
    Batch_ID: "bat-001",
    Quantity: 8640, // 180 Cases at Central
    From_Location_ID: null,
    To_Location_ID: "loc-cen-01",
    Movement_Type: "opening_balance",
    Movement_Date: "2026-11-01",
    Reference_No: "OP-BAL-04",
    Reason_Code: "INITIAL_MIGRATION",
    Created_By: "usr-001",
    Created_At: "2026-11-01T06:45:00Z",
  },
  {
    Movement_ID: "mov-003e",
    Business_ID: "bus-001",
    Variant_ID: "var-007", // Good Day Butter
    Batch_ID: "bat-001",
    Quantity: 288, // 8 Cases at KTM Depot
    From_Location_ID: null,
    To_Location_ID: "loc-dep-01",
    Movement_Type: "opening_balance",
    Movement_Date: "2026-11-01",
    Reference_No: "OP-BAL-05",
    Reason_Code: "INITIAL_MIGRATION",
    Created_By: "usr-001",
    Created_At: "2026-11-01T06:50:00Z",
  },
  {
    Movement_ID: "mov-003f",
    Business_ID: "bus-001",
    Variant_ID: "var-008", // Sunsilk Shampoo
    Batch_ID: "bat-001",
    Quantity: 1224, // 34 Cases at Central
    From_Location_ID: null,
    To_Location_ID: "loc-cen-01",
    Movement_Type: "opening_balance",
    Movement_Date: "2026-11-01",
    Reference_No: "OP-BAL-06",
    Reason_Code: "INITIAL_MIGRATION",
    Created_By: "usr-001",
    Created_At: "2026-11-01T06:55:00Z",
  },
  {
    Movement_ID: "mov-003g",
    Business_ID: "bus-001",
    Variant_ID: "var-010", // Tokla Tea
    Batch_ID: "bat-001",
    Quantity: 1300, // 65 Cases at Central
    From_Location_ID: null,
    To_Location_ID: "loc-cen-01",
    Movement_Type: "opening_balance",
    Movement_Date: "2026-11-01",
    Reference_No: "OP-BAL-07",
    Reason_Code: "INITIAL_MIGRATION",
    Created_By: "usr-001",
    Created_At: "2026-11-01T07:00:00Z",
  },
  {
    Movement_ID: "mov-003h",
    Business_ID: "bus-001",
    Variant_ID: "var-012", // Nescafe Classic
    Batch_ID: "bat-001",
    Quantity: 1008, // 42 Cases at Central
    From_Location_ID: null,
    To_Location_ID: "loc-cen-01",
    Movement_Type: "opening_balance",
    Movement_Date: "2026-11-01",
    Reference_No: "OP-BAL-08",
    Reason_Code: "INITIAL_MIGRATION",
    Created_By: "usr-001",
    Created_At: "2026-11-01T07:05:00Z",
  },
  {
    Movement_ID: "mov-004",
    Business_ID: "bus-001",
    Variant_ID: "var-001",
    Batch_ID: "bat-001",
    Quantity: 720, // 30 Cases
    From_Location_ID: "loc-cen-01",
    To_Location_ID: "loc-trn-sys",
    Movement_Type: "dispatch",
    Movement_Date: "2026-11-10",
    Reference_No: "CH-2026-00412",
    Transfer_ID: "trf-001",
    Created_By: "usr-002",
    Created_At: "2026-11-10T08:00:00Z",
  },
  {
    Movement_ID: "mov-005",
    Business_ID: "bus-001",
    Variant_ID: "var-001",
    Batch_ID: "bat-001",
    Quantity: 720,
    From_Location_ID: "loc-trn-sys",
    To_Location_ID: "loc-dep-01",
    Movement_Type: "receipt",
    Movement_Date: "2026-11-11",
    Reference_No: "CH-2026-00412",
    Transfer_ID: "trf-001",
    Created_By: "usr-002",
    Created_At: "2026-11-11T14:30:00Z",
  },
  {
    Movement_ID: "mov-006",
    Business_ID: "bus-001",
    Variant_ID: "var-001",
    Batch_ID: "bat-001",
    Quantity: 480, // 20 Cases
    From_Location_ID: "loc-dep-01",
    To_Location_ID: "loc-trn-sys",
    Movement_Type: "dispatch",
    Movement_Date: "2026-11-12",
    Reference_No: "DC-2026-00891",
    Transfer_ID: "trf-002",
    Created_By: "usr-002",
    Created_At: "2026-11-12T09:00:00Z",
  },
  {
    Movement_ID: "mov-007",
    Business_ID: "bus-001",
    Variant_ID: "var-001",
    Batch_ID: "bat-001",
    Quantity: 480,
    From_Location_ID: "loc-trn-sys",
    To_Location_ID: "loc-dwh-01", // KTM Suppliers
    Movement_Type: "receipt",
    Movement_Date: "2026-11-12",
    Reference_No: "DC-2026-00891",
    Transfer_ID: "trf-002",
    Created_By: "usr-003",
    Created_At: "2026-11-12T16:00:00Z",
  },
  {
    Movement_ID: "mov-008",
    Business_ID: "bus-001",
    Variant_ID: "var-001",
    Batch_ID: "bat-001",
    Quantity: 120, // 5 Cases secondary sale
    From_Location_ID: "loc-dwh-01",
    To_Location_ID: null,
    Movement_Type: "sale",
    Movement_Date: "2026-11-13",
    Counterparty: "Annapurna Kirana & General Store",
    Reference_No: "INV-KTM-8941",
    Created_By: "usr-003",
    Created_At: "2026-11-13T11:45:00Z",
  },
  {
    Movement_ID: "mov-009",
    Business_ID: "bus-001",
    Variant_ID: "var-001",
    Batch_ID: "bat-001",
    Quantity: 96, // 4 Cases secondary sale
    From_Location_ID: "loc-dwh-01",
    To_Location_ID: null,
    Movement_Type: "sale",
    Movement_Date: "2026-11-14",
    Counterparty: "Bhatbhateni Supermarket - Naxal",
    Reference_No: "INV-KTM-8955",
    Created_By: "usr-003",
    Created_At: "2026-11-14T15:20:00Z",
  },
  {
    Movement_ID: "mov-010",
    Business_ID: "bus-001",
    Variant_ID: "var-001",
    Batch_ID: "bat-002",
    Quantity: 360, // 15 Cases dispatched to Pokhara (Currently in transit!)
    From_Location_ID: "loc-dep-01",
    To_Location_ID: "loc-trn-sys",
    Movement_Type: "dispatch",
    Movement_Date: "2026-11-14",
    Reference_No: "DC-2026-00898",
    Transfer_ID: "trf-003",
    Created_By: "usr-002",
    Created_At: "2026-11-14T07:30:00Z",
  },
  {
    Movement_ID: "mov-011",
    Business_ID: "bus-001",
    Variant_ID: "var-001",
    Batch_ID: "bat-001",
    Quantity: 12, // 12 pieces godown rain damage
    From_Location_ID: "loc-dep-01",
    To_Location_ID: null,
    Movement_Type: "damage",
    Movement_Date: "2026-11-15",
    Reference_No: "DMG-2026-012",
    Reason_Code: "WATER_DAMAGE_BALAJU",
    Created_By: "usr-002",
    Created_At: "2026-11-15T10:10:00Z",
  },
  {
    Movement_ID: "mov-012",
    Business_ID: "bus-001",
    Variant_ID: "var-005",
    Batch_ID: "bat-004",
    Quantity: 300, // 10 Cases Wai Wai dispatched to Pokhara (in transit)
    From_Location_ID: "loc-dep-01",
    To_Location_ID: "loc-trn-sys",
    Movement_Type: "dispatch",
    Movement_Date: "2026-11-14",
    Reference_No: "DC-2026-00898",
    Transfer_ID: "trf-003",
    Created_By: "usr-002",
    Created_At: "2026-11-14T07:30:00Z",
  },
];

// Distributor Orders
export const MOCK_DISTRIBUTOR_ORDERS: (DistributorOrder & {
  lines: (DistributorOrderLine & { variant?: ProductVariant; unitFactor?: number })[];
  distributor?: Distributor;
})[] = [
  {
    Distributor_Order_ID: "ord-001",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Status: "partly_dispatched",
    Requested_Date: "2026-11-20",
    Created_By: "usr-003",
    Created_At: "2026-11-12T08:00:00Z",
    lines: [
      {
        Order_Line_ID: "ol-001",
        Distributor_Order_ID: "ord-001",
        Variant_ID: "var-001",
        Ordered_Qty: 600, // 25 Cases (480 shipped on trf-002, 120 remaining)
      },
      {
        Order_Line_ID: "ol-002",
        Distributor_Order_ID: "ord-001",
        Variant_ID: "var-003",
        Ordered_Qty: 400, // 10 Cases (0 shipped, 10 cases remaining)
      },
    ],
  },
  {
    Distributor_Order_ID: "ord-002",
    Business_ID: "bus-001",
    Distributor_ID: "dist-002",
    Status: "dispatched",
    Requested_Date: "2026-11-18",
    Created_By: "usr-004",
    Created_At: "2026-11-13T10:30:00Z",
    lines: [
      {
        Order_Line_ID: "ol-003",
        Distributor_Order_ID: "ord-002",
        Variant_ID: "var-001",
        Ordered_Qty: 360, // 15 Cases (360 shipped on trf-003 in transit)
      },
      {
        Order_Line_ID: "ol-004",
        Distributor_Order_ID: "ord-002",
        Variant_ID: "var-005",
        Ordered_Qty: 300, // 10 Cases (300 shipped on trf-003 in transit)
      },
    ],
  },
  {
    Distributor_Order_ID: "ord-003",
    Business_ID: "bus-001",
    Distributor_ID: "dist-003",
    Status: "submitted",
    Requested_Date: "2026-11-22",
    Created_By: "usr-001",
    Created_At: "2026-11-16T14:00:00Z",
    lines: [
      {
        Order_Line_ID: "ol-005",
        Distributor_Order_ID: "ord-003",
        Variant_ID: "var-002",
        Ordered_Qty: 720, // 30 Cases
      },
    ],
  },
  {
    Distributor_Order_ID: "ord-004",
    Business_ID: "bus-001",
    Distributor_ID: "dist-004",
    Status: "submitted",
    Requested_Date: "2026-11-25",
    Created_By: "usr-001",
    Created_At: "2026-11-17T11:20:00Z",
    lines: [
      {
        Order_Line_ID: "ol-006",
        Distributor_Order_ID: "ord-004",
        Variant_ID: "var-005",
        Ordered_Qty: 450, // 15 Cases
      },
    ],
  },
  {
    Distributor_Order_ID: "ord-005",
    Business_ID: "bus-001",
    Distributor_ID: "dist-002",
    Status: "approved",
    Requested_Date: "2026-11-26",
    Created_By: "usr-001",
    Created_At: "2026-11-18T09:15:00Z",
    lines: [
      {
        Order_Line_ID: "ol-007",
        Distributor_Order_ID: "ord-005",
        Variant_ID: "var-001",
        Ordered_Qty: 240, // 10 Cases
      },
    ],
  },
  {
    Distributor_Order_ID: "ord-006",
    Business_ID: "bus-001",
    Distributor_ID: "dist-005",
    Status: "rejected",
    Rejection_Reason: "Credit limit exceeded: NPR 1,250,000 overdue > 45 days. Account placed under credit review.",
    Requested_Date: "2026-11-19",
    Created_By: "usr-001",
    Created_At: "2026-11-15T16:40:00Z",
    lines: [
      {
        Order_Line_ID: "ol-008",
        Distributor_Order_ID: "ord-006",
        Variant_ID: "var-003",
        Ordered_Qty: 200, // 5 Cases
      },
    ],
  },
  {
    Distributor_Order_ID: "ord-007",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Status: "completed",
    Requested_Date: "2026-11-15",
    Created_By: "usr-003",
    Created_At: "2026-11-10T11:00:00Z",
    lines: [
      {
        Order_Line_ID: "ol-009",
        Distributor_Order_ID: "ord-007",
        Variant_ID: "var-003",
        Ordered_Qty: 400, // 10 Cases (Delivered & acknowledged on trf-006)
      },
    ],
  },
];

/**
 * Calculated Multi-Node Inventory Matrix Ledger
 * Derived cleanly from stock movements across all nodes
 */
export function calculateInventoryLedger(): InventoryLedgerRow[] {
  const reorderThresholds: Record<string, number> = {
    "var-001": 30, // Maggi 70g (reorder 30 cases)
    "var-002": 20, // Maggi 140g (reorder 20 cases, currently 12 -> Low Stock)
    "var-003": 15, // Bru 50g (reorder 15 cases, currently 28 -> Available)
    "var-004": 10, // Bru 100g (reorder 10 cases, currently 6 -> Low Stock)
    "var-005": 30, // Wai Wai (reorder 30 cases, currently 140 -> Available)
    "var-006": 50, // Parle-G (reorder 50 cases, currently 180 -> Available)
    "var-007": 15, // Good Day (reorder 15 cases, currently 8 -> Low Stock)
    "var-008": 15, // Sunsilk (reorder 15 cases, currently 34 -> Available)
    "var-009": 10, // DDC Ghee (reorder 10 cases, currently 0 -> Out of Stock)
    "var-010": 20, // Tokla Tea (reorder 20 cases, currently 65 -> Available)
    "var-011": 25, // Wai Wai Veg (reorder 25 cases, currently 0 -> Out of Stock)
    "var-012": 20, // Nescafe (reorder 20 cases, currently 42 -> Available)
  };

  const primaryLocations: Record<string, string> = {
    "var-001": "Birgunj Central Hub",
    "var-002": "Kathmandu Depot",
    "var-003": "Birgunj Central Hub",
    "var-004": "Kathmandu Depot",
    "var-005": "Birgunj Central Hub",
    "var-006": "Birgunj Central Hub",
    "var-007": "Kathmandu Depot",
    "var-008": "Birgunj Central Hub",
    "var-009": "Kathmandu Depot",
    "var-010": "Birgunj Central Hub",
    "var-011": "Kathmandu Depot",
    "var-012": "Birgunj Central Hub",
  };

  return MOCK_VARIANTS.map((v) => {
    const prod = MOCK_PRODUCTS.find((p) => p.Product_ID === v.Product_ID);
    const unit = MOCK_VARIANT_UNITS.find((u) => u.Variant_ID === v.Variant_ID);
    const caseFactor = unit?.Factor_To_Base || 24;
    const caseUnitName = unit?.Unit_Name || "Case";

    // Helper to sum net balance at a location
    const getBalanceAtLocation = (locId: string) => {
      let balance = 0;
      for (const mov of MOCK_STOCK_MOVEMENTS) {
        if (mov.Variant_ID !== v.Variant_ID) continue;
        if (mov.To_Location_ID === locId) {
          balance += mov.Quantity;
        }
        if (mov.From_Location_ID === locId) {
          balance -= mov.Quantity;
        }
      }
      return balance;
    };

    const centralQty = getBalanceAtLocation("loc-cen-01");
    const depotQty = getBalanceAtLocation("loc-dep-01");
    const inTransitQty = getBalanceAtLocation("loc-trn-sys");
    const ktmDistQty = getBalanceAtLocation("loc-dwh-01");
    const pkrDistQty = getBalanceAtLocation("loc-dwh-02");

    const totalQty = centralQty + depotQty + inTransitQty + ktmDistQty + pkrDistQty;
    const totalCases = Math.floor(totalQty / caseFactor);
    const reorderCases = reorderThresholds[v.Variant_ID] || 20;

    let status: "available" | "low_stock" | "out_of_stock" = "available";
    if (totalQty <= 0) {
      status = "out_of_stock";
    } else if (totalCases <= reorderCases) {
      status = "low_stock";
    }

    // Granular Per-Location Breakdown
    const nodeStocks: NodeStockBreakdown[] = [
      {
        locationId: "loc-cen-01",
        locationName: "Birgunj Central Warehouse",
        locationCode: "WH-CEN-01",
        locationType: "central_warehouse",
        operatingEntity: "Company-Owned",
        city: "Birgunj",
        quantity: centralQty,
        cases: Math.floor(centralQty / caseFactor),
        reorderCases: Math.max(10, Math.round(reorderCases * 0.5)),
        status:
          centralQty <= 0
            ? "out_of_stock"
            : Math.floor(centralQty / caseFactor) <= Math.max(10, Math.round(reorderCases * 0.5))
            ? "low_stock"
            : "available",
      },
      {
        locationId: "loc-dep-01",
        locationName: "Kathmandu Regional Warehouse",
        locationCode: "WH-DEP-01",
        locationType: "depot",
        operatingEntity: "Company-Owned",
        city: "Kathmandu",
        quantity: depotQty,
        cases: Math.floor(depotQty / caseFactor),
        reorderCases: Math.max(5, Math.round(reorderCases * 0.3)),
        status:
          depotQty <= 0
            ? "out_of_stock"
            : Math.floor(depotQty / caseFactor) <= Math.max(5, Math.round(reorderCases * 0.3))
            ? "low_stock"
            : "available",
      },
      {
        locationId: "loc-dwh-01",
        locationName: "Kathmandu Suppliers Warehouse",
        locationCode: "WH-DWH-01",
        locationType: "distributor_warehouse",
        operatingEntity: "Kathmandu Suppliers (Distributor)",
        city: "Kathmandu",
        quantity: ktmDistQty,
        cases: Math.floor(ktmDistQty / caseFactor),
        reorderCases: Math.max(3, Math.round(reorderCases * 0.15)),
        status:
          ktmDistQty <= 0
            ? "out_of_stock"
            : Math.floor(ktmDistQty / caseFactor) <= Math.max(3, Math.round(reorderCases * 0.15))
            ? "low_stock"
            : "available",
      },
      {
        locationId: "loc-dwh-02",
        locationName: "Pokhara Trade Warehouse",
        locationCode: "WH-DWH-02",
        locationType: "distributor_warehouse",
        operatingEntity: "Pokhara Trade (Distributor)",
        city: "Pokhara",
        quantity: pkrDistQty,
        cases: Math.floor(pkrDistQty / caseFactor),
        reorderCases: Math.max(2, Math.round(reorderCases * 0.1)),
        status:
          pkrDistQty <= 0
            ? "out_of_stock"
            : Math.floor(pkrDistQty / caseFactor) <= Math.max(2, Math.round(reorderCases * 0.1))
            ? "low_stock"
            : "available",
      },
    ];

    const physicalNodes = nodeStocks;
    const totalNodeCount = physicalNodes.length;
    const stockedNodeCount = physicalNodes.filter((n) => n.quantity > 0).length;
    const hasLocalizedStockout = physicalNodes.some((n) => n.quantity <= 0);
    const hasLocalizedLowStock = physicalNodes.some((n) => n.status === "low_stock" || n.status === "out_of_stock");

    return {
      variantId: v.Variant_ID,
      skuCode: v.SKU_Code,
      productName: prod?.Name || v.Variant_Name,
      variantName: v.Variant_Name,
      brand: prod?.Brand || "General",
      category: prod?.Category || "FMCG",
      baseUnit: v.Base_Unit,
      caseFactor,
      caseUnitName,
      centralQty,
      depotQty,
      inTransitQty,
      distributorQuantities: {
        "dist-001": ktmDistQty,
        "dist-002": pkrDistQty,
        "dist-003": 0,
        "dist-004": 0,
        "dist-005": 0,
      },
      totalQty,
      unitCost: v.Trade_Price ?? 25,
      mrp: v.MRP ?? 30,
      reorderPointCases: reorderCases,
      primaryLocation: primaryLocations[v.Variant_ID] || "Birgunj Central Hub",
      status,
      nodeStocks,
      stockedNodeCount,
      totalNodeCount,
      hasLocalizedStockout,
      hasLocalizedLowStock,
    };
  });
}

// -------------------------------------------------------------
// Phase 4 Datasets: Primary vs Secondary Sales, Alerts, Reports
// -------------------------------------------------------------

/**
 * Monthly Primary Sales (Dispatches to Distributors) vs 
 * Secondary Sales (Retailer Offtake by Distributors)
 */
export const MOCK_SALES_COMPARISON_DATA: SalesComparisonData[] = [
  {
    period: "Jun 2026",
    primaryValue: 1850000,
    secondaryValue: 1620000,
    primaryCases: 3100,
    secondaryCases: 2750,
    varianceRate: 14.2,
  },
  {
    period: "Jul 2026",
    primaryValue: 2100000,
    secondaryValue: 1980000,
    primaryCases: 3500,
    secondaryCases: 3300,
    varianceRate: 6.1,
  },
  {
    period: "Aug 2026",
    primaryValue: 2450000,
    secondaryValue: 2320000,
    primaryCases: 4100,
    secondaryCases: 3900,
    varianceRate: 5.6,
  },
  {
    period: "Sep 2026 (Dashain Stocking)",
    primaryValue: 4200000,
    secondaryValue: 2850000,
    primaryCases: 7000,
    secondaryCases: 4800,
    varianceRate: 47.4,
  },
  {
    period: "Oct 2026 (Festive Offtake)",
    primaryValue: 3150000,
    secondaryValue: 4400000,
    primaryCases: 5200,
    secondaryCases: 7300,
    varianceRate: -28.4,
  },
  {
    period: "Nov 2026 (MTD)",
    primaryValue: 1980000,
    secondaryValue: 2150000,
    primaryCases: 3300,
    secondaryCases: 3600,
    varianceRate: -7.9,
  },
];

/**
 * Low Stock Alerts across Central & Regional Depots
 */
export const MOCK_LOW_STOCK_ALERTS: LowStockAlert[] = [
  {
    variantId: "var-004",
    skuCode: "BRU-GLD-100G",
    productName: "Bru Instant Coffee",
    variantName: "Bru Instant Coffee Gold 100g",
    locationId: "loc-cen-01",
    locationName: "Birgunj Central Warehouse",
    currentStockBase: 12,
    minThresholdBase: 72,
    deficitBase: 60,
    caseFactor: 24,
    caseUnit: "Case",
    baseUnit: "Jar",
    severity: "critical",
    reorderSuggestionCases: 5,
  },
  {
    variantId: "var-002",
    skuCode: "MAG-2X-140G",
    productName: "Maggi 2-Minute Noodles",
    variantName: "Maggi Noodles 140g Double Pack",
    locationId: "loc-dep-01",
    locationName: "Kathmandu Regional Depot",
    currentStockBase: 36,
    minThresholdBase: 120,
    deficitBase: 84,
    caseFactor: 24,
    caseUnit: "Case",
    baseUnit: "Piece",
    severity: "warning",
    reorderSuggestionCases: 8,
  },
  {
    variantId: "var-005",
    skuCode: "WAI-CHK-75G",
    productName: "Wai Wai Instant Noodles",
    variantName: "Wai Wai Chicken 75g",
    locationId: "loc-dep-01",
    locationName: "Kathmandu Regional Depot",
    currentStockBase: 90,
    minThresholdBase: 300,
    deficitBase: 210,
    caseFactor: 30,
    caseUnit: "Case",
    baseUnit: "Piece",
    severity: "critical",
    reorderSuggestionCases: 10,
  },
];

/**
 * Expiry Risk Items according to FEFO (First-Expired, First-Out)
 */
export const MOCK_EXPIRY_RISK_ITEMS: ExpiryRiskItem[] = [
  {
    batchId: "bat-003",
    batchCode: "BN-BRU-2511",
    variantId: "var-003",
    skuCode: "BRU-POU-50G",
    productName: "Bru Instant Coffee",
    variantName: "Bru Coffee Pouch 50g",
    locationName: "Kathmandu Regional Depot",
    mfgDate: "2025-11-15",
    expiryDate: "2026-12-15",
    daysRemaining: 26,
    quantityBase: 400, // 10 Cases (40 pouches/case)
    caseFactor: 40,
    caseUnit: "Case",
    baseUnit: "Pouch",
    unitTradePrice: 95,
    totalRiskValueNPR: 38000,
    riskLevel: "critical",
  },
  {
    batchId: "bat-001",
    batchCode: "BN-MAG-2601",
    variantId: "var-001",
    skuCode: "MAG-MAS-70G",
    productName: "Maggi 2-Minute Noodles",
    variantName: "Maggi Masala Noodles 70g",
    locationName: "Birgunj Central Warehouse",
    mfgDate: "2026-01-10",
    expiryDate: "2027-01-10",
    daysRemaining: 52,
    quantityBase: 480, // 20 Cases (24 pcs/case)
    caseFactor: 24,
    caseUnit: "Case",
    baseUnit: "Piece",
    unitTradePrice: 25,
    totalRiskValueNPR: 12000,
    riskLevel: "warning",
  },
  {
    batchId: "bat-002",
    batchCode: "BN-MAG-2602",
    variantId: "var-001",
    skuCode: "MAG-MAS-70G",
    productName: "Maggi 2-Minute Noodles",
    variantName: "Maggi Masala Noodles 70g",
    locationName: "Kathmandu Suppliers Godown",
    mfgDate: "2026-02-01",
    expiryDate: "2027-02-01",
    daysRemaining: 74,
    quantityBase: 360, // 15 Cases
    caseFactor: 24,
    caseUnit: "Case",
    baseUnit: "Piece",
    unitTradePrice: 25,
    totalRiskValueNPR: 9000,
    riskLevel: "safe",
  },
  {
    batchId: "bat-004",
    batchCode: "BN-WAI-2601",
    variantId: "var-005",
    skuCode: "WAI-CHK-75G",
    productName: "Wai Wai Instant Noodles",
    variantName: "Wai Wai Chicken 75g",
    locationName: "Birgunj Central Warehouse",
    mfgDate: "2026-01-05",
    expiryDate: "2027-01-05",
    daysRemaining: 223,
    quantityBase: 2400, // 80 Cases
    caseFactor: 30,
    caseUnit: "Case",
    baseUnit: "Piece",
    unitTradePrice: 20,
    totalRiskValueNPR: 48000,
    riskLevel: "safe",
  },
];

/**
 * Distributor Primary vs Secondary Performance & Stock Cover
 */
export const MOCK_DISTRIBUTOR_PERFORMANCE: DistributorPerformance[] = [
  {
    distributorId: "dist-001",
    distributorName: "Kathmandu Suppliers Pvt. Ltd.",
    distributorCode: "KTM-DIST-01",
    region: "Bagmati / Kathmandu Valley",
    panVat: "302194821",
    primaryCases: 1450,
    primaryValueNPR: 870000,
    secondaryCases: 1320,
    secondaryValueNPR: 815000,
    inventoryCases: 230,
    sellThroughRate: 91.0,
    stockCoverDays: 16,
    healthStatus: "Healthy",
  },
  {
    distributorId: "dist-002",
    distributorName: "Pokhara Trade & Distribution",
    distributorCode: "PKR-DIST-02",
    region: "Gandaki / Pokhara",
    panVat: "301889211",
    primaryCases: 890,
    primaryValueNPR: 534000,
    secondaryCases: 620,
    secondaryValueNPR: 395000,
    inventoryCases: 410,
    sellThroughRate: 69.6,
    stockCoverDays: 38,
    healthStatus: "Overstocked",
  },
  {
    distributorId: "dist-003",
    distributorName: "Narayani General Stores & Wholesalers",
    distributorCode: "BRG-DIST-03",
    region: "Madhesh / Birgunj Hub",
    panVat: "304556102",
    primaryCases: 760,
    primaryValueNPR: 456000,
    secondaryCases: 740,
    secondaryValueNPR: 444000,
    inventoryCases: 60,
    sellThroughRate: 97.4,
    stockCoverDays: 6,
    healthStatus: "Understocked",
  },
  {
    distributorId: "dist-004",
    distributorName: "Butwal FMCG Logistics",
    distributorCode: "BTW-DIST-04",
    region: "Lumbini / Butwal & Bhairahawa",
    panVat: "303991823",
    primaryCases: 620,
    primaryValueNPR: 372000,
    secondaryCases: 590,
    secondaryValueNPR: 358000,
    inventoryCases: 140,
    sellThroughRate: 95.1,
    stockCoverDays: 18,
    healthStatus: "Healthy",
  },
  {
    distributorId: "dist-005",
    distributorName: "Koshi Trade Links",
    distributorCode: "BRT-DIST-05",
    region: "Koshi / Biratnagar & Itahari",
    panVat: "302778199",
    primaryCases: 510,
    primaryValueNPR: 306000,
    secondaryCases: 480,
    secondaryValueNPR: 292000,
    inventoryCases: 110,
    sellThroughRate: 94.1,
    stockCoverDays: 17,
    healthStatus: "Healthy",
  },
];

// =============================================================
// DISTRIBUTOR ADMIN MOCK DATA (Kathmandu Suppliers - dist-001)
// Warehouse: WH-DWH-01 (Teku Godown, Kathmandu)
// =============================================================

// 1. Retailer Customer Directory (Master Data - No Credit Columns)
export const MOCK_RETAILERS: Retailer[] = [
  {
    Retailer_ID: "ret-001",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-001",
    Name: "Bhatbhateni Supermarket",
    Proprietor: "Min Bahadur Gurung",
    Phone: "+977-9851011111",
    Area: "Naxal",
    Beat: "Naxal-Baluwatar",
    Address: "Naxal Chowk, Kathmandu",
    Landmark: "Main Naxal Intersection, Receiving Bay Gate B",
    PAN_VAT: "601234567",
    Total_Orders: 45,
    Created_At: "2026-08-05T09:00:00Z",
    Status: "active",
  },
  {
    Retailer_ID: "ret-002",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-002",
    Name: "Saleways Department Store",
    Proprietor: "Bikash Shrestha",
    Phone: "+977-9841022222",
    Area: "Maharajgunj",
    Beat: "Lazimpat-Maharajgunj",
    Address: "Maharajgunj Road, Kathmandu",
    Landmark: "200m south of TUTH Teaching Hospital Main Gate",
    PAN_VAT: "602345678",
    Total_Orders: 38,
    Created_At: "2026-08-12T10:30:00Z",
    Status: "active",
  },
  {
    Retailer_ID: "ret-003",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-003",
    Name: "New Road Kirana Pasal",
    Proprietor: "Rajesh Shakya",
    Phone: "+977-9841033333",
    Area: "Ason",
    Beat: "New Road-Ason",
    Address: "Ason Bazaar, Kathmandu",
    Landmark: "Adjacent to Annapurna Temple Courtyard",
    PAN_VAT: "603456789",
    Total_Orders: 28,
    Created_At: "2026-08-19T11:15:00Z",
    Status: "active",
  },
  {
    Retailer_ID: "ret-004",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-004",
    Name: "Teku Grocery Mart",
    Proprietor: "Sita Ram Karki",
    Phone: "+977-9851044444",
    Area: "Teku",
    Beat: "Teku-Kalimati",
    Address: "Teku Godown Lane, Kathmandu",
    Landmark: "Opposite Teku Hospital Corner Pharmacy",
    PAN_VAT: "604567890",
    Total_Orders: 24,
    Created_At: "2026-08-26T14:00:00Z",
    Status: "active",
  },
  {
    Retailer_ID: "ret-005",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-005",
    Name: "Kalimati Wholesalers",
    Proprietor: "Dinesh Gupta",
    Phone: "+977-9845055555",
    Area: "Kalimati",
    Beat: "Kalimati-Kuleshwor",
    Address: "Kalimati Market Road, Kathmandu",
    Landmark: "Beside Kalimati Fruit Market North Gate",
    PAN_VAT: "605678901",
    Total_Orders: 32,
    Created_At: "2026-09-02T09:45:00Z",
    Status: "active",
  },
  {
    Retailer_ID: "ret-006",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-006",
    Name: "Big Mart Baluwatar",
    Proprietor: "Prakash Adhikari",
    Phone: "+977-9851166606",
    Area: "Baluwatar",
    Beat: "Naxal-Baluwatar",
    Address: "Baluwatar Sadak, Ward 4, Kathmandu",
    Landmark: "Opposite Nepal Rastra Bank East Boundary",
    PAN_VAT: "606789012",
    Total_Orders: 41,
    Created_At: "2026-09-10T10:00:00Z",
    Status: "active",
  },
  {
    Retailer_ID: "ret-007",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-007",
    Name: "Lazimpat Mini Mart",
    Proprietor: "Sunita Tamang",
    Phone: "+977-9841277707",
    Area: "Lazimpat",
    Beat: "Lazimpat-Maharajgunj",
    Address: "Lazimpat Chowk, Kathmandu",
    Landmark: "Next to Standard Chartered Bank ATM",
    PAN_VAT: "607890123",
    Total_Orders: 19,
    Created_At: "2026-09-18T13:20:00Z",
    Status: "active",
  },
  {
    Retailer_ID: "ret-008",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-008",
    Name: "Himalayan Provision Store",
    Proprietor: "Hari Prasad Joshi",
    Phone: "+977-9851088808",
    Area: "New Baneshwor",
    Beat: "Baneshwor-Koteshwor",
    Address: "New Baneshwor Chowk, Kathmandu",
    Landmark: "Behind Eyeplex Mall, Ground Floor Shutter",
    PAN_VAT: "608901234",
    Total_Orders: 27,
    Created_At: "2026-09-25T11:10:00Z",
    Status: "active",
  },
  {
    Retailer_ID: "ret-009",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-009",
    Name: "Koteshwor Supermarket",
    Proprietor: "Kamal Basnet",
    Phone: "+977-9841099909",
    Area: "Koteshwor",
    Beat: "Baneshwor-Koteshwor",
    Address: "Koteshwor Balkumari Road, Kathmandu",
    Landmark: "100m towards Jadibuti from Koteshwor Junction",
    PAN_VAT: "609012345",
    Total_Orders: 34,
    Created_At: "2026-10-01T15:00:00Z",
    Status: "active",
  },
  {
    Retailer_ID: "ret-010",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-010",
    Name: "Jawalakhel Daily Needs",
    Proprietor: "Rabin Maharjan",
    Phone: "+977-9851100010",
    Area: "Jawalakhel",
    Beat: "Patan-Jawalakhel",
    Address: "Jawalakhel Zoo Road, Lalitpur",
    Landmark: "Opposite Central Zoo Ticket Counter",
    PAN_VAT: "610123456",
    Total_Orders: 22,
    Created_At: "2026-10-06T09:30:00Z",
    Status: "active",
  },
  {
    Retailer_ID: "ret-011",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-011",
    Name: "Lagankhel Kirana & Cold Store",
    Proprietor: "Nirmal Tuladhar",
    Phone: "+977-9841111011",
    Area: "Lagankhel",
    Beat: "Patan-Jawalakhel",
    Address: "Lagankhel Bus Park Lane, Lalitpur",
    Landmark: "Opposite Patan Hospital Emergency Exit",
    PAN_VAT: "611234567",
    Total_Orders: 16,
    Created_At: "2026-10-12T12:00:00Z",
    Status: "active",
  },
  {
    Retailer_ID: "ret-012",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-012",
    Name: "Boudha Stupa Grocers",
    Proprietor: "Tenzing Sherpa",
    Phone: "+977-9851122012",
    Area: "Boudha",
    Beat: "Boudha-Chabahil",
    Address: "Boudhanath Main Road, Kathmandu",
    Landmark: "50m west of Boudha Stupa Main Entry Gate",
    PAN_VAT: "612345678",
    Total_Orders: 29,
    Created_At: "2026-10-17T14:40:00Z",
    Status: "active",
  },
  {
    Retailer_ID: "ret-013",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-013",
    Name: "Chabahil Corner Mart",
    Proprietor: "Gopal Aryal",
    Phone: "+977-9841133013",
    Area: "Chabahil",
    Beat: "Boudha-Chabahil",
    Address: "Chabahil Ring Road, Kathmandu",
    Landmark: "Under Chabahil Overhead Bridge East Side",
    PAN_VAT: "613456789",
    Total_Orders: 21,
    Created_At: "2026-10-21T16:15:00Z",
    Status: "active",
  },
  {
    Retailer_ID: "ret-014",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-014",
    Name: "Balaju Wholesale Depot",
    Proprietor: "Mahesh Raut",
    Phone: "+977-9851144014",
    Area: "Balaju",
    Beat: "Balaju-Swayambhu",
    Address: "Balaju Industrial Gate Road, Kathmandu",
    Landmark: "Opposite Balaju Water Garden Entrance",
    PAN_VAT: "614567890",
    Total_Orders: 36,
    Created_At: "2026-10-26T10:10:00Z",
    Status: "active",
  },
  {
    Retailer_ID: "ret-015",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-015",
    Name: "Swayambhu Mart & Bakery",
    Proprietor: "Pasang Lama",
    Phone: "+977-9841155015",
    Area: "Swayambhu",
    Beat: "Balaju-Swayambhu",
    Address: "Kimdol Chowk, Swayambhu, Kathmandu",
    Landmark: "Near Buddha Park Intersection Blue Shutter",
    PAN_VAT: "615678901",
    Total_Orders: 9,
    Created_At: "2026-10-30T11:30:00Z",
    Status: "inactive",
  },
  {
    Retailer_ID: "ret-016",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-016",
    Name: "Thamel Tourist Provision",
    Proprietor: "Deepak Pradhan",
    Phone: "+977-9851166016",
    Area: "Thamel",
    Beat: "Thamel-Lainchaur",
    Address: "Narsingh Chowk, Thamel, Kathmandu",
    Landmark: "Next to Kathmandu Guest House Lane",
    PAN_VAT: "616789012",
    Total_Orders: 26,
    Created_At: "2026-11-03T13:00:00Z",
    Status: "active",
  },
  {
    Retailer_ID: "ret-017",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-017",
    Name: "Lainchaur Fresh & Dry",
    Proprietor: "Anita Poudel",
    Phone: "+977-9841177017",
    Area: "Lainchaur",
    Beat: "Thamel-Lainchaur",
    Address: "Lainchaur Marg, Kathmandu",
    Landmark: "Opposite Dairy Development Corporation Gate",
    PAN_VAT: "617890123",
    Total_Orders: 18,
    Created_At: "2026-11-07T09:50:00Z",
    Status: "active",
  },
  {
    Retailer_ID: "ret-018",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-018",
    Name: "Indrachowk Spice & Grocery",
    Proprietor: "Suman Manandhar",
    Phone: "+977-9851188018",
    Area: "Indrachowk",
    Beat: "New Road-Ason",
    Address: "Indrachowk Lane, Kathmandu",
    Landmark: "Near Akash Bhairav Temple South Corner",
    PAN_VAT: "618901234",
    Total_Orders: 15,
    Created_At: "2026-11-10T14:25:00Z",
    Status: "active",
  },
  {
    Retailer_ID: "ret-019",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-019",
    Name: "Kuleshwor Awas Mini Store",
    Proprietor: "Bijay Khadka",
    Phone: "+977-9841199019",
    Area: "Kuleshwor",
    Beat: "Kalimati-Kuleshwor",
    Address: "Kuleshwor Height Road, Kathmandu",
    Landmark: "Near Ganesh Mandir Chowk",
    PAN_VAT: "619012345",
    Total_Orders: 7,
    Created_At: "2026-11-13T10:40:00Z",
    Status: "inactive",
  },
  {
    Retailer_ID: "ret-020",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-020",
    Name: "Tripureshwor Traders",
    Proprietor: "Ramesh Baniya",
    Phone: "+977-9851200020",
    Area: "Tripureshwor",
    Beat: "Teku-Kalimati",
    Address: "Tripureshwor Chowk, Kathmandu",
    Landmark: "Adjacent to Dashrath Stadium West Gate",
    PAN_VAT: "620123456",
    Total_Orders: 23,
    Created_At: "2026-11-16T12:15:00Z",
    Status: "active",
  },
  {
    Retailer_ID: "ret-021",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-021",
    Name: "Kupondole Grocers",
    Proprietor: "Sarita Acharya",
    Phone: "+977-9841211021",
    Area: "Kupondole",
    Beat: "Patan-Jawalakhel",
    Address: "Kupondole Height, Lalitpur",
    Landmark: "Below Himalayan Hotel Driveway",
    PAN_VAT: "621234567",
    Total_Orders: 14,
    Created_At: "2026-11-18T11:05:00Z",
    Status: "active",
  },
  {
    Retailer_ID: "ret-022",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-022",
    Name: "Tinkune Highway Store",
    Proprietor: "Krishna Thapa",
    Phone: "+977-9851222022",
    Area: "Tinkune",
    Beat: "Baneshwor-Koteshwor",
    Address: "Tinkune Ring Road, Kathmandu",
    Landmark: "Opposite Subidhanagar Petrol Pump",
    PAN_VAT: "622345678",
    Total_Orders: 12,
    Created_At: "2026-11-20T09:20:00Z",
    Status: "active",
  },
  {
    Retailer_ID: "ret-023",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-023",
    Name: "Tangal Provision House",
    Proprietor: "Dipendra Koirala",
    Phone: "+977-9841233023",
    Area: "Tangal",
    Beat: "Naxal-Baluwatar",
    Address: "Tangal Gairidhara Marg, Kathmandu",
    Landmark: "Opposite Tangal Mandir Courtyard",
    PAN_VAT: "623456789",
    Total_Orders: 11,
    Created_At: "2026-11-22T15:30:00Z",
    Status: "active",
  },
  {
    Retailer_ID: "ret-024",
    Business_ID: "bus-001",
    Distributor_ID: "dist-001",
    Code: "RET-024",
    Name: "Panipokhari Mart",
    Proprietor: "Bina Pandey",
    Phone: "+977-9851244024",
    Area: "Panipokhari",
    Beat: "Lazimpat-Maharajgunj",
    Address: "Panipokhari Height, Kathmandu",
    Landmark: "Beside Japanese Embassy North Wall",
    PAN_VAT: "624567890",
    Total_Orders: 5,
    Created_At: "2026-11-24T08:45:00Z",
    Status: "inactive",
  },
];

// 2. Inbound Consignments (Goods Receipt Notes - GRN)
export const MOCK_DISTRIBUTOR_RECEIPTS: DistributorReceipt[] = [
  {
    Receipt_ID: "rcp-001",
    Transfer_ID: "trf-003",
    Reference_No: "DC-2026-00898",
    From_Location_Name: "Birgunj Central Warehouse",
    From_City: "Birgunj",
    Dispatched_Date: "2026-11-20",
    Received_Date: null,
    Vehicle_No: "Na 4 Kha 5678",
    Driver_Name: "Sanjay Thapa",
    Driver_Phone: "+977-9845112233",
    Status: "in_transit",
    Total_Cases: 30,
    SKU_Count: 2,
    Items: [
      {
        Variant_ID: "var-001",
        Variant_Name: "Maggi 2-Minute Noodles 70g",
        SKU_Code: "MAG-70G-01",
        Batch_Code: "BAT-2026-M01",
        Dispatched_Cases: 15,
      },
      {
        Variant_ID: "var-005",
        Variant_Name: "Wai Wai Quick Chicken 75g",
        SKU_Code: "WAI-CHK-75G",
        Batch_Code: "BAT-2026-W01",
        Dispatched_Cases: 15,
      },
    ],
  },
  {
    Receipt_ID: "rcp-002",
    Transfer_ID: "trf-002",
    Reference_No: "DC-2026-00891",
    From_Location_Name: "Kathmandu Regional Warehouse",
    From_City: "Kathmandu",
    Dispatched_Date: "2026-11-12",
    Received_Date: "2026-11-12",
    Vehicle_No: "Ba 2 Kha 1234",
    Driver_Name: "Narayan Karki",
    Driver_Phone: "+977-9851223344",
    Status: "completed",
    Total_Cases: 20,
    SKU_Count: 1,
    Items: [
      {
        Variant_ID: "var-001",
        Variant_Name: "Maggi 2-Minute Noodles 70g",
        SKU_Code: "MAG-70G-01",
        Batch_Code: "BAT-2026-M01",
        Dispatched_Cases: 20,
        Received_Cases: 20,
        Exception_Cases: 0,
      },
    ],
  },
  {
    Receipt_ID: "rcp-003",
    Transfer_ID: "trf-001",
    Reference_No: "DC-2026-00745",
    From_Location_Name: "Birgunj Central Warehouse",
    From_City: "Birgunj",
    Dispatched_Date: "2026-11-05",
    Received_Date: "2026-11-07",
    Vehicle_No: "Na 3 Kha 9876",
    Driver_Name: "Bishal Shrestha",
    Driver_Phone: "+977-9841334455",
    Status: "exception",
    Total_Cases: 15,
    SKU_Count: 1,
    Items: [
      {
        Variant_ID: "var-006",
        Variant_Name: "Parle-G Gluco Biscuits 250g",
        SKU_Code: "PAR-GLU-250",
        Batch_Code: "BAT-2026-P01",
        Dispatched_Cases: 15,
        Received_Cases: 14,
        Exception_Cases: 1,
        Exception_Reason: "damaged_in_transit",
      },
    ],
  },
];

// 3. Primary Orders (Distributor to Company Principal)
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

export const MOCK_DISTRIBUTOR_PRIMARY_ORDERS: DistributorPrimaryOrderView[] = [
  {
    orderId: "dord-001",
    orderNumber: "PO-2026-00108",
    orderDate: "2026-11-23",
    requiredDeliveryDate: "2026-11-28",
    destinationWarehouse: "Teku Main Godown (WH-DWH-01)",
    remarks: "Deliver to Receiving Bay Gate A before 4:00 PM.",
    skuCount: 3,
    totalCases: 45,
    orderValueNPR: 67500,
    status: "submitted", // Pending Approval
    items: [
      {
        variantId: "var-001",
        variantName: "Maggi 2-Minute Noodles 70g",
        skuCode: "MAG-70G-01",
        cases: 20,
        unitPriceNPR: 600,
      },
      {
        variantId: "var-005",
        variantName: "Wai Wai Quick Chicken 75g",
        skuCode: "WAI-CHK-75G",
        cases: 15,
        unitPriceNPR: 900,
      },
      {
        variantId: "var-003",
        variantName: "Bru Instant Coffee 50g",
        skuCode: "BRU-COF-50G",
        cases: 10,
        unitPriceNPR: 4200,
      },
    ],
  },
  {
    orderId: "dord-002",
    orderNumber: "PO-2026-00095",
    orderDate: "2026-11-18",
    requiredDeliveryDate: "2026-11-23",
    destinationWarehouse: "Teku Main Godown (WH-DWH-01)",
    skuCount: 2,
    totalCases: 30,
    orderValueNPR: 42000,
    status: "approved",
    items: [
      {
        variantId: "var-005",
        variantName: "Wai Wai Quick Chicken 75g",
        skuCode: "WAI-CHK-75G",
        cases: 20,
        unitPriceNPR: 900,
      },
      {
        variantId: "var-006",
        variantName: "Parle-G Gluco Biscuits 250g",
        skuCode: "PAR-GLU-250",
        cases: 10,
        unitPriceNPR: 2400,
      },
    ],
  },
  {
    orderId: "dord-003",
    orderNumber: "PO-2026-00082",
    orderDate: "2026-11-14",
    requiredDeliveryDate: "2026-11-19",
    destinationWarehouse: "Balaju Overflow Godown (WH-DWH-03)",
    skuCount: 2,
    totalCases: 30,
    orderValueNPR: 22500,
    status: "dispatched", // In-Transit
    linkedTransferId: "trf-003",
    items: [
      {
        variantId: "var-001",
        variantName: "Maggi 2-Minute Noodles 70g",
        skuCode: "MAG-70G-01",
        cases: 15,
        unitPriceNPR: 600,
      },
      {
        variantId: "var-005",
        variantName: "Wai Wai Quick Chicken 75g",
        skuCode: "WAI-CHK-75G",
        cases: 15,
        unitPriceNPR: 900,
      },
    ],
  },
  {
    orderId: "dord-004",
    orderNumber: "PO-2026-00071",
    orderDate: "2026-11-08",
    requiredDeliveryDate: "2026-11-13",
    destinationWarehouse: "Teku Main Godown (WH-DWH-01)",
    skuCount: 3,
    totalCases: 50,
    orderValueNPR: 93000,
    status: "completed",
    items: [
      {
        variantId: "var-001",
        variantName: "Maggi 2-Minute Noodles 70g",
        skuCode: "MAG-70G-01",
        cases: 25,
        unitPriceNPR: 600,
      },
      {
        variantId: "var-006",
        variantName: "Parle-G Gluco Biscuits 250g",
        skuCode: "PAR-GLU-250",
        cases: 15,
        unitPriceNPR: 2400,
      },
      {
        variantId: "var-003",
        variantName: "Bru Instant Coffee 50g",
        skuCode: "BRU-COF-50G",
        cases: 10,
        unitPriceNPR: 4200,
      },
    ],
  },
  {
    orderId: "dord-005",
    orderNumber: "ORD-2026-00065",
    orderDate: "2026-11-02",
    skuCount: 2,
    totalCases: 35,
    orderValueNPR: 45000,
    status: "completed",
    items: [
      {
        variantId: "var-005",
        variantName: "Wai Wai Quick Chicken 75g",
        skuCode: "WAI-CHK-75G",
        cases: 25,
        unitPriceNPR: 900,
      },
      {
        variantId: "var-008",
        variantName: "Britannia Good Day Butter 200g",
        skuCode: "BRI-GD-200",
        cases: 10,
        unitPriceNPR: 2250,
      },
    ],
  },
  {
    orderId: "dord-006",
    orderNumber: "ORD-2026-00059",
    orderDate: "2026-10-28",
    skuCount: 2,
    totalCases: 40,
    orderValueNPR: 48000,
    status: "completed",
    items: [
      {
        variantId: "var-001",
        variantName: "Maggi 2-Minute Noodles 70g",
        skuCode: "MAG-70G-01",
        cases: 30,
        unitPriceNPR: 600,
      },
      {
        variantId: "var-007",
        variantName: "Parle-G Gluco Biscuits 250g",
        skuCode: "PAR-GLU-250",
        cases: 10,
        unitPriceNPR: 3000,
      },
    ],
  },
  {
    orderId: "dord-007",
    orderNumber: "ORD-2026-00052",
    orderDate: "2026-10-21",
    skuCount: 1,
    totalCases: 20,
    orderValueNPR: 84000,
    status: "completed",
    items: [
      {
        variantId: "var-003",
        variantName: "Bru Instant Coffee 50g",
        skuCode: "BRU-COF-50G",
        cases: 20,
        unitPriceNPR: 4200,
      },
    ],
  },
  {
    orderId: "dord-008",
    orderNumber: "ORD-2026-00048",
    orderDate: "2026-10-14",
    skuCount: 3,
    totalCases: 45,
    orderValueNPR: 67500,
    status: "completed",
    items: [
      {
        variantId: "var-001",
        variantName: "Maggi 2-Minute Noodles 70g",
        skuCode: "MAG-70G-01",
        cases: 20,
        unitPriceNPR: 600,
      },
      {
        variantId: "var-005",
        variantName: "Wai Wai Quick Chicken 75g",
        skuCode: "WAI-CHK-75G",
        cases: 15,
        unitPriceNPR: 900,
      },
      {
        variantId: "var-003",
        variantName: "Bru Instant Coffee 50g",
        skuCode: "BRU-COF-50G",
        cases: 10,
        unitPriceNPR: 4200,
      },
    ],
  },
  {
    orderId: "dord-009",
    orderNumber: "ORD-2026-00041",
    orderDate: "2026-10-06",
    skuCount: 2,
    totalCases: 30,
    orderValueNPR: 36000,
    status: "completed",
    items: [
      {
        variantId: "var-005",
        variantName: "Wai Wai Quick Chicken 75g",
        skuCode: "WAI-CHK-75G",
        cases: 20,
        unitPriceNPR: 900,
      },
      {
        variantId: "var-001",
        variantName: "Maggi 2-Minute Noodles 70g",
        skuCode: "MAG-70G-01",
        cases: 10,
        unitPriceNPR: 600,
      },
    ],
  },
  {
    orderId: "dord-010",
    orderNumber: "ORD-2026-00037",
    orderDate: "2026-09-29",
    skuCount: 2,
    totalCases: 25,
    orderValueNPR: 51000,
    status: "completed",
    items: [
      {
        variantId: "var-003",
        variantName: "Bru Instant Coffee 50g",
        skuCode: "BRU-COF-50G",
        cases: 10,
        unitPriceNPR: 4200,
      },
      {
        variantId: "var-005",
        variantName: "Wai Wai Quick Chicken 75g",
        skuCode: "WAI-CHK-75G",
        cases: 15,
        unitPriceNPR: 900,
      },
    ],
  },
  {
    orderId: "dord-011",
    orderNumber: "ORD-2026-00030",
    orderDate: "2026-09-18",
    skuCount: 1,
    totalCases: 30,
    orderValueNPR: 27000,
    status: "completed",
    items: [
      {
        variantId: "var-005",
        variantName: "Wai Wai Quick Chicken 75g",
        skuCode: "WAI-CHK-75G",
        cases: 30,
        unitPriceNPR: 900,
      },
    ],
  },
  {
    orderId: "dord-012",
    orderNumber: "ORD-2026-00025",
    orderDate: "2026-09-05",
    skuCount: 2,
    totalCases: 35,
    orderValueNPR: 43500,
    status: "completed",
    items: [
      {
        variantId: "var-001",
        variantName: "Maggi 2-Minute Noodles 70g",
        skuCode: "MAG-70G-01",
        cases: 25,
        unitPriceNPR: 600,
      },
      {
        variantId: "var-006",
        variantName: "Parle-G Gluco Biscuits 250g",
        skuCode: "PAR-GLU-250",
        cases: 10,
        unitPriceNPR: 2400,
      },
    ],
  },
  {
    orderId: "dord-013",
    orderNumber: "ORD-2026-00018",
    orderDate: "2026-08-22",
    skuCount: 2,
    totalCases: 30,
    orderValueNPR: 57000,
    status: "completed",
    items: [
      {
        variantId: "var-003",
        variantName: "Bru Instant Coffee 50g",
        skuCode: "BRU-COF-50G",
        cases: 10,
        unitPriceNPR: 4200,
      },
      {
        variantId: "var-005",
        variantName: "Wai Wai Quick Chicken 75g",
        skuCode: "WAI-CHK-75G",
        cases: 15,
        unitPriceNPR: 900,
      },
    ],
  },
  {
    orderId: "dord-014",
    orderNumber: "ORD-2026-00012",
    orderDate: "2026-08-10",
    skuCount: 1,
    totalCases: 40,
    orderValueNPR: 24000,
    status: "completed",
    items: [
      {
        variantId: "var-001",
        variantName: "Maggi 2-Minute Noodles 70g",
        skuCode: "MAG-70G-01",
        cases: 40,
        unitPriceNPR: 600,
      },
    ],
  },
  {
    orderId: "dord-015",
    orderNumber: "ORD-2026-00006",
    orderDate: "2026-07-25",
    skuCount: 2,
    totalCases: 35,
    orderValueNPR: 54000,
    status: "completed",
    items: [
      {
        variantId: "var-005",
        variantName: "Wai Wai Quick Chicken 75g",
        skuCode: "WAI-CHK-75G",
        cases: 20,
        unitPriceNPR: 900,
      },
      {
        variantId: "var-006",
        variantName: "Parle-G Gluco Biscuits 250g",
        skuCode: "PAR-GLU-250",
        cases: 15,
        unitPriceNPR: 2400,
      },
    ],
  },
  {
    orderId: "dord-016",
    orderNumber: "ORD-2025-00198",
    orderDate: "2025-12-15",
    skuCount: 2,
    totalCases: 30,
    orderValueNPR: 42000,
    status: "completed",
    items: [
      {
        variantId: "var-001",
        variantName: "Maggi 2-Minute Noodles 70g",
        skuCode: "MAG-70G-01",
        cases: 20,
        unitPriceNPR: 600,
      },
      {
        variantId: "var-003",
        variantName: "Bru Instant Coffee 50g",
        skuCode: "BRU-COF-50G",
        cases: 10,
        unitPriceNPR: 4200,
      },
    ],
  },
  {
    orderId: "dord-017",
    orderNumber: "ORD-2025-00185",
    orderDate: "2025-11-20",
    skuCount: 1,
    totalCases: 25,
    orderValueNPR: 22500,
    status: "completed",
    items: [
      {
        variantId: "var-005",
        variantName: "Wai Wai Quick Chicken 75g",
        skuCode: "WAI-CHK-75G",
        cases: 25,
        unitPriceNPR: 900,
      },
    ],
  },
  {
    orderId: "dord-018",
    orderNumber: "ORD-2026-00105",
    orderDate: "2026-11-24",
    skuCount: 2,
    totalCases: 30,
    orderValueNPR: 36000,
    status: "submitted",
    items: [
      {
        variantId: "var-001",
        variantName: "Maggi 2-Minute Noodles 70g",
        skuCode: "MAG-70G-01",
        cases: 20,
        unitPriceNPR: 600,
      },
      {
        variantId: "var-006",
        variantName: "Parle-G Gluco Biscuits 250g",
        skuCode: "PAR-GLU-250",
        cases: 10,
        unitPriceNPR: 2400,
      },
    ],
  },
];

// 4. Secondary Sales / Retailer Invoices (Status: Strictly Invoiced)
export const MOCK_SECONDARY_INVOICES: SecondaryInvoice[] = [
  {
    "Invoice_ID": "sinv-001",
    "Invoice_No": "INV-2026-00341",
    "Invoice_Date": "2026-11-24",
    "Retailer_ID": "ret-001",
    "Retailer_Name": "Bhatbhateni Supermarket",
    "Retailer_Code": "RET-001",
    "Beat": "Naxal-Baluwatar",
    "Total_Cases": 15,
    "SKU_Count": 3,
    "Total_Amount_NPR": 36000,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-001",
        "Variant_Name": "Maggi 2-Minute Noodles 70g",
        "SKU_Code": "MAG-70G-01",
        "Batch_Code": "BAT-2026-M01",
        "Cases": 5,
        "Base_Qty": 120,
        "Unit_Price_NPR": 720,
        "Line_Total_NPR": 3600
      },
      {
        "Variant_ID": "var-005",
        "Variant_Name": "Wai Wai Quick Chicken 75g",
        "SKU_Code": "WAI-CHK-75G",
        "Batch_Code": "BAT-2026-W01",
        "Cases": 5,
        "Base_Qty": 150,
        "Unit_Price_NPR": 1080,
        "Line_Total_NPR": 5400
      },
      {
        "Variant_ID": "var-003",
        "Variant_Name": "Bru Instant Coffee 50g",
        "SKU_Code": "BRU-COF-50G",
        "Batch_Code": "BAT-2026-B01",
        "Cases": 5,
        "Base_Qty": 120,
        "Unit_Price_NPR": 5400,
        "Line_Total_NPR": 27000
      }
    ]
  },
  {
    "Invoice_ID": "sinv-002",
    "Invoice_No": "INV-2026-00342",
    "Invoice_Date": "2026-11-23",
    "Retailer_ID": "ret-003",
    "Retailer_Name": "New Road Kirana Pasal",
    "Retailer_Code": "RET-003",
    "Beat": "New Road-Ason",
    "Total_Cases": 5,
    "SKU_Count": 2,
    "Total_Amount_NPR": 12960,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-001",
        "Variant_Name": "Maggi 2-Minute Noodles 70g",
        "SKU_Code": "MAG-70G-01",
        "Batch_Code": "BAT-2026-M01",
        "Cases": 3,
        "Base_Qty": 72,
        "Unit_Price_NPR": 720,
        "Line_Total_NPR": 2160
      },
      {
        "Variant_ID": "var-003",
        "Variant_Name": "Bru Instant Coffee 50g",
        "SKU_Code": "BRU-COF-50G",
        "Batch_Code": "BAT-2026-B01",
        "Cases": 2,
        "Base_Qty": 48,
        "Unit_Price_NPR": 5400,
        "Line_Total_NPR": 10800
      }
    ]
  },
  {
    "Invoice_ID": "sinv-003",
    "Invoice_No": "INV-2026-00343",
    "Invoice_Date": "2026-11-22",
    "Retailer_ID": "ret-002",
    "Retailer_Name": "Saleways Department Store",
    "Retailer_Code": "RET-002",
    "Beat": "Lazimpat-Maharajgunj",
    "Total_Cases": 12,
    "SKU_Count": 2,
    "Total_Amount_NPR": 19840,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-005",
        "Variant_Name": "Wai Wai Quick Chicken 75g",
        "SKU_Code": "WAI-CHK-75G",
        "Batch_Code": "BAT-2026-W01",
        "Cases": 8,
        "Base_Qty": 240,
        "Unit_Price_NPR": 1080,
        "Line_Total_NPR": 8640
      },
      {
        "Variant_ID": "var-006",
        "Variant_Name": "Parle-G Gluco Biscuits 250g",
        "SKU_Code": "PAR-GLU-250",
        "Batch_Code": "BAT-2026-P01",
        "Cases": 4,
        "Base_Qty": 96,
        "Unit_Price_NPR": 2800,
        "Line_Total_NPR": 11200
      }
    ]
  },
  {
    "Invoice_ID": "sinv-004",
    "Invoice_No": "INV-2026-00344",
    "Invoice_Date": "2026-11-21",
    "Retailer_ID": "ret-004",
    "Retailer_Name": "Teku Grocery Mart",
    "Retailer_Code": "RET-004",
    "Beat": "Teku-Kalimati",
    "Total_Cases": 5,
    "SKU_Count": 2,
    "Total_Amount_NPR": 11280,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-001",
        "Variant_Name": "Maggi 2-Minute Noodles 70g",
        "SKU_Code": "MAG-70G-01",
        "Batch_Code": "BAT-2026-M01",
        "Cases": 4,
        "Base_Qty": 96,
        "Unit_Price_NPR": 720,
        "Line_Total_NPR": 2880
      },
      {
        "Variant_ID": "var-009",
        "Variant_Name": "DDC Pure Cow Ghee 1L",
        "SKU_Code": "DDC-GHE-1L",
        "Batch_Code": "BAT-2026-D01",
        "Cases": 1,
        "Base_Qty": 12,
        "Unit_Price_NPR": 8400,
        "Line_Total_NPR": 8400
      }
    ]
  },
  {
    "Invoice_ID": "sinv-005",
    "Invoice_No": "INV-2026-00338",
    "Invoice_Date": "2026-11-19",
    "Retailer_ID": "ret-006",
    "Retailer_Name": "Big Mart Baluwatar",
    "Retailer_Code": "RET-006",
    "Beat": "Naxal-Baluwatar",
    "Total_Cases": 14,
    "SKU_Count": 3,
    "Total_Amount_NPR": 34520,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-001",
        "Variant_Name": "Maggi 2-Minute Noodles 70g",
        "SKU_Code": "MAG-70G-01",
        "Batch_Code": "BAT-2026-M01",
        "Cases": 6,
        "Base_Qty": 144,
        "Unit_Price_NPR": 720,
        "Line_Total_NPR": 4320
      },
      {
        "Variant_ID": "var-006",
        "Variant_Name": "Parle-G Gluco Biscuits 250g",
        "SKU_Code": "PAR-GLU-250",
        "Batch_Code": "BAT-2026-P01",
        "Cases": 5,
        "Base_Qty": 120,
        "Unit_Price_NPR": 2800,
        "Line_Total_NPR": 14000
      },
      {
        "Variant_ID": "var-003",
        "Variant_Name": "Bru Instant Coffee 50g",
        "SKU_Code": "BRU-COF-50G",
        "Batch_Code": "BAT-2026-B01",
        "Cases": 3,
        "Base_Qty": 72,
        "Unit_Price_NPR": 5400,
        "Line_Total_NPR": 16200
      }
    ]
  },
  {
    "Invoice_ID": "sinv-006",
    "Invoice_No": "INV-2026-00335",
    "Invoice_Date": "2026-11-17",
    "Retailer_ID": "ret-009",
    "Retailer_Name": "Koteshwor Supermarket",
    "Retailer_Code": "RET-009",
    "Beat": "Baneshwor-Koteshwor",
    "Total_Cases": 11,
    "SKU_Count": 2,
    "Total_Amount_NPR": 20520,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-005",
        "Variant_Name": "Wai Wai Quick Chicken 75g",
        "SKU_Code": "WAI-CHK-75G",
        "Batch_Code": "BAT-2026-W01",
        "Cases": 9,
        "Base_Qty": 270,
        "Unit_Price_NPR": 1080,
        "Line_Total_NPR": 9720
      },
      {
        "Variant_ID": "var-003",
        "Variant_Name": "Bru Instant Coffee 50g",
        "SKU_Code": "BRU-COF-50G",
        "Batch_Code": "BAT-2026-B01",
        "Cases": 2,
        "Base_Qty": 48,
        "Unit_Price_NPR": 5400,
        "Line_Total_NPR": 10800
      }
    ]
  },
  {
    "Invoice_ID": "sinv-007",
    "Invoice_No": "INV-2026-00331",
    "Invoice_Date": "2026-11-15",
    "Retailer_ID": "ret-005",
    "Retailer_Name": "Kalimati Wholesalers",
    "Retailer_Code": "RET-005",
    "Beat": "Kalimati-Kuleshwor",
    "Total_Cases": 18,
    "SKU_Count": 2,
    "Total_Amount_NPR": 29760,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-005",
        "Variant_Name": "Wai Wai Quick Chicken 75g",
        "SKU_Code": "WAI-CHK-75G",
        "Batch_Code": "BAT-2026-W01",
        "Cases": 12,
        "Base_Qty": 360,
        "Unit_Price_NPR": 1080,
        "Line_Total_NPR": 12960
      },
      {
        "Variant_ID": "var-006",
        "Variant_Name": "Parle-G Gluco Biscuits 250g",
        "SKU_Code": "PAR-GLU-250",
        "Batch_Code": "BAT-2026-P01",
        "Cases": 6,
        "Base_Qty": 144,
        "Unit_Price_NPR": 2800,
        "Line_Total_NPR": 16800
      }
    ]
  },
  {
    "Invoice_ID": "sinv-008",
    "Invoice_No": "INV-2026-00328",
    "Invoice_Date": "2026-11-13",
    "Retailer_ID": "ret-012",
    "Retailer_Name": "Boudha Stupa Grocers",
    "Retailer_Code": "RET-012",
    "Beat": "Boudha-Chabahil",
    "Total_Cases": 8,
    "SKU_Count": 2,
    "Total_Amount_NPR": 21120,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-001",
        "Variant_Name": "Maggi 2-Minute Noodles 70g",
        "SKU_Code": "MAG-70G-01",
        "Batch_Code": "BAT-2026-M01",
        "Cases": 6,
        "Base_Qty": 144,
        "Unit_Price_NPR": 720,
        "Line_Total_NPR": 4320
      },
      {
        "Variant_ID": "var-009",
        "Variant_Name": "DDC Pure Cow Ghee 1L",
        "SKU_Code": "DDC-GHE-1L",
        "Batch_Code": "BAT-2026-D01",
        "Cases": 2,
        "Base_Qty": 24,
        "Unit_Price_NPR": 8400,
        "Line_Total_NPR": 16800
      }
    ]
  },
  {
    "Invoice_ID": "sinv-009",
    "Invoice_No": "INV-2026-00324",
    "Invoice_Date": "2026-11-11",
    "Retailer_ID": "ret-014",
    "Retailer_Name": "Balaju Wholesale Depot",
    "Retailer_Code": "RET-014",
    "Beat": "Balaju-Swayambhu",
    "Total_Cases": 16,
    "SKU_Count": 2,
    "Total_Amount_NPR": 24000,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-001",
        "Variant_Name": "Maggi 2-Minute Noodles 70g",
        "SKU_Code": "MAG-70G-01",
        "Batch_Code": "BAT-2026-M01",
        "Cases": 10,
        "Base_Qty": 240,
        "Unit_Price_NPR": 720,
        "Line_Total_NPR": 7200
      },
      {
        "Variant_ID": "var-006",
        "Variant_Name": "Parle-G Gluco Biscuits 250g",
        "SKU_Code": "PAR-GLU-250",
        "Batch_Code": "BAT-2026-P01",
        "Cases": 6,
        "Base_Qty": 144,
        "Unit_Price_NPR": 2800,
        "Line_Total_NPR": 16800
      }
    ]
  },
  {
    "Invoice_ID": "sinv-010",
    "Invoice_No": "INV-2026-00319",
    "Invoice_Date": "2026-11-09",
    "Retailer_ID": "ret-008",
    "Retailer_Name": "Himalayan Provision Store",
    "Retailer_Code": "RET-008",
    "Beat": "Baneshwor-Koteshwor",
    "Total_Cases": 8,
    "SKU_Count": 2,
    "Total_Amount_NPR": 17280,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-005",
        "Variant_Name": "Wai Wai Quick Chicken 75g",
        "SKU_Code": "WAI-CHK-75G",
        "Batch_Code": "BAT-2026-W01",
        "Cases": 6,
        "Base_Qty": 180,
        "Unit_Price_NPR": 1080,
        "Line_Total_NPR": 6480
      },
      {
        "Variant_ID": "var-003",
        "Variant_Name": "Bru Instant Coffee 50g",
        "SKU_Code": "BRU-COF-50G",
        "Batch_Code": "BAT-2026-B01",
        "Cases": 2,
        "Base_Qty": 48,
        "Unit_Price_NPR": 5400,
        "Line_Total_NPR": 10800
      }
    ]
  },
  {
    "Invoice_ID": "sinv-011",
    "Invoice_No": "INV-2026-00314",
    "Invoice_Date": "2026-11-06",
    "Retailer_ID": "ret-010",
    "Retailer_Name": "Jawalakhel Daily Needs",
    "Retailer_Code": "RET-010",
    "Beat": "Patan-Jawalakhel",
    "Total_Cases": 10,
    "SKU_Count": 2,
    "Total_Amount_NPR": 15520,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-001",
        "Variant_Name": "Maggi 2-Minute Noodles 70g",
        "SKU_Code": "MAG-70G-01",
        "Batch_Code": "BAT-2026-M01",
        "Cases": 6,
        "Base_Qty": 144,
        "Unit_Price_NPR": 720,
        "Line_Total_NPR": 4320
      },
      {
        "Variant_ID": "var-006",
        "Variant_Name": "Parle-G Gluco Biscuits 250g",
        "SKU_Code": "PAR-GLU-250",
        "Batch_Code": "BAT-2026-P01",
        "Cases": 4,
        "Base_Qty": 96,
        "Unit_Price_NPR": 2800,
        "Line_Total_NPR": 11200
      }
    ]
  },
  {
    "Invoice_ID": "sinv-012",
    "Invoice_No": "INV-2026-00309",
    "Invoice_Date": "2026-11-04",
    "Retailer_ID": "ret-016",
    "Retailer_Name": "Thamel Tourist Provision",
    "Retailer_Code": "RET-016",
    "Beat": "Thamel-Lainchaur",
    "Total_Cases": 3,
    "SKU_Count": 2,
    "Total_Amount_NPR": 19200,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-003",
        "Variant_Name": "Bru Instant Coffee 50g",
        "SKU_Code": "BRU-COF-50G",
        "Batch_Code": "BAT-2026-B01",
        "Cases": 2,
        "Base_Qty": 48,
        "Unit_Price_NPR": 5400,
        "Line_Total_NPR": 10800
      },
      {
        "Variant_ID": "var-009",
        "Variant_Name": "DDC Pure Cow Ghee 1L",
        "SKU_Code": "DDC-GHE-1L",
        "Batch_Code": "BAT-2026-D01",
        "Cases": 1,
        "Base_Qty": 12,
        "Unit_Price_NPR": 8400,
        "Line_Total_NPR": 8400
      }
    ]
  },
  {
    "Invoice_ID": "sinv-013",
    "Invoice_No": "INV-2026-00304",
    "Invoice_Date": "2026-11-02",
    "Retailer_ID": "ret-001",
    "Retailer_Name": "Bhatbhateni Supermarket",
    "Retailer_Code": "RET-001",
    "Beat": "Naxal-Baluwatar",
    "Total_Cases": 20,
    "SKU_Count": 3,
    "Total_Amount_NPR": 45600,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-001",
        "Variant_Name": "Maggi 2-Minute Noodles 70g",
        "SKU_Code": "MAG-70G-01",
        "Batch_Code": "BAT-2026-M01",
        "Cases": 10,
        "Base_Qty": 240,
        "Unit_Price_NPR": 720,
        "Line_Total_NPR": 7200
      },
      {
        "Variant_ID": "var-006",
        "Variant_Name": "Parle-G Gluco Biscuits 250g",
        "SKU_Code": "PAR-GLU-250",
        "Batch_Code": "BAT-2026-P01",
        "Cases": 6,
        "Base_Qty": 144,
        "Unit_Price_NPR": 2800,
        "Line_Total_NPR": 16800
      },
      {
        "Variant_ID": "var-003",
        "Variant_Name": "Bru Instant Coffee 50g",
        "SKU_Code": "BRU-COF-50G",
        "Batch_Code": "BAT-2026-B01",
        "Cases": 4,
        "Base_Qty": 96,
        "Unit_Price_NPR": 5400,
        "Line_Total_NPR": 21600
      }
    ]
  },
  {
    "Invoice_ID": "sinv-014",
    "Invoice_No": "INV-2026-00298",
    "Invoice_Date": "2026-10-30",
    "Retailer_ID": "ret-013",
    "Retailer_Name": "Chabahil Corner Mart",
    "Retailer_Code": "RET-013",
    "Beat": "Boudha-Chabahil",
    "Total_Cases": 8,
    "SKU_Count": 2,
    "Total_Amount_NPR": 12080,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-005",
        "Variant_Name": "Wai Wai Quick Chicken 75g",
        "SKU_Code": "WAI-CHK-75G",
        "Batch_Code": "BAT-2026-W01",
        "Cases": 6,
        "Base_Qty": 180,
        "Unit_Price_NPR": 1080,
        "Line_Total_NPR": 6480
      },
      {
        "Variant_ID": "var-006",
        "Variant_Name": "Parle-G Gluco Biscuits 250g",
        "SKU_Code": "PAR-GLU-250",
        "Batch_Code": "BAT-2026-P01",
        "Cases": 2,
        "Base_Qty": 48,
        "Unit_Price_NPR": 2800,
        "Line_Total_NPR": 5600
      }
    ]
  },
  {
    "Invoice_ID": "sinv-015",
    "Invoice_No": "INV-2026-00293",
    "Invoice_Date": "2026-10-28",
    "Retailer_ID": "ret-020",
    "Retailer_Name": "Tripureshwor Traders",
    "Retailer_Code": "RET-020",
    "Beat": "Teku-Kalimati",
    "Total_Cases": 10,
    "SKU_Count": 2,
    "Total_Amount_NPR": 16560,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-001",
        "Variant_Name": "Maggi 2-Minute Noodles 70g",
        "SKU_Code": "MAG-70G-01",
        "Batch_Code": "BAT-2026-M01",
        "Cases": 8,
        "Base_Qty": 192,
        "Unit_Price_NPR": 720,
        "Line_Total_NPR": 5760
      },
      {
        "Variant_ID": "var-003",
        "Variant_Name": "Bru Instant Coffee 50g",
        "SKU_Code": "BRU-COF-50G",
        "Batch_Code": "BAT-2026-B01",
        "Cases": 2,
        "Base_Qty": 48,
        "Unit_Price_NPR": 5400,
        "Line_Total_NPR": 10800
      }
    ]
  },
  {
    "Invoice_ID": "sinv-016",
    "Invoice_No": "INV-2026-00289",
    "Invoice_Date": "2026-10-27",
    "Retailer_ID": "ret-007",
    "Retailer_Name": "Lazimpat Mini Mart",
    "Retailer_Code": "RET-007",
    "Beat": "Lazimpat-Maharajgunj",
    "Total_Cases": 5,
    "SKU_Count": 2,
    "Total_Amount_NPR": 11280,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-001",
        "Variant_Name": "Maggi 2-Minute Noodles 70g",
        "SKU_Code": "MAG-70G-01",
        "Batch_Code": "BAT-2026-M01",
        "Cases": 4,
        "Base_Qty": 96,
        "Unit_Price_NPR": 720,
        "Line_Total_NPR": 2880
      },
      {
        "Variant_ID": "var-009",
        "Variant_Name": "DDC Pure Cow Ghee 1L",
        "SKU_Code": "DDC-GHE-1L",
        "Batch_Code": "BAT-2026-D01",
        "Cases": 1,
        "Base_Qty": 12,
        "Unit_Price_NPR": 8400,
        "Line_Total_NPR": 8400
      }
    ]
  },
  {
    "Invoice_ID": "sinv-025",
    "Invoice_No": "INV-2026-00284",
    "Invoice_Date": "2026-10-25",
    "Retailer_ID": "ret-006",
    "Retailer_Name": "Big Mart Baluwatar",
    "Retailer_Code": "RET-006",
    "Beat": "Naxal-Baluwatar",
    "Total_Cases": 12,
    "SKU_Count": 2,
    "Total_Amount_NPR": 27360,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-003",
        "Variant_Name": "Bru Instant Coffee 50g",
        "SKU_Code": "BRU-COF-50G",
        "Batch_Code": "BAT-2026-B01",
        "Cases": 4,
        "Base_Qty": 96,
        "Unit_Price_NPR": 5400,
        "Line_Total_NPR": 21600
      },
      {
        "Variant_ID": "var-001",
        "Variant_Name": "Maggi 2-Minute Noodles 70g",
        "SKU_Code": "MAG-70G-01",
        "Batch_Code": "BAT-2026-M01",
        "Cases": 8,
        "Base_Qty": 192,
        "Unit_Price_NPR": 720,
        "Line_Total_NPR": 5760
      }
    ]
  },
  {
    "Invoice_ID": "sinv-026",
    "Invoice_No": "INV-2026-00281",
    "Invoice_Date": "2026-10-23",
    "Retailer_ID": "ret-001",
    "Retailer_Name": "Bhatbhateni Supermarket",
    "Retailer_Code": "RET-001",
    "Beat": "Naxal-Baluwatar",
    "Total_Cases": 13,
    "SKU_Count": 2,
    "Total_Amount_NPR": 36000,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-009",
        "Variant_Name": "DDC Pure Cow Ghee 1L",
        "SKU_Code": "DDC-GHE-1L",
        "Batch_Code": "BAT-2026-D01",
        "Cases": 3,
        "Base_Qty": 36,
        "Unit_Price_NPR": 8400,
        "Line_Total_NPR": 25200
      },
      {
        "Variant_ID": "var-005",
        "Variant_Name": "Wai Wai Quick Chicken 75g",
        "SKU_Code": "WAI-CHK-75G",
        "Batch_Code": "BAT-2026-W01",
        "Cases": 10,
        "Base_Qty": 300,
        "Unit_Price_NPR": 1080,
        "Line_Total_NPR": 10800
      }
    ]
  },
  {
    "Invoice_ID": "sinv-027",
    "Invoice_No": "INV-2026-00279",
    "Invoice_Date": "2026-10-21",
    "Retailer_ID": "ret-009",
    "Retailer_Name": "Koteshwor Supermarket",
    "Retailer_Code": "RET-009",
    "Beat": "Baneshwor-Koteshwor",
    "Total_Cases": 8,
    "SKU_Count": 2,
    "Total_Amount_NPR": 27600,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-006",
        "Variant_Name": "Parle-G Gluco Biscuits 250g",
        "SKU_Code": "PAR-GLU-250",
        "Batch_Code": "BAT-2026-P01",
        "Cases": 6,
        "Base_Qty": 144,
        "Unit_Price_NPR": 2800,
        "Line_Total_NPR": 16800
      },
      {
        "Variant_ID": "var-003",
        "Variant_Name": "Bru Instant Coffee 50g",
        "SKU_Code": "BRU-COF-50G",
        "Batch_Code": "BAT-2026-B01",
        "Cases": 2,
        "Base_Qty": 48,
        "Unit_Price_NPR": 5400,
        "Line_Total_NPR": 10800
      }
    ]
  },
  {
    "Invoice_ID": "sinv-017",
    "Invoice_No": "INV-2026-00276",
    "Invoice_Date": "2026-10-20",
    "Retailer_ID": "ret-002",
    "Retailer_Name": "Saleways Department Store",
    "Retailer_Code": "RET-002",
    "Beat": "Lazimpat-Maharajgunj",
    "Total_Cases": 14,
    "SKU_Count": 3,
    "Total_Amount_NPR": 31040,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-005",
        "Variant_Name": "Wai Wai Quick Chicken 75g",
        "SKU_Code": "WAI-CHK-75G",
        "Batch_Code": "BAT-2026-W01",
        "Cases": 8,
        "Base_Qty": 240,
        "Unit_Price_NPR": 1080,
        "Line_Total_NPR": 8640
      },
      {
        "Variant_ID": "var-006",
        "Variant_Name": "Parle-G Gluco Biscuits 250g",
        "SKU_Code": "PAR-GLU-250",
        "Batch_Code": "BAT-2026-P01",
        "Cases": 5,
        "Base_Qty": 120,
        "Unit_Price_NPR": 2800,
        "Line_Total_NPR": 14000
      },
      {
        "Variant_ID": "var-009",
        "Variant_Name": "DDC Pure Cow Ghee 1L",
        "SKU_Code": "DDC-GHE-1L",
        "Batch_Code": "BAT-2026-D01",
        "Cases": 1,
        "Base_Qty": 12,
        "Unit_Price_NPR": 8400,
        "Line_Total_NPR": 8400
      }
    ]
  },
  {
    "Invoice_ID": "sinv-028",
    "Invoice_No": "INV-2026-00272",
    "Invoice_Date": "2026-10-18",
    "Retailer_ID": "ret-014",
    "Retailer_Name": "Balaju Wholesale Depot",
    "Retailer_Code": "RET-014",
    "Beat": "Balaju-Swayambhu",
    "Total_Cases": 12,
    "SKU_Count": 2,
    "Total_Amount_NPR": 25920,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-003",
        "Variant_Name": "Bru Instant Coffee 50g",
        "SKU_Code": "BRU-COF-50G",
        "Batch_Code": "BAT-2026-B01",
        "Cases": 3,
        "Base_Qty": 72,
        "Unit_Price_NPR": 5400,
        "Line_Total_NPR": 16200
      },
      {
        "Variant_ID": "var-005",
        "Variant_Name": "Wai Wai Quick Chicken 75g",
        "SKU_Code": "WAI-CHK-75G",
        "Batch_Code": "BAT-2026-W01",
        "Cases": 9,
        "Base_Qty": 270,
        "Unit_Price_NPR": 1080,
        "Line_Total_NPR": 9720
      }
    ]
  },
  {
    "Invoice_ID": "sinv-029",
    "Invoice_No": "INV-2026-00269",
    "Invoice_Date": "2026-10-16",
    "Retailer_ID": "ret-012",
    "Retailer_Name": "Boudha Stupa Grocers",
    "Retailer_Code": "RET-012",
    "Beat": "Boudha-Chabahil",
    "Total_Cases": 15,
    "SKU_Count": 2,
    "Total_Amount_NPR": 21200,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-006",
        "Variant_Name": "Parle-G Gluco Biscuits 250g",
        "SKU_Code": "PAR-GLU-250",
        "Batch_Code": "BAT-2026-P01",
        "Cases": 5,
        "Base_Qty": 120,
        "Unit_Price_NPR": 2800,
        "Line_Total_NPR": 14000
      },
      {
        "Variant_ID": "var-001",
        "Variant_Name": "Maggi 2-Minute Noodles 70g",
        "SKU_Code": "MAG-70G-01",
        "Batch_Code": "BAT-2026-M01",
        "Cases": 10,
        "Base_Qty": 240,
        "Unit_Price_NPR": 720,
        "Line_Total_NPR": 7200
      }
    ]
  },
  {
    "Invoice_ID": "sinv-018",
    "Invoice_No": "INV-2026-00264",
    "Invoice_Date": "2026-10-12",
    "Retailer_ID": "ret-011",
    "Retailer_Name": "Lagankhel Kirana & Cold Store",
    "Retailer_Code": "RET-011",
    "Beat": "Patan-Jawalakhel",
    "Total_Cases": 9,
    "SKU_Count": 2,
    "Total_Amount_NPR": 12720,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-001",
        "Variant_Name": "Maggi 2-Minute Noodles 70g",
        "SKU_Code": "MAG-70G-01",
        "Batch_Code": "BAT-2026-M01",
        "Cases": 6,
        "Base_Qty": 144,
        "Unit_Price_NPR": 720,
        "Line_Total_NPR": 4320
      },
      {
        "Variant_ID": "var-006",
        "Variant_Name": "Parle-G Gluco Biscuits 250g",
        "SKU_Code": "PAR-GLU-250",
        "Batch_Code": "BAT-2026-P01",
        "Cases": 3,
        "Base_Qty": 72,
        "Unit_Price_NPR": 2800,
        "Line_Total_NPR": 8400
      }
    ]
  },
  {
    "Invoice_ID": "sinv-030",
    "Invoice_No": "INV-2026-00260",
    "Invoice_Date": "2026-10-10",
    "Retailer_ID": "ret-005",
    "Retailer_Name": "Kalimati Wholesalers",
    "Retailer_Code": "RET-005",
    "Beat": "Kalimati-Kuleshwor",
    "Total_Cases": 7,
    "SKU_Count": 2,
    "Total_Amount_NPR": 30800,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-009",
        "Variant_Name": "DDC Pure Cow Ghee 1L",
        "SKU_Code": "DDC-GHE-1L",
        "Batch_Code": "BAT-2026-D01",
        "Cases": 2,
        "Base_Qty": 24,
        "Unit_Price_NPR": 8400,
        "Line_Total_NPR": 16800
      },
      {
        "Variant_ID": "var-006",
        "Variant_Name": "Parle-G Gluco Biscuits 250g",
        "SKU_Code": "PAR-GLU-250",
        "Batch_Code": "BAT-2026-P01",
        "Cases": 5,
        "Base_Qty": 120,
        "Unit_Price_NPR": 2800,
        "Line_Total_NPR": 14000
      }
    ]
  },
  {
    "Invoice_ID": "sinv-031",
    "Invoice_No": "INV-2026-00255",
    "Invoice_Date": "2026-10-08",
    "Retailer_ID": "ret-016",
    "Retailer_Name": "Thamel Tourist Provision",
    "Retailer_Code": "RET-016",
    "Beat": "Thamel-Lainchaur",
    "Total_Cases": 4,
    "SKU_Count": 1,
    "Total_Amount_NPR": 21600,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-003",
        "Variant_Name": "Bru Instant Coffee 50g",
        "SKU_Code": "BRU-COF-50G",
        "Batch_Code": "BAT-2026-B01",
        "Cases": 4,
        "Base_Qty": 96,
        "Unit_Price_NPR": 5400,
        "Line_Total_NPR": 21600
      }
    ]
  },
  {
    "Invoice_ID": "sinv-019",
    "Invoice_No": "INV-2026-00251",
    "Invoice_Date": "2026-10-05",
    "Retailer_ID": "ret-018",
    "Retailer_Name": "Indrachowk Spice & Grocery",
    "Retailer_Code": "RET-018",
    "Beat": "New Road-Ason",
    "Total_Cases": 8,
    "SKU_Count": 2,
    "Total_Amount_NPR": 17280,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-005",
        "Variant_Name": "Wai Wai Quick Chicken 75g",
        "SKU_Code": "WAI-CHK-75G",
        "Batch_Code": "BAT-2026-W01",
        "Cases": 6,
        "Base_Qty": 180,
        "Unit_Price_NPR": 1080,
        "Line_Total_NPR": 6480
      },
      {
        "Variant_ID": "var-003",
        "Variant_Name": "Bru Instant Coffee 50g",
        "SKU_Code": "BRU-COF-50G",
        "Batch_Code": "BAT-2026-B01",
        "Cases": 2,
        "Base_Qty": 48,
        "Unit_Price_NPR": 5400,
        "Line_Total_NPR": 10800
      }
    ]
  },
  {
    "Invoice_ID": "sinv-032",
    "Invoice_No": "INV-2026-00248",
    "Invoice_Date": "2026-10-03",
    "Retailer_ID": "ret-008",
    "Retailer_Name": "Himalayan Provision Store",
    "Retailer_Code": "RET-008",
    "Beat": "Baneshwor-Koteshwor",
    "Total_Cases": 14,
    "SKU_Count": 2,
    "Total_Amount_NPR": 25440,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-006",
        "Variant_Name": "Parle-G Gluco Biscuits 250g",
        "SKU_Code": "PAR-GLU-250",
        "Batch_Code": "BAT-2026-P01",
        "Cases": 6,
        "Base_Qty": 144,
        "Unit_Price_NPR": 2800,
        "Line_Total_NPR": 16800
      },
      {
        "Variant_ID": "var-005",
        "Variant_Name": "Wai Wai Quick Chicken 75g",
        "SKU_Code": "WAI-CHK-75G",
        "Batch_Code": "BAT-2026-W01",
        "Cases": 8,
        "Base_Qty": 240,
        "Unit_Price_NPR": 1080,
        "Line_Total_NPR": 8640
      }
    ]
  },
  {
    "Invoice_ID": "sinv-033",
    "Invoice_No": "INV-2026-00242",
    "Invoice_Date": "2026-09-29",
    "Retailer_ID": "ret-010",
    "Retailer_Name": "Jawalakhel Daily Needs",
    "Retailer_Code": "RET-010",
    "Beat": "Patan-Jawalakhel",
    "Total_Cases": 11,
    "SKU_Count": 2,
    "Total_Amount_NPR": 21960,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-003",
        "Variant_Name": "Bru Instant Coffee 50g",
        "SKU_Code": "BRU-COF-50G",
        "Batch_Code": "BAT-2026-B01",
        "Cases": 3,
        "Base_Qty": 72,
        "Unit_Price_NPR": 5400,
        "Line_Total_NPR": 16200
      },
      {
        "Variant_ID": "var-001",
        "Variant_Name": "Maggi 2-Minute Noodles 70g",
        "SKU_Code": "MAG-70G-01",
        "Batch_Code": "BAT-2026-M01",
        "Cases": 8,
        "Base_Qty": 192,
        "Unit_Price_NPR": 720,
        "Line_Total_NPR": 5760
      }
    ]
  },
  {
    "Invoice_ID": "sinv-020",
    "Invoice_No": "INV-2026-00238",
    "Invoice_Date": "2026-09-26",
    "Retailer_ID": "ret-005",
    "Retailer_Name": "Kalimati Wholesalers",
    "Retailer_Code": "RET-005",
    "Beat": "Kalimati-Kuleshwor",
    "Total_Cases": 14,
    "SKU_Count": 2,
    "Total_Amount_NPR": 18400,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-001",
        "Variant_Name": "Maggi 2-Minute Noodles 70g",
        "SKU_Code": "MAG-70G-01",
        "Batch_Code": "BAT-2026-M01",
        "Cases": 10,
        "Base_Qty": 240,
        "Unit_Price_NPR": 720,
        "Line_Total_NPR": 7200
      },
      {
        "Variant_ID": "var-006",
        "Variant_Name": "Parle-G Gluco Biscuits 250g",
        "SKU_Code": "PAR-GLU-250",
        "Batch_Code": "BAT-2026-P01",
        "Cases": 4,
        "Base_Qty": 96,
        "Unit_Price_NPR": 2800,
        "Line_Total_NPR": 11200
      }
    ]
  },
  {
    "Invoice_ID": "sinv-021",
    "Invoice_No": "INV-2026-00224",
    "Invoice_Date": "2026-09-18",
    "Retailer_ID": "ret-017",
    "Retailer_Name": "Lainchaur Fresh & Dry",
    "Retailer_Code": "RET-017",
    "Beat": "Thamel-Lainchaur",
    "Total_Cases": 7,
    "SKU_Count": 2,
    "Total_Amount_NPR": 16200,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-005",
        "Variant_Name": "Wai Wai Quick Chicken 75g",
        "SKU_Code": "WAI-CHK-75G",
        "Batch_Code": "BAT-2026-W01",
        "Cases": 5,
        "Base_Qty": 150,
        "Unit_Price_NPR": 1080,
        "Line_Total_NPR": 5400
      },
      {
        "Variant_ID": "var-003",
        "Variant_Name": "Bru Instant Coffee 50g",
        "SKU_Code": "BRU-COF-50G",
        "Batch_Code": "BAT-2026-B01",
        "Cases": 2,
        "Base_Qty": 48,
        "Unit_Price_NPR": 5400,
        "Line_Total_NPR": 10800
      }
    ]
  },
  {
    "Invoice_ID": "sinv-022",
    "Invoice_No": "INV-2026-00210",
    "Invoice_Date": "2026-09-08",
    "Retailer_ID": "ret-022",
    "Retailer_Name": "Tinkune Highway Store",
    "Retailer_Code": "RET-022",
    "Beat": "Baneshwor-Koteshwor",
    "Total_Cases": 8,
    "SKU_Count": 2,
    "Total_Amount_NPR": 12000,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-001",
        "Variant_Name": "Maggi 2-Minute Noodles 70g",
        "SKU_Code": "MAG-70G-01",
        "Batch_Code": "BAT-2026-M01",
        "Cases": 5,
        "Base_Qty": 120,
        "Unit_Price_NPR": 720,
        "Line_Total_NPR": 3600
      },
      {
        "Variant_ID": "var-006",
        "Variant_Name": "Parle-G Gluco Biscuits 250g",
        "SKU_Code": "PAR-GLU-250",
        "Batch_Code": "BAT-2026-P01",
        "Cases": 3,
        "Base_Qty": 72,
        "Unit_Price_NPR": 2800,
        "Line_Total_NPR": 8400
      }
    ]
  },
  {
    "Invoice_ID": "sinv-023",
    "Invoice_No": "INV-2026-00192",
    "Invoice_Date": "2026-08-18",
    "Retailer_ID": "ret-001",
    "Retailer_Name": "Bhatbhateni Supermarket",
    "Retailer_Code": "RET-001",
    "Beat": "Naxal-Baluwatar",
    "Total_Cases": 16,
    "SKU_Count": 3,
    "Total_Amount_NPR": 36360,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-001",
        "Variant_Name": "Maggi 2-Minute Noodles 70g",
        "SKU_Code": "MAG-70G-01",
        "Batch_Code": "BAT-2026-M01",
        "Cases": 8,
        "Base_Qty": 192,
        "Unit_Price_NPR": 720,
        "Line_Total_NPR": 5760
      },
      {
        "Variant_ID": "var-005",
        "Variant_Name": "Wai Wai Quick Chicken 75g",
        "SKU_Code": "WAI-CHK-75G",
        "Batch_Code": "BAT-2026-W01",
        "Cases": 5,
        "Base_Qty": 150,
        "Unit_Price_NPR": 1080,
        "Line_Total_NPR": 5400
      },
      {
        "Variant_ID": "var-009",
        "Variant_Name": "DDC Pure Cow Ghee 1L",
        "SKU_Code": "DDC-GHE-1L",
        "Batch_Code": "BAT-2026-D01",
        "Cases": 3,
        "Base_Qty": 36,
        "Unit_Price_NPR": 8400,
        "Line_Total_NPR": 25200
      }
    ]
  },
  {
    "Invoice_ID": "sinv-024",
    "Invoice_No": "INV-2026-00178",
    "Invoice_Date": "2026-08-05",
    "Retailer_ID": "ret-014",
    "Retailer_Name": "Balaju Wholesale Depot",
    "Retailer_Code": "RET-014",
    "Beat": "Balaju-Swayambhu",
    "Total_Cases": 11,
    "SKU_Count": 2,
    "Total_Amount_NPR": 18760,
    "Status": "invoiced",
    "Lines": [
      {
        "Variant_ID": "var-005",
        "Variant_Name": "Wai Wai Quick Chicken 75g",
        "SKU_Code": "WAI-CHK-75G",
        "Batch_Code": "BAT-2026-W01",
        "Cases": 7,
        "Base_Qty": 210,
        "Unit_Price_NPR": 1080,
        "Line_Total_NPR": 7560
      },
      {
        "Variant_ID": "var-006",
        "Variant_Name": "Parle-G Gluco Biscuits 250g",
        "SKU_Code": "PAR-GLU-250",
        "Batch_Code": "BAT-2026-P01",
        "Cases": 4,
        "Base_Qty": 96,
        "Unit_Price_NPR": 2800,
        "Line_Total_NPR": 11200
      }
    ]
  }
];

// 5. Distributor Godown Physical Inventory (Teku Godown - loc-dwh-01)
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

export const MOCK_DISTRIBUTOR_GODOWN_STOCK: DistributorGodownStockItem[] = [
  // Teku Main Godown (Primary Hub)
  {
    variantId: "var-001",
    skuCode: "MAG-70G-01",
    variantName: "Maggi 2-Minute Noodles 70g",
    brand: "Maggi",
    category: "Instant Noodles",
    caseUnitName: "Case",
    caseFactor: 24,
    baseUnit: "Packet",
    cases: 35,
    quantityBase: 840,
    batchCode: "BAT-2026-M01",
    batchCount: 3,
    mfgDate: "2026-09-01",
    expiryDate: "2027-09-01",
    reorderLevelCases: 15,
    status: "healthy",
    warehouseId: "wh-teku",
    warehouseName: "Teku Main Godown",
    warehouseCode: "WH-DWH-01",
    ratePerCase: 600,
    lastUpdated: "Today, 10:24 AM",
  },
  {
    variantId: "var-005",
    skuCode: "WAI-CHK-75G",
    variantName: "Wai Wai Quick Chicken 75g",
    brand: "Wai Wai",
    category: "Instant Noodles",
    caseUnitName: "Case",
    caseFactor: 30,
    baseUnit: "Packet",
    cases: 25,
    quantityBase: 750,
    batchCode: "BAT-2026-W01",
    batchCount: 2,
    mfgDate: "2026-08-15",
    expiryDate: "2027-08-15",
    reorderLevelCases: 20,
    status: "healthy",
    warehouseId: "wh-teku",
    warehouseName: "Teku Main Godown",
    warehouseCode: "WH-DWH-01",
    ratePerCase: 1000,
    lastUpdated: "Today, 09:15 AM",
  },
  {
    variantId: "var-003",
    skuCode: "BRU-COF-50G",
    variantName: "Bru Instant Coffee 50g",
    brand: "Bru",
    category: "Beverages",
    caseUnitName: "Case",
    caseFactor: 24,
    baseUnit: "Jar",
    cases: 10,
    quantityBase: 240,
    batchCode: "BAT-2026-B01",
    batchCount: 1,
    mfgDate: "2026-07-01",
    expiryDate: "2028-07-01",
    reorderLevelCases: 10,
    status: "low_stock",
    warehouseId: "wh-teku",
    warehouseName: "Teku Main Godown",
    warehouseCode: "WH-DWH-01",
    ratePerCase: 9800,
    lastUpdated: "Yesterday, 4:40 PM",
  },
  {
    variantId: "var-006",
    skuCode: "PAR-GLU-250",
    variantName: "Parle-G Gluco Biscuits 250g",
    brand: "Parle",
    category: "Biscuits & Confectionery",
    caseUnitName: "Case",
    caseFactor: 24,
    baseUnit: "Pack",
    cases: 15,
    quantityBase: 360,
    batchCode: "BAT-2026-P01",
    batchCount: 2,
    mfgDate: "2026-09-10",
    expiryDate: "2027-03-10",
    reorderLevelCases: 12,
    status: "healthy",
    warehouseId: "wh-teku",
    warehouseName: "Teku Main Godown",
    warehouseCode: "WH-DWH-01",
    ratePerCase: 2000,
    lastUpdated: "Nov 25, 2026",
  },
  {
    variantId: "var-009",
    skuCode: "DDC-GHE-1L",
    variantName: "DDC Pure Cow Ghee 1L",
    brand: "DDC",
    category: "Dairy & Staples",
    caseUnitName: "Case",
    caseFactor: 12,
    baseUnit: "Pouch",
    cases: 0,
    quantityBase: 0,
    batchCode: "BAT-2026-D01",
    batchCount: 1,
    mfgDate: "2026-10-01",
    expiryDate: "2027-04-01",
    reorderLevelCases: 8,
    status: "out_of_stock",
    warehouseId: "wh-teku",
    warehouseName: "Teku Main Godown",
    warehouseCode: "WH-DWH-01",
    ratePerCase: 13200,
    lastUpdated: "Nov 24, 2026",
  },
  // Balaju Overflow Godown (Secondary / Overflow Facility)
  {
    variantId: "var-001",
    skuCode: "MAG-70G-01",
    variantName: "Maggi 2-Minute Noodles 70g",
    brand: "Maggi",
    category: "Instant Noodles",
    caseUnitName: "Case",
    caseFactor: 24,
    baseUnit: "Packet",
    cases: 20,
    quantityBase: 480,
    batchCode: "BAT-2026-M02",
    batchCount: 2,
    mfgDate: "2026-09-15",
    expiryDate: "2027-09-15",
    reorderLevelCases: 10,
    status: "healthy",
    warehouseId: "wh-balaju",
    warehouseName: "Balaju Overflow Godown",
    warehouseCode: "WH-DWH-03",
    ratePerCase: 600,
    lastUpdated: "Today, 08:30 AM",
  },
  {
    variantId: "var-005",
    skuCode: "WAI-CHK-75G",
    variantName: "Wai Wai Quick Chicken 75g",
    brand: "Wai Wai",
    category: "Instant Noodles",
    caseUnitName: "Case",
    caseFactor: 30,
    baseUnit: "Packet",
    cases: 12,
    quantityBase: 360,
    batchCode: "BAT-2026-W02",
    batchCount: 1,
    mfgDate: "2026-09-20",
    expiryDate: "2027-09-20",
    reorderLevelCases: 8,
    status: "healthy",
    warehouseId: "wh-balaju",
    warehouseName: "Balaju Overflow Godown",
    warehouseCode: "WH-DWH-03",
    ratePerCase: 1000,
    lastUpdated: "Yesterday, 2:15 PM",
  },
  {
    variantId: "var-006",
    skuCode: "PAR-GLU-250",
    variantName: "Parle-G Gluco Biscuits 250g",
    brand: "Parle",
    category: "Biscuits & Confectionery",
    caseUnitName: "Case",
    caseFactor: 24,
    baseUnit: "Pack",
    cases: 8,
    quantityBase: 192,
    batchCode: "BAT-2026-P02",
    batchCount: 1,
    mfgDate: "2026-08-20",
    expiryDate: "2027-02-20",
    reorderLevelCases: 10,
    status: "low_stock",
    warehouseId: "wh-balaju",
    warehouseName: "Balaju Overflow Godown",
    warehouseCode: "WH-DWH-03",
    ratePerCase: 2000,
    lastUpdated: "Nov 23, 2026",
  },
];

// Field Salesman Orders awaiting Billing & Dispatch at Distributor Godown
export const MOCK_FIELD_RETAILER_ORDERS: FieldRetailerOrder[] = [
  {
    id: "ro-101",
    orderNumber: "RO-2026-101",
    retailerId: "ret-001",
    retailerName: "Bhatbhateni Supermarket",
    retailerCode: "RET-001",
    route: "Naxal-Baluwatar",
    salesmanName: "Min Bahadur Gurung",
    salesmanPhone: "+977-9851088712",
    orderDate: "2026-11-25",
    volumeCases: 5,
    status: "pending_billing",
    items: [
      {
        variantId: "var-001",
        variantName: "Maggi 2-Minute Noodles 70g",
        skuCode: "MAG-70G-01",
        cases: 3,
        unitPriceNPR: 800,
      },
      {
        variantId: "var-005",
        variantName: "Wai Wai Quick Chicken 75g",
        skuCode: "WAI-CHK-75G",
        cases: 2,
        unitPriceNPR: 1200,
      },
    ],
  },
  {
    id: "ro-102",
    orderNumber: "RO-2026-102",
    retailerId: "ret-002",
    retailerName: "Saleways Department Store",
    retailerCode: "RET-002",
    route: "Lazimpat-Maharajgunj",
    salesmanName: "Bikash Gurung",
    salesmanPhone: "+977-9841234509",
    orderDate: "2026-11-25",
    volumeCases: 8,
    status: "pending_billing",
    items: [
      {
        variantId: "var-003",
        variantName: "Bru Instant Coffee 50g",
        skuCode: "BRU-COF-50G",
        cases: 3,
        unitPriceNPR: 6000,
      },
      {
        variantId: "var-006",
        variantName: "Parle-G Gluco Biscuits 250g",
        skuCode: "PAR-GLU-250",
        cases: 5,
        unitPriceNPR: 1200,
      },
    ],
  },
  {
    id: "ro-103",
    orderNumber: "RO-2026-103",
    retailerId: "ret-003",
    retailerName: "New Road Kirana Pasal",
    retailerCode: "RET-003",
    route: "New Road-Ason",
    salesmanName: "Ramesh Sharma",
    salesmanPhone: "+977-9803124567",
    orderDate: "2026-11-24",
    volumeCases: 4,
    status: "pending_billing",
    items: [
      {
        variantId: "var-005",
        variantName: "Wai Wai Quick Chicken 75g",
        skuCode: "WAI-CHK-75G",
        cases: 4,
        unitPriceNPR: 1100,
      },
    ],
  },
  {
    id: "ro-104",
    orderNumber: "RO-2026-104",
    retailerId: "ret-004",
    retailerName: "Teku Grocery Mart",
    retailerCode: "RET-004",
    route: "Teku-Kalimati",
    salesmanName: "Min Bahadur Gurung",
    salesmanPhone: "+977-9851088712",
    orderDate: "2026-11-24",
    volumeCases: 6,
    status: "pending_billing",
    items: [
      {
        variantId: "var-006",
        variantName: "Parle-G Gluco Biscuits 250g",
        skuCode: "PAR-GLU-250",
        cases: 6,
        unitPriceNPR: 2000,
      },
    ],
  },
];



