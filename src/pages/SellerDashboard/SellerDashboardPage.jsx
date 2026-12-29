import React from 'react';
import DashboardLayout from './DashboardLayout';
import QuickActions from './sections/QuickActions';
import KPIGrid from './sections/KPIGrid';
import InventoryHealthChart from './sections/InventoryHealthChart';
import InventoryValueChart from './sections/InventoryValueChart';
import RecoveryOpportunities from './sections/RecoveryOpportunities';
import InventoryIntelligence from './sections/InventoryIntelligence';
import DeadStockRisk from './sections/DeadStockRisk';
import BuyerDemand from './sections/BuyerDemand';
import OffersTable from './sections/OffersTable';
import RecoveryPerformance from './sections/RecoveryPerformance';
import RecentInventory from './sections/RecentInventory';
import styles from './SellerDashboardPage.module.css';

export default function SellerDashboardPage() {
  return (
    <DashboardLayout>
      {/* Quick Actions Row */}
      <QuickActions />

      {/* KPI Overview */}
      <KPIGrid />

      {/* Charts Row: Inventory Health + Value Trend */}
      <div className={styles.chartsRow}>
        <InventoryHealthChart />
        <InventoryValueChart />
      </div>

      {/* Recovery Opportunities */}
      <RecoveryOpportunities />

      {/* Inventory Intelligence */}
      <InventoryIntelligence />

      {/* Risk + Buyer Demand side-by-side */}
      <div className={styles.riskDemandRow}>
        <div className={styles.riskCol}>
          <DeadStockRisk />
        </div>
        <div className={styles.demandCol}>
          <BuyerDemand />
        </div>
      </div>

      {/* Offers & RFQs */}
      <OffersTable />

      {/* Recovery Performance + Recent Inventory */}
      <div className={styles.performanceRow}>
        <div className={styles.performanceCol}>
          <RecoveryPerformance />
        </div>
        <div className={styles.recentCol}>
          <RecentInventory />
        </div>
      </div>
    </DashboardLayout>
  );
}
