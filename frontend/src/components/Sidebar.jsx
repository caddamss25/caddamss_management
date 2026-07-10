import { NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import RoleBadge from './RoleBadge';
import { toast } from 'react-toastify';

const NAV_LINKS = [
  { to: '/dashboard',   icon: 'bi-grid-1x2-fill',       label: 'Dashboard' },
  { to: '/settings',    icon: 'bi-gear-fill',            label: 'Settings' }
];

export default function Sidebar({ isOpen, onClose }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleNavClick = (e) => {
    if (window.isUploading) {
      e.preventDefault();
      toast.warning('Upload in progress! Please do not switch pages until it is completed.');
      return;
    }
    onClose();
  };

  const handleLogout = () => {
    if (window.isUploading) {
      toast.warning('Upload in progress! Please wait until it completes before signing out.');
      return;
    }
    logout();
    navigate('/login');
  };

  return (
    <nav className={`rms-sidebar ${isOpen ? 'open' : ''} ${isCollapsed ? 'collapsed' : ''}`} aria-label="Main navigation">
      {/* Brand Header */}
      <div className="rms-sidebar-brand">
        <div className="rms-brand-logo">
          <i className="bi bi-shield-check-fill" />
        </div>
        {!isCollapsed && (
          <div className="rms-brand-text">
            <span>CADDAM</span>
            <span className="brand-highlight">STAFF</span>
          </div>
        )}
      </div>

      {/* Collapse Action Button */}
      <div className="rms-sidebar-toggle-wrapper">
        <button 
          onClick={() => setIsCollapsed(!isCollapsed)} 
          className="btn-rms-toggle" 
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <i className={`bi ${isCollapsed ? 'bi-chevron-right' : 'bi-chevron-left'}`} />
        </button>
      </div>

      {/* Navigation Links */}
      <div className="rms-sidebar-nav">
        <div className="rms-nav-section-title">
          {!isCollapsed ? 'Main Menu' : '•••'}
        </div>
        {NAV_LINKS.map(link => (
          <NavLink 
            key={link.to} 
            to={link.to}
            id={`nav-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
            onClick={handleNavClick}
            className={({ isActive }) => `rms-nav-item ${isActive ? 'active' : ''}`}
            style={link.style}
            title={isCollapsed ? link.label : ""}
          >
            <i className={`bi ${link.icon}`} />
            {!isCollapsed && <span className="nav-label">{link.label}</span>}
          </NavLink>
        ))}
        
        {user?.role === 'ADMIN' && (
          <>
            <div className="rms-nav-section-title" style={{ marginTop: '24px' }}>
              {!isCollapsed ? 'Administration' : '•••'}
            </div>
            <NavLink 
              to="/admin"
              id="nav-admin-console"
              onClick={handleNavClick}
              className={({ isActive }) => `rms-nav-item ${isActive ? 'active' : ''}`}
              title={isCollapsed ? "Admin Console" : ""}
            >
              <i className="bi bi-shield-lock-fill" />
              {!isCollapsed && <span className="nav-label">Admin Console</span>}
            </NavLink>
          </>
        )}
      </div>

      {/* User Footer Profile */}
      <div className="rms-sidebar-footer">
        <button 
          id="sidebar-logout" 
          onClick={handleLogout} 
          className="btn-rms-logout"
          title="Sign Out"
        >
          <i className="bi bi-box-arrow-left" />
          {!isCollapsed && <span>Sign Out</span>}
        </button>
      </div>
    </nav>
  );
}
