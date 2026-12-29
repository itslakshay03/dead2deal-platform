import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../utils/password.js';

let isPrismaConnected = false;
let prismaInstance = null;

try {
  prismaInstance = new PrismaClient({
    log: [
      { emit: 'event', level: 'error' },
      { emit: 'event', level: 'warn' },
    ],
  });

  // Only forward Prisma errors to console if we know PostgreSQL was connected
  prismaInstance.$on('error', (e) => {
    if (isPrismaConnected) {
      console.error('⚠️ Prisma Client Error:', e.message);
    }
  });
} catch (err) {
  console.warn('⚠️ Could not instantiate PrismaClient:', err.message);
}

// In-memory fallback database for local environments without an active PostgreSQL daemon
class InMemoryDatabase {
  constructor() {
    this.users = new Map();
    this.companies = new Map();
    this.refreshTokens = new Map();
    this.inventoryItems = new Map();
    this.rfqs = new Map();
    this.offers = new Map();
    this.orders = new Map();
    this.notifications = new Map();
    this.auditLogs = new Map();
    this.assets = new Map();
    this._initPromise = null;
  }

  async init() {
    if (this._initPromise) return this._initPromise;
    this._initPromise = (async () => {
      // Seed default development accounts with bcrypt hashes
      const sellerPassword = await hashPassword('seller123');
      const buyerPassword = await hashPassword('buyer123');
      const adminPassword = await hashPassword('admin123');

    // ── Companies ──
    const sellerCompany1 = {
      id: 'comp-seller-1',
      companyName: 'KSB Pumps & Surplus Industrial Ltd',
      gstin: '27AABCU9603R1ZM',
      city: 'Pune',
      state: 'Maharashtra',
      isVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.companies.set(sellerCompany1.id, sellerCompany1);

    const sellerCompany2 = {
      id: 'comp-seller-2',
      companyName: 'Tata Industrial Metals Ltd',
      gstin: '27AAACT2727Q1ZW',
      city: 'Mumbai',
      state: 'Maharashtra',
      isVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.companies.set(sellerCompany2.id, sellerCompany2);

    const buyerCompany1 = {
      id: 'comp-buyer-1',
      companyName: 'BuildRight Construction & Engineering',
      gstin: '29AAACB2212M1Z0',
      city: 'Bengaluru',
      state: 'Karnataka',
      isVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.companies.set(buyerCompany1.id, buyerCompany1);

    const buyerCompany2 = {
      id: 'comp-buyer-2',
      companyName: 'InfraProjects Apex Corp',
      gstin: '07AAACI9919K1ZR',
      city: 'Delhi',
      state: 'Delhi NCR',
      isVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.companies.set(buyerCompany2.id, buyerCompany2);

    // ── Users ──
    const sellerUser1 = {
      id: 'usr-seller-1',
      email: 'raj@ksbindia.com',
      passwordHash: sellerPassword,
      name: 'Rajesh Sharma',
      firstName: 'Rajesh',
      lastName: 'Sharma',
      phone: '+91 98765 43210',
      role: 'SELLER',
      status: 'ACTIVE',
      companyId: sellerCompany1.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(sellerUser1.id, sellerUser1);

    const sellerUser2 = {
      id: 'usr-seller-2',
      email: 'anand@tatasteel.com',
      passwordHash: sellerPassword,
      name: 'Anand Tata',
      firstName: 'Anand',
      lastName: 'Tata',
      phone: '+91 98111 22334',
      role: 'SELLER',
      status: 'ACTIVE',
      companyId: sellerCompany2.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(sellerUser2.id, sellerUser2);

    const buyerUser1 = {
      id: 'usr-buyer-1',
      email: 'priya@buildright.in',
      passwordHash: buyerPassword,
      name: 'Priya Patel',
      firstName: 'Priya',
      lastName: 'Patel',
      phone: '+91 91234 56780',
      role: 'BUYER',
      status: 'ACTIVE',
      companyId: buyerCompany1.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(buyerUser1.id, buyerUser1);

    const buyerUser2 = {
      id: 'usr-buyer-2',
      email: 'vikram@infraprojects.in',
      passwordHash: buyerPassword,
      name: 'Vikram Verma',
      firstName: 'Vikram',
      lastName: 'Verma',
      phone: '+91 91999 88877',
      role: 'BUYER',
      status: 'ACTIVE',
      companyId: buyerCompany2.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(buyerUser2.id, buyerUser2);

    const adminUser = {
      id: 'usr-admin-1',
      email: 'admin@dead2deal.com',
      passwordHash: adminPassword,
      name: 'Platform Operations Admin',
      firstName: 'Platform Operations',
      lastName: 'Admin',
      phone: '+91 80000 00000',
      role: 'ADMIN',
      status: 'ACTIVE',
      companyId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(adminUser.id, adminUser);

    // ── Seed Inventory Items (Standard Conditions: NEW_UNUSED, OPEN_BOX, USED, REFURBISHED) ──
    const item1 = {
      id: 'inv-item-1',
      sellerId: sellerUser1.id,
      companyId: sellerCompany1.id,
      productName: 'KSB Etanorm Industrial Water Pump (Surplus)',
      title: 'KSB Etanorm Industrial Water Pump (Surplus)',
      sku: 'SKU-PUMP-101',
      category: 'Industrial Machinery',
      description: 'Brand new surplus KSB Etanorm series industrial centrifugal pump, factory crated with motor assembly.',
      quantity: 50,
      unitPrice: 125000,
      originalPrice: 165000,
      listingPrice: 125000,
      minPrice: 110000,
      unit: 'Units',
      moq: 10,
      condition: 'NEW_UNUSED',
      status: 'ACTIVE',
      warehouseLocation: 'Warehouse Block B, MIDC Bhosari',
      locationCity: 'Pune',
      locationState: 'Maharashtra',
      brand: 'KSB',
      model: 'Etanorm-15kW',
      images: ['https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=800&q=80'],
      intelligence: {
        demand: 'High',
        deadStockRisk: 'Low',
        recoveryOpportunity: 'High',
        recoveryStrategy: 'Split lot or negotiate bulk discount with regional distributors.',
      },
      listedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.inventoryItems.set(item1.id, item1);

    const item2 = {
      id: 'inv-item-2',
      sellerId: sellerUser1.id,
      companyId: sellerCompany1.id,
      productName: 'Siemens 3-Phase Vacuum Circuit Breaker 630A 12kV',
      title: 'Siemens 3-Phase Vacuum Circuit Breaker 630A 12kV',
      sku: 'SKU-ELEC-202',
      category: 'Electrical & Electronics',
      description: 'Factory-tested indoor vacuum circuit breaker. Unused project surplus, sealed in moisture-barrier packaging.',
      quantity: 15,
      unitPrice: 42000,
      originalPrice: 58000,
      listingPrice: 42000,
      minPrice: 37000,
      unit: 'Units',
      moq: 2,
      condition: 'NEW_UNUSED',
      status: 'ACTIVE',
      warehouseLocation: 'Bay 3, Chakan Plant',
      locationCity: 'Pune',
      locationState: 'Maharashtra',
      brand: 'Siemens',
      model: 'SION-630A',
      images: ['https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=800&q=80'],
      intelligence: {
        demand: 'High',
        deadStockRisk: 'Low',
        recoveryOpportunity: 'High',
        recoveryStrategy: 'High demand among electrical panel builders.',
      },
      listedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.inventoryItems.set(item2.id, item2);

    const item3 = {
      id: 'inv-item-3',
      sellerId: sellerUser1.id,
      companyId: sellerCompany1.id,
      productName: 'Stainless Steel Flanged Ball Valve 4-Inch 150# ANSI',
      title: 'Stainless Steel Flanged Ball Valve 4-Inch 150# ANSI',
      sku: 'SKU-VALV-303',
      category: 'Industrial Machinery',
      description: 'Open-box inspection batch of 316 stainless steel ball valves with Teflon seats. Hydro-tested.',
      quantity: 45,
      unitPrice: 6800,
      originalPrice: 12000,
      listingPrice: 6800,
      minPrice: 5500,
      unit: 'Pieces',
      moq: 5,
      condition: 'OPEN_BOX',
      status: 'ACTIVE',
      warehouseLocation: 'Ahmedabad Logistics Yard',
      locationCity: 'Ahmedabad',
      locationState: 'Gujarat',
      brand: 'L&T Valves',
      model: 'SS316-4IN',
      images: ['https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?w=800&q=80'],
      intelligence: {
        demand: 'Medium',
        deadStockRisk: 'Medium',
        recoveryOpportunity: 'Medium',
        recoveryStrategy: 'Target chemical and petrochemical contractors.',
      },
      listedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.inventoryItems.set(item3.id, item3);

    // Item owned by Seller 2 (for cross-seller security verification)
    const item4 = {
      id: 'inv-item-4',
      sellerId: sellerUser2.id,
      companyId: sellerCompany2.id,
      productName: 'Tata Structural Steel Heavy I-Beams ISMB 200',
      title: 'Tata Structural Steel Heavy I-Beams ISMB 200',
      sku: 'SKU-STEL-404',
      category: 'Metals & Raw Materials',
      description: 'Standard 12m length structural steel beams. Excess stock from completed bridge construction project.',
      quantity: 80,
      unitPrice: 38000,
      originalPrice: 48000,
      listingPrice: 38000,
      minPrice: 34000,
      unit: 'Tonnes',
      moq: 10,
      condition: 'NEW_UNUSED',
      status: 'ACTIVE',
      warehouseLocation: 'Taloja Yard',
      locationCity: 'Navi Mumbai',
      locationState: 'Maharashtra',
      brand: 'Tata Steel',
      model: 'ISMB-200',
      images: ['https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800&q=80'],
      intelligence: {
        demand: 'High',
        deadStockRisk: 'Low',
        recoveryOpportunity: 'Medium',
        recoveryStrategy: 'Direct sale to regional structural fabricators.',
      },
      listedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.inventoryItems.set(item4.id, item4);

    // ── Seed Initial RFQ ──
    const rfq1 = {
      id: 'rfq-init-1',
      buyerId: buyerUser1.id,
      sellerId: sellerUser1.id,
      inventoryItemId: item1.id,
      quantity: 20,
      requestedPrice: 115000,
      status: 'SUBMITTED',
      message: 'Need 20 units for our commercial project in Bengaluru. Looking for prompt delivery.',
      notes: 'Requested delivery before month end.',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.rfqs.set(rfq1.id, rfq1);
    })();
    return this._initPromise;
  }

  get user() {
    return {
      findUnique: async ({ where, include }) => {
        await this.init();
        let found = null;
        if (where.id) {
          found = this.users.get(where.id);
        } else if (where.email) {
          for (const u of this.users.values()) {
            if (u.email.toLowerCase() === where.email.toLowerCase()) {
              found = u;
              break;
            }
          }
        }
        if (!found) return null;
        const res = { ...found };
        if (include?.company && res.companyId) {
          res.company = this.companies.get(res.companyId) || null;
        }
        return res;
      },
      findFirst: async ({ where, include }) => {
        await this.init();
        for (const u of this.users.values()) {
          let match = true;
          if (where.email && u.email.toLowerCase() !== where.email.toLowerCase()) match = false;
          if (where.role && u.role !== where.role) match = false;
          if (match) {
            const res = { ...u };
            if (include?.company && res.companyId) {
              res.company = this.companies.get(res.companyId) || null;
            }
            return res;
          }
        }
        return null;
      },
      findMany: async ({ where = {}, skip = 0, take = 50, include } = {}) => {
        await this.init();
        let all = Array.from(this.users.values());
        if (where?.role) {
          all = all.filter((u) => u.role === where.role);
        }
        if (where?.status) {
          all = all.filter((u) => u.status === where.status);
        }
        if (where?.search) {
          const q = where.search.toLowerCase();
          all = all.filter((u) =>
            (u.name || '').toLowerCase().includes(q) ||
            (u.email || '').toLowerCase().includes(q) ||
            (u.firstName || '').toLowerCase().includes(q) ||
            (u.lastName || '').toLowerCase().includes(q)
          );
        }
        const paged = all.slice(skip, skip + take);
        return paged.map((u) => {
          const res = { ...u };
          if (include?.company && res.companyId) {
            res.company = this.companies.get(res.companyId) || null;
          }
          return res;
        });
      },
      count: async ({ where = {} } = {}) => {
        await this.init();
        let all = Array.from(this.users.values());
        if (where?.role) {
          all = all.filter((u) => u.role === where.role);
        }
        if (where?.status) {
          all = all.filter((u) => u.status === where.status);
        }
        if (where?.search) {
          const q = where.search.toLowerCase();
          all = all.filter((u) =>
            (u.name || '').toLowerCase().includes(q) ||
            (u.email || '').toLowerCase().includes(q) ||
            (u.firstName || '').toLowerCase().includes(q) ||
            (u.lastName || '').toLowerCase().includes(q)
          );
        }
        return all.length;
      },
      create: async ({ data }) => {
        await this.init();
        const id = data.id || `usr-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        const record = {
          id,
          ...data,
          passwordHash: data.passwordHash,
          status: data.status || 'ACTIVE',
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        this.users.set(id, record);
        return { ...record };
      },
      update: async ({ where, data }) => {
        await this.init();
        let target = null;
        if (where.id) target = this.users.get(where.id);
        if (!target) throw new Error('Record to update not found');
        const updated = {
          ...target,
          ...data,
          passwordHash: data.passwordHash || target.passwordHash,
          updatedAt: new Date(),
        };
        this.users.set(target.id, updated);
        return { ...updated };
      },
      delete: async ({ where }) => {
        await this.init();
        const found = this.users.get(where.id);
        if (found) this.users.delete(where.id);
        return found;
      },
      count: async () => {
        await this.init();
        return this.users.size;
      },
    };
  }

  get company() {
    return {
      findUnique: async ({ where }) => {
        await this.init();
        const found = this.companies.get(where.id);
        return found ? { ...found } : null;
      },
      findMany: async () => {
        await this.init();
        return Array.from(this.companies.values()).map((c) => ({ ...c }));
      },
      create: async ({ data }) => {
        await this.init();
        const id = data.id || `comp-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        const record = {
          id,
          ...data,
          companyName: data.companyName,
          gstin: data.gstin || null,
          isVerified: data.isVerified !== undefined ? data.isVerified : false,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        this.companies.set(id, record);
        return { ...record };
      },
    };
  }

  get refreshToken() {
    return {
      create: async ({ data }) => {
        await this.init();
        const id = `rt-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        const tokenVal = data.tokenHash;
        const record = {
          id,
          ...data,
          tokenHash: tokenVal,
          createdAt: new Date(),
        };
        this.refreshTokens.set(tokenVal, record);
        return { ...record };
      },
      findUnique: async ({ where }) => {
        await this.init();
        const key = where.tokenHash;
        const found = this.refreshTokens.get(key);
        return found ? { ...found } : null;
      },
      delete: async ({ where }) => {
        await this.init();
        const key = where.tokenHash;
        const found = this.refreshTokens.get(key);
        if (found) this.refreshTokens.delete(key);
        return found;
      },
      deleteMany: async ({ where }) => {
        await this.init();
        let count = 0;
        for (const [key, item] of this.refreshTokens.entries()) {
          if (where.userId && item.userId === where.userId) {
            this.refreshTokens.delete(key);
            count++;
          }
        }
        return { count };
      },
    };
  }

  get inventoryItem() {
    return {
      findUnique: async ({ where, include }) => {
        await this.init();
        const item = this.inventoryItems.get(where.id);
        if (!item) return null;
        const res = { ...item };
        if (include?.seller && res.sellerId) {
          const seller = this.users.get(res.sellerId);
          if (seller) {
            const sellerCopy = { ...seller };
            if (sellerCopy.companyId) {
              sellerCopy.company = this.companies.get(sellerCopy.companyId) || null;
            }
            res.seller = sellerCopy;
          }
        }
        return res;
      },
      findFirst: async ({ where }) => {
        await this.init();
        for (const item of this.inventoryItems.values()) {
          let match = true;
          if (where.sellerId && item.sellerId !== where.sellerId) match = false;
          if (where.id && item.id !== where.id) match = false;
          if (match) return { ...item };
        }
        return null;
      },
      findMany: async ({ where = {}, skip = 0, take = 50, orderBy } = {}) => {
        await this.init();
        let list = Array.from(this.inventoryItems.values());

        if (where.sellerId) {
          list = list.filter((i) => i.sellerId === where.sellerId);
        }
        if (where.status) {
          list = list.filter((i) => i.status === where.status);
        }
        if (where.category) {
          list = list.filter((i) => i.category.toLowerCase().includes(where.category.toLowerCase()));
        }
        if (where.condition) {
          list = list.filter((i) => i.condition === where.condition);
        }
        if (where.locationCity) {
          list = list.filter((i) => (i.locationCity || '').toLowerCase().includes(where.locationCity.toLowerCase()));
        }
        if (where.search) {
          const q = where.search.toLowerCase();
          list = list.filter((i) =>
            (i.title || i.productName || '').toLowerCase().includes(q) ||
            (i.description || '').toLowerCase().includes(q) ||
            (i.category || '').toLowerCase().includes(q)
          );
        }

        const paged = list.slice(skip, skip + take);

        return paged.map((item) => {
          const res = { ...item };
          if (res.sellerId) {
            const s = this.users.get(res.sellerId);
            if (s) {
              const comp = s.companyId ? this.companies.get(s.companyId) : null;
              res.seller = {
                id: s.id,
                name: s.name,
                company: comp ? { id: comp.id, name: comp.companyName, city: comp.city, isVerified: comp.isVerified } : null,
              };
            }
          }
          return res;
        });
      },
      count: async ({ where = {} } = {}) => {
        await this.init();
        let list = Array.from(this.inventoryItems.values());
        if (where.sellerId) list = list.filter((i) => i.sellerId === where.sellerId);
        if (where.status) list = list.filter((i) => i.status === where.status);
        if (where.category) list = list.filter((i) => i.category.toLowerCase().includes(where.category.toLowerCase()));
        if (where.condition) list = list.filter((i) => i.condition === where.condition);
        if (where.search) {
          const q = where.search.toLowerCase();
          list = list.filter((i) =>
            (i.title || i.productName || '').toLowerCase().includes(q) ||
            (i.description || '').toLowerCase().includes(q) ||
            (i.category || '').toLowerCase().includes(q)
          );
        }
        return list.length;
      },
      create: async ({ data }) => {
        await this.init();
        const id = data.id || `inv-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        const record = {
          id,
          ...data,
          title: data.title || data.productName,
          productName: data.productName || data.title,
          status: data.status || 'ACTIVE',
          unit: data.unit || 'Units',
          condition: data.condition || 'NEW_UNUSED',
          listedAt: new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        this.inventoryItems.set(id, record);
        return { ...record };
      },
      update: async ({ where, data }) => {
        await this.init();
        const target = this.inventoryItems.get(where.id);
        if (!target) throw new Error('InventoryItem not found');
        const updated = {
          ...target,
          ...data,
          title: data.title || data.productName || target.title,
          productName: data.productName || data.title || target.productName,
          updatedAt: new Date(),
        };
        this.inventoryItems.set(target.id, updated);
        return { ...updated };
      },
      delete: async ({ where }) => {
        await this.init();
        const target = this.inventoryItems.get(where.id);
        if (target) this.inventoryItems.delete(where.id);
        return target;
      },
    };
  }

  get rfq() {
    return {
      findUnique: async ({ where, include }) => {
        await this.init();
        const rfq = this.rfqs.get(where.id);
        if (!rfq) return null;
        const res = { ...rfq };
        if (include?.inventoryItem && res.inventoryItemId) {
          res.inventoryItem = this.inventoryItems.get(res.inventoryItemId) || null;
        }
        if (include?.buyer && res.buyerId) {
          const b = this.users.get(res.buyerId);
          if (b) {
            const comp = b.companyId ? this.companies.get(b.companyId) : null;
            res.buyer = { id: b.id, name: b.name, email: b.email, phone: b.phone, company: comp };
          }
        }
        if (include?.seller && res.sellerId) {
          const s = this.users.get(res.sellerId);
          if (s) {
            const comp = s.companyId ? this.companies.get(s.companyId) : null;
            res.seller = { id: s.id, name: s.name, email: s.email, phone: s.phone, company: comp };
          }
        }
        if (include?.offers) {
          res.offers = Array.from(this.offers.values()).filter((o) => o.rfqId === res.id);
        }
        return res;
      },
      findFirst: async ({ where }) => {
        await this.init();
        for (const r of this.rfqs.values()) {
          let match = true;
          if (where.id && r.id !== where.id) match = false;
          if (where.buyerId && r.buyerId !== where.buyerId) match = false;
          if (where.sellerId && r.sellerId !== where.sellerId) match = false;
          if (match) return { ...r };
        }
        return null;
      },
      findMany: async ({ where = {}, skip = 0, take = 50 } = {}) => {
        await this.init();
        let list = Array.from(this.rfqs.values());
        if (where.buyerId) list = list.filter((r) => r.buyerId === where.buyerId);
        if (where.sellerId) list = list.filter((r) => r.sellerId === where.sellerId);
        if (where.status) list = list.filter((r) => r.status === where.status);
        if (where.inventoryItemId) list = list.filter((r) => r.inventoryItemId === where.inventoryItemId);

        const paged = list.slice(skip, skip + take);
        return paged.map((r) => {
          const copy = { ...r };
          copy.inventoryItem = this.inventoryItems.get(r.inventoryItemId) || null;
          const b = this.users.get(r.buyerId);
          if (b) {
            const comp = b.companyId ? this.companies.get(b.companyId) : null;
            copy.buyer = { id: b.id, name: b.name, email: b.email, company: comp };
          }
          const s = this.users.get(r.sellerId);
          if (s) {
            const comp = s.companyId ? this.companies.get(s.companyId) : null;
            copy.seller = { id: s.id, name: s.name, email: s.email, company: comp };
          }
          return copy;
        });
      },
      count: async ({ where = {} } = {}) => {
        await this.init();
        let list = Array.from(this.rfqs.values());
        if (where.buyerId) list = list.filter((r) => r.buyerId === where.buyerId);
        if (where.sellerId) list = list.filter((r) => r.sellerId === where.sellerId);
        if (where.status) list = list.filter((r) => r.status === where.status);
        return list.length;
      },
      create: async ({ data }) => {
        await this.init();
        const id = data.id || `rfq-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        const record = {
          id,
          ...data,
          status: data.status || 'SUBMITTED',
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        this.rfqs.set(id, record);
        return { ...record };
      },
      update: async ({ where, data }) => {
        await this.init();
        const target = this.rfqs.get(where.id);
        if (!target) throw new Error('RFQ not found');
        const updated = { ...target, ...data, updatedAt: new Date() };
        this.rfqs.set(target.id, updated);
        return { ...updated };
      },
      delete: async ({ where }) => {
        await this.init();
        const target = this.rfqs.get(where.id);
        if (target) this.rfqs.delete(where.id);
        return target;
      },
    };
  }

  get offer() {
    return {
      findUnique: async ({ where, include }) => {
        await this.init();
        const offer = this.offers.get(where.id);
        if (!offer) return null;
        const res = { ...offer };
        if (include?.rfq && res.rfqId) {
          const r = this.rfqs.get(res.rfqId);
          if (r) {
            const rCopy = { ...r };
            rCopy.inventoryItem = this.inventoryItems.get(r.inventoryItemId) || null;
            res.rfq = rCopy;
          }
        }
        if (include?.sender && res.senderId) {
          const s = this.users.get(res.senderId);
          if (s) {
            res.sender = { id: s.id, name: s.name, role: s.role };
          }
        }
        return res;
      },
      findMany: async ({ where = {}, skip = 0, take = 50 } = {}) => {
        await this.init();
        let list = Array.from(this.offers.values());
        if (where.rfqId) list = list.filter((o) => o.rfqId === where.rfqId);
        if (where.senderId) list = list.filter((o) => o.senderId === where.senderId);
        if (where.status) list = list.filter((o) => o.status === where.status);

        const paged = list.slice(skip, skip + take);
        return paged.map((o) => {
          const copy = { ...o };
          if (copy.rfqId) {
            const r = this.rfqs.get(copy.rfqId);
            if (r) {
              const rCopy = { ...r };
              rCopy.inventoryItem = this.inventoryItems.get(r.inventoryItemId) || null;
              copy.rfq = rCopy;
            }
          }
          return copy;
        });
      },
      count: async ({ where = {} } = {}) => {
        await this.init();
        let list = Array.from(this.offers.values());
        if (where.rfqId) list = list.filter((o) => o.rfqId === where.rfqId);
        if (where.senderId) list = list.filter((o) => o.senderId === where.senderId);
        if (where.status) list = list.filter((o) => o.status === where.status);
        return list.length;
      },
      create: async ({ data }) => {
        await this.init();
        const id = data.id || `off-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        const record = {
          id,
          ...data,
          status: data.status || 'SUBMITTED',
          history: data.history || [
            {
              id: `h-${Date.now()}`,
              actor: data.actor || 'seller',
              price: data.amount,
              quantity: data.quantity,
              message: data.message,
              timestamp: new Date().toISOString(),
            },
          ],
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        this.offers.set(id, record);
        return { ...record };
      },
      update: async ({ where, data }) => {
        await this.init();
        const target = this.offers.get(where.id);
        if (!target) throw new Error('Offer not found');
        const updated = {
          ...target,
          ...data,
          history: data.history || target.history,
          updatedAt: new Date(),
        };
        this.offers.set(target.id, updated);
        return { ...updated };
      },
      delete: async ({ where }) => {
        await this.init();
        const target = this.offers.get(where.id);
        if (target) this.offers.delete(where.id);
        return target;
      },
    };
  }

  get order() {
    return {
      findUnique: async ({ where, include }) => {
        await this.init();
        let order = null;
        if (where.id) {
          order = this.orders.get(where.id);
        } else if (where.offerId) {
          for (const o of this.orders.values()) {
            if (o.offerId === where.offerId) {
              order = o;
              break;
            }
          }
        }
        if (!order) return null;
        const res = { ...order };
        if (include?.inventoryItem && res.inventoryItemId) {
          res.inventoryItem = this.inventoryItems.get(res.inventoryItemId) || null;
        }
        if (include?.buyer && res.buyerId) {
          const b = this.users.get(res.buyerId);
          if (b) {
            const comp = b.companyId ? this.companies.get(b.companyId) : null;
            res.buyer = { id: b.id, name: b.name, email: b.email, phone: b.phone, company: comp };
          }
        }
        if (include?.seller && res.sellerId) {
          const s = this.users.get(res.sellerId);
          if (s) {
            const comp = s.companyId ? this.companies.get(s.companyId) : null;
            res.seller = { id: s.id, name: s.name, email: s.email, phone: s.phone, company: comp };
          }
        }
        return res;
      },
      findFirst: async ({ where }) => {
        await this.init();
        for (const o of this.orders.values()) {
          let match = true;
          if (where.offerId && o.offerId !== where.offerId) match = false;
          if (where.id && o.id !== where.id) match = false;
          if (where.buyerId && o.buyerId !== where.buyerId) match = false;
          if (where.sellerId && o.sellerId !== where.sellerId) match = false;
          if (match) return { ...o };
        }
        return null;
      },
      findMany: async ({ where = {}, skip = 0, take = 50 } = {}) => {
        await this.init();
        let list = Array.from(this.orders.values());
        if (where.buyerId) list = list.filter((o) => o.buyerId === where.buyerId);
        if (where.sellerId) list = list.filter((o) => o.sellerId === where.sellerId);
        if (where.status) list = list.filter((o) => o.status === where.status);
        if (where.offerId) list = list.filter((o) => o.offerId === where.offerId);

        const paged = list.slice(skip, skip + take);
        return paged.map((o) => {
          const copy = { ...o };
          copy.inventoryItem = this.inventoryItems.get(o.inventoryItemId) || null;
          const b = this.users.get(o.buyerId);
          if (b) {
            const comp = b.companyId ? this.companies.get(b.companyId) : null;
            copy.buyer = { id: b.id, name: b.name, email: b.email, company: comp };
          }
          const s = this.users.get(o.sellerId);
          if (s) {
            const comp = s.companyId ? this.companies.get(s.companyId) : null;
            copy.seller = { id: s.id, name: s.name, email: s.email, company: comp };
          }
          return copy;
        });
      },
      count: async ({ where = {} } = {}) => {
        await this.init();
        let list = Array.from(this.orders.values());
        if (where.buyerId) list = list.filter((o) => o.buyerId === where.buyerId);
        if (where.sellerId) list = list.filter((o) => o.sellerId === where.sellerId);
        if (where.status) list = list.filter((o) => o.status === where.status);
        if (where.offerId) list = list.filter((o) => o.offerId === where.offerId);
        return list.length;
      },
      create: async ({ data }) => {
        await this.init();
        const id = data.id || `ord-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        const record = {
          id,
          ...data,
          status: data.status || 'PROCESSING',
          escrowStatus: data.escrowStatus || 'ESCROW_PENDING',
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        this.orders.set(id, record);
        return { ...record };
      },
      update: async ({ where, data }) => {
        await this.init();
        const target = this.orders.get(where.id);
        if (!target) throw new Error('Order not found');
        const updated = { ...target, ...data, updatedAt: new Date() };
        this.orders.set(target.id, updated);
        return { ...updated };
      },
      delete: async ({ where }) => {
        await this.init();
        const target = this.orders.get(where.id);
        if (target) this.orders.delete(where.id);
        return target;
      },
    };
  }

  get notification() {
    return {
      findMany: async ({ where = {}, skip = 0, take = 50, orderBy } = {}) => {
        await this.init();
        let list = Array.from(this.notifications.values());
        if (where.userId) list = list.filter((n) => n.userId === where.userId);
        const paged = list.slice(skip, skip + take);
        return paged.map((n) => ({ ...n }));
      },
      findUnique: async ({ where }) => {
        await this.init();
        const found = this.notifications.get(where.id);
        return found ? { ...found } : null;
      },
      create: async ({ data }) => {
        await this.init();
        const id = data.id || `notif-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        const record = {
          id,
          ...data,
          isRead: data.isRead || false,
          readAt: data.readAt || null,
          createdAt: new Date(),
        };
        this.notifications.set(id, record);
        return { ...record };
      },
      update: async ({ where, data }) => {
        await this.init();
        const target = this.notifications.get(where.id);
        if (!target) throw new Error('Notification not found');
        const updated = { ...target, ...data };
        this.notifications.set(target.id, updated);
        return { ...updated };
      },
      count: async ({ where = {} } = {}) => {
        await this.init();
        let list = Array.from(this.notifications.values());
        if (where.userId) list = list.filter((n) => n.userId === where.userId);
        return list.length;
      },
    };
  }

  get auditLog() {
    return {
      findMany: async ({ where = {}, skip = 0, take = 50, orderBy } = {}) => {
        await this.init();
        let list = Array.from(this.auditLogs.values());
        if (where.adminUserId) list = list.filter((l) => l.adminUserId === where.adminUserId);
        if (where.action) list = list.filter((l) => l.action === where.action);
        if (where.entityType) list = list.filter((l) => l.entityType === where.entityType);
        if (where.entityId) list = list.filter((l) => l.entityId === where.entityId);
        // Sort descending by createdAt
        list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        const paged = list.slice(skip, skip + take);
        return paged.map((l) => {
          const item = { ...l };
          const admin = this.users.get(l.adminUserId);
          if (admin) {
            item.adminUser = {
              id: admin.id,
              name: admin.name || `${admin.firstName || ''} ${admin.lastName || ''}`.trim(),
              email: admin.email,
              role: admin.role,
            };
          }
          return item;
        });
      },
      findUnique: async ({ where }) => {
        await this.init();
        const found = this.auditLogs.get(where.id);
        if (!found) return null;
        const item = { ...found };
        const admin = this.users.get(item.adminUserId);
        if (admin) {
          item.adminUser = {
            id: admin.id,
            name: admin.name || `${admin.firstName || ''} ${admin.lastName || ''}`.trim(),
            email: admin.email,
            role: admin.role,
          };
        }
        return item;
      },
      create: async ({ data }) => {
        await this.init();
        const id = data.id || `aud-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        const record = {
          id,
          ...data,
          metadata: data.metadata || null,
          createdAt: data.createdAt || new Date(),
        };
        this.auditLogs.set(id, record);
        return { ...record };
      },
      count: async ({ where = {} } = {}) => {
        await this.init();
        let list = Array.from(this.auditLogs.values());
        if (where.adminUserId) list = list.filter((l) => l.adminUserId === where.adminUserId);
        if (where.action) list = list.filter((l) => l.action === where.action);
        if (where.entityType) list = list.filter((l) => l.entityType === where.entityType);
        if (where.entityId) list = list.filter((l) => l.entityId === where.entityId);
        return list.length;
      },
    };
  }

  get asset() {
    return {
      create: async ({ data }) => {
        await this.init();
        const id = data.id || `ast-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        const record = {
          id,
          originalName: data.originalName,
          mimeType: data.mimeType,
          sizeBytes: data.sizeBytes,
          publicId: data.publicId,
          secureUrl: data.secureUrl,
          assetType: data.assetType || 'PRODUCT_IMAGE',
          accessLevel: data.accessLevel || 'PUBLIC',
          uploaderId: data.uploaderId,
          companyId: data.companyId || null,
          inventoryItemId: data.inventoryItemId || null,
          createdAt: data.createdAt || new Date(),
          updatedAt: data.updatedAt || new Date(),
        };
        this.assets.set(id, record);
        return { ...record };
      },
      findUnique: async ({ where }) => {
        await this.init();
        if (where.id) {
          const item = this.assets.get(where.id);
          return item ? { ...item } : null;
        }
        if (where.publicId) {
          for (const item of this.assets.values()) {
            if (item.publicId === where.publicId) {
              return { ...item };
            }
          }
        }
        return null;
      },
      findMany: async ({ where = {}, orderBy, skip = 0, take } = {}) => {
        await this.init();
        let list = Array.from(this.assets.values());
        if (where.uploaderId) list = list.filter((a) => a.uploaderId === where.uploaderId);
        if (where.inventoryItemId) list = list.filter((a) => a.inventoryItemId === where.inventoryItemId);
        if (where.companyId) list = list.filter((a) => a.companyId === where.companyId);
        if (where.assetType) list = list.filter((a) => a.assetType === where.assetType);
        if (where.accessLevel) list = list.filter((a) => a.accessLevel === where.accessLevel);

        list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        const paged = list.slice(skip, take ? skip + take : undefined);
        return paged.map((a) => ({ ...a }));
      },
      delete: async ({ where }) => {
        await this.init();
        const target = await this.asset.findUnique({ where });
        if (target) {
          this.assets.delete(target.id);
          return target;
        }
        return null;
      },
      deleteMany: async ({ where = {} } = {}) => {
        await this.init();
        let deletedCount = 0;
        for (const [id, item] of this.assets.entries()) {
          let match = true;
          if (where.uploaderId && item.uploaderId !== where.uploaderId) match = false;
          if (where.inventoryItemId && item.inventoryItemId !== where.inventoryItemId) match = false;
          if (where.id && (Array.isArray(where.id.in) ? !where.id.in.includes(id) : item.id !== where.id)) match = false;
          if (match) {
            this.assets.delete(id);
            deletedCount++;
          }
        }
        return { count: deletedCount };
      },
      count: async ({ where = {} } = {}) => {
        await this.init();
        const items = await this.asset.findMany({ where });
        return items.length;
      },
    };
  }

  async $connect() {
    await this.init();
    return true;
  }

  async $disconnect() {
    return true;
  }

  async $queryRaw() {
    return [{ 1: 1 }];
  }

  async $transaction(fnOrArray) {
    await this.init();
    if (typeof fnOrArray === 'function') {
      return await fnOrArray(this);
    }
    if (Array.isArray(fnOrArray)) {
      const results = [];
      for (const task of fnOrArray) {
        results.push(await task);
      }
      return results;
    }
    return null;
  }
}

const memoryDb = new InMemoryDatabase();

// Connect test helper
export async function checkDatabaseConnection() {
  if (prismaInstance) {
    try {
      await prismaInstance.$queryRaw`SELECT 1`;
      isPrismaConnected = true;
      return { connected: true, provider: 'postgresql', database: 'postgresql' };
    } catch {
      isPrismaConnected = false;
      return {
        connected: true,
        provider: 'in-memory-fallback',
        database: 'memory-fallback',
        message: 'PostgreSQL offline; using pre-seeded in-memory store',
      };
    }
  }
  return { connected: true, provider: 'in-memory-fallback', database: 'memory-fallback' };
}

// Proxy that routes to Prisma if PostgreSQL connection is live, or to memoryDb
export const db = new Proxy(
  {},
  {
    get(target, prop) {
      if (prop === '$transaction') {
        if (isPrismaConnected && prismaInstance) {
          return (transactionInput, ...args) => {
            if (typeof transactionInput !== 'function') {
              return prismaInstance.$transaction(transactionInput, ...args);
            }

            return prismaInstance.$transaction(async (transactionClient) => {
              const compatibleClient = new Proxy(transactionClient, {
                get(client, clientProperty) {
                  const prismaProperty = clientProperty === 'rfq' ? 'rFQ' : clientProperty;
                  return client[prismaProperty];
                },
              });
              return transactionInput(compatibleClient);
            }, ...args);
          };
        }
        return memoryDb.$transaction.bind(memoryDb);
      }
      if (isPrismaConnected && prismaInstance) {
        // Prisma preserves the uppercase RFQ model name as the `rFQ` client
        // accessor. Repositories use the conventional lowercase `rfq` name.
        const prismaProperty = prop === 'rfq' ? 'rFQ' : prop;
        return prismaInstance[prismaProperty];
      }
      return memoryDb[prop];
    },
  }
);

// Initialize memory DB in background
memoryDb.init().catch(console.error);

export { prismaInstance, isPrismaConnected, memoryDb };
