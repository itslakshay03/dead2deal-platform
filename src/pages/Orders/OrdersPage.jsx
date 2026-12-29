import React from 'react';
import { useAuth } from '../../context/AuthContext';
import BuyerOrdersView from './BuyerOrdersView';
import SellerOrdersView from './SellerOrdersView';

export default function OrdersPage() {
  const { isSeller } = useAuth();

  if (isSeller) {
    return <SellerOrdersView />;
  }

  return <BuyerOrdersView />;
}
