// Dead2Deal — Mock Product / Inventory Listings (v2 — Phase 2 expanded)
// All prices in INR (₹). Condition is ALWAYS seller-declared.
// Added: location field, 8 additional listings for marketplace richness.

export const CONDITIONS = {
  NEW_UNUSED:  'New / Unused',
  OPEN_BOX:    'Open Box',
  USED:        'Used',
  REFURBISHED: 'Refurbished',
};

export const LISTING_STATUS = {
  LIVE:         'Live',
  UNDER_REVIEW: 'Under Review',
  PENDING:      'Pending',
  SOLD:         'Sold',
};

// `value` is what the API matches against (the city as the listing stores it); `label` is what the
// filter shows. Sending the label made every location filter return nothing: the database holds
// "Bengaluru" and the dropdown sent "Bengaluru, KA".
export const LOCATION_OPTIONS = [
  { value: '', label: 'All India' },
  { value: 'Delhi', label: 'Delhi / NCR' },
  { value: 'Mumbai', label: 'Mumbai, MH' },
  { value: 'Bengaluru', label: 'Bengaluru, KA' },
  { value: 'Chennai', label: 'Chennai, TN' },
  { value: 'Hyderabad', label: 'Hyderabad, TS' },
  { value: 'Pune', label: 'Pune, MH' },
  { value: 'Ahmedabad', label: 'Ahmedabad, GJ' },
  { value: 'Kolkata', label: 'Kolkata, WB' },
  { value: 'Jaipur', label: 'Jaipur, RJ' },
  { value: 'Ludhiana', label: 'Ludhiana, PB' },
  { value: 'Rajpur', label: 'Rajpur, CG' },
  { value: 'Noida', label: 'Noida, UP' },
  { value: 'Indore', label: 'Indore, MP' },
  { value: 'Coimbatore', label: 'Coimbatore, TN' },
  { value: 'Kanpur', label: 'Kanpur, UP' },
];

export const LOCATIONS = [
  'All India',
  'Delhi / NCR',
  'Mumbai, MH',
  'Bengaluru, KA',
  'Chennai, TN',
  'Hyderabad, TS',
  'Pune, MH',
  'Ahmedabad, GJ',
  'Kolkata, WB',
  'Jaipur, RJ',
  'Ludhiana, PB',
  'Rajpur, CG',
  'Noida, UP',
  'Indore, MP',
  'Coimbatore, TN',
];

