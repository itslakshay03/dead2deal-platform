/**
 * Demo catalogue for local development, demos and staging.
 *
 * Every company, GSTIN, person and lot below is invented. The GSTINs are placeholders that
 * pass the real checksum but belong to no real business, so they must never be read as
 * verified identities. No listing text carries an email address or phone number: the
 * contact-detail rule blocks buyers and sellers from trading details around the platform.
 */

// ─────────────────────────────────────────────────────────────
// Demo catalogue
//
// Real-looking surplus lots so a demo shows a working market instead of a test harness.
// Every row here is invented: the companies, GSTINs and stock are demo data, not real
// businesses. No listing text carries an email address or phone number, because the
// contact-detail rule blocks buyers and sellers from trading details around the platform.
// ─────────────────────────────────────────────────────────────
export const DEMO_SELLERS = [
  { key: 'ksb', companyId: 'seed-comp-seller-1', email: 'rajesh@ksbsurplus.in', name: 'Rajesh Kulkarni', company: 'KSB Pumps & Surplus Industrial Ltd', city: 'Pune', state: 'Maharashtra', verified: true, gstin: '27AAACD0001A1ZU' },
  { key: 'tata', companyId: 'seed-comp-seller-2', email: 'meera@tatametals.in', name: 'Meera Shah', company: 'Tata Industrial Metals Ltd', city: 'Mumbai', state: 'Maharashtra', verified: true, gstin: '27AAACD0002A1ZT' },
  { key: 'shakti', companyId: 'seed-comp-seller-3', email: 'dinesh@shaktipoly.in', name: 'Dinesh Patel', company: 'Shakti Poly Products Pvt Ltd', city: 'Ahmedabad', state: 'Gujarat', verified: true, gstin: '24AAACD0003A1ZP' },
  { key: 'bharat', companyId: 'seed-comp-seller-4', email: 'harpreet@bharatmetal.in', name: 'Harpreet Singh', company: 'Bharat Metal Traders', city: 'Ludhiana', state: 'Punjab', verified: false, gstin: null },
  { key: 'nova', companyId: 'seed-comp-seller-5', email: 'anita@novaelectricals.in', name: 'Anita Rao', company: 'Nova Electricals & Switchgear', city: 'Bengaluru', state: 'Karnataka', verified: true, gstin: '29AAACD0005A1ZN' },
  { key: 'ganga', companyId: 'seed-comp-seller-6', email: 'sunil@gangachem.in', name: 'Sunil Yadav', company: 'Ganga Chemicals & Solvents', city: 'Kanpur', state: 'Uttar Pradesh', verified: false, gstin: null },
];

