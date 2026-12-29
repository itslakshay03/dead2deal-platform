// Dead2Deal — Category Definitions
// Used on landing page category grid and marketplace filters

export const categories = [
  {
    id: 'industrial-machinery',
    name: 'Industrial Machinery',
    icon: '⚙️',
    slug: 'industrial-machinery',
    listingCount: 324,
    description: 'Pumps, compressors, turbines, CNC machines',
  },
  {
    id: 'electrical-electronics',
    name: 'Electrical & Electronics',
    icon: '⚡',
    slug: 'electrical-electronics',
    listingCount: 412,
    description: 'Panels, transformers, switchgear, LED systems',
  },
  {
    id: 'metals-raw-materials',
    name: 'Metals & Raw Materials',
    icon: '🔩',
    slug: 'metals-raw-materials',
    listingCount: 286,
    description: 'Steel, aluminium, copper, alloys, pipes',
  },
  {
    id: 'chemicals-polymers',
    name: 'Chemicals & Polymers',
    icon: '🧪',
    slug: 'chemicals-polymers',
    listingCount: 198,
    description: 'Industrial chemicals, plastics, resins, polymers',
  },
  {
    id: 'packaging-materials',
    name: 'Packaging Materials',
    icon: '📦',
    slug: 'packaging-materials',
    listingCount: 356,
    description: 'BOPP, stretch film, cartons, corrugated boxes',
  },
  {
    id: 'automotive-components',
    name: 'Automotive Components',
    icon: '🔧',
    slug: 'automotive-components',
    listingCount: 241,
    description: 'Engine parts, bearings, OEM components',
  },
  {
    id: 'furniture-office',
    name: 'Furniture & Office Equipment',
    icon: '🪑',
    slug: 'furniture-office',
    listingCount: 179,
    description: 'Workstations, chairs, cabinets, shelving',
  },
  {
    id: 'pharmaceuticals',
    name: 'Pharmaceuticals',
    icon: '💊',
    slug: 'pharmaceuticals',
    listingCount: 134,
    description: 'API, excipients, pharma packaging, equipment',
  },
  {
    id: 'textiles-apparel',
    name: 'Textiles & Apparel',
    icon: '🧵',
    slug: 'textiles-apparel',
    listingCount: 267,
    description: 'Fabric rolls, yarn, garments, industrial textiles',
  },
  {
    id: 'food-beverages',
    name: 'Food & Beverages',
    icon: '🍶',
    slug: 'food-beverages',
    listingCount: 148,
    description: 'Packaged food, ingredients, FMCG surplus',
  },
];

export const getCategoryById = (id) => categories.find(c => c.id === id);
export const getCategoryBySlug = (slug) => categories.find(c => c.slug === slug);
