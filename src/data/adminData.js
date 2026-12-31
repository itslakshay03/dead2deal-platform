// Dead2Deal — Platform Operations Admin Data Layer
// Phase 17: Enterprise B2B Marketplace Management & Telemetry
// Uses localStorage persistence (dead2deal_admin_data, dead2deal_admin_users, dead2deal_admin_kyc, dead2deal_admin_disputes, dead2deal_admin_settings)
// Interoperable with dead2deal_inventory, dead2deal_offers, dead2deal_orders, and dead2deal_notifications.

import { loadInventory, updateInventoryItem } from './inventory';
import { loadOffers } from './offers';
import { getAllOrders } from './orders';
import { formatDate, formatTime, formatDateTime } from '../utils/datetime';

const STORAGE_USERS = 'dead2deal_admin_users';
const STORAGE_KYC = 'dead2deal_admin_kyc';
const STORAGE_DISPUTES = 'dead2deal_admin_disputes';
const STORAGE_SETTINGS = 'dead2deal_admin_settings';

/* ── Seed Users ─────────────────────────────────────────────────── */
const SEED_USERS = [
  {
    id: 'user_001',
    name: 'Raj Mehta',
    company: 'Kaveri Pump Systems Pvt. Ltd.',
    businessType: 'Manufacturer',
    email: 'raj@kaveripumps.example',
    phone: '+91 98765 43210',
    role: 'seller',
    category: 'Industrial Machinery',
    location: 'Noida, UP',
    kycStatus: 'Verified',
    accountStatus: 'Active',
    gstin: '09AAACK1234F1Z5',
    pan: 'AAACK1234F',
    joinedDate: '15 Mar 2023',
    listingsCount: 28,
    activeOrdersCount: 6,
    totalTransactionValue: 4850000,
    rfqCount: 19,
    initials: 'RM',
    avatarColor: '#059669',
  },
  {
    id: 'user_002',
    name: 'Priya Sharma',
    company: 'BuildRight Infrastructure Pvt. Ltd.',
    businessType: 'EPC Contractor',
    email: 'priya@buildright.in',
    phone: '+91 87654 32109',
    role: 'buyer',
    category: 'Construction & Infrastructure',
    location: 'Mumbai, MH',
    kycStatus: 'Verified',
    accountStatus: 'Active',
    gstin: '27AAACB2234M1Z2',
    pan: 'AAACB2234M',
    joinedDate: '20 Jun 2023',
    listingsCount: 0,
    activeOrdersCount: 4,
    totalTransactionValue: 3200000,
    rfqCount: 22,
    initials: 'PS',
    avatarColor: '#0284c7',
  },
  {
    id: 'user_003',
    name: 'Vikramaditya Rao',
    company: 'Deccan Electro-Fab Corp',
    businessType: 'Distributor / Wholesaler',
    email: 'vikram@deccanelectro.com',
    phone: '+91 91234 56780',
    role: 'seller',
    category: 'Electrical & Electronics',
    location: 'Hyderabad, TS',
    kycStatus: 'Verified',
    accountStatus: 'Active',
    gstin: '36AAACD9981L1Z0',
    pan: 'AAACD9981L',
    joinedDate: '11 Aug 2023',
    listingsCount: 16,
    activeOrdersCount: 3,
    totalTransactionValue: 2450000,
    rfqCount: 12,
    initials: 'VR',
    avatarColor: '#7c3aed',
  },
  {
    id: 'user_004',
    name: 'Ananya Deshmukh',
    company: 'Western Steelworks Ltd.',
    businessType: 'Industrial Fabricator',
    email: 'procurement@westernsteel.in',
    phone: '+91 94567 12345',
    role: 'buyer',
    category: 'Metals & Raw Materials',
    location: 'Pune, MH',
    kycStatus: 'Verified',
    accountStatus: 'Active',
    gstin: '27AABCW4431P1ZA',
    pan: 'AABCW4431P',
    joinedDate: '04 Oct 2023',
    listingsCount: 0,
    activeOrdersCount: 5,
    totalTransactionValue: 6100000,
    rfqCount: 18,
    initials: 'AD',
    avatarColor: '#d97706',
  },
  {
    id: 'user_005',
    name: 'Harish Sundaram',
    company: 'Coromandel Petrochem Agencies',
    businessType: 'Stockist & Trader',
    email: 'harish@coromandelpetro.in',
    phone: '+91 98840 99887',
    role: 'seller',
    category: 'Chemicals & Polymers',
    location: 'Chennai, TN',
    kycStatus: 'Pending Verification',
    accountStatus: 'Pending',
    gstin: '33AAHCC8812K1Z9',
    pan: 'AAHCC8812K',
    joinedDate: '14 Sep 2024',
    listingsCount: 3,
    activeOrdersCount: 0,
    totalTransactionValue: 0,
    rfqCount: 2,
    initials: 'HS',
    avatarColor: '#0891b2',
  },
  {
    id: 'user_006',
    name: 'Amitabh Sen',
    company: 'Eastern Heavy Forge Ltd.',
    businessType: 'OEM / Auto Ancillary',
    email: 'as@easternforge.co.in',
    phone: '+91 93310 44556',
    role: 'buyer',
    category: 'Automotive Components',
    location: 'Jamshedpur, JH',
    kycStatus: 'Under Review',
    accountStatus: 'Active',
    gstin: '20AABCE7765Q1Z3',
    pan: 'AABCE7765Q',
    joinedDate: '28 Aug 2024',
    listingsCount: 0,
    activeOrdersCount: 1,
    totalTransactionValue: 840000,
    rfqCount: 6,
    initials: 'AS',
    avatarColor: '#4f46e5',
  },
  {
    id: 'user_007',
    name: 'Tarun Bagaria',
    company: 'Precision Logistics Surplus',
    businessType: 'Liquidator & Broker',
    email: 'tarun@bagariasurplus.com',
    phone: '+91 98111 22334',
    role: 'seller',
    category: 'Packaging Materials',
    location: 'Gurugram, HR',
    kycStatus: 'Rejected',
    accountStatus: 'Suspended',
    gstin: '06AABTP5544N1ZX',
    pan: 'AABTP5544N',
    joinedDate: '02 Feb 2024',
    listingsCount: 9,
    activeOrdersCount: 0,
    totalTransactionValue: 420000,
    rfqCount: 4,
    initials: 'TB',
    avatarColor: '#dc2626',
  },
  {
    id: 'user_admin',
    name: 'Platform Operations Admin',
    company: 'Dead2Deal Operations',
    businessType: 'Marketplace Administrator',
    email: 'admin@dead2deal.com',
    phone: '+91 99999 00000',
    role: 'admin',
    category: 'Marketplace Operations',
    location: 'Bangalore, KA',
    kycStatus: 'Verified',
    accountStatus: 'Active',
    gstin: '29AAACD0000A1Z9',
    pan: 'AAACD0000A',
    joinedDate: '01 Jan 2023',
    listingsCount: 0,
    activeOrdersCount: 0,
    totalTransactionValue: 0,
    rfqCount: 0,
    initials: 'AD',
    avatarColor: '#0f172a',
  },
];

