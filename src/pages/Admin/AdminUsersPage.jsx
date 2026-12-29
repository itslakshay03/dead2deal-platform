import React, { useState, useMemo } from 'react';
import { Search, Filter, Eye, ShieldAlert, CheckCircle, UserX, UserCheck } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import UserDetailModal from './components/UserDetailModal';
import ConfirmActionModal from './components/ConfirmActionModal';
import { getAdminUsers, updateAdminUserStatus } from '../../data/adminData';
import styles from './admin.module.css';

export default function AdminUsersPage() {
  const [users, setUsers] = useState(getAdminUsers);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedUser, setSelectedUser] = useState(null);
  const [userToConfirm, setUserToConfirm] = useState(null);
  const [confirmActionType, setConfirmActionType] = useState(null); // 'suspend' | 'activate'

  // Filtered users
  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      const matchSearch =
        user.name.toLowerCase().includes(search.toLowerCase()) ||
        user.company.toLowerCase().includes(search.toLowerCase()) ||
        user.email.toLowerCase().includes(search.toLowerCase()) ||
        user.location.toLowerCase().includes(search.toLowerCase());

      const matchRole = roleFilter === 'ALL' || user.role === roleFilter.toLowerCase();
      const matchStatus = statusFilter === 'ALL' || user.accountStatus.toLowerCase() === statusFilter.toLowerCase();

      return matchSearch && matchRole && matchStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  const handleOpenConfirm = (user, type) => {
    setUserToConfirm(user);
    setConfirmActionType(type);
  };

  const handleConfirmAction = () => {
    if (!userToConfirm) return;
    const newStatus = confirmActionType === 'suspend' ? 'Suspended' : 'Active';
    const updated = updateAdminUserStatus(userToConfirm.id, newStatus);
    setUsers(updated);
    if (selectedUser && selectedUser.id === userToConfirm.id) {
      setSelectedUser(prev => ({ ...prev, accountStatus: newStatus }));
    }
    setUserToConfirm(null);
    setConfirmActionType(null);
  };

  return (
    <AdminLayout>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderLeft}>
          <h1 className={styles.pageTitle}>User &amp; Account Management</h1>
          <p className={styles.pageSubtitle}>
            Monitor, inspect, and manage sellers, buyers, and operational administrators across the platform.
          </p>
        </div>
      </div>

      <div className={styles.card}>
        {/* Filter toolbar */}
        <div className={styles.cardHeader}>
          <div className={styles.filterGroup}>
            {/* Search */}
            <div className={styles.searchBox}>
              <Search size={15} color="#64748b" />
              <input
                type="text"
                placeholder="Search user, company, email, city..."
                className={styles.searchInput}
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            {/* Role Filter */}
            <select
              className={styles.selectBox}
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value)}
              aria-label="Filter by Role"
            >
              <option value="ALL">All Roles</option>
              <option value="SELLER">Sellers</option>
              <option value="BUYER">Buyers</option>
              <option value="ADMIN">Admins</option>
            </select>

            {/* Status Filter */}
            <select
              className={styles.selectBox}
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              aria-label="Filter by Status"
            >
              <option value="ALL">All Account Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PENDING">Pending</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>

          <span style={{ fontSize: 13, color: '#64748b' }}>
            Showing <strong>{filteredUsers.length}</strong> of {users.length} accounts
          </span>
        </div>

        {/* User Table */}
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>User / Contact</th>
                <th>Company</th>
                <th>Role</th>
                <th>Location</th>
                <th>KYC Status</th>
                <th>Account Status</th>
                <th>Joined</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                    No accounts match the selected filter criteria.
                  </td>
                </tr>
              ) : (
                filteredUsers.map(u => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: 6,
                          backgroundColor: u.avatarColor || '#0f172a',
                          color: '#ffffff', display: 'flex', alignItems: 'center',
                          justifyContent: 'center', fontWeight: 700, fontSize: 12
                        }}>
                          {u.initials}
                        </div>
                        <div>
                          <span style={{ fontWeight: 600, color: '#0f172a', display: 'block' }}>{u.name}</span>
                          <span style={{ fontSize: 11, color: '#64748b' }}>{u.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span style={{ fontWeight: 500, color: '#1e293b' }}>{u.company}</span>
                      <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>{u.businessType || 'Enterprise'}</span>
                    </td>
                    <td>
                      <span className={`${styles.badge} ${
                        u.role === 'seller' ? styles.badgeSuccess :
                        u.role === 'buyer' ? styles.badgeInfo : styles.badgeNeutral
                      }`}>
                        {u.role.toUpperCase()}
                      </span>
                    </td>
                    <td>{u.location}</td>
                    <td>
                      <span className={`${styles.badge} ${
                        u.kycStatus === 'Verified' ? styles.badgeSuccess :
                        u.kycStatus === 'Rejected' ? styles.badgeDanger : styles.badgeWarning
                      }`}>
                        {u.kycStatus}
                      </span>
                    </td>
                    <td>
                      <span className={`${styles.badge} ${
                        u.accountStatus === 'Active' ? styles.badgeSuccess :
                        u.accountStatus === 'Suspended' ? styles.badgeDanger : styles.badgeWarning
                      }`}>
                        {u.accountStatus}
                      </span>
                    </td>
                    <td>{u.joinedDate}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          type="button"
                          className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSm}`}
                          onClick={() => setSelectedUser(u)}
                          title="View complete user details"
                        >
                          <Eye size={12} /> View
                        </button>
                        {u.role !== 'admin' && (
                          u.accountStatus === 'Suspended' ? (
                            <button
                              type="button"
                              className={`${styles.btn} ${styles.btnSuccess} ${styles.btnSm}`}
                              onClick={() => handleOpenConfirm(u, 'activate')}
                              title="Activate account"
                            >
                              <UserCheck size={12} /> Activate
                            </button>
                          ) : (
                            <button
                              type="button"
                              className={`${styles.btn} ${styles.btnDanger} ${styles.btnSm}`}
                              onClick={() => handleOpenConfirm(u, 'suspend')}
                              title="Suspend account"
                            >
                              <UserX size={12} /> Suspend
                            </button>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className={styles.tableFooter}>
          <span>Enterprise User Directory • Page 1 of 1</span>
          <span>Role updates immediately persist across local session state.</span>
        </div>
      </div>

      {/* User Detail Modal */}
      <UserDetailModal
        user={selectedUser}
        isOpen={!!selectedUser}
        onClose={() => setSelectedUser(null)}
        onToggleStatus={(u) => {
          handleOpenConfirm(u, u.accountStatus === 'Suspended' ? 'activate' : 'suspend');
        }}
      />

      {/* Confirmation Modal */}
      <ConfirmActionModal
        isOpen={!!userToConfirm}
        title={confirmActionType === 'suspend' ? 'Suspend Corporate Account' : 'Activate Account'}
        message={
          confirmActionType === 'suspend'
            ? `Are you sure you want to suspend "${userToConfirm?.company}" (${userToConfirm?.name})? They will be immediately blocked from creating listings, placing RFQs, and executing escrow orders.`
            : `Are you sure you want to re-activate "${userToConfirm?.company}"? Their full trading permissions will be restored.`
        }
        confirmLabel={confirmActionType === 'suspend' ? 'Yes, Suspend' : 'Yes, Activate'}
        isDanger={confirmActionType === 'suspend'}
        onConfirm={handleConfirmAction}
        onCancel={() => {
          setUserToConfirm(null);
          setConfirmActionType(null);
        }}
      />
    </AdminLayout>
  );
}
