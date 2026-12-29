import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useAuth } from './AuthContext';
import {
  loadNotifications, saveNotifications,
  markNotificationRead, markNotificationUnread,
  markAllNotificationsRead, getNotifUserId,
  addNotification as addNotifToStorage,
  NOTIF_TYPE, TYPE_TO_CATEGORY,
} from '../data/notifications';

const NotificationsContext = createContext(null);

// ── Workflow notification templates ────────────────────────────────
const WORKFLOW_TEMPLATES = {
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

export function NotificationsProvider({ children }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);

  // Load when user changes
  useEffect(() => {
    if (!user) { setNotifications([]); return; }
    const uid  = getNotifUserId(user);
    const list = loadNotifications(uid, user.role);
    // Sort newest first
    setNotifications([...list].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)));
  }, [user]);

  // ── Reactive reload from storage ──
  const reloadNotifications = useCallback(() => {
    if (!user) return;
    const uid  = getNotifUserId(user);
    const list = loadNotifications(uid, user.role);
    setNotifications([...list].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)));
  }, [user]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markRead = useCallback((id) => {
    if (!user) return;
    const uid     = getNotifUserId(user);
    const updated = markNotificationRead(uid, user.role, id);
    setNotifications([...updated].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)));
  }, [user]);

  const markUnread = useCallback((id) => {
    if (!user) return;
    const uid     = getNotifUserId(user);
    const updated = markNotificationUnread(uid, user.role, id);
    setNotifications([...updated].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)));
  }, [user]);

  const markAllRead = useCallback(() => {
    if (!user) return;
    const uid     = getNotifUserId(user);
    const updated = markAllNotificationsRead(uid, user.role);
    setNotifications([...updated].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)));
  }, [user]);

  /**
   * Add a notification for the CURRENT user.
   * Used to add a notification directly to the logged-in user's feed.
   */
  const addNotification = useCallback((notifData) => {
    if (!user) return;
    const uid = getNotifUserId(user);
    addNotifToStorage({ ...notifData, userId: uid, role: user.role });
    reloadNotifications();
  }, [user, reloadNotifications]);

  /**
   * Trigger a workflow notification for the OTHER party (not the current user).
   * targetRole: 'seller' | 'buyer'
   * type: NOTIF_TYPE constant
   * meta: { offerId, productTitle, quantity, buyerCompany, sellerName, unitPrice, actorCompany }
   *
   * This writes directly to localStorage for the target user so they see it
   * when they next load. The current user's feed is not affected.
   */
  const triggerWorkflowNotif = useCallback((targetRole, type, meta) => {
    const targetUserId = targetRole === 'seller' ? 'user_seller_001' : 'user_buyer_001';
    const template = WORKFLOW_TEMPLATES[type];
    if (!template) return;
    const tmpl = template(meta);
    addNotifToStorage({
      userId:      targetUserId,
      role:        targetRole,
      type,
      category:    tmpl.category || TYPE_TO_CATEGORY[type] || 'Transactions',
      title:       tmpl.title,
      description: tmpl.description,
      actionLabel: tmpl.actionLabel,
      actionPath:  tmpl.actionPath,
      relatedType: 'offer',
      relatedId:   meta.offerId,
      meta,
    });
    // If the target is the current user, reload their feed
    if (user?.role === targetRole) reloadNotifications();
  }, [user, reloadNotifications]);

  return (
    <NotificationsContext.Provider value={{
      notifications, unreadCount,
      markRead, markUnread, markAllRead,
      addNotification, triggerWorkflowNotif,
    }}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error('useNotifications must be used inside NotificationsProvider');
  return ctx;
}
