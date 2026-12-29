"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Phone, Bell, LogOut, User, Store, PlusCircle, Plus, Wallet, ShoppingBag, BookOpen, Users, Truck } from 'lucide-react';
import PartyLedgerPicker from './PartyLedgerPicker';
import MobileAppBar from './MobileAppBar';
import { useRouter } from 'next/navigation';
import { usePaymentModal } from '../context/PaymentModalContext';
import { useAuth } from '@/hooks/useAuth';

/**
 * Get dynamic greeting based on current time of day
 * @returns Greeting string (Good Morning, Good Afternoon, Good Evening, or Good Night)
 */
const getTimeBasedGreeting = (): string => {
  const hour = new Date().getHours();

  if (hour >= 5 && hour < 12) {
    return 'Good Morning';
  } else if (hour >= 12 && hour < 17) {
    return 'Good Afternoon';
  } else if (hour >= 17 && hour < 21) {
    return 'Good Evening';
  } else {
    return 'Good Night';
  }
};

const DashboardHeader = () => {
  const router = useRouter();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [isContactDropdownOpen, setIsContactDropdownOpen] = useState(false);
  const [isNotificationDropdownOpen, setIsNotificationDropdownOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [ledgerPicker, setLedgerPicker] = useState<'customer' | 'vendor' | null>(null);
  const [greeting, setGreeting] = useState(getTimeBasedGreeting());
  const { openPaymentInModal, openPaymentOutModal, openAddServiceModal, openAddExpenseModal } = usePaymentModal();
  const { user, store, logout: handleLogout } = useAuth();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const userDropdownRef = useRef<HTMLDivElement>(null);

  const contactDropdownRef = useRef<HTMLDivElement>(null);
  const notificationDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        setIsUserDropdownOpen(false);
      }
      if (contactDropdownRef.current && !contactDropdownRef.current.contains(event.target as Node)) {
        setIsContactDropdownOpen(false);
      }
      if (notificationDropdownRef.current && !notificationDropdownRef.current.contains(event.target as Node)) {
        setIsNotificationDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Update greeting periodically to handle time changes
  useEffect(() => {
    // Update greeting every minute to catch hour changes
    const interval = setInterval(() => {
      setGreeting(getTimeBasedGreeting());
    }, 60000); // Check every minute

    return () => clearInterval(interval);
  }, []);

  const onLogout = async () => {
    setIsLoggingOut(true);
    try {
      await handleLogout();
    } catch (error) {
      console.error('Logout error:', error);
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="sticky top-0 z-20 bg-[#F6F7FB]/85 backdrop-blur-md mb-4 lg:py-5 lg:mb-2">
      <MobileAppBar />
      {/* Main Header Row (desktop) */}
      <div className="hidden lg:flex justify-between items-center gap-5">
        {/* Left Side - Greeting */}
        <div className="flex flex-col">
          <span className="text-[13px] text-[#64748B] font-medium mb-0.5">{greeting} 👋</span>
          <h1
            className="text-xl sm:text-[17px] font-semibold text-[#0F172A] leading-tight"
            style={{ letterSpacing: '-0.02em' }}
          >
            {store?.storeName || 'Team'}
          </h1>
        </div>

        {/* Right Side - Actions and Navigation */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5 w-full lg:w-auto">
          {/* Quick books: Day Book / Customer Ledger / Vendor Ledger */}
          <div className="flex items-center gap-1 bg-white border border-[#E2E8F0] rounded-xl p-1 h-10">
            {([
              { key: 'daybook', label: 'Day Book', Icon: BookOpen, onClick: () => router.push('/dashboard/reports/day-book') },
              { key: 'customer', label: 'Customer Ledger', Icon: Users, onClick: () => setLedgerPicker('customer') },
              { key: 'vendor', label: 'Vendor Ledger', Icon: Truck, onClick: () => setLedgerPicker('vendor') },
            ] as const).map(({ key, label, Icon, onClick }) => (
              <button
                key={key}
                type="button"
                onClick={onClick}
                title={label}
                className="h-full inline-flex items-center gap-1.5 px-2.5 rounded-lg text-[13px] font-semibold text-[#334155] hover:bg-[#EEF2FF] hover:text-[#4F46E5] transition-colors whitespace-nowrap"
              >
                <Icon className="w-4 h-4" />
                <span className="hidden xl:inline">{label}</span>
              </button>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <button
              onClick={() => router.push('/dashboard/sale/new')}
              className="inline-flex items-center justify-center gap-2 text-white transition-colors duration-150 hover:bg-[#4338CA] whitespace-nowrap px-4 h-10 rounded-xl bg-[#4F46E5] text-sm shadow-sm shadow-indigo-500/20"
              style={{
                fontFamily: 'DM Sans',
                fontWeight: 600,
                letterSpacing: '-2%'
              }}>
              <Plus className="w-4 h-4" strokeWidth={2.4} />
              New Sale
            </button>
            <button
              onClick={() => router.push('/dashboard/purchase/new')}
              className="inline-flex items-center justify-center gap-2 text-[#0F172A] transition-colors duration-150 hover:bg-[#F8FAFC] whitespace-nowrap px-4 h-10 rounded-xl bg-white border border-[#E2E8F0] text-sm"
              style={{
                fontFamily: 'DM Sans',
                fontWeight: 600,
                letterSpacing: '-2%'
              }}>
              <ShoppingBag className="w-4 h-4" />
              New Purchase
            </button>
          </div>

          {/* Action Icons */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Plus Icon with Dropdown */}
            <div
              className="relative"
              ref={dropdownRef}
              onMouseEnter={() => setIsDropdownOpen(true)}
              onMouseLeave={() => setIsDropdownOpen(false)}
            >
              <button
                className="w-10 h-10 bg-white rounded-xl flex items-center justify-center hover:bg-[#F8FAFC] transition-colors duration-150 border border-[#E2E8F0] relative z-10"
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
              </button>

              {/* Dropdown Menu */}
              {isDropdownOpen && (
                <div
                  className="absolute right-0 w-[200px] bg-white rounded-[12px] border border-gray-200 flex flex-col gap-2 z-50"
                  style={{
                    padding: '8px',
                    top: '50%',
                    transform: 'translateY(-10px)'
                  }}
                >
                  {/* Payment-IN */}
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsDropdownOpen(false);
                      setTimeout(() => {
                        openPaymentInModal();
                      }, 10);
                    }}
                    className="flex items-center gap-3 rounded-lg transition-all duration-200"
                    style={{
                      padding: '12px 8px 12px 16px',
                      background: 'transparent'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(79, 70, 229, 0.1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <div className="w-5 h-5 flex items-center justify-center flex-shrink-0">
                      <svg width="20" height="20" viewBox="0 0 23 22" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M15.0003 5.33335C13.6086 4.29169 11.8753 3.66669 10.0003 3.66669C5.40029 3.66669 1.66696 7.40002 1.66696 12C1.66696 16.6 5.40029 20.3334 10.0003 20.3334C14.6003 20.3334 18.3336 16.6 18.3336 12C18.3336 10.8084 18.0836 9.66669 17.6253 8.64169" stroke="#171717" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M20.0901 7.81379L20.0635 2.58894L14.8856 2.58893" stroke="#171717" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M14.9831 7.89001L19.9437 2.70978" stroke="#171717" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M6.77942 8.25684C6.77942 7.86719 7.03235 7.66895 7.45618 7.66895H12.754C13.1505 7.66895 13.3966 7.86719 13.3966 8.22266C13.3966 8.57812 13.1505 8.7832 12.754 8.7832H10.9835L10.963 8.83789C11.3048 9.10449 11.5304 9.50781 11.6056 10.0137H12.8019C13.171 10.0137 13.3966 10.2119 13.3966 10.5264C13.3966 10.8613 13.171 11.0459 12.8019 11.0459H11.6398C11.4142 12.2764 10.2452 13.1035 8.96692 13.2744L11.1066 16.043C11.2638 16.2275 11.339 16.4326 11.339 16.6309C11.339 17.041 11.0314 17.3555 10.6212 17.3555C10.3478 17.3555 10.1222 17.2324 9.92396 16.9727L7.07337 13.2881C6.97767 13.165 6.90931 13.0352 6.90931 12.8506C6.90931 12.5566 7.10755 12.3516 7.37415 12.3242L7.88001 12.2969C8.94642 12.2559 9.79407 11.8115 9.9513 11.0459H7.36732C7.00501 11.0459 6.77942 10.8545 6.77942 10.5264C6.77942 10.2051 7.00501 10.0137 7.36732 10.0137H9.9513C9.80774 9.21387 9.13782 8.83789 8.15345 8.82422H7.43567C7.03919 8.81738 6.77942 8.63281 6.77942 8.25684Z" fill="black" />
                      </svg>
                    </div>
                    <span
                      className="text-[#64748B] flex-1 text-left"
                      style={{
                        fontFamily: 'Inter',
                        fontWeight: 500,
                        fontSize: '14px',
                        lineHeight: '20px',
                        letterSpacing: '0.01em'
                      }}
                    >
                      Payment-IN
                    </span>
                  </button>

                  {/* Payment-OUT */}
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsDropdownOpen(false);
                      setTimeout(() => {
                        openPaymentOutModal();
                      }, 10);
                    }}
                    className="flex items-center gap-3 rounded-lg transition-all duration-200"
                    style={{
                      padding: '12px 8px 12px 16px',
                      background: 'transparent'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(79, 70, 229, 0.1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <div className="w-5 h-5 flex items-center justify-center flex-shrink-0">
                      <svg width="20" height="20" viewBox="0 0 23 22" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M15.0003 5.33335C13.6086 4.29169 11.8753 3.66669 10.0003 3.66669C5.40029 3.66669 1.66696 7.40002 1.66696 12C1.66696 16.6 5.40029 20.3334 10.0003 20.3334C14.6003 20.3334 18.3336 16.6 18.3336 12C18.3336 10.8084 18.0836 9.66669 17.6253 8.64169" stroke="#171717" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M20.0901 7.81379L20.0635 2.58894L14.8856 2.58893" stroke="#171717" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M14.9831 7.89001L19.9437 2.70978" stroke="#171717" strokeWidth="1.5" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M6.77942 8.25684C6.77942 7.86719 7.03235 7.66895 7.45618 7.66895H12.754C13.1505 7.66895 13.3966 7.86719 13.3966 8.22266C13.3966 8.57812 13.1505 8.7832 12.754 8.7832H10.9835L10.963 8.83789C11.3048 9.10449 11.5304 9.50781 11.6056 10.0137H12.8019C13.171 10.0137 13.3966 10.2119 13.3966 10.5264C13.3966 10.8613 13.171 11.0459 12.8019 11.0459H11.6398C11.4142 12.2764 10.2452 13.1035 8.96692 13.2744L11.1066 16.043C11.2638 16.2275 11.339 16.4326 11.339 16.6309C11.339 17.041 11.0314 17.3555 10.6212 17.3555C10.3478 17.3555 10.1222 17.2324 9.92396 16.9727L7.07337 13.2881C6.97767 13.165 6.90931 13.0352 6.90931 12.8506C6.90931 12.5566 7.10755 12.3516 7.37415 12.3242L7.88001 12.2969C8.94642 12.2559 9.79407 11.8115 9.9513 11.0459H7.36732C7.00501 11.0459 6.77942 10.8545 6.77942 10.5264C6.77942 10.2051 7.00501 10.0137 7.36732 10.0137H9.9513C9.80774 9.21387 9.13782 8.83789 8.15345 8.82422H7.43567C7.03919 8.81738 6.77942 8.63281 6.77942 8.25684Z" fill="black" />
                      </svg>
                    </div>
                    <span
                      className="text-[#64748B] flex-1 text-left"
                      style={{
                        fontFamily: 'Inter',
                        fontWeight: 500,
                        fontSize: '14px',
                        lineHeight: '20px',
                        letterSpacing: '0.01em'
                      }}
                    >
                      Payment-OUT
                    </span>
                  </button>

                  {/* Add Service */}
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsDropdownOpen(false);
                      setTimeout(() => {
                        openAddServiceModal();
                      }, 10);
                    }}
                    className="flex items-center gap-3 rounded-lg transition-all duration-200"
                    style={{
                      padding: '12px 8px 12px 16px',
                      background: 'transparent'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(79, 70, 229, 0.1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <div className="w-5 h-5 flex items-center justify-center flex-shrink-0">
                      <PlusCircle className="w-5 h-5 text-[#171717]" />
                    </div>
                    <span
                      className="text-[#64748B] flex-1 text-left"
                      style={{
                        fontFamily: 'Inter',
                        fontWeight: 500,
                        fontSize: '14px',
                        lineHeight: '20px',
                        letterSpacing: '0.01em'
                      }}
                    >
                      Add Service
                    </span>
                  </button>

                  {/* Add Expense */}
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsDropdownOpen(false);
                      setTimeout(() => {
                        openAddExpenseModal();
                      }, 10);
                    }}
                    className="flex items-center gap-3 rounded-lg transition-all duration-200"
                    style={{
                      padding: '12px 8px 12px 16px',
                      background: 'transparent'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(79, 70, 229, 0.1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <div className="w-5 h-5 flex items-center justify-center flex-shrink-0">
                      <Wallet className="w-5 h-5 text-[#171717]" />
                    </div>
                    <span
                      className="text-[#64748B] flex-1 text-left"
                      style={{
                        fontFamily: 'Inter',
                        fontWeight: 500,
                        fontSize: '14px',
                        lineHeight: '20px',
                        letterSpacing: '0.01em'
                      }}
                    >
                      Add Expense
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Notification Bell */}
            {/* Notification Bell */}
            <div
              className="relative"
              ref={notificationDropdownRef}
            >
              <button
                onClick={() => setIsNotificationDropdownOpen(!isNotificationDropdownOpen)}
                className="w-10 h-10 bg-white rounded-xl flex items-center justify-center hover:bg-[#F8FAFC] transition-colors duration-150 border border-[#E2E8F0] relative"
              >
                <Bell className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" />
              </button>

              {/* Notification Dropdown */}
              {isNotificationDropdownOpen && (
                <div
                  className="absolute right-0 w-[320px] bg-white rounded-[16px] border border-gray-200 overflow-hidden z-50 flex flex-col"
                  style={{
                    top: 'calc(100% + 8px)'
                  }}
                >
                  <div className="p-4 border-b border-gray-50 flex justify-between items-center">
                    <h3 className="font-semibold text-gray-900 text-sm">Notifications</h3>
                    <span className="text-xs text-[#4F46E5] font-medium cursor-pointer">Mark all as read</span>
                  </div>

                  <div className="max-h-[300px] overflow-y-auto">
                    <div className="p-4 hover:bg-gray-50 transition-colors cursor-pointer border-b border-gray-50 last:border-0 relative">
                      <div className="flex gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center flex-shrink-0 mt-1">
                          <span className="text-blue-600 font-bold text-xs">KF</span>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-900 mb-1">Get Started with Koduvali Furniture ERP</p>
                          <p className="text-xs text-gray-500 leading-relaxed">Watch our videos to know more ....</p>
                          <p className="text-[10px] text-gray-400 mt-2">Just now</p>
                        </div>
                        <span className="absolute top-4 right-4 w-2 h-2 bg-[#4F46E5] rounded-full"></span>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 border-t border-gray-50 text-center">
                    <button className="text-xs text-gray-500 hover:text-gray-900 font-medium transition-colors">
                      View all notifications
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Phone Icon */}
            <div
              className="relative"
              ref={contactDropdownRef}
            >
              <button
                onClick={() => setIsContactDropdownOpen(!isContactDropdownOpen)}
                className="w-10 h-10 bg-white rounded-xl flex items-center justify-center hover:bg-[#F8FAFC] transition-colors duration-150 border border-[#E2E8F0]"
              >
                <Phone className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" />
              </button>

              {/* Contact Dropdown */}
              {isContactDropdownOpen && (
                <div
                  className="absolute right-0 w-[280px] bg-white rounded-[16px] border border-gray-200 overflow-hidden z-50 flex flex-col p-2 gap-1"
                  style={{
                    top: 'calc(100% + 8px)'
                  }}
                >
                  {/* Phone */}
                  <a
                    href="tel:+918590000918"
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center flex-shrink-0">
                      <Phone className="w-4 h-4 text-blue-600" />
                    </div>
                    <span
                      className="text-[#0F172A]"
                      style={{
                        fontFamily: 'DM Sans',
                        fontWeight: 500,
                        fontSize: '14px'
                      }}
                    >
                      +91 85900 00918
                    </span>
                  </a>

                  {/* WhatsApp */}
                  <a
                    href="https://wa.me/918590000918"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-full bg-green-50 flex items-center justify-center flex-shrink-0">
                      <svg viewBox="0 0 24 24" className="w-4 h-4 text-green-600" fill="currentColor">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.008-.57-.008-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.272-.57-.422l-.005-.002zM12.004 0C5.373 0 0 5.373 0 12c0 2.124.555 4.12 1.528 5.86H1.5L.296 23.361l5.728-1.189c1.787 1.059 3.869 1.677 6.08 1.677 6.627 0 11.996-5.373 11.996-12S18.631 0 12.004 0zm0 21.815c-1.896 0-3.704-.516-5.275-1.407l-.378-.215-3.836.796.815-3.69-.228-.396A9.771 9.771 0 0 1 2.219 12c0-5.396 4.39-9.789 9.785-9.789 5.393 0 9.782 4.394 9.782 9.789 0 5.396-4.389 9.789-9.782 9.789z" />
                      </svg>
                    </div>
                    <span
                      className="text-[#0F172A]"
                      style={{
                        fontFamily: 'DM Sans',
                        fontWeight: 500,
                        fontSize: '14px'
                      }}
                    >
                      +91 85900 00918
                    </span>
                  </a>
                </div>
              )}
            </div>

            {/* User Profile with Dropdown */}
            <div
              className="relative"
              ref={userDropdownRef}
            >
              <button
                onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                className="w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br from-[#4F46E5] to-[#4338CA] rounded-full flex items-center justify-center hover:from-[#4338CA] hover:to-[#3730A3] transition-all duration-200 hover:scale-110 active:scale-95"
              >
                <span className="text-white font-bold text-sm">
                  {user?.username?.charAt(0).toUpperCase() || 'A'}
                </span>
              </button>

              {/* User Dropdown Menu */}
              {isUserDropdownOpen && (
                <div
                  className="absolute right-0 w-[280px] bg-white rounded-[16px] border border-gray-200 overflow-hidden z-50"
                  style={{
                    top: 'calc(100% + 8px)'
                  }}
                >
                  {/* User Info Section */}
                  <div className="p-4 border-b border-gray-100 bg-gradient-to-br from-[#F6F7FB] to-white">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-[#4F46E5] to-[#4338CA] rounded-full flex items-center justify-center">
                        <User className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p
                          className="text-[#0F172A] font-semibold truncate"
                          style={{
                            fontFamily: 'DM Sans',
                            fontSize: '14px',
                            lineHeight: '20px'
                          }}
                        >
                          {user?.username || 'User'}
                        </p>
                        <p
                          className="text-[#64748B] text-xs truncate"
                          style={{
                            fontFamily: 'DM Sans',
                            fontSize: '12px',
                            lineHeight: '16px'
                          }}
                        >
                          {user?.email || ''}
                        </p>
                      </div>
                    </div>
                    <div
                      className="text-[#64748B] text-xs"
                      style={{
                        fontFamily: 'DM Sans',
                        fontSize: '11px',
                        lineHeight: '14px'
                      }}
                    >
                      Account Type: <span className="font-medium text-[#0F172A]">{user?.accountType || 'N/A'}</span>
                    </div>
                  </div>

                  {/* Store Info Section */}
                  {store && (
                    <div className="p-4 border-b border-gray-100">
                      <div className="flex items-start gap-2 mb-2">
                        <Store className="w-4 h-4 text-[#64748B] mt-0.5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p
                            className="text-[#0F172A] font-medium truncate"
                            style={{
                              fontFamily: 'DM Sans',
                              fontSize: '13px',
                              lineHeight: '18px'
                            }}
                          >
                            {store.storeName}
                          </p>
                          <p
                            className="text-[#64748B] text-xs mt-0.5"
                            style={{
                              fontFamily: 'DM Sans',
                              fontSize: '11px',
                              lineHeight: '14px'
                            }}
                          >
                            Code: <span className="font-medium">{store.storeCode}</span>
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Logout Button */}
                  <button
                    onClick={onLogout}
                    disabled={isLoggingOut}
                    className="w-full flex items-center gap-3 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      padding: '14px 16px',
                      background: 'transparent'
                    }}
                    onMouseEnter={(e) => {
                      if (!isLoggingOut) {
                        e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.05)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <div className="w-5 h-5 flex items-center justify-center flex-shrink-0">
                      {isLoggingOut ? (
                        <svg className="animate-spin h-5 w-5 text-[#EF4444]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                      ) : (
                        <LogOut className="w-5 h-5 text-[#EF4444]" />
                      )}
                    </div>
                    <span
                      className="text-[#EF4444] flex-1 text-left font-medium"
                      style={{
                        fontFamily: 'DM Sans',
                        fontWeight: 500,
                        fontSize: '14px',
                        lineHeight: '20px'
                      }}
                    >
                      {isLoggingOut ? 'Logging out...' : 'Logout'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div >
      {ledgerPicker && <PartyLedgerPicker kind={ledgerPicker} onClose={() => setLedgerPicker(null)} />}
    </div >
  );
};

export default DashboardHeader;
