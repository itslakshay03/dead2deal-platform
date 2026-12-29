import React from 'react';
import { useAuth } from '../../context/AuthContext';
import BuyerProfileView from './BuyerProfileView';
import SellerProfileView from './SellerProfileView';

export default function ProfilePage() {
  const { isSeller } = useAuth();

  if (isSeller) {
    return <SellerProfileView />;
  }

  return <BuyerProfileView />;
}
