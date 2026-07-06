"use client";
import React, { JSX } from 'react';
import Link from 'next/link';

const Footer = (): JSX.Element => {
  return (
    <footer className="bg-white border-t border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Company Info */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">AlphaBeta Spend</h3>
            <p className="text-sm text-gray-600">
              Rigorous statistical testing and generative memo analysis for product engineering.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">Quick Links</h3>
            <ul className="mt-4 space-y-2">
              <li>
                <Link href="/" className="text-sm text-gray-600 hover:text-emerald-600">
                  Dashboard Hub
                </Link>
              </li>
              <li>
                <span className="text-sm text-gray-400">
                  Documentation
                </span>
              </li>
              <li>
                <span className="text-sm text-gray-400">
                  Ingestion Schema
                </span>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">Legal</h3>
            <ul className="mt-4 space-y-2">
              <li>
                <Link href="#" className="text-sm text-gray-600 hover:text-emerald-600">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="#" className="text-sm text-gray-600 hover:text-emerald-600">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="#" className="text-sm text-gray-600 hover:text-emerald-600">
                  Cookie Policy
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">Engineering Platform</h3>
            <ul className="mt-4 space-y-2">
              <li className="text-sm text-gray-600">
                Email: ab-platform@wellnest.com
              </li>
              <li className="text-sm text-gray-600">
                Slack: #ab-testing-platform
              </li>
              <li className="text-sm text-gray-600">
                Office: Platform Infrastructure Core
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-8 pt-8 border-t border-gray-200">
          <p className="text-sm text-gray-500 text-center">
            © {new Date().getFullYear()} AlphaBeta Spend Experimentation Engine. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;