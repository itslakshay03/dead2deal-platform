import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useAuth } from './AuthContext';
import {
  getNotifications,
  markNotificationRead,
  markNotificationUnread,
  markAllNotificationsRead,
} from '../services/notificationService';
import { NOTIF_TYPE, TYPE_TO_CATEGORY } from '../data/notifications';

const NotificationsContext = createContext(null);

// ── Workflow notification templates (kept for callers that still pass them) ──
const LOCAL_TEMPLATES = {
  [NOTIF_TYPE.RFQ_RECEIVED]: (meta) => ({
    title:       'New RFQ Received',
    description: `${meta.buyerCompany || 'A buyer'} sent an RFQ for ${meta.productTitle} (${meta.quantity} units).`,
    actionLabel: 'Review RFQ',
    actionPath:  `/offers/${meta.offerId}`,
    category:    'Transactions',
  }),
  [NOTIF_TYPE.RFQ_SUBMITTED]: (meta) => ({
    title:       'RFQ Submitted',
    description: `Your RFQ for ${meta.productTitle} (${meta.quantity} units) has been submitted to ${meta.sellerName}.`,
    actionLabel: 'Track RFQ',
    actionPath:  `/offers/${meta.offerId}`,
    category:    'Transactions',
  }),
  [NOTIF_TYPE.OFFER_RECEIVED]: (meta) => ({
    title:       'Offer Received',
    description: `${meta.sellerName || 'The seller'} sent you an offer for ${meta.productTitle} at ₹${Number(meta.unitPrice || 0).toLocaleString('en-IN')}/unit.`,
    actionLabel: 'View Offer',
    actionPath:  `/offers/${meta.offerId}`,
    category:    'Transactions',
  }),
  [NOTIF_TYPE.COUNTER_OFFER_RECEIVED]: (meta) => ({
    title:       'Counter Offer Received',
    description: `${meta.actorCompany || 'The other party'} countered on ${meta.productTitle} at ₹${Number(meta.unitPrice || 0).toLocaleString('en-IN')}/unit.`,
    actionLabel: 'Review Counter',
    actionPath:  `/offers/${meta.offerId}`,
    category:    'Transactions',
  }),
  [NOTIF_TYPE.OFFER_ACCEPTED]: (meta) => ({
    title:       'Offer Accepted',
    description: `The offer for ${meta.productTitle} (${meta.quantity} units) has been accepted. Deal is ready to proceed.`,
    actionLabel: 'View Deal',
    actionPath:  `/offers/${meta.offerId}`,
    category:    'Transactions',
  }),
  [NOTIF_TYPE.OFFER_REJECTED]: (meta) => ({
    title:       'Offer Rejected',
    description: `The offer for ${meta.productTitle} was declined.`,
    actionLabel: 'View Details',
    actionPath:  `/offers/${meta.offerId}`,
    category:    'Transactions',
  }),
};

/**
 * Notifications come from the API. The server already writes a notification when an order or
 * enquiry arrives, so this provider reads them, marks them read/unread, and never invents a
 * feed of its own.
 */
const CATEGORY_BY_TYPE = {
  ORDER_RECEIVED: 'Transactions',
  OFFER_RECEIVED: 'Transactions',
  OFFER_ACCEPTED: 'Transactions',
  DEAL_ACCEPTED: 'Transactions',
  RFQ_RECEIVED: 'Transactions',
  ORDER_STATUS: 'Transactions',
  INVENTORY_ALERT: 'Inventory',
  SYSTEM: 'System',
};

const toView = (n) => ({
  id: n.id,
  type: n.type,
  category: CATEGORY_BY_TYPE[n.type] || 'System',
  title: n.title,
  description: n.message,
  read: Boolean(n.isRead),
  timestamp: n.createdAt,
});

export function NotificationsProvider({ children }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);

  const reloadNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      return;
    }
    try {
      const list = await getNotifications();
      setNotifications(
        list
          .map(toView)
          .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      );
    } catch (err) {
      console.warn('Notifications could not be loaded:', err.message);
      setNotifications([]);
    }
  }, [user]);

  useEffect(() => { reloadNotifications(); }, [reloadNotifications]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markRead = useCallback(async (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    await markNotificationRead(id).catch(() => reloadNotifications());
  }, [reloadNotifications]);

  const markUnread = useCallback(async (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: false } : n)));
    await markNotificationUnread(id).catch(() => reloadNotifications());
  }, [reloadNotifications]);

  const markAllRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await markAllNotificationsRead().catch(() => reloadNotifications());
  }, [reloadNotifications]);

  // The server creates the real notification for the other party when an order, enquiry or
  // offer is made, so these two only refresh the current user's feed.
  const addNotification = useCallback(() => { reloadNotifications(); }, [reloadNotifications]);
  const triggerWorkflowNotif = useCallback(() => { reloadNotifications(); }, [reloadNotifications]);

  return (
    <NotificationsContext.Provider
      value={{ notifications, unreadCount, markRead, markUnread, markAllRead, addNotification, triggerWorkflowNotif }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error('useNotifications must be used inside NotificationsProvider');
  return ctx;
}