export const products = [
  /* ── 001 ─────────────────────────────────────────────── */
  {
    id: 'prod_001',
    title: 'Industrial Pump (Surplus)',
    category: 'Industrial Machinery',
    subcategory: 'Pumps',
    sellerId: 'seller_001',
    location: { city: 'Noida', state: 'UP', display: 'Noida, UP' },
    condition: CONDITIONS.NEW_UNUSED,
    conditionNote: 'Product is unused and in original condition. Seller-declared with supporting evidence.',
    evidenceFiles: { photos: 5, videos: 1, invoiceAvailable: true, otherDocuments: true },
    quantity: 50,
    moq: 10,
    pricePerUnit: 125000,
    brand: 'Kaveri',
    model: 'Kaveri KV-200',
    yearOfManufacture: 2022,
    description: 'Kaveri KV-200 series industrial pump, available in surplus due to project closure. Unused, stored in original packaging. Suitable for water supply, HVAC, and industrial fluid transfer.',
    images: ['https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=800&q=80'],
    status: LISTING_STATUS.LIVE,
    listedOn: '2024-09-10',
    offers: 3,
    featured: true,
    demandSignal: 'High Demand',
    marketIntelligence: {
      demand: 'High',
      marketPriceRange: { min: 118000, max: 130000 },
      potentialBuyerSegments: ['Industrial Distributors', 'EPC Companies'],
      recommendedLotSize: { min: 10, max: 50 },
      bestSalesChannels: ['Direct B2B', 'Distributors'],
    },
  },
  /* ── 002 ─────────────────────────────────────────────── */
  {
    id: 'prod_002',
    title: 'Solar Panels (Unused)',
    category: 'Electrical & Electronics',
    subcategory: 'Solar Equipment',
    sellerId: 'seller_002',
    location: { city: 'Ahmedabad', state: 'GJ', display: 'Ahmedabad, GJ' },
    condition: CONDITIONS.NEW_UNUSED,
    conditionNote: 'Brand new solar panels, never installed. Excess inventory from cancelled project.',
    evidenceFiles: { photos: 8, videos: 0, invoiceAvailable: true, otherDocuments: true },
    quantity: 300,
    moq: 50,
    pricePerUnit: 22500,
    brand: 'Trina Solar',
    model: 'TSM-DE17M',
    yearOfManufacture: 2023,
    description: '400W monocrystalline solar panels ideal for rooftop solar installations, solar farms, and commercial projects. Available in bulk with original manufacturer warranty documents.',
    images: ['https://images.unsplash.com/photo-1509391366360-2e959784a276?w=800&q=80'],
    status: LISTING_STATUS.LIVE,
    listedOn: '2024-09-08',
    offers: 7,
    featured: true,
    demandSignal: 'Very High Demand',
    marketIntelligence: {
      demand: 'Very High',
      marketPriceRange: { min: 20000, max: 26000 },
      potentialBuyerSegments: ['EPC Companies', 'Solar Developers', 'Distributors'],
      recommendedLotSize: { min: 50, max: 200 },
      bestSalesChannels: ['Direct B2B', 'Tenders'],
    },
  },
  /* ── 003 ─────────────────────────────────────────────── */
  {
    id: 'prod_003',
    title: 'MS Steel Pipes',
    category: 'Metals & Raw Materials',
    subcategory: 'Steel Pipes',
    sellerId: 'seller_003',
    location: { city: 'Rajpur', state: 'CG', display: 'Rajpur, CG' },
    condition: CONDITIONS.NEW_UNUSED,
    conditionNote: 'New steel pipes, stored in warehouse. Surplus from construction project.',
    evidenceFiles: { photos: 4, videos: 0, invoiceAvailable: true, otherDocuments: false },
    quantity: 2000,
    moq: 100,
    pricePerUnit: 76000,
    brand: 'Sagar Steel',
    model: 'ERW 6 Inch',
    yearOfManufacture: 2023,
    description: 'Mild steel ERW pipes, 6 inch diameter, 6 metre lengths. ISI marked, suitable for water supply, gas pipelines, and structural applications.',
    images: ['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80'],
    status: LISTING_STATUS.LIVE,
    listedOn: '2024-09-06',
    offers: 2,
    featured: false,
    demandSignal: 'Moderate Demand',
    marketIntelligence: {
      demand: 'Moderate',
      marketPriceRange: { min: 72000, max: 82000 },
      potentialBuyerSegments: ['Construction Companies', 'Pipe Distributors'],
      recommendedLotSize: { min: 100, max: 500 },
      bestSalesChannels: ['Distributors', 'Direct B2B'],
    },
  },
  /* ── 004 ─────────────────────────────────────────────── */
  {
    id: 'prod_004',
    title: 'Office Workstations (Bulk)',
    category: 'Furniture & Office Equipment',
    subcategory: 'Workstations',
    sellerId: 'seller_004',
    location: { city: 'Gurgaon', state: 'HR', display: 'Gurgaon, HR' },
    condition: CONDITIONS.USED,
    conditionNote: 'Good working condition office workstations from corporate office relocation.',
    evidenceFiles: { photos: 12, videos: 2, invoiceAvailable: false, otherDocuments: true },
    quantity: 100,
    moq: 10,
    pricePerUnit: 8500,
    brand: 'Goverdhan Interio',
    model: 'WT-240',
    yearOfManufacture: 2020,
    description: 'Goverdhan Interio workstations with partition panels, cable management and drawer units. Available from corporate office relocation. Buyer can inspect before purchase.',
    images: ['https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=80'],
    status: LISTING_STATUS.LIVE,
    listedOn: '2024-09-05',
    offers: 5,
    featured: false,
    demandSignal: 'Recovery Opportunity',
    marketIntelligence: {
      demand: 'Moderate',
      marketPriceRange: { min: 7500, max: 10000 },
      potentialBuyerSegments: ['Startups', 'SMEs', 'Refurbishers'],
      recommendedLotSize: { min: 10, max: 50 },
      bestSalesChannels: ['Direct B2B', 'Online B2B Platforms'],
    },
  },
  /* ── 005 ─────────────────────────────────────────────── */
  {
    id: 'prod_005',
    title: 'CNC Machine (Used)',
    category: 'Industrial Machinery',
    subcategory: 'CNC Machines',
    sellerId: 'seller_005',
    location: { city: 'Pune', state: 'MH', display: 'Pune, MH' },
    condition: CONDITIONS.USED,
    conditionNote: 'Fully functional CNC machine, sold due to plant upgrade. Service history available.',
    evidenceFiles: { photos: 10, videos: 3, invoiceAvailable: true, otherDocuments: true },
    quantity: 1,
    moq: 1,
    pricePerUnit: 480000,
    brand: 'Makino',
    model: 'S33 Vertical',
    yearOfManufacture: 2019,
    description: 'Makino S33 vertical machining center with full tooling set. Plant upgrade sale — machine is fully operational. Buyer to arrange transportation. Service records available.',
    images: ['https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=800&q=80'],
    status: LISTING_STATUS.LIVE,
    listedOn: '2024-09-04',
    offers: 1,
    featured: true,
    demandSignal: 'High Demand',
    marketIntelligence: {
      demand: 'High',
      marketPriceRange: { min: 420000, max: 550000 },
      potentialBuyerSegments: ['Auto Component Manufacturers', 'Job Shops', 'Tool Rooms'],
      recommendedLotSize: { min: 1, max: 1 },
      bestSalesChannels: ['Direct B2B', 'Industry Auctions'],
    },
  },
  /* ── 006 ─────────────────────────────────────────────── */
  {
    id: 'prod_006',
    title: 'Electrical Panels',
    category: 'Electrical & Electronics',
    subcategory: 'Switchgear',
    sellerId: 'seller_006',
    location: { city: 'Bengaluru', state: 'KA', display: 'Bengaluru, KA' },
    condition: CONDITIONS.NEW_UNUSED,
    conditionNote: 'New, unused electrical panels. Cancelled project surplus. Factory packed.',
    evidenceFiles: { photos: 6, videos: 0, invoiceAvailable: true, otherDocuments: true },
    quantity: 30,
    moq: 5,
    pricePerUnit: 48000,
    brand: 'Shreyas Electric Electric',
    model: 'PowerPact B',
    yearOfManufacture: 2023,
    description: 'Shreyas Electric Electric PowerPact distribution boards, suitable for commercial and industrial electrical installations. Original packaging with test certificates.',
    images: ['https://images.unsplash.com/photo-1558618047-f4e80a4cbc98?w=800&q=80'],
    status: LISTING_STATUS.LIVE,
    listedOn: '2024-09-03',
    offers: 4,
    featured: false,
    demandSignal: 'High Demand',
    marketIntelligence: {
      demand: 'High',
      marketPriceRange: { min: 44000, max: 55000 },
      potentialBuyerSegments: ['Electrical Contractors', 'Industrial Plants'],
      recommendedLotSize: { min: 5, max: 20 },
      bestSalesChannels: ['Electrical Distributors', 'Direct B2B'],
    },
  },
  /* ── 007 ─────────────────────────────────────────────── */
  {
    id: 'prod_007',
    title: 'Packaging Material (Rolls)',
    category: 'Packaging Materials',
    subcategory: 'BOPP Films',
    sellerId: 'seller_007',
    location: { city: 'Delhi', state: 'DL', display: 'Delhi, DL' },
    condition: CONDITIONS.NEW_UNUSED,
    conditionNote: 'Brand new BOPP rolls, factory sealed. Excess from production batch.',
    evidenceFiles: { photos: 3, videos: 0, invoiceAvailable: true, otherDocuments: false },
    quantity: 10000,
    moq: 500,
    pricePerUnit: 12000,
    brand: 'Supreme',
    model: 'BOPP 40 Micron',
    yearOfManufacture: 2024,
    description: 'BOPP transparent film rolls, 40 micron thickness, 500mm width. Suitable for flexible packaging, lamination, and printing applications.',
    images: ['https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?w=800&q=80'],
    status: LISTING_STATUS.LIVE,
    listedOn: '2024-09-02',
    offers: 6,
    featured: false,
    demandSignal: 'Very High Demand',
    marketIntelligence: {
      demand: 'Very High',
      marketPriceRange: { min: 10500, max: 13500 },
      potentialBuyerSegments: ['FMCG Companies', 'Packaging Converters', 'Printers'],
      recommendedLotSize: { min: 500, max: 3000 },
      bestSalesChannels: ['Packaging Distributors', 'Direct B2B'],
    },
  },
  /* ── 008 ─────────────────────────────────────────────── */
  {
    id: 'prod_008',
    title: 'LED Panels (Bulk)',
    category: 'Electrical & Electronics',
    subcategory: 'Lighting',
    sellerId: 'seller_008',
    location: { city: 'Mumbai', state: 'MH', display: 'Mumbai, MH' },
    condition: CONDITIONS.OPEN_BOX,
    conditionNote: 'Open box LED panels. Unboxed for quality check, never installed.',
    evidenceFiles: { photos: 7, videos: 1, invoiceAvailable: true, otherDocuments: false },
    quantity: 1000,
    moq: 50,
    pricePerUnit: 2350,
    brand: 'Syska',
    model: '36W Panel Light',
    yearOfManufacture: 2023,
    description: 'Syska 36W slim LED panels, neutral white 4000K. Open box — unboxed for QC inspection, otherwise unused. Suitable for offices, retail, and commercial spaces.',
    images: ['https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?w=800&q=80'],
    status: LISTING_STATUS.LIVE,
    listedOn: '2024-08-30',
    offers: 9,
    featured: true,
    demandSignal: 'Very High Demand',
    marketIntelligence: {
      demand: 'Very High',
      marketPriceRange: { min: 2000, max: 2800 },
      potentialBuyerSegments: ['Electrical Contractors', 'Interior Designers', 'Builders'],
      recommendedLotSize: { min: 50, max: 300 },
      bestSalesChannels: ['Electrical Distributors', 'Online B2B', 'Direct B2B'],
    },
  },
  /* ── 009 ─────────────────────────────────────────────── */
  {
    id: 'prod_009',
    title: 'Polypropylene Granules',
    category: 'Chemicals & Polymers',
    subcategory: 'Polymers',
    sellerId: 'seller_003',
    location: { city: 'Rajpur', state: 'CG', display: 'Rajpur, CG' },
    condition: CONDITIONS.NEW_UNUSED,
    conditionNote: 'Virgin PP granules, sealed in 25kg bags. Excess procurement from production shutdown.',
    evidenceFiles: { photos: 4, videos: 0, invoiceAvailable: true, otherDocuments: true },
    quantity: 5000,
    moq: 500,
    pricePerUnit: 950,
    brand: 'Reliant Polymers',
    model: 'H110MA PP',
    yearOfManufacture: 2024,
    description: 'Reliant Polymers H110MA homopolymer PP granules. Virgin material, suitable for injection moulding, film extrusion, and automotive parts.',
    images: ['https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=800&q=80'],
    status: LISTING_STATUS.LIVE,
    listedOn: '2024-08-28',
    offers: 4,
    featured: false,
    demandSignal: 'High Demand',
    marketIntelligence: {
      demand: 'High',
      marketPriceRange: { min: 880, max: 1050 },
      potentialBuyerSegments: ['Plastics Processors', 'Moulding Units', 'Exporters'],
      recommendedLotSize: { min: 500, max: 2000 },
      bestSalesChannels: ['Distributors', 'Direct B2B'],
    },
  },
  /* ── 010 ─────────────────────────────────────────────── */
  {
    id: 'prod_010',
    title: 'Air Compressor Units',
    category: 'Industrial Machinery',
    subcategory: 'Compressors',
    sellerId: 'seller_005',
    location: { city: 'Pune', state: 'MH', display: 'Pune, MH' },
    condition: CONDITIONS.REFURBISHED,
    conditionNote: 'Professionally refurbished by OEM-authorised service centre. 6-month warranty from seller.',
    evidenceFiles: { photos: 8, videos: 2, invoiceAvailable: true, otherDocuments: true },
    quantity: 8,
    moq: 1,
    pricePerUnit: 185000,
    brand: 'Ambika Compressors',
    model: 'GA 11',
    yearOfManufacture: 2018,
    description: 'Ambika Compressors GA 11 screw compressors, refurbished to working condition. Suitable for manufacturing plants, automotive workshops, and general industrial use.',
    images: ['https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=800&q=80'],
    status: LISTING_STATUS.LIVE,
    listedOn: '2024-08-25',
    offers: 2,
    featured: false,
    demandSignal: 'Recovery Opportunity',
    marketIntelligence: {
      demand: 'Moderate',
      marketPriceRange: { min: 170000, max: 220000 },
      potentialBuyerSegments: ['SME Manufacturers', 'Auto Workshops', 'Distributors'],
      recommendedLotSize: { min: 1, max: 5 },
      bestSalesChannels: ['Direct B2B', 'Industry Auctions'],
    },
  },
  /* ── 011 ─────────────────────────────────────────────── */
  {
    id: 'prod_011',
    title: 'Server Racks & UPS Units',
    category: 'Electrical & Electronics',
    subcategory: 'IT Infrastructure',
    sellerId: 'seller_006',
    location: { city: 'Bengaluru', state: 'KA', display: 'Bengaluru, KA' },
    condition: CONDITIONS.USED,
    conditionNote: 'Decommissioned from a data centre. All units functional and tested before listing.',
    evidenceFiles: { photos: 15, videos: 1, invoiceAvailable: false, otherDocuments: true },
    quantity: 20,
    moq: 2,
    pricePerUnit: 35000,
    brand: 'Aparna Power',
    model: 'SX 42U Rack + Smart-UPS',
    yearOfManufacture: 2020,
    description: 'Aparna Power NetShelter SX 42U server racks bundled with Aparna Power Smart-UPS 3000VA units. Decommissioned from a corporate data centre migration. Functional, tested, available for immediate dispatch.',
    images: ['https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800&q=80'],
    status: LISTING_STATUS.LIVE,
    listedOn: '2024-08-22',
    offers: 3,
    featured: false,
    demandSignal: 'High Demand',
    marketIntelligence: {
      demand: 'High',
      marketPriceRange: { min: 30000, max: 42000 },
      potentialBuyerSegments: ['IT Companies', 'Data Centres', 'System Integrators'],
      recommendedLotSize: { min: 2, max: 10 },
      bestSalesChannels: ['Direct B2B', 'IT Distributors'],
    },
  },
  /* ── 012 ─────────────────────────────────────────────── */
  {
    id: 'prod_012',
    title: 'Corrugated Cardboard Boxes',
    category: 'Packaging Materials',
    subcategory: 'Corrugated Boxes',
    sellerId: 'seller_007',
    location: { city: 'Delhi', state: 'DL', display: 'Delhi, DL' },
    condition: CONDITIONS.NEW_UNUSED,
    conditionNote: 'Brand new, flat-packed corrugated boxes. Excess production from seasonal demand dip.',
    evidenceFiles: { photos: 3, videos: 0, invoiceAvailable: true, otherDocuments: false },
    quantity: 50000,
    moq: 5000,
    pricePerUnit: 28,
    brand: 'In-house',
    model: '5-Ply 12x10x8 Inch',
    yearOfManufacture: 2024,
    description: '5-ply corrugated shipping boxes, 12x10x8 inch. Suitable for FMCG, e-commerce, and export packaging. Flat-packed for easy storage and transport.',
    images: ['https://images.unsplash.com/photo-1553413077-190dd305871c?w=800&q=80'],
    status: LISTING_STATUS.LIVE,
    listedOn: '2024-08-20',
    offers: 11,
    featured: false,
    demandSignal: 'Very High Demand',
    marketIntelligence: {
      demand: 'Very High',
      marketPriceRange: { min: 24, max: 35 },
      potentialBuyerSegments: ['E-commerce Sellers', 'FMCG Companies', 'Exporters'],
      recommendedLotSize: { min: 5000, max: 20000 },
      bestSalesChannels: ['Distributors', 'Online B2B', 'Direct B2B'],
    },
  },
  /* ── 013 ─────────────────────────────────────────────── */
  {
    id: 'prod_013',
    title: 'Copper Wire (Surplus Stock)',
    category: 'Metals & Raw Materials',
    subcategory: 'Copper Products',
    sellerId: 'seller_008',
    location: { city: 'Mumbai', state: 'MH', display: 'Mumbai, MH' },
    condition: CONDITIONS.NEW_UNUSED,
    conditionNote: 'New copper wire reels, excess from cancelled wiring project. Still in factory packaging.',
    evidenceFiles: { photos: 5, videos: 0, invoiceAvailable: true, otherDocuments: true },
    quantity: 300,
    moq: 20,
    pricePerUnit: 18500,
    brand: 'Copperline',
    model: '4mm FRLS Cable',
    yearOfManufacture: 2023,
    description: 'Copperline FRLS 4mm copper wire reels (100m each). New, unused, excess from electrical project cancellation. BIS certified, fire-retardant, low-smoke.',
    images: ['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80'],
    status: LISTING_STATUS.LIVE,
    listedOn: '2024-08-18',
    offers: 5,
    featured: false,
    demandSignal: 'High Demand',
    marketIntelligence: {
      demand: 'High',
      marketPriceRange: { min: 17000, max: 21000 },
      potentialBuyerSegments: ['Electrical Contractors', 'Construction Companies'],
      recommendedLotSize: { min: 20, max: 100 },
      bestSalesChannels: ['Electrical Distributors', 'Direct B2B'],
    },
  },
  /* ── 014 ─────────────────────────────────────────────── */
  {
    id: 'prod_014',
    title: 'Forklift Trucks (Used)',
    category: 'Industrial Machinery',
    subcategory: 'Material Handling',
    sellerId: 'seller_001',
    location: { city: 'Noida', state: 'UP', display: 'Noida, UP' },
    condition: CONDITIONS.USED,
    conditionNote: 'Used forklifts from warehouse closure. All units tested and operational.',
    evidenceFiles: { photos: 20, videos: 4, invoiceAvailable: true, otherDocuments: true },
    quantity: 5,
    moq: 1,
    pricePerUnit: 420000,
    brand: 'Toyota',
    model: '8FBN25',
    yearOfManufacture: 2017,
    description: 'Toyota 8FBN25 electric forklift, 2.5 tonne capacity. Warehouse closure sale. All 5 units inspected and operational. Battery health: 65–80%. Ideal for warehouse and logistics operations.',
    images: ['https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=800&q=80'],
    status: LISTING_STATUS.LIVE,
    listedOn: '2024-08-15',
    offers: 2,
    featured: false,
    demandSignal: 'Recovery Opportunity',
    marketIntelligence: {
      demand: 'Moderate',
      marketPriceRange: { min: 380000, max: 480000 },
      potentialBuyerSegments: ['Warehouse Operators', '3PL Companies', 'Distributors'],
      recommendedLotSize: { min: 1, max: 5 },
      bestSalesChannels: ['Direct B2B', 'Equipment Auctions'],
    },
  },
  /* ── 015 ─────────────────────────────────────────────── */
  {
    id: 'prod_015',
    title: 'Aluminium Alloy Sheets',
    category: 'Metals & Raw Materials',
    subcategory: 'Aluminium Products',
    sellerId: 'seller_003',
    location: { city: 'Rajpur', state: 'CG', display: 'Rajpur, CG' },
    condition: CONDITIONS.NEW_UNUSED,
    conditionNote: 'Fresh stock, not used. Surplus due to project specification change.',
    evidenceFiles: { photos: 4, videos: 0, invoiceAvailable: true, otherDocuments: false },
    quantity: 800,
    moq: 50,
    pricePerUnit: 14200,
    brand: 'Hindan Aluminium',
    model: '6061-T6 Sheet 3mm',
    yearOfManufacture: 2024,
    description: 'Hindan Aluminium 6061-T6 aluminium alloy sheets, 3mm thickness, 1220x2440mm panels. Surplus from project specification change. Ideal for aerospace, automotive, and structural fabrication.',
    images: ['https://images.unsplash.com/photo-1518623489648-a173ef7824f3?w=800&q=80'],
    status: LISTING_STATUS.LIVE,
    listedOn: '2024-08-12',
    offers: 3,
    featured: false,
    demandSignal: 'High Demand',
    marketIntelligence: {
      demand: 'High',
      marketPriceRange: { min: 13000, max: 16000 },
      potentialBuyerSegments: ['Fabricators', 'Auto Parts Manufacturers'],
      recommendedLotSize: { min: 50, max: 300 },
      bestSalesChannels: ['Metal Distributors', 'Direct B2B'],
    },
  },
  /* ── 016 ─────────────────────────────────────────────── */
  {
    id: 'prod_016',
    title: 'Industrial Shelving Units',
    category: 'Furniture & Office Equipment',
    subcategory: 'Shelving',
    sellerId: 'seller_004',
    location: { city: 'Gurgaon', state: 'HR', display: 'Gurgaon, HR' },
    condition: CONDITIONS.USED,
    conditionNote: 'Heavy-duty warehouse shelving from closed distribution centre. Structurally sound.',
    evidenceFiles: { photos: 18, videos: 1, invoiceAvailable: false, otherDocuments: true },
    quantity: 150,
    moq: 10,
    pricePerUnit: 6500,
    brand: 'Mecalux',
    model: 'Pallet Rack 4m',
    yearOfManufacture: 2016,
    description: 'Mecalux heavy-duty pallet racking, 4m height x 1m depth x 2.7m width bays. Closed distribution centre sale. 150 bays available. Inspection welcome.',
    images: ['https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=800&q=80'],
    status: LISTING_STATUS.LIVE,
    listedOn: '2024-08-10',
    offers: 4,
    featured: false,
    demandSignal: 'Recovery Opportunity',
    marketIntelligence: {
      demand: 'Moderate',
      marketPriceRange: { min: 5500, max: 7500 },
      potentialBuyerSegments: ['Warehouses', 'Retail Chains', 'Distributors'],
      recommendedLotSize: { min: 10, max: 50 },
      bestSalesChannels: ['Direct B2B', 'Industrial Auctions'],
    },
  },
];

