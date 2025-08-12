import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useKYCStatus } from '../hooks/useKYCStatus';
import { Button } from './ui/button';
import { 
  Home, 
  User, 
  LogOut, 
  Upload, 
  FileCheck, 
  Shield,
  Building2,
  ClipboardList
} from 'lucide-react';
import ThemeToggle from './ThemeToggle';

const Navigation = () => {
  const { user, logout } = useAuthStore();
  const { canUploadDocuments } = useKYCStatus();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  const customerNavItems = [
    { path: '/dashboard', label: 'Dashboard', icon: Home },
    { path: '/kyc-application', label: 'KYC Application', icon: FileCheck },
    ...(canUploadDocuments ? [{ path: '/upload', label: 'Upload Documents', icon: Upload }] : []),
    { path: '/profile', label: 'Profile', icon: User },
  ];

  const verifierNavItems = [
    { path: '/dashboard', label: 'Dashboard', icon: Home },
    { path: '/verification', label: 'Document Verification', icon: Shield },
    { path: '/kyc-applications', label: 'KYC Applications', icon: ClipboardList },
    { path: '/profile', label: 'Profile', icon: User },
  ];

  const navItems = user?.role === 'customer' ? customerNavItems : verifierNavItems;

  return (
    <header className="bg-white dark:bg-gray-900 shadow-sm border-b dark:border-gray-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo and Brand */}
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Building2 className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              <span className="text-xl font-bold text-gray-900 dark:text-white">VeriTrust Bank</span>
            </div>
            <div className="hidden md:block">
              <span className="text-sm text-gray-500 dark:text-gray-400">KYC Verification System</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center space-x-1" role="navigation" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Button
                  key={item.path}
                  variant={isActive(item.path) ? "default" : "ghost"}
                  onClick={() => navigate(item.path)}
                  className="flex items-center space-x-2"
                  aria-label={`Navigate to ${item.label}`}
                  aria-current={isActive(item.path) ? 'page' : undefined}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </Button>
              );
            })}
          </nav>

          {/* User Menu and Theme Toggle */}
          <div className="flex items-center space-x-4">
            <ThemeToggle />
            <div className="hidden md:block text-right">
              <div className="text-sm font-medium text-gray-900 dark:text-white">{user?.full_name}</div>
              <div className="text-xs text-gray-500 dark:text-gray-400 capitalize">{user?.role}</div>
            </div>
            <Button
              variant="outline"
              onClick={handleLogout}
              className="flex items-center space-x-2"
              aria-label="Logout from application"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      <div className="md:hidden">
        <div className="px-2 pt-2 pb-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Button
                key={item.path}
                variant={isActive(item.path) ? "default" : "ghost"}
                onClick={() => navigate(item.path)}
                className="w-full justify-start flex items-center space-x-2"
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Button>
            );
          })}
        </div>
      </div>
    </header>
  );
};

export default Navigation; 