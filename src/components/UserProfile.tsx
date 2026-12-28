"use client";

import { useAuth } from '@/hooks/useAuth';
import { LogOut, User as UserIcon, Store, Clock } from 'lucide-react';

/**
 * User profile dropdown component showing user info and logout option
 * Example usage of the useAuth hook
 */
export default function UserProfile() {
  const { user, store, isTrialExpired, remainingTrialDays, logout } = useAuth();

  if (!user || !store) return null;

  return (
    <div className="relative group">
      <button className="flex items-center gap-3 px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors">
        <div className="w-10 h-10 bg-gray-800 rounded-full flex items-center justify-center">
          <UserIcon className="w-5 h-5 text-white" />
        </div>
        <div className="text-left">
          <p className="text-sm font-medium text-gray-900">{user.username}</p>
          <p className="text-xs text-gray-500">{store.storeName}</p>
        </div>
      </button>

      {/* Dropdown */}
      <div className="absolute right-0 mt-2 w-72 bg-white rounded-lg shadow-lg border border-gray-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
        <div className="p-4 border-b border-gray-200">
          <p className="text-sm font-medium text-gray-900">{user.email}</p>
          <p className="text-xs text-gray-500 mt-1">Account Type: {user.accountType}</p>
        </div>

        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center gap-2 mb-2">
            <Store className="w-4 h-4 text-gray-500" />
            <p className="text-xs font-medium text-gray-700">Store Information</p>
          </div>
          <p className="text-sm text-gray-900">{store.storeName}</p>
          <p className="text-xs text-gray-500 mt-1">Code: {store.storeCode}</p>
          <p className="text-xs text-gray-500">Plan: {store.subscriptionPlan}</p>
          <p className={`text-xs mt-1 font-medium ${store.subscriptionStatus === 'active' ? 'text-green-600' : 'text-yellow-600'}`}>
            Status: {store.subscriptionStatus}
          </p>
        </div>

        {!isTrialExpired && remainingTrialDays > 0 && (
          <div className="p-4 border-b border-gray-200 bg-yellow-50">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-yellow-600" />
              <p className="text-xs font-medium text-yellow-800">
                Trial: {remainingTrialDays} {remainingTrialDays === 1 ? 'day' : 'days'} remaining
              </p>
            </div>
          </div>
        )}

        {isTrialExpired && (
          <div className="p-4 border-b border-gray-200 bg-red-50">
            <p className="text-xs font-medium text-red-800">Trial Expired</p>
            <p className="text-xs text-red-600 mt-1">Please upgrade your subscription</p>
          </div>
        )}

        <button
          onClick={logout}
          className="w-full flex items-center gap-2 px-4 py-3 text-left text-sm text-red-600 hover:bg-red-50 transition-colors rounded-b-lg"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}