/* ── Utility Functions ─────────────────────────────────────── */
export const getProductById = (id) => products.find(p => p.id === id);
export const getProductsBySeller = (sellerId) => products.filter(p => p.sellerId === sellerId);
export const getFeaturedProducts = () => products.filter(p => p.featured && p.status === LISTING_STATUS.LIVE);

export const filterProducts = (filters = {}) => {
  let result = [...products].filter(p => p.status === LISTING_STATUS.LIVE);

  // Search
  if (filters.search && filters.search.trim()) {
    const q = filters.search.toLowerCase().trim();
    result = result.filter(p =>
      p.title.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.subcategory.toLowerCase().includes(q) ||
      (p.brand && p.brand.toLowerCase().includes(q)) ||
      p.location.display.toLowerCase().includes(q)
    );
  }

  // Categories (multi-select)
  if (filters.categories && filters.categories.length > 0) {
    result = result.filter(p => filters.categories.includes(p.category));
  }

  // Location
  if (filters.location && filters.location !== 'All India') {
    result = result.filter(p =>
      p.location.display.toLowerCase().includes(filters.location.toLowerCase().split(',')[0].toLowerCase())
    );
  }

  // Conditions (multi-select)
  if (filters.conditions && filters.conditions.length > 0) {
    result = result.filter(p => filters.conditions.includes(p.condition));
  }

  // Price
  if (filters.minPrice !== '' && filters.minPrice !== undefined) {
    result = result.filter(p => p.pricePerUnit >= Number(filters.minPrice));
  }
  if (filters.maxPrice !== '' && filters.maxPrice !== undefined) {
    result = result.filter(p => p.pricePerUnit <= Number(filters.maxPrice));
  }

  // Quantity
  if (filters.minQty !== '' && filters.minQty !== undefined) {
    result = result.filter(p => p.quantity >= Number(filters.minQty));
  }
  if (filters.maxQty !== '' && filters.maxQty !== undefined) {
    result = result.filter(p => p.quantity <= Number(filters.maxQty));
  }

  // Verified sellers only
  if (filters.verifiedOnly) {
    // We need sellers data — import at call site or mark products with verifiedSeller flag
    // For now, verified sellers are: seller_001,002,003,005,006,007,008
    const verifiedSellerIds = ['seller_001', 'seller_002', 'seller_003', 'seller_005', 'seller_006', 'seller_007', 'seller_008'];
    result = result.filter(p => verifiedSellerIds.includes(p.sellerId));
  }

  return result;
};

export const sortProducts = (productList, sortBy) => {
  const list = [...productList];
  switch (sortBy) {
    case 'price_asc':
      return list.sort((a, b) => a.pricePerUnit - b.pricePerUnit);
    case 'price_desc':
      return list.sort((a, b) => b.pricePerUnit - a.pricePerUnit);
    case 'qty_desc':
      return list.sort((a, b) => b.quantity - a.quantity);
    case 'recent':
      return list.sort((a, b) => new Date(b.listedOn) - new Date(a.listedOn));
    case 'recovery':
      // Sort by demand level as proxy for recovery opportunity
      const demandOrder = { 'Very High': 0, 'High': 1, 'Moderate': 2, 'Low': 3 };
      return list.sort((a, b) =>
        (demandOrder[a.marketIntelligence.demand] || 99) -
        (demandOrder[b.marketIntelligence.demand] || 99)
      );
    case 'relevance':
    default:
      // Featured first, then by offers (proxy for interest)
      return list.sort((a, b) => {
        if (a.featured && !b.featured) return -1;
        if (!a.featured && b.featured) return 1;
        return b.offers - a.offers;
      });
  }
};
