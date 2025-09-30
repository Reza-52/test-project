import React from 'react';
import { Facebook, Twitter, Instagram, Mail, Phone, MapPin } from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';

interface FooterProps {
  onViewChange: (view: string) => void;
}

interface FooterSettings {
  address: string;
  phone: string;
  email: string;
  socialMedia: {
    facebook: string;
    instagram: string;
    twitter: string;
  };
}

interface BrandingSettings {
  siteName: string;
  fontSize: string;
  fontColor: string;
  fontWeight: string;
  fontFamily: string;
}

const defaultFooterSettings: FooterSettings = {
  address: '123 Shopping St, City, State 12345',
  phone: '+88 01616356955',
  email: 'support@shophub.com',
  socialMedia: {
    facebook: 'https://www.facebook.com/shophub',
    instagram: 'https://www.instagram.com/shophub',
    twitter: 'https://www.twitter.com/shophub'
  }
};

const defaultBrandingSettings: BrandingSettings = {
  siteName: 'ShopHub',
  fontSize: '2xl',
  fontColor: '#2563eb',
  fontWeight: 'bold',
  fontFamily: 'sans'
};

export function Footer({ onViewChange }: FooterProps) {
  const [settings] = useLocalStorage('site-settings', { 
    footer: defaultFooterSettings,
    branding: defaultBrandingSettings
  });

  const footerSettings: FooterSettings = settings?.footer || defaultFooterSettings;
  const brandingSettings: BrandingSettings = settings?.branding || defaultBrandingSettings;

  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Company Info */}
          <div className="space-y-4">
            <h3 
              className={`text-2xl font-${brandingSettings.fontWeight} font-${brandingSettings.fontFamily}`}
              style={{ color: brandingSettings.fontColor }}
            >
              {brandingSettings.siteName}
            </h3>
            <p className="text-gray-300">
              Your trusted partner for premium products and exceptional shopping experience.
            </p>
            <div className="flex space-x-4">
              <a 
                href={footerSettings?.socialMedia?.facebook || '#'} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-blue-400 transition-colors"
              >
                <Facebook className="h-5 w-5" />
              </a>
              <a 
                href={footerSettings?.socialMedia?.twitter || '#'} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-blue-400 transition-colors"
              >
                <Twitter className="h-5 w-5" />
              </a>
              <a 
                href={footerSettings?.socialMedia?.instagram || '#'} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-pink-400 transition-colors"
              >
                <Instagram className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold">Quick Links</h4>
            <ul className="space-y-2">
              <li><button onClick={() => onViewChange('home')} className="text-gray-300 hover:text-white transition-colors">Home</button></li>
              <li><button onClick={() => onViewChange('products')} className="text-gray-300 hover:text-white transition-colors">Products</button></li>
              <li><button onClick={() => onViewChange('about')} className="text-gray-300 hover:text-white transition-colors">About Us</button></li>
              <li><button onClick={() => onViewChange('contact')} className="text-gray-300 hover:text-white transition-colors">Contact</button></li>
            </ul>
          </div>

          {/* Customer Service */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold">Customer Service</h4>
            <ul className="space-y-2">
              <li><a href="#" className="text-gray-300 hover:text-white transition-colors">Help Center</a></li>
              <li><a href="#" className="text-gray-300 hover:text-white transition-colors">Shipping Info</a></li>
              <li><a href="#" className="text-gray-300 hover:text-white transition-colors">Returns</a></li>
              <li><a href="#" className="text-gray-300 hover:text-white transition-colors">Track Order</a></li>
            </ul>
          </div>

          {/* Contact Info */}
          <div className="space-y-4">
            <h4 className="text-lg font-semibold">Contact Us</h4>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <MapPin className="h-5 w-5 text-gray-400" />
                <span className="text-gray-300">{footerSettings?.address}</span>
              </div>
              <div className="flex items-center space-x-3">
                <Phone className="h-5 w-5 text-gray-400" />
                <span className="text-gray-300">{footerSettings?.phone}</span>
              </div>
              <div className="flex items-center space-x-3">
                <Mail className="h-5 w-5 text-gray-400" />
                <span className="text-gray-300">{footerSettings?.email}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-12 pt-8 text-center">
          <p className="text-gray-400">
            © 2024 ShopHub. All rights reserved. Built with ❤️ for amazing shopping experience.
          </p>
        </div>
      </div>
    </footer>
  );
}