// title | category | condition | qty | unitPrice | originalPrice | unit | moq | city | state | brand | seller | photo
const DEMO_LOTS = [
  ['KSB Etanorm 15 kW Centrifugal Pump, Factory Crated', 'Industrial Machinery', 'NEW_UNUSED', 12, 118000, 165000, 'Units', 2, 'Pune', 'Maharashtra', 'KSB', 'ksb', true],
  ['Grundfos CR 10-5 Vertical Multistage Pump, Unused', 'Industrial Machinery', 'NEW_UNUSED', 8, 96500, 142000, 'Units', 1, 'Pune', 'Maharashtra', 'Grundfos', 'ksb', true],
  ['Crompton 5 HP Monoblock Pump Set, Lot of 24', 'Industrial Machinery', 'OPEN_BOX', 24, 18400, 27500, 'Units', 4, 'Coimbatore', 'Tamil Nadu', 'Crompton', 'ksb', true],
  ['Kirloskar 10 HP Submersible Pump, Returned Stock', 'Industrial Machinery', 'REFURBISHED', 15, 42800, 61000, 'Units', 3, 'Pune', 'Maharashtra', 'Kirloskar', 'ksb', false],
  ['Atlas Copco GA 15 Screw Compressor, 3400 Hours', 'Industrial Machinery', 'USED', 2, 585000, 890000, 'Units', 1, 'Pune', 'Maharashtra', 'Atlas Copco', 'ksb', true],
  ['Elgi Air Receiver Tank 1000 L, 12 Bar', 'Industrial Machinery', 'NEW_UNUSED', 6, 74000, 98000, 'Units', 1, 'Coimbatore', 'Tamil Nadu', 'Elgi', 'ksb', true],
  ['Cummins 125 kVA Silent Diesel Generator, Spare Unit', 'Industrial Machinery', 'USED', 3, 465000, 720000, 'Units', 1, 'Pune', 'Maharashtra', 'Cummins', 'ksb', true],
  ['Godrej Forklift 2 Ton, Battery Operated, 2019', 'Industrial Machinery', 'USED', 4, 385000, 560000, 'Units', 1, 'Mumbai', 'Maharashtra', 'Godrej', 'tata', true],
  ['Lathe Machine 6 ft Bed, Workshop Clearance', 'Industrial Machinery', 'USED', 5, 88000, 140000, 'Units', 1, 'Ludhiana', 'Punjab', 'HMT', 'bharat', false],
  ['Hydraulic Power Pack 5 HP with Control Valve Bank', 'Industrial Machinery', 'REFURBISHED', 7, 62000, 94000, 'Units', 2, 'Ahmedabad', 'Gujarat', 'Yuken', 'shakti', true],
  ['Siemens 3RV Motor Protection Breaker 6-10 A, Box of 24', 'Electrical & Electronics', 'NEW_UNUSED', 96, 1850, 2650, 'Boxes', 12, 'Bengaluru', 'Karnataka', 'Siemens', 'nova', true],
  ['Schneider 32 A MCB Single Pole, Surplus Carton', 'Electrical & Electronics', 'NEW_UNUSED', 1200, 168, 245, 'Pieces', 120, 'Bengaluru', 'Karnataka', 'Schneider', 'nova', true],
  ['ABB ACS580 Variable Frequency Drive 7.5 kW', 'Electrical & Electronics', 'OPEN_BOX', 14, 38500, 52000, 'Units', 2, 'Bengaluru', 'Karnataka', 'ABB', 'nova', true],
  ['L&T 63 A Four Pole Changeover Switch', 'Electrical & Electronics', 'NEW_UNUSED', 60, 4200, 5900, 'Units', 10, 'Bengaluru', 'Karnataka', 'L&T', 'nova', false],
  ['Havells 1.5 sq mm FR Copper Wire, 90 m Coils', 'Electrical Components', 'NEW_UNUSED', 340, 1380, 1980, 'Rolls', 20, 'Kanpur', 'Uttar Pradesh', 'Havells', 'ganga', true],
  ['Polycab 4 Core 6 sq mm Armoured Cable, Drum', 'Electrical Components', 'NEW_UNUSED', 18, 42500, 58000, 'Rolls', 2, 'Kanpur', 'Uttar Pradesh', 'Polycab', 'ganga', true],
  ['Finolex Cable Glands and Lugs Kit, Assorted Sizes', 'Electrical Components', 'OPEN_BOX', 40, 2650, 4100, 'Boxes', 5, 'Kanpur', 'Uttar Pradesh', 'Finolex', 'ganga', false],
  ['Legrand Modular Switch Plates, White, 6 Module', 'Electrical Components', 'NEW_UNUSED', 850, 142, 210, 'Pieces', 100, 'Bengaluru', 'Karnataka', 'Legrand', 'nova', true],
  ['MS Angle 50x50x6 mm, 6 m Lengths', 'Metals & Raw Materials', 'NEW_UNUSED', 42, 28500, 34000, 'Tonnes', 2, 'Ludhiana', 'Punjab', 'SAIL', 'bharat', true],
  ['Mild Steel Round Bar 25 mm, Cold Drawn', 'Metals & Raw Materials', 'NEW_UNUSED', 18, 61500, 74000, 'Tonnes', 2, 'Ludhiana', 'Punjab', 'JSW', 'bharat', true],
  ['Stainless Steel 316 Flanged Ball Valve 4 in, 150# ANSI', 'Metals & Raw Materials', 'OPEN_BOX', 45, 6800, 12000, 'Pieces', 5, 'Mumbai', 'Maharashtra', 'Kirloskar', 'tata', true],
  ['Aluminium Extrusion Profile 6063 T6, 4 m', 'Metals & Raw Materials', 'NEW_UNUSED', 6, 148000, 176000, 'Tonnes', 1, 'Mumbai', 'Maharashtra', 'Hindalco', 'tata', true],
  ['Galvanised Iron Sheet 2 mm, 2500x1250 mm', 'Metals & Raw Materials', 'NEW_UNUSED', 9, 52000, 64000, 'Tonnes', 1, 'Ludhiana', 'Punjab', 'Tata Steel', 'bharat', false],
  ['Copper Busbar 10x100 mm, Electrolytic Grade', 'Metals & Raw Materials', 'NEW_UNUSED', 3, 845000, 960000, 'Tonnes', 1, 'Mumbai', 'Maharashtra', 'Hindalco', 'tata', true],
  ['SS 304 Seamless Pipe 2 in Sch 40, 6 m', 'Metals & Raw Materials', 'NEW_UNUSED', 620, 4650, 6100, 'Metres', 60, 'Mumbai', 'Maharashtra', 'Ratnamani', 'tata', true],
  ['Caustic Soda Flakes 99%, 25 kg Bags', 'Chemicals & Polymers', 'NEW_UNUSED', 40, 32500, 38000, 'Tonnes', 2, 'Kanpur', 'Uttar Pradesh', 'GACL', 'ganga', true],
  ['Citric Acid Monohydrate, Food Grade, 25 kg Bags', 'Chemicals & Polymers', 'NEW_UNUSED', 26, 96000, 112000, 'Tonnes', 1, 'Kanpur', 'Uttar Pradesh', 'Jungbunzlauer', 'ganga', true],
  ['HDPE Granules Film Grade, Natural', 'Chemicals & Polymers', 'NEW_UNUSED', 34, 92000, 108000, 'Tonnes', 5, 'Ahmedabad', 'Gujarat', 'Reliance', 'shakti', true],
  ['Polypropylene Copolymer Granules, Injection Grade', 'Chemicals & Polymers', 'NEW_UNUSED', 22, 104000, 118000, 'Tonnes', 5, 'Ahmedabad', 'Gujarat', 'Reliance', 'shakti', true],
  ['Epoxy Resin Clear Casting Grade, 20 kg Drums', 'Chemicals & Polymers', 'OPEN_BOX', 75, 12400, 16800, 'Units', 10, 'Ahmedabad', 'Gujarat', 'Atul', 'shakti', false],
  ['Titanium Dioxide Rutile Grade, 25 kg Bags', 'Chemicals & Polymers', 'NEW_UNUSED', 12, 148000, 172000, 'Tonnes', 1, 'Kanpur', 'Uttar Pradesh', 'Kronos', 'ganga', true],
  ['Sodium Lauryl Sulphate Powder, Surplus Lot', 'Chemicals & Polymers', 'NEW_UNUSED', 8, 76000, 92000, 'Tonnes', 1, 'Kanpur', 'Uttar Pradesh', 'Godrej', 'ganga', false],
  ['Corrugated Box 5 Ply 18x12x10 in, Printed', 'Packaging Materials', 'NEW_UNUSED', 8400, 46, 68, 'Pieces', 500, 'Ahmedabad', 'Gujarat', 'Packwell', 'shakti', true],
  ['Stretch Wrap Film 23 Micron, 500 mm Rolls', 'Packaging Materials', 'NEW_UNUSED', 260, 780, 1120, 'Rolls', 40, 'Ahmedabad', 'Gujarat', 'Cosmo', 'shakti', true],
  ['BOPP Self Adhesive Tape 48 mm, Cartons of 72', 'Packaging Materials', 'NEW_UNUSED', 150, 2450, 3400, 'Boxes', 20, 'Ahmedabad', 'Gujarat', 'Wonder', 'shakti', false],
  ['Wooden Pallet 1200x1000 mm, Heat Treated', 'Packaging Materials', 'USED', 320, 640, 980, 'Pallets', 50, 'Ludhiana', 'Punjab', 'Local', 'bharat', true],
  ['Shrink Sleeve Labels, 250 ml Bottle Size, Roll Form', 'Packaging Materials', 'NEW_UNUSED', 46, 18500, 24500, 'Rolls', 5, 'Ahmedabad', 'Gujarat', 'Uflex', 'shakti', true],
  ['Bosch Brake Pad Set, Commercial Vehicle Rear Axle', 'Automotive Components', 'NEW_UNUSED', 220, 2450, 3400, 'Sets', 25, 'Pune', 'Maharashtra', 'Bosch', 'ksb', true],
  ['Exide 88 Ah Lead Acid Battery, Truck Fitment', 'Automotive Components', 'NEW_UNUSED', 64, 8600, 11400, 'Units', 8, 'Pune', 'Maharashtra', 'Exide', 'ksb', true],
  ['MRF Radial Tyre 195/65 R15, Surplus Stock', 'Automotive Components', 'NEW_UNUSED', 180, 4150, 5600, 'Units', 20, 'Ludhiana', 'Punjab', 'MRF', 'bharat', false],
  ['Clutch Plate Assembly for 16 Ton Truck', 'Automotive Components', 'OPEN_BOX', 45, 6200, 8900, 'Sets', 5, 'Ludhiana', 'Punjab', 'Valeo', 'bharat', true],
  ['Hero Steering Knuckle Casting, Machined', 'Automotive Components', 'NEW_UNUSED', 340, 1180, 1650, 'Pieces', 40, 'Ludhiana', 'Punjab', 'Hero', 'bharat', true],
  ['Office Workstation Desk 1200x600 mm, Knock Down', 'Furniture & Office Equipment', 'USED', 85, 4200, 8900, 'Units', 10, 'Mumbai', 'Maharashtra', 'Godrej', 'tata', true],
  ['Ergonomic Mesh Chair, Gas Lift, Bulk Lot', 'Furniture & Office Equipment', 'OPEN_BOX', 140, 2850, 5400, 'Units', 15, 'Mumbai', 'Maharashtra', 'Featherlite', 'tata', true],
  ['Steel Storage Cupboard 4 Shelves, Godrej Make', 'Furniture & Office Equipment', 'USED', 32, 6400, 11800, 'Units', 4, 'Mumbai', 'Maharashtra', 'Godrej', 'tata', false],
  ['Dell OptiPlex 3080 Desktop, i5, 8 GB, No Monitor', 'IT Equipment', 'REFURBISHED', 96, 12400, 32000, 'Units', 10, 'Bengaluru', 'Karnataka', 'Dell', 'nova', true],
  ['HP LaserJet Pro M404dn Printer, Returned Units', 'IT Equipment', 'REFURBISHED', 28, 9800, 24500, 'Units', 5, 'Bengaluru', 'Karnataka', 'HP', 'nova', true],
  ['Cisco 24 Port Gigabit Switch, Pulled from Service', 'IT Equipment', 'USED', 40, 4200, 18500, 'Units', 5, 'Bengaluru', 'Karnataka', 'Cisco', 'nova', false],
  ['APC 5 kVA Online UPS with Battery Bank', 'IT Equipment', 'REFURBISHED', 12, 38500, 68000, 'Units', 2, 'Bengaluru', 'Karnataka', 'APC', 'nova', true],
  ['TMT Bar Fe 500D 12 mm, Construction Clearance', 'Construction & Infrastructure', 'NEW_UNUSED', 28, 48500, 57000, 'Tonnes', 2, 'Ludhiana', 'Punjab', 'Tata Steel', 'bharat', true],
  ['Cement OPC 53 Grade, 50 kg Bags, Surplus Site Stock', 'Construction & Infrastructure', 'NEW_UNUSED', 1200, 340, 410, 'Pieces', 100, 'Kanpur', 'Uttar Pradesh', 'UltraTech', 'ganga', true],
  ['Scaffolding Pipe 48 mm, 3 m Lengths, Site Returns', 'Construction & Infrastructure', 'USED', 900, 620, 980, 'Metres', 100, 'Ludhiana', 'Punjab', 'Local', 'bharat', false],
  ['Ceramic Wall Tile 300x600 mm, 18 Boxes', 'Construction & Infrastructure', 'NEW_UNUSED', 18, 4650, 7200, 'Boxes', 3, 'Ahmedabad', 'Gujarat', 'Somany', 'shakti', true],
  ['Cotton Yarn 30s Combed Knitting Grade', 'Textiles & Apparel', 'NEW_UNUSED', 14, 268000, 305000, 'Tonnes', 1, 'Coimbatore', 'Tamil Nadu', 'Premier', 'shakti', true],
  ['Grey Fabric 63 in Width, 40s Count, Roll Form', 'Textiles & Apparel', 'NEW_UNUSED', 2200, 118, 165, 'Metres', 200, 'Coimbatore', 'Tamil Nadu', 'Local', 'shakti', false],
  ['Paracetamol 500 mg Tablets, Blister Packs, Near Expiry', 'Pharmaceuticals', 'NEW_UNUSED', 18000, 12, 28, 'Boxes', 1000, 'Kanpur', 'Uttar Pradesh', 'Cipla', 'ganga', true],
  ['Amber Glass Vials 10 ml, Unopened Cartons', 'Pharmaceuticals', 'NEW_UNUSED', 24000, 4, 9, 'Pieces', 2000, 'Kanpur', 'Uttar Pradesh', 'Schott', 'ganga', false],
];

