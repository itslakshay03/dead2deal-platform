import { PUBLIC_USER_SELECT } from '../utils/userSelect.js';
import { createHash } from 'node:crypto';
import { db } from '../config/db.js';

function hashRefreshToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export const userRepository = {
  async findByEmail(email, { includeCompany = false } = {}) {
    return await db.user.findUnique({
      where: { email: email.toLowerCase() },
      include: includeCompany ? { company: true } : undefined,
    });
  },

  async findById(id, { includeCompany = false } = {}) {
    return await db.user.findUnique({
      where: { id },
      include: includeCompany ? { company: true } : undefined,
    });
  },

  async create(userData) {
    return await db.user.create({
      data: {
        email: userData.email.toLowerCase(),
        passwordHash: userData.passwordHash,
        name: userData.name,
        firstName: userData.firstName || userData.name?.split(' ')[0] || '',
        lastName: userData.lastName || userData.name?.split(' ').slice(1).join(' ') || '',
        phone: userData.phone || null,
        role: userData.role || 'BUYER',
        status: userData.status || 'ACTIVE',
        companyId: userData.companyId || null,
      },
    });
  },

  async update(id, updateData) {
    // The public shape only: this result goes straight into a response, and a password hash in a
    // response is a cracker's head start.
    return await db.user.update({
      where: { id },
      data: updateData,
      select: PUBLIC_USER_SELECT,
    });
  },

  async createCompany(companyData) {
    return await db.company.create({
      data: {
        companyName: companyData.companyName,
        gstin: companyData.gstin || null,
        city: companyData.city || null,
        state: companyData.state || null,
        isVerified: companyData.isVerified || false,
      },
    });
  },

  async findCompanyById(id) {
    return await db.company.findUnique({
      where: { id },
    });
  },

  async createRefreshToken(tokenData) {
    return await db.refreshToken.create({
      data: {
        tokenHash: hashRefreshToken(tokenData.token),
        userId: tokenData.userId,
        expiresAt: tokenData.expiresAt,
      },
    });
  },

  async findRefreshToken(token) {
    const storedToken = await db.refreshToken.findUnique({
      where: { tokenHash: hashRefreshToken(token) },
    });
    if (!storedToken || storedToken.revoked || new Date(storedToken.expiresAt) <= new Date()) {
      return null;
    }
    return storedToken;
  },

  async deleteRefreshToken(token) {
    return await db.refreshToken.delete({
      where: { tokenHash: hashRefreshToken(token) },
    });
  },

  async deleteUserRefreshTokens(userId) {
    return await db.refreshToken.deleteMany({
      where: { userId },
    });
  },

  async findUsersAdmin({ role, status, search, skip = 0, limit = 20 } = {}) {
    const where = {};
    if (role) where.role = role;
    if (status) where.status = status;

    // `search` used to be written straight into the where clause, which is not a Prisma
    // filter and made every admin user search fail with a 500.
    const term = (search || '').trim();
    if (term) {
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { firstName: { contains: term, mode: 'insensitive' } },
        { lastName: { contains: term, mode: 'insensitive' } },
        { email: { contains: term, mode: 'insensitive' } },
        { phone: { contains: term } },
        { company: { is: { companyName: { contains: term, mode: 'insensitive' } } } },
      ];
    }

    const [users, total] = await Promise.all([
      db.user.findMany({
        where,
        skip,
        take: limit,
        include: { company: true },
      }),
      db.user.count({ where }),
    ]);

    // Strip sensitive fields
    const safeUsers = users.map((u) => {
      const { password, passwordHash, ...safe } = u;
      return safe;
    });

    return { items: safeUsers, total };
  },

  async findUserByIdAdmin(id) {
    const user = await db.user.findUnique({
      where: { id },
      include: { company: true },
    });
    if (!user) return null;

    const { password, passwordHash, ...safe } = user;

    // Fetch related operational stats
    let rfqCount = 0;
    let orderCount = 0;
    let inventoryCount = 0;

    if (safe.role === 'BUYER') {
      [rfqCount, orderCount] = await Promise.all([
        db.rfq.count({ where: { buyerId: id } }).catch(() => 0),
        db.order.count({ where: { buyerId: id } }).catch(() => 0),
      ]);
    } else if (safe.role === 'SELLER') {
      [inventoryCount, rfqCount, orderCount] = await Promise.all([
        db.inventoryItem.count({ where: { sellerId: id } }).catch(() => 0),
        db.rfq.count({ where: { sellerId: id } }).catch(() => 0),
        db.order.count({ where: { sellerId: id } }).catch(() => 0),
      ]);
    }

    return {
      ...safe,
      rfqCount,
      orderCount,
      inventoryCount,
    };
  },

  async updateStatus(id, status) {
    const updated = await db.user.update({
      where: { id },
      data: { status },
    });
    const { password, passwordHash, ...safe } = updated;
    return safe;
  },
};

export default userRepository;