/* ── Seed KYC Submissions ───────────────────────────────────────── */
const SEED_KYC = [
  {
    id: 'KYC-2024-001',
    userId: 'user_005',
    companyName: 'Coromandel Petrochem Agencies',
    userName: 'Harish Sundaram',
    email: 'harish@coromandelpetro.in',
    phone: '+91 98840 99887',
    businessType: 'Stockist & Trader',
    gstin: '33AAHCC8812K1Z9',
    pan: 'AAHCC8812K',
    registeredAddress: '124 Nelson Manickam Road, Aminjikarai, Chennai, TN 600029',
    submittedAt: '2024-09-14T09:30:00Z',
    status: 'Pending Verification',
    documents: [
      { type: 'Certificate of Incorporation / Reg. Proof', status: 'Uploaded', filename: 'Coromandel_Incorporation.pdf' },
      { type: 'GST Registration Certificate (REG-06)', status: 'Uploaded', filename: 'GST_Reg_Certificate.pdf' },
      { type: 'Company PAN Card Copy', status: 'Uploaded', filename: 'Company_PAN_Copy.pdf' },
      { type: 'Cancelled Cheque for Escrow Account', status: 'Uploaded', filename: 'Cancelled_Cheque_HDFC.pdf' },
      { type: 'Authorized Signatory Board Resolution', status: 'Uploaded', filename: 'Board_Resolution_HS.pdf' },
    ],
    checklist: {
      gstinFormatValid: true,
      legalNameMatchesPan: true,
      activeTaxpayerOnPortal: true,
      addressProofMatchesGst: false,
      bankAccountMatchesLegalName: true,
    },
    adminNotes: 'Awaiting visual check on utility bill address proof matching REG-06.',
  },
  {
    id: 'KYC-2024-002',
    userId: 'user_006',
    companyName: 'Eastern Heavy Forge Ltd.',
    userName: 'Amitabh Sen',
    email: 'as@easternforge.co.in',
    phone: '+91 93310 44556',
    businessType: 'OEM / Auto Ancillary',
    gstin: '20AABCE7765Q1Z3',
    pan: 'AABCE7765Q',
    registeredAddress: 'Plot 12-B, Adityapur Industrial Area, Phase IV, Jamshedpur, JH 832109',
    submittedAt: '2024-09-12T14:15:00Z',
    status: 'Under Review',
    documents: [
      { type: 'Certificate of Incorporation / Reg. Proof', status: 'Uploaded', filename: 'EHF_COI_2011.pdf' },
      { type: 'GST Registration Certificate (REG-06)', status: 'Uploaded', filename: 'EHF_GST_REG06.pdf' },
      { type: 'Company PAN Card Copy', status: 'Uploaded', filename: 'EHF_PAN_Card.pdf' },
      { type: 'Cancelled Cheque for Escrow Account', status: 'Uploaded', filename: 'EHF_Cancelled_Cheque_SBI.pdf' },
      { type: 'Authorized Signatory Board Resolution', status: 'Uploaded', filename: 'Signatory_Auth_Letter.pdf' },
    ],
    checklist: {
      gstinFormatValid: true,
      legalNameMatchesPan: true,
      activeTaxpayerOnPortal: true,
      addressProofMatchesGst: true,
      bankAccountMatchesLegalName: true,
    },
    adminNotes: 'All primary verification checks passed. Final senior compliance sign-off pending.',
  },
  {
    id: 'KYC-2024-003',
    userId: 'user_001',
    companyName: 'Kaveri Pump Systems Pvt. Ltd.',
    userName: 'Raj Mehta',
    email: 'raj@kaveripumps.example',
    phone: '+91 98765 43210',
    businessType: 'Manufacturer',
    gstin: '09AAACK1234F1Z5',
    pan: 'AAACK1234F',
    registeredAddress: 'Plot 18, Sector 62, Electronic City, Noida, UP 201309',
    submittedAt: '2023-03-15T11:00:00Z',
    status: 'Verified',
    documents: [
      { type: 'Certificate of Incorporation / Reg. Proof', status: 'Verified', filename: 'Kaveri_COI.pdf' },
      { type: 'GST Registration Certificate (REG-06)', status: 'Verified', filename: 'Kaveri_GST_Reg.pdf' },
      { type: 'Company PAN Card Copy', status: 'Verified', filename: 'Kaveri_PAN.pdf' },
      { type: 'Cancelled Cheque for Escrow Account', status: 'Verified', filename: 'Kaveri_Bank_Cheque.pdf' },
    ],
    checklist: {
      gstinFormatValid: true,
      legalNameMatchesPan: true,
      activeTaxpayerOnPortal: true,
      addressProofMatchesGst: true,
      bankAccountMatchesLegalName: true,
    },
    adminNotes: 'Verified tier-1 enterprise manufacturer account with clean compliance history.',
  },
  {
    id: 'KYC-2024-004',
    userId: 'user_002',
    companyName: 'BuildRight Infrastructure Pvt. Ltd.',
    userName: 'Priya Sharma',
    email: 'priya@buildright.in',
    phone: '+91 87654 32109',
    businessType: 'EPC Contractor',
    gstin: '27AAACB2234M1Z2',
    pan: 'AAACB2234M',
    registeredAddress: 'Plot 45, MIDC Industrial Area, Phase II, Navi Mumbai, MH 400705',
    submittedAt: '2023-06-20T16:00:00Z',
    status: 'Verified',
    documents: [
      { type: 'Certificate of Incorporation / Reg. Proof', status: 'Verified', filename: 'BuildRight_COI.pdf' },
      { type: 'GST Registration Certificate (REG-06)', status: 'Verified', filename: 'BuildRight_GST.pdf' },
      { type: 'Company PAN Card Copy', status: 'Verified', filename: 'BuildRight_PAN.pdf' },
      { type: 'Cancelled Cheque for Escrow Account', status: 'Verified', filename: 'BuildRight_Cheque.pdf' },
    ],
    checklist: {
      gstinFormatValid: true,
      legalNameMatchesPan: true,
      activeTaxpayerOnPortal: true,
      addressProofMatchesGst: true,
      bankAccountMatchesLegalName: true,
    },
    adminNotes: 'Verified buyer account approved for escrow purchasing.',
  },
  {
    id: 'KYC-2024-005',
    userId: 'user_007',
    companyName: 'Precision Logistics Surplus',
    userName: 'Tarun Bagaria',
    email: 'tarun@bagariasurplus.com',
    phone: '+91 98111 22334',
    businessType: 'Liquidator & Broker',
    gstin: '06AABTP5544N1ZX',
    pan: 'AABTP5544N',
    registeredAddress: '408 Udyog Vihar Phase IV, Gurugram, HR 122016',
    submittedAt: '2024-02-02T10:20:00Z',
    status: 'Rejected',
    documents: [
      { type: 'Certificate of Incorporation / Reg. Proof', status: 'Rejected', filename: 'Proprietorship_Deed.pdf' },
      { type: 'GST Registration Certificate (REG-06)', status: 'Rejected', filename: 'Cancelled_GST_Certificate.pdf' },
    ],
    checklist: {
      gstinFormatValid: false,
      legalNameMatchesPan: false,
      activeTaxpayerOnPortal: false,
      addressProofMatchesGst: false,
      bankAccountMatchesLegalName: false,
    },
    adminNotes: 'GSTIN reported cancelled on portal. Entity failed legal identity validation. Rejected on 04 Feb 2024.',
  },
];