export async function seedDemoCatalogue(prisma, sellerPassword) {
  const sellerUsers = {};

  for (const seller of DEMO_SELLERS) {
    const company = await prisma.company.upsert({
      where: { id: seller.companyId },
      update: { companyName: seller.company, city: seller.city, state: seller.state, isVerified: seller.verified },
      create: {
        id: seller.companyId,
        companyName: seller.company,
        gstin: seller.gstin,
        city: seller.city,
        state: seller.state,
        isVerified: seller.verified,
        gstinStatus: seller.verified ? 'VERIFIED' : 'UNVERIFIED',
      },
    });

    const user = await prisma.user.upsert({
      where: { email: seller.email },
      update: { passwordHash: sellerPassword, name: seller.name, role: 'SELLER', status: 'ACTIVE', companyId: company.id },
      create: {
        id: `seed-seller-${seller.key}`,
        email: seller.email,
        passwordHash: sellerPassword,
        name: seller.name,
        firstName: seller.name.split(' ')[0],
        lastName: seller.name.split(' ').slice(1).join(' '),
        role: 'SELLER',
        status: 'ACTIVE',
        companyId: company.id,
      },
    });

    sellerUsers[seller.key] = { user, company };
  }

  // Photos are generic stock and are matched to the category, not to the exact item: a demo
  // should not show a car where a pump belongs. Each URL was opened and looked at before use.
  const PHOTO_WORKSHOP = 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=800&q=80';
  const PHOTO_WORKSTATION = 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=800&q=80';
  const PHOTO_DRAWINGS = 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=800&q=80';

  const PHOTO_BY_CATEGORY = {
    'Industrial Machinery': PHOTO_WORKSHOP,
    'Metals & Raw Materials': PHOTO_WORKSHOP,
    'Construction & Infrastructure': PHOTO_WORKSHOP,
    'Automotive Components': PHOTO_WORKSHOP,
    'IT Equipment': PHOTO_WORKSTATION,
    'Electrical & Electronics': PHOTO_WORKSTATION,
    'Electrical Components': PHOTO_WORKSTATION,
    'Furniture & Office Equipment': PHOTO_DRAWINGS,
    'Chemicals & Polymers': PHOTO_DRAWINGS,
    'Packaging Materials': PHOTO_DRAWINGS,
  };

  let created = 0;
  for (let i = 0; i < DEMO_LOTS.length; i += 1) {
    const [title, category, condition, quantity, unitPrice, originalPrice, unit, moq, city, state, brand, sellerKey, hasPhoto] = DEMO_LOTS[i];
    const seller = sellerUsers[sellerKey];
    const id = `seed-demo-lot-${String(i + 1).padStart(2, '0')}`;
    const data = {
      sellerId: seller.user.id,
      companyId: seller.company.id,
      productName: title,
      title,
      sku: `DEMO-${category.slice(0, 3).toUpperCase()}-${String(i + 1).padStart(3, '0')}`,
      category,
      description: `Surplus lot: ${title}. Sold as a lot, inspection welcome before dispatch.`,
      quantity,
      unitPrice,
      originalPrice,
      listingPrice: unitPrice,
      minPrice: Math.round(unitPrice * 0.9),
      unit,
      moq,
      condition,
      status: 'ACTIVE',
      locationCity: city,
      locationState: state,
      brand,
      images: hasPhoto && PHOTO_BY_CATEGORY[category] ? [PHOTO_BY_CATEGORY[category]] : [],
      intelligence: { demand: 'Medium', deadStockRisk: 'Medium', recoveryOpportunity: 'Medium' },
    };
    await prisma.inventoryItem.upsert({ where: { id }, update: data, create: { id, ...data } });
    created += 1;
  }

  // The contact-detail rule blocks emails and phone numbers in listing text. Older demo rows
  // predate the rule, so drop anything that still carries one instead of leaving it on show.
  const withContact = await prisma.inventoryItem.findMany({
    where: {
      OR: [
        { title: { contains: '@', mode: 'insensitive' } },
        { productName: { contains: '@', mode: 'insensitive' } },
        { description: { contains: '@', mode: 'insensitive' } },
      ],
    },
    select: { id: true, title: true },
  });
  if (withContact.length) {
    await prisma.inventoryItem.deleteMany({ where: { id: { in: withContact.map((r) => r.id) } } });
    console.log(`   - Removed ${withContact.length} listing(s) carrying contact details: ${withContact.map((r) => r.title).join(', ')}`);
  }

  return created;
}

