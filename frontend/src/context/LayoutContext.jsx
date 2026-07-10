import { createContext, useContext, useState, useEffect } from 'react';

// Context to manage layout state (e.g., sidebar collapsed/expanded)
const LayoutContext = createContext();

export const LayoutProvider = ({ children }) => {
  // Collapse state persisted in localStorage so it survives page reloads
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebarCollapsed');
    return saved === 'true';
  });

  // Keep localStorage in sync when the state changes
  useEffect(() => {
    localStorage.setItem('sidebarCollapsed', isSidebarCollapsed);
  }, [isSidebarCollapsed]);

  const toggleSidebar = () => setIsSidebarCollapsed(prev => !prev);

  return (
    <LayoutContext.Provider value={{ isSidebarCollapsed, toggleSidebar }}>
      {children}
    </LayoutContext.Provider>
  );
};

export const useLayout = () => useContext(LayoutContext);
