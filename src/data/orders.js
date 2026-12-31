// Dead2Deal — Mock Orders Data Layer
// Supports B2B Order Management for both Buyers and Sellers.

export const ORDER_STATUS = {
  RFQ_SUBMITTED: 'RFQ Submitted',
  UNDER_REVIEW: 'Under Review',
  PAYMENT_CONFIRMED: 'Payment Confirmed',
  PROCESSING: 'Processing Dispatch',
  IN_TRANSIT: 'In Transit',
  DELIVERED: 'Delivered',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export const orders = [
  {
    id: 'D2D-ORD-2024-8841',
    createdAt: '2024-09-12T10:30:00Z',
    updatedAt: '2024-09-14T15:45:00Z',
    status: ORDER_STATUS.IN_TRANSIT,
    buyerId: 'user_002',
    buyer: {
      name: 'Priya Sharma',
      company: 'BuildRight Infrastructure Pvt. Ltd.',
      email: 'priya@buildright.in',
      phone: '+91 87654 32109',
      gstin: '27AAACB2234M1Z2',
      shippingAddress: {
        line1: 'Plot 45, MIDC Industrial Area, Phase II',
        city: 'Navi Mumbai',
        state: 'Maharashtra',
        pincode: '400705',
      },
    },
    sellerId: 'user_001',
    seller: {
      id: 'seller_001',
      name: 'Raj Mehta',
      company: 'Kaveri Pump Systems Pvt. Ltd.',
      email: 'raj@kaveripumps.example',
      phone: '+91 98765 43210',
      location: 'Noida, UP',
      gstin: '09AAACK1234F1Z5',
    },
    items: [
      {
        id: 'prod_001',
        title: 'Industrial Pump (Surplus)',
        category: 'Industrial Machinery',
        condition: 'New / Unused',
        quantity: 15,
        unitPrice: 125000,
        hsnCode: '84137010',
        totalPrice: 1875000,
        image: 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=800&q=80',
      },
    ],
    pricing: {
      subtotal: 1875000,
      freight: 45000,
      gst: 337500, // 18%
      totalAmount: 2257500,
      paymentMethod: 'Escrow Bank Wire (RTGS)',
      paymentStatus: 'Paid & Secured in Escrow',
      payoutStatus: 'Pending Delivery Verification',
    },
    tracking: {
      carrier: 'V-Trans Logistics Ltd.',
      trackingNumber: 'VTR-99382104IN',
      dispatchDate: '2024-09-13',
      estimatedDelivery: '2024-09-18',
      currentLocation: 'Hubballi Transit Hub, Karnataka',
      milestones: [
        { title: 'Order Placed & Escrow Funded', date: '12 Sep 2024, 10:30 AM', completed: true },
        { title: 'Quality Check & Packaging Sealed', date: '13 Sep 2024, 02:15 PM', completed: true },
        { title: 'Dispatched via V-Trans Logistics', date: '13 Sep 2024, 06:40 PM', completed: true },
        { title: 'In Transit', date: '14 Sep 2024, 03:45 PM', completed: true },
        { title: 'Out for Delivery to Site', date: 'Expected 18 Sep 2024', completed: false },
        { title: 'Goods Inspected & Payout Released', date: 'Pending', completed: false },
      ],
    },
  },
  {
    id: 'D2D-ORD-2024-8520',
    createdAt: '2024-09-02T14:15:00Z',
    updatedAt: '2024-09-08T11:00:00Z',
    status: ORDER_STATUS.COMPLETED,
    buyerId: 'user_002',
    buyer: {
      name: 'Priya Sharma',
      company: 'BuildRight Infrastructure Pvt. Ltd.',
      email: 'priya@buildright.in',
      phone: '+91 87654 32109',
      gstin: '27AAACB2234M1Z2',
      shippingAddress: {
        line1: 'Yard 12, Logistics Park, Bhiwandi',
        city: 'Thane',
        state: 'Maharashtra',
        pincode: '421302',
      },
    },
    sellerId: 'user_001',
    seller: {
      id: 'seller_001',
      name: 'Raj Mehta',
      company: 'Kaveri Pump Systems Pvt. Ltd.',
      email: 'raj@kaveripumps.example',
      phone: '+91 98765 43210',
      location: 'Noida, UP',
      gstin: '09AAACK1234F1Z5',
    },
    items: [
      {
        id: 'prod_003',
        title: '3-Phase Induction Motors 15kW',
        category: 'Electrical & Electronics',
        condition: 'New / Unused',
        quantity: 8,
        unitPrice: 38000,
        hsnCode: '85015210',
        totalPrice: 304000,
        image: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&q=80',
      },
    ],
    pricing: {
      subtotal: 304000,
      freight: 12000,
      gst: 54720,
      totalAmount: 370720,
      paymentMethod: 'Escrow Bank Wire (NEFT)',
      paymentStatus: 'Settled',
      payoutStatus: 'Released to Seller (₹3,04,000 net)',
    },
    tracking: {
      carrier: 'GATI KWE Supply Chain',
      trackingNumber: 'GATI-55410982IN',
      dispatchDate: '2024-09-03',
      estimatedDelivery: '2024-09-07',
      currentLocation: 'Delivered to Bhiwandi Facility',
      milestones: [
        { title: 'Order Placed & Escrow Funded', date: '02 Sep 2024, 02:15 PM', completed: true },
        { title: 'Quality Check Passed', date: '03 Sep 2024, 11:00 AM', completed: true },
        { title: 'Dispatched via GATI KWE', date: '03 Sep 2024, 04:30 PM', completed: true },
        { title: 'Delivered to Consignee Yard', date: '07 Sep 2024, 01:20 PM', completed: true },
        { title: 'Physical Verification Signed Off', date: '08 Sep 2024, 10:45 AM', completed: true },
        { title: 'Escrow Released to Seller', date: '08 Sep 2024, 11:00 AM', completed: true },
      ],
    },
  },
  {
    id: 'D2D-ORD-2024-7910',
    createdAt: '2024-08-20T09:00:00Z',
    updatedAt: '2024-08-25T16:30:00Z',
    status: ORDER_STATUS.COMPLETED,
    buyerId: 'user_003',
    buyer: {
      name: 'Anil Agarwal',
      company: 'Apex Packaging Corp.',
      email: 'anil@apexpackaging.in',
      phone: '+91 91234 56789',
      gstin: '07AAACA1122D1Z8',
      shippingAddress: {
        line1: 'Sector 58 Industrial Area',
        city: 'Faridabad',
        state: 'Haryana',
        pincode: '121004',
      },
    },
    sellerId: 'user_001',
    seller: {
      id: 'seller_001',
      name: 'Raj Mehta',
      company: 'Kaveri Pump Systems Pvt. Ltd.',
      email: 'raj@kaveripumps.example',
      phone: '+91 98765 43210',
      location: 'Noida, UP',
      gstin: '09AAACK1234F1Z5',
    },
    items: [
      {
        id: 'prod_007',
        title: 'Industrial Air Compressor 20HP',
        category: 'Industrial Machinery',
        condition: 'Used',
        quantity: 2,
        unitPrice: 185000,
        hsnCode: '84148011',
        totalPrice: 370000,
        image: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?w=800&q=80',
      },
    ],
    pricing: {
      subtotal: 370000,
      freight: 18000,
      gst: 66600,
      totalAmount: 454600,
      paymentMethod: 'Escrow Bank Wire',
      paymentStatus: 'Settled',
      payoutStatus: 'Released to Seller',
    },
    tracking: {
      carrier: 'TCI Freight',
      trackingNumber: 'TCI-881203IN',
      dispatchDate: '2024-08-22',
      estimatedDelivery: '2024-08-25',
      currentLocation: 'Delivered',
      milestones: [
        { title: 'Order Placed', date: '20 Aug 2024', completed: true },
        { title: 'Dispatched', date: '22 Aug 2024', completed: true },
        { title: 'Delivered & Accepted', date: '25 Aug 2024', completed: true },
      ],
    },
  },
];

const LS_KEY = 'dead2deal_orders';
let inMemoryOrders = null;

export function getAllOrders() {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    }
  } catch {}
  return inMemoryOrders || orders;
}

export function saveOrders(orderList) {
  inMemoryOrders = orderList;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LS_KEY, JSON.stringify(orderList));
    }
  } catch {}
}

export function getOrdersForBuyer(buyerId = 'user_002') {
  return getAllOrders().filter(o => o.buyerId === buyerId);
}

export function getOrdersForSeller(sellerId = 'user_001') {
  return getAllOrders().filter(o => o.sellerId === sellerId);
}

export function addOrder(newOrder) {
  const current = getAllOrders();
  const updated = [newOrder, ...current];
  saveOrders(updated);
  return updated;
}
