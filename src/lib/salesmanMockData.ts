export type SalesmanOrderStatus =
  | "New"
  | "Partly Invoiced"
  | "Invoiced"
  | "Cancelled";

export interface SalesmanProfile {
  id: string;
  employeeCode: string;
  name: string;
  phone: string;
  email: string;
  territory: string;
  distributorId: string;
  distributorName: string;
  distributorCode: string;
  distributorLocation: string;
  distributorPhone: string;
  joinedDate: string;
  status: "Active";
}

export interface SalesmanRetailer {
  id: string;
  code: string;
  shopName: string;
  proprietorName: string;
  phone: string;
  area: string;
  address: string;
  channelType: "Kirana Store" | "Mini Mart" | "Supermarket" | "Tea & Dairy Shop";
  lastVisitedLabel: string;
}

export type CatalogCategory =
  | "All"
  | "Noodles"
  | "Biscuits"
  | "Beverages"
  | "Dairy & Coffee"
  | "Personal Care";

export interface SalesmanProduct {
  id: string;
  sku: string;
  name: string;
  variant: string;
  category: Exclude<CatalogCategory, "All">;
  packSize: string;
  unit: "Cases" | "Packs";
  unitsPerCase: number;
}

export interface SalesmanOrderLine {
  productId: string;
  sku: string;
  productName: string;
  packSize: string;
  unit: "Cases" | "Packs";
  orderedQty: number;
  invoicedQty: number | null;
}

export interface SalesmanOrder {
  id: string;
  orderRef: string;
  retailerId: string;
  retailerName: string;
  retailerCode: string;
  area: string;
  submittedDateLabel: string;
  submittedTimeLabel: string;
  isToday?: boolean;
  status: SalesmanOrderStatus;
  note?: string;
  invoicedBy?: string;
  invoicedDateLabel?: string;
  items: SalesmanOrderLine[];
}

export const SALESMAN_PROFILE: SalesmanProfile = {
  id: "sm-04",
  employeeCode: "SM-KTM-04",
  name: "Ramesh Maharjan",
  phone: "+977 9841-552310",
  email: "ramesh.maharjan@ktmsuppliers.com.np",
  territory: "Central & North Kathmandu",
  distributorId: "dist-ktm-01",
  distributorName: "Kathmandu Suppliers Pvt. Ltd.",
  distributorCode: "DIST-KTM-001",
  distributorLocation: "Teku Main Godown, Kathmandu",
  distributorPhone: "+977 01-5362410",
  joinedDate: "14 Mar 2024",
  status: "Active",
};

export const INITIAL_RETAILERS: SalesmanRetailer[] = [
  {
    id: "ret-101",
    code: "RET-NX-01",
    shopName: "Shrestha Kirana & General Store",
    proprietorName: "Hari Krishna Shrestha",
    phone: "+977 9841-220145",
    area: "Naxal",
    address: "Naxal Bhagwati Marg, Ward 1, Kathmandu",
    channelType: "Kirana Store",
    lastVisitedLabel: "Today, 9:40 AM",
  },
  {
    id: "ret-102",
    code: "RET-MH-04",
    shopName: "Maharajgunj Mart",
    proprietorName: "Sita Gurung",
    phone: "+977 9851-089312",
    area: "Maharajgunj",
    address: "Chakrapath Chowk, Maharajgunj, Kathmandu",
    channelType: "Mini Mart",
    lastVisitedLabel: "Today, 11:05 AM",
  },
  {
    id: "ret-103",
    code: "RET-AS-09",
    shopName: "Annapurna Provision Store",
    proprietorName: "Bikash Tuladhar",
    phone: "+977 9849-331208",
    area: "Ason",
    address: "Ason Tole, Near Annapurna Temple, Kathmandu",
    channelType: "Kirana Store",
    lastVisitedLabel: "Yesterday",
  },
  {
    id: "ret-104",
    code: "RET-BL-03",
    shopName: "Baluwatar Fresh & Daily",
    proprietorName: "Prakash Adhikari",
    phone: "+977 9803-774519",
    area: "Baluwatar",
    address: "Pabitra Marg, Baluwatar, Kathmandu",
    channelType: "Supermarket",
    lastVisitedLabel: "2 days ago",
  },
  {
    id: "ret-105",
    code: "RET-BZ-07",
    shopName: "Newa Departmental Mini Mart",
    proprietorName: "Suman Manandhar",
    phone: "+977 9841-998120",
    area: "Lazimpat",
    address: "Lazimpat Main Road, Opposite Hotel Radisson",
    channelType: "Mini Mart",
    lastVisitedLabel: "3 days ago",
  },
  {
    id: "ret-106",
    code: "RET-CH-02",
    shopName: "Chabahil Corner Stores",
    proprietorName: "Nabin Karki",
    phone: "+977 9813-442910",
    area: "Chabahil",
    address: "Gopi Krishna Nagar, Chabahil, Kathmandu",
    channelType: "Kirana Store",
    lastVisitedLabel: "4 days ago",
  },
];

