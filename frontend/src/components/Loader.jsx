import React from 'react';

export default function Loader() {
  return (
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-2">
        <div className="relative">
          <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
          <div className="absolute inset-0 w-12 h-12 border-4 border-transparent border-r-indigo-600 rounded-full animate-spin" style={{ animationDuration: '0.8s' }}></div>
        </div>
      </div>
      <div className="flex flex-col">
        <span className="text-gray-700 font-semibold text-sm">Analyzing code...</span>
        <span className="text-gray-500 text-xs mt-0.5">This may take a moment</span>
      </div>
    </div>
  );
}


