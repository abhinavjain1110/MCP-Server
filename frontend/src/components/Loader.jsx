import React from 'react';

export default function Loader() {
  return (
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-2">
        <div className="relative">
          <div className="w-12 h-12 border-4 border-gray-700 border-t-white rounded-full animate-spin"></div>
          <div className="absolute inset-0 w-12 h-12 border-4 border-transparent border-r-gray-400 rounded-full animate-spin" style={{ animationDuration: '0.8s' }}></div>
        </div>
      </div>
      <div className="flex flex-col">
        <span className="text-white font-semibold text-sm">Analyzing code...</span>
        <span className="text-gray-300 text-xs mt-0.5">This may take a moment</span>
      </div>
    </div>
  );
}