export const SALESMAN_CATALOG: SalesmanProduct[] = [
  {
    id: "prod-01",
    sku: "MAG-70G-01",
    name: "Maggi 2-Minute Noodles",
    variant: "Masala 70g",
    category: "Noodles",
    packSize: "70g x 24 Packs",
    unit: "Cases",
    unitsPerCase: 24,
  },
  {
    id: "prod-02",
    sku: "WAI-CHK-75G",
    name: "Wai Wai Quick Noodles",
    variant: "Chicken 75g",
    category: "Noodles",
    packSize: "75g x 30 Packs",
    unit: "Cases",
    unitsPerCase: 30,
  },
  {
    id: "prod-03",
    sku: "WAI-VEG-75G",
    name: "Wai Wai Quick Noodles",
    variant: "Veg Masala 75g",
    category: "Noodles",
    packSize: "75g x 30 Packs",
    unit: "Cases",
    unitsPerCase: 30,
  },
  {
    id: "prod-04",
    sku: "PAR-GLU-250",
    name: "Parle-G Gluco Biscuits",
    variant: "Family Pack 250g",
    category: "Biscuits",
    packSize: "250g x 24 Packs",
    unit: "Cases",
    unitsPerCase: 24,
  },
  {
    id: "prod-05",
    sku: "ORE-VAN-120",
    name: "Oreo Vanilla Creme",
    variant: "Standard 120g",
    category: "Biscuits",
    packSize: "120g x 24 Packs",
    unit: "Cases",
    unitsPerCase: 24,
  },
  {
    id: "prod-06",
    sku: "BRU-COF-50G",
    name: "Bru Instant Coffee",
    variant: "Pouch 50g",
    category: "Dairy & Coffee",
    packSize: "50g x 36 Pouches",
    unit: "Cases",
    unitsPerCase: 36,
  },
  {
    id: "prod-07",
    sku: "EVD-MLK-400",
    name: "Everyday Dairy Whitener",
    variant: "Refill 400g",
    category: "Dairy & Coffee",
    packSize: "400g x 12 Packs",
    unit: "Cases",
    unitsPerCase: 12,
  },
  {
    id: "prod-08",
    sku: "REL-MNG-1L",
    name: "Real Fruit Power Juice",
    variant: "Mango 1 Litre",
    category: "Beverages",
    packSize: "1L x 12 Tetra",
    unit: "Cases",
    unitsPerCase: 12,
  },
  {
    id: "prod-09",
    sku: "COC-500-24",
    name: "Coca-Cola PET Bottle",
    variant: "500ml",
    category: "Beverages",
    packSize: "500ml x 24 Bottles",
    unit: "Cases",
    unitsPerCase: 24,
  },
  {
    id: "prod-10",
    sku: "DET-SOP-125",
    name: "Dettol Original Soap",
    variant: "125g Bar",
    category: "Personal Care",
    packSize: "125g x 36 Bars",
    unit: "Cases",
    unitsPerCase: 36,
  },
];

