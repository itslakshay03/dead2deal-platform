import fs from 'node:fs';
import bcrypt from '/workspace/d2d/server/node_modules/bcryptjs/index.js';
const BASE = process.env.API_URL || 'http://127.0.0.1:5055/api';
const api = async (method, path, { body, token } = {}) => {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const stamp = Date.now();
const seller = await api('POST', '/auth/register', { body: { email: `ver-seller-${stamp}@example.test`, password: 'SellerPass123!', name: 'Ravi Menon', role: 'SELLER' } });
const buyer = await api('POST', '/auth/register', { body: { email: `ver-buyer-${stamp}@example.test`, password: 'BuyerPass123!', name: 'Anita Deshmukh', role: 'BUYER' } });
await api('POST', '/company', { token: seller.body.accessToken, body: { companyName: 'Menon Industrial Supply', city: 'Noida', state: 'Uttar Pradesh' } });
const { gstinChecksumChar } = await import('/workspace/d2d/server/src/utils/gstin.js');
const pan = 'AABCM' + String(Math.floor(Math.random() * 10000)).padStart(4, '0') + 'K';
const gstin = `27${pan}1Z` + gstinChecksumChar(`27${pan}1Z`);
const submitted = await api('POST', '/company/gstin', { token: seller.body.accessToken, body: { gstin, legalName: 'MENON INDUSTRIAL SUPPLY' } });

const adminEmail = `ver-admin-${stamp}@example.test`;
const { prisma } = await import('/workspace/d2d/server/src/config/db.js');
await prisma.user.create({ data: { email: adminEmail, passwordHash: await bcrypt.hash('AdminPass123!', 10), name: 'Ops Admin', role: 'ADMIN', status: 'ACTIVE' } });
const admin = await api('POST', '/auth/login', { body: { email: adminEmail, password: 'AdminPass123!', portal: 'admin' } });
await prisma.$disconnect();

console.log('seed', seller.status, buyer.status, submitted.status, submitted.body?.result?.status, admin.status);
fs.writeFileSync('/tmp/seed-verify.json', JSON.stringify({
  sellerToken: seller.body.accessToken, sellerRefresh: seller.body.refreshToken,
  buyerToken: buyer.body.accessToken, buyerRefresh: buyer.body.refreshToken,
  adminToken: admin.body.accessToken, adminRefresh: admin.body.refreshToken,
  gstin,
}, null, 2));