/* ── Seed Disputes ──────────────────────────────────────────────── */
const SEED_DISPUTES = [
  {
    id: 'DSP-2024-089',
    transactionId: 'D2D-ORD-2024-8841',
    buyer: { name: 'Priya Sharma', company: 'BuildRight Infrastructure Pvt. Ltd.', email: 'priya@buildright.in' },
    seller: { name: 'Raj Mehta', company: 'Kaveri Pump Systems Pvt. Ltd.', email: 'raj@kaveripumps.example' },
    product: 'Industrial Pump (Surplus)',
    amount: 1875000,
    reason: 'Condition mismatch on delivery — minor transit flange damage noticed before site handover',
    priority: 'High',
    status: 'Open',
    createdAt: '2024-09-14T16:20:00Z',
    escrowLocked: true,
    assignedTo: 'Admin Operations',
    timeline: [
      { date: '14 Sep 2024, 16:20', text: 'Dispute raised by Buyer: Flange damage photographed during receipt inspection.', by: 'Buyer' },
      { date: '14 Sep 2024, 16:35', text: 'Escrow payment ₹18,75,000 temporarily held by Dead2Deal Escrow Desk.', by: 'System' },
      { date: '15 Sep 2024, 10:15', text: 'Seller responded: Offered replacement gasket and technical team inspection on site.', by: 'Seller' },
    ],
    evidence: [
      { title: 'Goods Receipt Inspection Note (GRN)', url: '#', filename: 'GRN_Flange_Inspection.pdf' },
      { title: 'Damage Photo (Coupling Joint)', url: '#', filename: 'IMG_Coupling_Damage.jpg' },
      { title: 'Carrier Bill of Lading (TCI)', url: '#', filename: 'TCI_LR_881203.pdf' },
    ],
    internalNotes: 'Both parties are collaborative. Seller agreed to send authorized technician to replace seal before accepting invoice deduction of ₹25,000.',
  },
  {
    id: 'DSP-2024-081',
    transactionId: 'D2D-ORD-2024-8102',
    buyer: { name: 'Ananya Deshmukh', company: 'Western Steelworks Ltd.', email: 'procurement@westernsteel.in' },
    seller: { name: 'Vikramaditya Rao', company: 'Deccan Electro-Fab Corp', email: 'vikram@deccanelectro.com' },
    product: 'Power Transformer 11kV/433V 500kVA',
    amount: 680000,
    reason: 'Delayed dispatch documentation & manufacturer test certificate missing',
    priority: 'Medium',
    status: 'Under Review',
    createdAt: '2024-09-10T11:45:00Z',
    escrowLocked: true,
    assignedTo: 'Compliance Officer',
    timeline: [
      { date: '10 Sep 2024, 11:45', text: 'Dispute raised by Buyer regarding missing Routine Test Certificate (RTC).', by: 'Buyer' },
      { date: '11 Sep 2024, 14:00', text: 'Seller uploaded OEM factory test certificate from BHEL.', by: 'Seller' },
      { date: '12 Sep 2024, 09:30', text: 'Buyer engineering team reviewing submitted test reports.', by: 'Admin' },
    ],
    evidence: [
      { title: 'OEM Test Certificate BHEL', url: '#', filename: 'BHEL_Test_Cert_RTC.pdf' },
      { title: 'Discrepancy Email Thread', url: '#', filename: 'Email_Chain_Docs.pdf' },
    ],
    internalNotes: 'Buyer agreed in principle to release escrow once site engineer confirms transformer serial number match.',
  },
  {
    id: 'DSP-2024-074',
    transactionId: 'D2D-ORD-2024-7622',
    buyer: { name: 'Priya Sharma', company: 'BuildRight Infrastructure Pvt. Ltd.', email: 'priya@buildright.in' },
    seller: { name: 'Raj Mehta', company: 'Kaveri Pump Systems Pvt. Ltd.', email: 'raj@kaveripumps.example' },
    product: 'Stainless Steel Flanged Valves (Lot of 40)',
    amount: 340000,
    reason: 'Packaging breach in 4 crates resulting in seal scuffing',
    priority: 'Low',
    status: 'Resolved',
    createdAt: '2024-08-28T09:10:00Z',
    escrowLocked: false,
    assignedTo: 'Admin Operations',
    timeline: [
      { date: '28 Aug 2024, 09:10', text: 'Dispute filed for 4 damaged crate units.', by: 'Buyer' },
      { date: '29 Aug 2024, 15:00', text: 'Seller offered ₹35,000 goodwill credit note against next order.', by: 'Seller' },
      { date: '30 Aug 2024, 11:00', text: 'Credit note acknowledged. Escrow balance released.', by: 'Admin' },
    ],
    evidence: [
      { title: 'Signed Settlement Voucher', url: '#', filename: 'Settlement_Voucher_35K.pdf' },
    ],
    internalNotes: 'Resolved mutually without platform penalties. Both accounts in good standing.',
  },
];

