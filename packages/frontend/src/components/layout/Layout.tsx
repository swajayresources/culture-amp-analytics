import React from 'react';
import { Outlet } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { cn } from '@/lib/utils';
import { useUIStore, useConnectionMonitor } from '@/stores';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { LoadingSpinner } from './LoadingSpinner';
import { ConnectionStatus } from './ConnectionStatus';
import type { BaseComponentProps } from '@/types';

interface LayoutProps extends BaseComponentProps {
  children?: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children, className, ...props }) => {
  const { sidebarCollapsed, globalLoading } = useUIStore();
  const { showConnectionStatus } = useConnectionMonitor();

  return (
    <div className={cn('flex h-screen bg-gray-50', className)} {...props}>
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <Header />

        {/* Connection Status */}
        {showConnectionStatus && <ConnectionStatus />}

        {/* Main Content Area */}
        <main
          className={cn(
            'flex-1 overflow-y-auto p-6 transition-all duration-300',
            sidebarCollapsed ? 'ml-0' : 'ml-0' // Sidebar is absolute positioned
          )}
        >
          {globalLoading && <LoadingSpinner />}
          {children || <Outlet />}
        </main>
      </div>

      {/* Toast Notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 5000,
          style: {
            background: '#ffffff',
            color: '#1f2937',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            padding: '12px',
            fontSize: '14px',
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)'
          },
          success: {
            iconTheme: {
              primary: '#10b981',
              secondary: '#ffffff'
            }
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#ffffff'
            },
            duration: 8000
          },
          loading: {
            iconTheme: {
              primary: '#3b82f6',
              secondary: '#ffffff'
            }
          }
        }}
      />
    </div>
  );
};

export { Layout };