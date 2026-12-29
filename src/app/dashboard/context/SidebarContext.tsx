"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

interface SidebarContextType {
    isCollapsed: boolean;
    setIsCollapsed: (value: boolean) => void;
    toggleCollapse: () => void;
    /** Slide-in menu on phones and tablets */
    isMobileMenuOpen: boolean;
    setIsMobileMenuOpen: (value: boolean) => void;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

export const SidebarProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [isCollapsed, setIsCollapsedState] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    // Load initial state from localStorage
    useEffect(() => {
        const savedState = localStorage.getItem("sidebarCollapsed");
        if (savedState !== null) {
            setIsCollapsedState(savedState === "true");
        }
    }, []);

    const setIsCollapsed = (value: boolean) => {
        setIsCollapsedState(value);
        localStorage.setItem("sidebarCollapsed", String(value));
    };

    const toggleCollapse = () => {
        const newValue = !isCollapsed;
        setIsCollapsedState(newValue);
        localStorage.setItem("sidebarCollapsed", String(newValue));
    };

    return (
        <SidebarContext.Provider value={{ isCollapsed, setIsCollapsed, toggleCollapse, isMobileMenuOpen, setIsMobileMenuOpen }}>
            {children}
        </SidebarContext.Provider>
    );
};

export const useSidebar = () => {
    const context = useContext(SidebarContext);
    if (context === undefined) {
        throw new Error("useSidebar must be used within a SidebarProvider");
    }
    return context;
};