/* ── Seed Settings ──────────────────────────────────────────────── */
const DEFAULT_SETTINGS = {
  platformName: 'Dead2Deal B2B Marketplace',
  supportEmail: 'operations@dead2deal.com',
  supportPhone: '+91 80 4000 8888',
  defaultCurrency: 'INR (₹)',
  platformFeePercent: 3.5,
  escrowHoldingDays: 3,
  autoDisputeLock: true,
  rfqExpiryDays: 14,
  highValueRfqAlertThreshold: 500000, // ₹5 Lakhs
  autoSuspendUnverifiedListingDays: 30,
  requireGstinVerification: true,
  requireEwayBillTracking: true,
  notifyNewKyc: true,
  notifyNewDispute: true,
  notifyHighValueRfq: true,
  notifyEscrowRelease: true,
  maintenanceMode: false,
  twoFactorAuth: true,
  auditLoggingEnabled: true,
};

/* ── Storage Getters & Setters ──────────────────────────────────── */
export function getAdminUsers() {
  try {
    const raw = localStorage.getItem(STORAGE_USERS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  localStorage.setItem(STORAGE_USERS, JSON.stringify(SEED_USERS));
  return SEED_USERS;
}

export function saveAdminUsers(users) {
  try {
    localStorage.setItem(STORAGE_USERS, JSON.stringify(users));
  } catch {}
}

export function updateAdminUserStatus(userId, newStatus) {
  const users = getAdminUsers();
  const updated = users.map(u => u.id === userId ? { ...u, accountStatus: newStatus } : u);
  saveAdminUsers(updated);
  return updated;
}

export function getAdminKYC() {
  try {
    const raw = localStorage.getItem(STORAGE_KYC);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  localStorage.setItem(STORAGE_KYC, JSON.stringify(SEED_KYC));
  return SEED_KYC;
}

export function saveAdminKYC(kycList) {
  try {
    localStorage.setItem(STORAGE_KYC, JSON.stringify(kycList));
  } catch {}
}

export function updateKYCStatus(kycId, newStatus, adminNotes = '') {
  const kycList = getAdminKYC();
  const updated = kycList.map(k => {
    if (k.id === kycId) {
      return {
        ...k,
        status: newStatus,
        adminNotes: adminNotes || k.adminNotes,
        reviewedAt: new Date().toISOString(),
      };
    }
    return k;
  });
  saveAdminKYC(updated);

  // Sync user's KYC and account status
  const targetKyc = kycList.find(k => k.id === kycId);
  if (targetKyc && targetKyc.userId) {
    const users = getAdminUsers();
    const newAcctStatus = newStatus === 'Verified' ? 'Active' : (newStatus === 'Rejected' ? 'Suspended' : 'Pending');
    const updatedUsers = users.map(u => u.id === targetKyc.userId ? {
      ...u,
      kycStatus: newStatus,
      accountStatus: newAcctStatus,
    } : u);
    saveAdminUsers(updatedUsers);
  }

  return updated;
}

export function getAdminDisputes() {
  try {
    const raw = localStorage.getItem(STORAGE_DISPUTES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  localStorage.setItem(STORAGE_DISPUTES, JSON.stringify(SEED_DISPUTES));
  return SEED_DISPUTES;
}

export function saveAdminDisputes(disputes) {
  try {
    localStorage.setItem(STORAGE_DISPUTES, JSON.stringify(disputes));
  } catch {}
}

export function updateDisputeStatus(disputeId, newStatus, resolutionNote = '') {
  const disputes = getAdminDisputes();
  const updated = disputes.map(d => {
    if (d.id === disputeId) {
      const nowStr = formatDate(new Date());
      const newTimelineItem = {
        date: nowStr,
        text: `Status marked as "${newStatus}". ${resolutionNote ? `Note: ${resolutionNote}` : ''}`,
        by: 'Admin',
      };
      return {
        ...d,
        status: newStatus,
        internalNotes: resolutionNote ? `${d.internalNotes} | ${resolutionNote}` : d.internalNotes,
        timeline: [...(d.timeline || []), newTimelineItem],
        resolvedAt: newStatus === 'Resolved' || newStatus === 'Closed' ? new Date().toISOString() : d.resolvedAt,
      };
    }
    return d;
  });
  saveAdminDisputes(updated);
  return updated;
}

export function addDisputeInternalNote(disputeId, noteText) {
  const disputes = getAdminDisputes();
  const updated = disputes.map(d => {
    if (d.id === disputeId) {
      const nowStr = formatDate(new Date());
      const newTimelineItem = {
        date: nowStr,
        text: `Internal Note: ${noteText}`,
        by: 'Admin',
      };
      return {
        ...d,
        internalNotes: `${d.internalNotes} [${nowStr}]: ${noteText}`,
        timeline: [...(d.timeline || []), newTimelineItem],
      };
    }
    return d;
  });
  saveAdminDisputes(updated);
  return updated;
}

export function getAdminSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {}
  return DEFAULT_SETTINGS;
}

export function saveAdminSettings(settings) {
  try {
    localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(settings));
  } catch {}
}

/* ── Platform Telemetry & Macro Intelligence Calculators ────────── */
export function getPlatformKPIs(timeRange = '30D') {
  const users = getAdminUsers();
  const inventory = loadInventory();
  const offers = loadOffers();
  const orders = getAllOrders();

  // Range multipliers to simulate Indian marketplace metrics scaling realistically
  const multipliers = {
    '7D': 0.28,
    '30D': 1.0,
    '90D': 2.8,
    '6M': 5.2,
    '12M': 9.8,
  };
  const mult = multipliers[timeRange] || 1.0;

  const totalUsers = users.length > 0 ? Math.round(users.length * 280 * (0.85 + 0.15 * mult)) : 2268;
  const activeSellers = Math.round(totalUsers * 0.16);
  const activeBuyers = totalUsers - activeSellers;

  const activeInventoryCount = inventory.length > 0 ? inventory.filter(i => i.status === 'Active').length : 24;
  const totalSkuCount = Math.round(1284 * (0.9 + 0.1 * mult));

  const totalInvValueRaw = 48200000 * (0.92 + 0.08 * mult); // ~₹4.82Cr
  const activeRfqsCount = Math.round(184 * (0.8 + 0.2 * mult));
  const activeDealsCount = Math.round(67 * (0.85 + 0.15 * mult));
  const totalTransactionValue = Math.round(21400000 * mult); // ~₹2.14Cr

  return {
    totalUsers,
    activeSellers,
    activeBuyers,
    activeInventory: totalSkuCount,
    totalInventoryValue: totalInvValueRaw,
    activeRfqs: activeRfqsCount,
    activeDeals: activeDealsCount,
    totalTransactionValue,
    timeRange,
  };
}

/* ── Platform-Level Inventory Health Breakdown ─────────────────── */
// Standard seller-declared condition classifications only: New / Unused, Open Box, Used, Refurbished.
export function getPlatformInventoryHealth() {
  return [
    {
      category: 'Healthy',
      label: 'Healthy Surplus',
      value: '₹2.18Cr',
      amount: 21800000,
      percentage: '45.2%',
      skuCount: 580,
      trend: '+4.2% vs last month',
      trendPositive: true,
      description: 'Active surplus listings under 45 days with steady buyer RFQ activity.',
      badgeColor: '#059669',
      bgColor: '#ecfdf5',
    },
    {
      category: 'Slow Moving',
      label: 'Slow Moving',
      value: '₹1.12Cr',
      amount: 11200000,
      percentage: '23.2%',
      skuCount: 298,
      trend: '-1.8% vs last month',
      trendPositive: true,
      description: 'Listings between 45–90 days requiring minor pricing calibration.',
      badgeColor: '#0284c7',
      bgColor: '#f0f9ff',
    },
    {
      category: 'At Risk',
      label: 'At Risk Stock',
      value: '₹68.0L',
      amount: 6800000,
      percentage: '14.1%',
      skuCount: 182,
      trend: '+2.1% risk reduction',
      trendPositive: true,
      description: 'Listings between 90–150 days approaching end-of-quarter depreciation.',
      badgeColor: '#d97706',
      bgColor: '#fffbeb',
    },
    {
      category: 'Dead Stock',
      label: 'Dead Stock / Non-Moving',
      value: '₹84.2L',
      amount: 8420000,
      percentage: '17.4%',
      skuCount: 224,
      trend: '-6.4% recovered via bundle RFQs',
      trendPositive: true,
      description: 'Stagnant surplus over 150 days eligible for distressed bulk liquidation.',
      badgeColor: '#dc2626',
      bgColor: '#fef2f2',
    },
  ];
}

/* ── Dynamic Chart Sample Data Generators ──────────────────────── */
export function getActivityChartData(timeRange = '30D') {
  if (timeRange === '7D') {
    return [
      { date: 'Mon', gmv: 420000, rfqs: 14, listings: 8, signups: 12 },
      { date: 'Tue', gmv: 610000, rfqs: 19, listings: 14, signups: 18 },
      { date: 'Wed', gmv: 540000, rfqs: 16, listings: 11, signups: 15 },
      { date: 'Thu', gmv: 780000, rfqs: 24, listings: 16, signups: 22 },
      { date: 'Fri', gmv: 890000, rfqs: 28, listings: 21, signups: 26 },
      { date: 'Sat', gmv: 340000, rfqs: 9,  listings: 6,  signups: 8 },
      { date: 'Sun', gmv: 280000, rfqs: 7,  listings: 4,  signups: 6 },
    ];
  }

  if (timeRange === '90D') {
    return [
      { date: 'Week 1', gmv: 1850000, rfqs: 52, listings: 38, signups: 64 },
      { date: 'Week 3', gmv: 2140000, rfqs: 61, listings: 44, signups: 72 },
      { date: 'Week 5', gmv: 2450000, rfqs: 73, listings: 51, signups: 88 },
      { date: 'Week 7', gmv: 2890000, rfqs: 84, listings: 63, signups: 96 },
      { date: 'Week 9', gmv: 3120000, rfqs: 92, listings: 70, signups: 104 },
      { date: 'Week 11', gmv: 3450000, rfqs: 106, listings: 78, signups: 118 },
    ];
  }

  if (timeRange === '6M') {
    return [
      { date: 'Apr', gmv: 4200000, rfqs: 140, listings: 98, signups: 180 },
      { date: 'May', gmv: 4900000, rfqs: 165, listings: 115, signups: 210 },
      { date: 'Jun', gmv: 5800000, rfqs: 190, listings: 138, signups: 245 },
      { date: 'Jul', gmv: 6400000, rfqs: 215, listings: 154, signups: 280 },
      { date: 'Aug', gmv: 7100000, rfqs: 240, listings: 172, signups: 310 },
      { date: 'Sep', gmv: 8200000, rfqs: 275, listings: 195, signups: 350 },
    ];
  }

  if (timeRange === '12M') {
    return [
      { date: 'Q1 2023', gmv: 9800000, rfqs: 340, listings: 220, signups: 420 },
      { date: 'Q2 2023', gmv: 13400000, rfqs: 450, listings: 310, signups: 580 },
      { date: 'Q3 2023', gmv: 17800000, rfqs: 590, listings: 415, signups: 740 },
      { date: 'Q4 2023', gmv: 23500000, rfqs: 780, listings: 540, signups: 960 },
      { date: 'Q1 2024', gmv: 29800000, rfqs: 940, listings: 680, signups: 1220 },
      { date: 'Q2 2024', gmv: 37400000, rfqs: 1180, listings: 850, signups: 1540 },
    ];
  }

  // Default: 30D
  return [
    { date: 'Day 1–5',   gmv: 2100000, rfqs: 58, listings: 42, signups: 68 },
    { date: 'Day 6–10',  gmv: 2650000, rfqs: 72, listings: 51, signups: 84 },
    { date: 'Day 11–15', gmv: 3100000, rfqs: 86, listings: 58, signups: 96 },
    { date: 'Day 16–20', gmv: 3480000, rfqs: 98, listings: 66, signups: 112 },
    { date: 'Day 21–25', gmv: 4200000, rfqs: 114, listings: 78, signups: 128 },
    { date: 'Day 26–30', gmv: 4820000, rfqs: 128, listings: 85, signups: 142 },
  ];
}
