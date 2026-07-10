import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigate, NavLink } from 'react-router-dom';
import api from '../api/axios';
import { toast } from 'react-toastify';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = () => {
    if (window.isUploading) {
      toast.warning('Upload in progress! Please wait until it completes before signing out.');
      return;
    }
    logout();
    navigate('/login');
  };

  // Nav item style classes
  const getNavItemStyle = (isActive) => {
    return {
      color: isActive ? '#ffffff' : 'var(--rms-text-muted)',
      background: isActive ? 'var(--rms-primary)' : 'transparent',
      borderRadius: '8px',
      padding: '10px 16px',
      fontWeight: 'bold',
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      textDecoration: 'none',
      transition: 'all 0.2s',
      fontSize: '0.9rem'
    };
  };

  return (
    <nav
      className="navbar navbar-expand-lg border-bottom rms-topbar"
      style={{
        background: 'var(--rms-surface)',
        borderColor: 'var(--rms-border)',
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        backdropFilter: 'blur(20px)',
        padding: '12px 24px'
      }}
    >
      <div className="container-fluid p-0 d-flex align-items-center justify-content-between flex-wrap">

        {/* Left Side: Brand Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }} onClick={() => { navigate('/dashboard'); setIsOpen(false); }}>
          <div style={{ width: '34px', height: '34px', borderRadius: '8px', background: 'linear-gradient(135deg, var(--rms-primary), var(--rms-secondary))', display: 'flex', alignItems: 'center', justifyContext: 'center', justifyContent: 'center', boxShadow: 'var(--rms-glow)' }}>
            <i className="bi bi-shield-check-fill" style={{ color: '#fff', fontSize: '1.1rem' }} />
          </div>
          <span style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontWeight: 800, fontSize: '1.1rem', color: 'var(--rms-text)' }}>
            CADDAM
          </span>
        </div>

        {/* Hamburger Toggler Button (Visible only below lg) */}
        <button
          className="navbar-toggler border-0 p-1"
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-controls="rmsNavbar"
          aria-expanded={isOpen}
          aria-label="Toggle navigation"
          style={{ color: 'var(--rms-text)', outline: 'none', boxShadow: 'none' }}
        >
          <i className={`bi ${isOpen ? 'bi-x-lg' : 'bi-list'}`} style={{ fontSize: '1.6rem' }} />
        </button>

        {/* Collapsible Content */}
        <div className={`collapse navbar-collapse justify-content-between ${isOpen ? 'show mt-3 mt-lg-0' : ''}`} id="rmsNavbar">

          {/* Navigation Links */}
          <nav className="d-flex flex-column flex-lg-row align-items-stretch align-items-lg-center gap-2 my-2 my-lg-0 ms-lg-4">
            <NavLink to="/dashboard" style={({ isActive }) => getNavItemStyle(isActive)} onClick={() => setIsOpen(false)}>
              <i className="bi bi-grid-1x2-fill" />
              <span>Dashboard</span>
            </NavLink>
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin" style={({ isActive }) => getNavItemStyle(isActive)} onClick={() => setIsOpen(false)}>
                <i className="bi bi-shield-lock-fill" />
                <span>Admin Console</span>
              </NavLink>
            )}
            <NavLink to="/settings" style={({ isActive }) => getNavItemStyle(isActive)} onClick={() => setIsOpen(false)}>
              <i className="bi bi-gear-fill" />
              <span>Settings</span>
            </NavLink>
          </nav>

          {/* Right Side Tools & Profiles */}
          <div className="d-flex flex-column flex-lg-row align-items-stretch align-items-lg-center gap-3 mt-3 mt-lg-0">

            {/* Theme & Profile Row on mobile, hidden on desktop */}
            <div className="d-flex align-items-center justify-content-between gap-3 bg-black bg-opacity-25 p-2 rounded-3 d-lg-none">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: '8px', overflow: 'hidden', border: '2px solid var(--rms-primary)', flexShrink: 0 }}>
                  {user?.photoUrl ? (
                    <img src={user.photoUrl} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <img
                      src={`https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'User')}&background=6366f1&color=fff&bold=true`}
                      alt="Avatar"
                      style={{ width: '100%', height: '100%' }}
                    />
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--rms-text)' }}>
                    {user?.name || 'User'}
                  </span>
                  <span style={{ fontSize: '0.65rem', fontWeight: 600, color: 'var(--rms-primary)', textTransform: 'uppercase' }}>
                    {user?.role === 'ADMIN' ? 'Admin' : 'Staff'}
                  </span>
                </div>
              </div>

              <button
                onClick={toggleTheme}
                title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                style={{
                  width: 36, height: 36, borderRadius: 8,
                  background: 'var(--rms-surface-2)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', border: '1px solid var(--rms-border)',
                  color: 'var(--rms-primary)', transition: 'all 0.2s'
                }}
                className="hover-bg-surface-2 border-0"
              >
                <i className={`bi ${isDarkMode ? 'bi-sun-fill' : 'bi-moon-stars-fill'}`} style={{ fontSize: '0.9rem' }} />
              </button>
            </div>

            {/* Desktop Only Profile & Theme Toggle */}
            <div className="d-none d-lg-flex align-items-center gap-3">
              <button
                onClick={toggleTheme}
                title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                style={{
                  width: 36, height: 36, borderRadius: 8,
                  background: 'var(--rms-surface-2)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', border: '1px solid var(--rms-border)',
                  color: 'var(--rms-primary)', transition: 'all 0.2s'
                }}
                className="hover-bg-surface-2 border-0"
              >
                <i className={`bi ${isDarkMode ? 'bi-sun-fill' : 'bi-moon-stars-fill'}`} style={{ fontSize: '0.9rem' }} />
              </button>

              <div style={{ width: '1px', height: '20px', background: 'var(--rms-border)' }} />

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'right' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--rms-text)' }}>
                    {user?.name || 'User'}
                  </span>
                  <span style={{ fontSize: '0.65rem', fontWeight: 600, color: 'var(--rms-primary)', textTransform: 'uppercase' }}>
                    {user?.role === 'ADMIN' ? 'Admin' : 'Staff'}
                  </span>
                </div>
                <div style={{ width: 36, height: 36, borderRadius: '8px', overflow: 'hidden', border: '2px solid var(--rms-primary)', flexShrink: 0 }}>
                  {user?.photoUrl ? (
                    <img src={user.photoUrl} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <img
                      src={`https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'User')}&background=6366f1&color=fff&bold=true`}
                      alt="Avatar"
                      style={{ width: '100%', height: '100%' }}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Sign Out Button */}
            <button
              onClick={handleLogout}
              title="Sign Out"
              style={{
                background: 'rgba(244, 63, 94, 0.1)', border: '1px solid rgba(244, 63, 94, 0.2)', color: '#f43f5e',
                borderRadius: '8px', padding: '8px 16px', fontSize: '0.85rem', fontWeight: 600,
                display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', transition: 'all 0.2s'
              }}
              className="hover-bg-surface-2 border-0 w-100 w-lg-auto justify-content-center"
            >
              <i className="bi bi-box-arrow-left" />
              <span>Sign Out</span>
            </button>

          </div>

        </div>

      </div>
    </nav>
  );
}
