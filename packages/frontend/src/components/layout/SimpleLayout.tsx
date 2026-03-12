import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { User, LogOut, Settings, ChevronDown } from 'lucide-react';
import { useAuthStore, useNotification } from '@/stores';
import { Button } from '@/components/ui/Button';

interface SimpleLayoutProps {
  children: React.ReactNode;
}

const SimpleLayout: React.FC<SimpleLayoutProps> = ({ children }) => {
  const location = useLocation();
  const { user, login, logout, isAuthenticated, initialize } = useAuthStore();
  const notification = useNotification();
  const [showUserMenu, setShowUserMenu] = useState(false);

  // Initialize auth on component mount
  useEffect(() => {
    initialize().then(() => {
      // If not authenticated, set up a default user (for demo purposes)
      if (!user) {
        const demoUser = {
          id: '1',
          firstName: 'Demo',
          lastName: 'User',
          email: 'demo@cultureamp.com',
          role: 'HR_ADMIN' as const,
          organizationId: 'demo-org',
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        login(demoUser, 'demo-token');
        notification.success('Welcome', 'Logged in as Demo User');
      }
    });
  }, [initialize, user, login, notification]);

  const handleLogout = () => {
    logout();
    notification.success('Logged Out', 'You have been logged out successfully');
    setShowUserMenu(false);
  };

  const navItems = [
    { path: '/', label: 'Dashboard', exact: true },
    { path: '/surveys', label: 'Survey Builder' },
    { path: '/analytics', label: 'Analytics' },
    { path: '/reports', label: 'Reports' }
  ];

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Simple Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-gray-900">
                Culture Amp Analytics Dashboard
              </h1>
            </div>
            <div className="relative">
              <Button
                variant="ghost"
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 text-sm"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-xs font-medium text-white">
                  {user?.firstName.charAt(0)}{user?.lastName.charAt(0)}
                </div>
                <span className="text-gray-700">
                  {user?.firstName} {user?.lastName}
                </span>
                <ChevronDown className="h-4 w-4" />
              </Button>

              {/* User Dropdown */}
              {showUserMenu && (
                <div className="absolute right-0 top-full mt-2 w-56 rounded-lg border border-gray-200 bg-white shadow-lg z-50">
                  <div className="p-4 border-b border-gray-200">
                    <p className="text-sm font-medium text-gray-900">
                      {user?.firstName} {user?.lastName}
                    </p>
                    <p className="text-xs text-gray-500">
                      {user?.email}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {user?.role.replace('_', ' ').toLowerCase()}
                    </p>
                  </div>

                  <div className="p-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start gap-2"
                      onClick={() => {
                        setShowUserMenu(false);
                        notification.info('Profile', 'Profile page coming soon');
                      }}
                    >
                      <User className="h-4 w-4" />
                      Profile
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start gap-2"
                      onClick={() => {
                        setShowUserMenu(false);
                        notification.info('Settings', 'Settings page coming soon');
                      }}
                    >
                      <Settings className="h-4 w-4" />
                      Settings
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={handleLogout}
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Simple Sidebar */}
        <nav className="w-64 bg-white shadow-sm min-h-screen">
          <div className="p-4">
            <ul className="space-y-2">
              {navItems.map(item => {
                const isActive = item.exact
                  ? location.pathname === item.path
                  : location.pathname.startsWith(item.path);

                return (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      className={`block px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-blue-100 text-blue-700'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>

        {/* Main Content */}
        <main className="flex-1 p-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export { SimpleLayout };