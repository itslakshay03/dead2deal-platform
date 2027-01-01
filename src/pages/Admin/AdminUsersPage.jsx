import { ListSkeleton } from './AdminSkeleton';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Search, ShieldCheck, UserX, UserCheck, Trash2 } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import styles from './admin.module.css';

/**
 * Accounts, from the platform database.
 *
 * Search and role filters go to the API rather than filtering a mock list, and a status
 * change is a real write with the server's answer shown back.
 */
export default function AdminUsersPage() {
  const { user: signedIn } = useAuth();
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [busyId, setBusyId] = useState('');
  const [confirmId, setConfirmId] = useState('');
  // Suspending signs someone out of their account, so it gets the same two-step as deleting: the
  // first click asks, the second acts, and there is a way back out.
  const [confirmStatusId, setConfirmStatusId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getUsers({ search: search || undefined, role: role || undefined, limit: 50 });
      setUsers(res.items || []);
      setTotal(res.total ?? (res.items || []).length);
    } catch (err) {
      setError(err?.message || 'Accounts could not be loaded.');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [search, role]);

  useEffect(() => { load(); }, [load]);

  const removeUser = async (user) => {
    // Two-step in the page itself: a window.confirm is suppressed in embedded browsers and in
    // automated checks, so the button looked dead.
    if (confirmId !== user.id) {
      setConfirmId(user.id);
      setNotice('');
      setError('');
      return;
    }
    setConfirmId('');
    setBusyId(user.id);
    setError('');
    try {
      await adminService.deleteUser(user.id);
      setNotice(`${user.email} was deleted.`);
      await load();
    } catch (err) {
      setError(err?.message || 'The account could not be deleted.');
    } finally {
      setBusyId(null);
    }
  };

  const toggleStatus = async (user) => {
    const next = user.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    if (confirmStatusId !== user.id) {
      setConfirmStatusId(user.id);
      setConfirmId('');
      setNotice('');
      setError('');
      return;
    }
    setConfirmStatusId('');
    setBusyId(user.id);
    setError('');
    setNotice('');
    try {
      await adminService.updateUserStatus(user.id, next);
      setNotice(`${user.email} is now ${next.toLowerCase()}.`);
      await load();
    } catch (err) {
      setError(err?.message || 'The status could not be changed.');
    } finally {
      setBusyId('');
    }
  };

  const rows = useMemo(() => users, [users]);

  return (
    <AdminLayout>
      <div style={{ padding: '24px 28px', maxWidth: 1200 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: 0 }}>Accounts</h1>
        <p style={{ color: '#6b7280', margin: '4px 0 16px', fontSize: 14 }}>
          {total} account{total === 1 ? '' : 's'} on the platform. Suspending an account blocks sign-in;
          it does not delete their listings or orders.
        </p>

        {notice && (
          <div role="status" style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', borderRadius: 10, padding: '12px 16px', marginBottom: 14, fontSize: 14 }}>
            {notice}
          </div>
        )}
        {error && (
          <div role="alert" style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', borderRadius: 10, padding: '12px 16px', marginBottom: 14, fontSize: 14 }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, marginBottom: 14, alignItems: 'center', flexWrap: 'wrap' }}>
          <Search size={14} style={{ color: '#6b7280' }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email"
            aria-label="Search accounts by name or email"
            style={{ padding: '8px 12px', border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 13, minWidth: 0, flex: '1 1 240px' }}
          />
          {['', 'SELLER', 'BUYER', 'ADMIN'].map((option) => (
            <button
              key={option || 'ALL'}
              type="button"
              onClick={() => setRole(option)}
              style={{
                border: '1px solid ' + (role === option ? '#059669' : '#e5e7eb'),
                background: role === option ? '#ecfdf5' : '#fff',
                color: role === option ? '#047857' : '#374151',
                borderRadius: 999, padding: '6px 12px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
              }}
            >
              {option || 'All roles'}
            </button>
          ))}
        </div>

        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: '6px 20px 16px' }}>
          {loading && <ListSkeleton rows={5} />}
          {!loading && rows.length === 0 && <p style={{ color: '#6b7280', fontSize: 14, padding: '20px 0' }}>No accounts match that.</p>}
          {!loading && rows.map((user) => (
            <div key={user.id} className={styles.userRow}>
              <div>
                <p style={{ margin: 0, fontWeight: 700, color: '#0f172a', fontSize: 14 }}>{user.name || user.email}</p>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: '#6b7280' }}>{user.email}</p>
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#374151', textTransform: 'capitalize' }}>
                {String(user.role).toLowerCase()}
              </span>
              <span style={{ fontSize: 12, color: user.status === 'ACTIVE' ? '#166534' : '#991b1b', fontWeight: 700 }}>
                {user.status === 'ACTIVE' ? 'Active' : 'Suspended'}
                {user.company?.companyName ? <span style={{ color: '#6b7280', fontWeight: 400 }}> · {user.company.companyName}</span> : null}
              </span>
              <div className={styles.userActions}>
              {/* An administrator locking themselves out is unrecoverable with one admin account.
                  The API refuses it; the button says so before it is pressed. */}
              <button
                type="button"
                onClick={() => toggleStatus(user)}
                disabled={busyId === user.id || (signedIn?.id === user.id && user.status === 'ACTIVE')}
                title={signedIn?.id === user.id && user.status === 'ACTIVE' ? 'You cannot suspend your own account' : undefined}
                aria-disabled={signedIn?.id === user.id && user.status === 'ACTIVE'}
                style={{
                  border: '1px solid ' + (user.status === 'ACTIVE' ? (confirmStatusId === user.id ? '#b91c1c' : '#e5e7eb') : '#059669'),
                  background: user.status === 'ACTIVE' ? (confirmStatusId === user.id ? '#b91c1c' : '#fff') : '#059669',
                  color: user.status === 'ACTIVE' ? (confirmStatusId === user.id ? '#fff' : '#b91c1c') : '#fff',
                  borderRadius: 8, padding: '6px 12px', fontSize: 13, fontWeight: 700, cursor: 'pointer',
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                }}
              >
                {user.status === 'ACTIVE'
                  ? (confirmStatusId === user.id ? <><UserX size={13} /> Confirm suspend</> : <><UserX size={13} /> Suspend</>)
                  : <><UserCheck size={13} /> Reinstate</>}
              </button>
              {confirmStatusId === user.id && (
                <>
                  <span style={{ fontSize: 11.5, color: '#92400e', maxWidth: 180, lineHeight: 1.35 }}>
                    Signing them out blocks sign-in until you reinstate them. Listings and orders stay.
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmStatusId('')}
                    style={{ border: 'none', background: 'transparent', color: '#475569', fontSize: 13, cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                </>
              )}
              {/* Removing an account for good. The API refuses when it carries trade (orders,
                  offers or disputes are financial records), so a real account cannot be deleted by
                  a stray click even if this button is pressed twice. */}
              <button
                type="button"
                onClick={() => removeUser(user)}
                disabled={busyId === user.id || signedIn?.id === user.id}
                title={signedIn?.id === user.id ? 'You cannot delete the account you are signed in with' : undefined}
                style={{
                  border: '1px solid ' + (confirmId === user.id ? '#b91c1c' : '#e5e7eb'),
                  background: confirmId === user.id ? '#b91c1c' : '#fff',
                  color: confirmId === user.id ? '#fff' : '#b91c1c',
                  borderRadius: 8, padding: '6px 12px', fontSize: 13, fontWeight: 700, cursor: 'pointer',
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                }}
              >
                <Trash2 size={13} /> {confirmId === user.id ? 'Confirm delete' : 'Delete'}
              </button>
              {confirmId === user.id && (
                <>
                  <span style={{ fontSize: 11.5, color: '#b91c1c', maxWidth: 190, lineHeight: 1.35 }}>
                    Deletes the account and its listings. There is no undo; accounts with orders, offers or disputes are refused.
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmId('')}
                    style={{ border: 'none', background: 'transparent', color: '#475569', fontSize: 13, cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                </>
              )}
              </div>
            </div>
          ))}
        </div>

        <p style={{ marginTop: 12, fontSize: 12, color: '#6b7280', display: 'flex', gap: 6, alignItems: 'center' }}>
          <ShieldCheck size={13} /> Every status change is recorded in the audit log.
        </p>
      </div>
    </AdminLayout>
  );
}
