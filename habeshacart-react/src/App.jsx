import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AccountModal from './components/AccountModal.jsx';
import BackToTop from './components/BackToTop.jsx';
import CartDrawer from './components/CartDrawer.jsx';
import CheckoutModal from './components/CheckoutModal.jsx';
import CompareModal from './components/CompareModal.jsx';
import CompareTray from './components/CompareTray.jsx';
import Footer from './components/Footer.jsx';
import Navbar from './components/Navbar.jsx';
import ProductDetailsModal from './components/ProductDetailsModal.jsx';
import RolePortalModal from './components/RolePortalModal.jsx';
import ToastContainer from './components/ToastContainer.jsx';
import { AppProvider } from './context/AppContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import AboutPage from './pages/AboutPage.jsx';
import ContactPage from './pages/ContactPage.jsx';
import HomePage from './pages/HomePage.jsx';
import ShopPage from './pages/ShopPage.jsx';
import WishlistPage from './pages/WishlistPage.jsx';

function RouteScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <ToastProvider>
      <ThemeProvider>
        <AppProvider>
          <BrowserRouter>
            <RouteScrollManager />
            <Navbar />
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/index.html" element={<HomePage />} />
              <Route path="/shop" element={<ShopPage />} />
              <Route path="/pages/shop.html" element={<ShopPage />} />
              <Route path="/wishlist" element={<WishlistPage />} />
              <Route path="/pages/wishlist.html" element={<WishlistPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/pages/about.html" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/pages/contact.html" element={<ContactPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <Footer />
            <CartDrawer />
            <ProductDetailsModal />
            <CompareTray />
            <CompareModal />
            <CheckoutModal />
            <AccountModal />
            <RolePortalModal />
            <BackToTop />
            <ToastContainer />
          </BrowserRouter>
        </AppProvider>
      </ThemeProvider>
    </ToastProvider>
  );
}
