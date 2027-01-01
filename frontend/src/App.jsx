import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { RealtimeProvider } from './context/RealtimeContext';
import { CartProvider } from './context/CartContext';
import Layout from './components/Layout';

import HomePage from './pages/HomePage';
import ShopPage from './pages/ShopPage';
import MenPage from './pages/MenPage';
import WomenKidsPage from './pages/WomenKidsPage';
import NewArrivalsPage from './pages/NewArrivalsPage';
import BestSellersPage from './pages/BestSellersPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import AccountPage from './pages/AccountPage';
import CartCheckoutPage from './pages/CartCheckoutPage';
import AdminRoutes from './admin/AdminRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <RealtimeProvider>
          <CartProvider>
            <Routes>
              <Route element={<Layout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/shop" element={<ShopPage />} />
                <Route path="/men" element={<MenPage />} />
                <Route path="/women-kids" element={<WomenKidsPage />} />
                <Route path="/new-arrivals" element={<NewArrivalsPage />} />
                <Route path="/best-sellers" element={<BestSellersPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/account" element={<AccountPage />} />
                <Route path="/cart" element={<CartCheckoutPage />} />
              </Route>
              <Route path="/admin/*" element={<AdminRoutes />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </CartProvider>
        </RealtimeProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
