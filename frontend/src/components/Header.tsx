"use client";
import React, { useState, useEffect, JSX } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { UserSession } from '@/types/type';
import Image from 'next/image';

const Header = (): JSX.Element => {
  // const [user, setUser] = useState(getPatients()[0]);
  const [user, setUser] = useState<UserSession | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const { isAuthenticated, userSession } = useAuth();

  useEffect(() => {
    const fetchUser = () => {
      if(isAuthenticated && userSession) {
        setUser(userSession);
      } else {
        setUser(null);
      }
    };
    fetchUser();
  }, [isAuthenticated, userSession]);

  return (
    <header className="bg-white shadow-md fixed w-full top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex-shrink-0 flex items-center justify-center">
            <Link href="/" className="flex items-center">
              <div className="h-auto w-7 relative">
                <Image src={'/images/mascot.png'} height={500} width={500} alt='hero' className='h-auto w-7' />
              </div>
              <span className="ml-2 text-xl font-bold text-emerald-800 tracking-tight">AlphaBeta Spend</span>
            </Link>
          </div>

          {/* Right side container */}
          <div className="flex items-center justify-end flex-1">
            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center space-x-4 mr-4">
              <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 border border-emerald-100/80 px-2.5 py-1 rounded-full uppercase tracking-wider">
                Experimentation Engine
              </span>
            </nav>
 
            {/* Auth/Profile Buttons - Desktop */}
            <div className="hidden lg:flex items-center space-x-2">
              <span className="text-xs text-gray-400 font-medium">v1.2.0</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;