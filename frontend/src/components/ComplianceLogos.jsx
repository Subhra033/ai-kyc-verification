import React from 'react';

const ComplianceLogos = () => {
  const handleLogoClick = (url, name) => {
    // Open in new tab
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="flex flex-wrap gap-4">
      {/* RBI Logo */}
      <div 
        className="flex items-center space-x-2 bg-white border border-gray-200 rounded-lg px-3 py-2 cursor-pointer hover:bg-gray-50 transition-colors duration-200"
        onClick={() => handleLogoClick('https://www.rbi.org.in/', 'RBI')}
        title="Visit RBI Official Website"
      >
        <div className="h-6 w-6 bg-blue-600 rounded-full flex items-center justify-center">
          <span className="text-white text-xs font-bold">RBI</span>
        </div>
        <span className="text-sm font-medium text-gray-700">RBI Compliant</span>
      </div>
      
      {/* GDPR Logo */}
      <div 
        className="flex items-center space-x-2 bg-white border border-gray-200 rounded-lg px-3 py-2 cursor-pointer hover:bg-gray-50 transition-colors duration-200"
        onClick={() => handleLogoClick('https://gdpr.eu/', 'GDPR')}
        title="Visit GDPR Information Portal"
      >
        <div className="h-6 w-6 bg-green-600 rounded-full flex items-center justify-center">
          <span className="text-white text-xs font-bold">GDPR</span>
        </div>
        <span className="text-sm font-medium text-gray-700">GDPR Compliant</span>
      </div>
      
      {/* SSL/Encryption Logo */}
      <div 
        className="flex items-center space-x-2 bg-white border border-gray-200 rounded-lg px-3 py-2 cursor-pointer hover:bg-gray-50 transition-colors duration-200"
        onClick={() => handleLogoClick('https://www.digicert.com/', 'SSL Certificate')}
        title="Learn About SSL Encryption"
      >
        <div className="h-6 w-6 bg-purple-600 rounded-full flex items-center justify-center">
          <span className="text-white text-xs font-bold">🔒</span>
        </div>
        <span className="text-sm font-medium text-gray-700">256-bit Encryption</span>
      </div>
      
      {/* ISO Security Logo */}
      <div 
        className="flex items-center space-x-2 bg-white border border-gray-200 rounded-lg px-3 py-2 cursor-pointer hover:bg-gray-50 transition-colors duration-200"
        onClick={() => handleLogoClick('https://www.iso.org/', 'ISO Standards')}
        title="Visit ISO Official Website"
      >
        <div className="h-6 w-6 bg-orange-600 rounded-full flex items-center justify-center">
          <span className="text-white text-xs font-bold">ISO</span>
        </div>
        <span className="text-sm font-medium text-gray-700">Secure Storage</span>
      </div>
    </div>
  );
};

export default ComplianceLogos; 