export const INITIAL_ORDERS: SalesmanOrder[] = [
  {
    id: "ord-1042",
    orderRef: "SO-2026-1042",
    retailerId: "ret-101",
    retailerName: "Shrestha Kirana & General Store",
    retailerCode: "RET-NX-01",
    area: "Naxal",
    submittedDateLabel: "Today",
    submittedTimeLabel: "10:15 AM",
    isToday: true,
    status: "New",
    note: "Deliver before 4 PM if vehicle covers Naxal beat.",
    items: [
      {
        productId: "prod-01",
        sku: "MAG-70G-01",
        productName: "Maggi 2-Minute Noodles (Masala 70g)",
        packSize: "70g x 24 Packs",
        unit: "Cases",
        orderedQty: 5,
        invoicedQty: null,
      },
      {
        productId: "prod-04",
        sku: "PAR-GLU-250",
        productName: "Parle-G Gluco Biscuits (Family Pack 250g)",
        packSize: "250g x 24 Packs",
        unit: "Cases",
        orderedQty: 3,
        invoicedQty: null,
      },
      {
        productId: "prod-06",
        sku: "BRU-COF-50G",
        productName: "Bru Instant Coffee (Pouch 50g)",
        packSize: "50g x 36 Pouches",
        unit: "Cases",
        orderedQty: 2,
        invoicedQty: null,
      },
    ],
  },
  {
    id: "ord-1041",
    orderRef: "SO-2026-1041",
    retailerId: "ret-102",
    retailerName: "Maharajgunj Mart",
    retailerCode: "RET-MH-04",
    area: "Maharajgunj",
    submittedDateLabel: "Today",
    submittedTimeLabel: "11:20 AM",
    isToday: true,
    status: "Partly Invoiced",
    note: "Urgent weekend stock replenishment.",
    invoicedBy: "Distributor Billing Desk",
    invoicedDateLabel: "Today, 12:10 PM",
    items: [
      {
        productId: "prod-02",
        sku: "WAI-CHK-75G",
        productName: "Wai Wai Quick Noodles (Chicken 75g)",
        packSize: "75g x 30 Packs",
        unit: "Cases",
        orderedQty: 8,
        invoicedQty: 6,
      },
      {
        productId: "prod-08",
        sku: "REL-MNG-1L",
        productName: "Real Fruit Power Juice (Mango 1 Litre)",
        packSize: "1L x 12 Tetra",
        unit: "Cases",
        orderedQty: 4,
        invoicedQty: 4,
      },
      {
        productId: "prod-07",
        sku: "EVD-MLK-400",
        productName: "Everyday Dairy Whitener (Refill 400g)",
        packSize: "400g x 12 Packs",
        unit: "Cases",
        orderedQty: 3,
        invoicedQty: 0,
      },
    ],
  },
  {
    id: "ord-1038",
    orderRef: "SO-2026-1038",
    retailerId: "ret-103",
    retailerName: "Annapurna Provision Store",
    retailerCode: "RET-AS-09",
    area: "Ason",
    submittedDateLabel: "Yesterday",
    submittedTimeLabel: "03:45 PM",
    status: "Invoiced",
    invoicedBy: "Distributor Billing Desk",
    invoicedDateLabel: "Yesterday, 05:10 PM",
    items: [
      {
        productId: "prod-01",
        sku: "MAG-70G-01",
        productName: "Maggi 2-Minute Noodles (Masala 70g)",
        packSize: "70g x 24 Packs",
        unit: "Cases",
        orderedQty: 6,
        invoicedQty: 6,
      },
      {
        productId: "prod-05",
        sku: "ORE-VAN-120",
        productName: "Oreo Vanilla Creme (Standard 120g)",
        packSize: "120g x 24 Packs",
        unit: "Cases",
        orderedQty: 4,
        invoicedQty: 4,
      },
    ],
  },
  {
    id: "ord-1035",
    orderRef: "SO-2026-1035",
    retailerId: "ret-104",
    retailerName: "Baluwatar Fresh & Daily",
    retailerCode: "RET-BL-03",
    area: "Baluwatar",
    submittedDateLabel: "27 Nov 2026",
    submittedTimeLabel: "01:30 PM",
    status: "Invoiced",
    invoicedBy: "Distributor Billing Desk",
    invoicedDateLabel: "27 Nov 2026, 04:00 PM",
    items: [
      {
        productId: "prod-09",
        sku: "COC-500-24",
        productName: "Coca-Cola PET Bottle (500ml)",
        packSize: "500ml x 24 Bottles",
        unit: "Cases",
        orderedQty: 10,
        invoicedQty: 10,
      },
      {
        productId: "prod-10",
        sku: "DET-SOP-125",
        productName: "Dettol Original Soap (125g Bar)",
        packSize: "125g x 36 Bars",
        unit: "Cases",
        orderedQty: 2,
        invoicedQty: 2,
      },
    ],
  },
  {
    id: "ord-1031",
    orderRef: "SO-2026-1031",
    retailerId: "ret-106",
    retailerName: "Chabahil Corner Stores",
    retailerCode: "RET-CH-02",
    area: "Chabahil",
    submittedDateLabel: "25 Nov 2026",
    submittedTimeLabel: "11:00 AM",
    status: "Cancelled",
    note: "Retailer requested cancellation due to shop renovation.",
    items: [
      {
        productId: "prod-03",
        sku: "WAI-VEG-75G",
        productName: "Wai Wai Quick Noodles (Veg Masala 75g)",
        packSize: "75g x 30 Packs",
        unit: "Cases",
        orderedQty: 5,
        invoicedQty: 0,
      },
    ],
  },
];
