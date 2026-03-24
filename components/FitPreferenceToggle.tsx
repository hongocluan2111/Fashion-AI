import React from 'react';
import { FitPreference } from '../types';
import { Shirt } from 'lucide-react';

interface FitPreferenceToggleProps {
  mode: FitPreference;
  onChange: (mode: FitPreference) => void;
}

export const FitPreferenceToggle: React.FC<FitPreferenceToggleProps> = ({ mode, onChange }) => {
  return (
    <div className="flex bg-gray-100 p-1 rounded-lg w-full mb-6 border border-gray-200">
      <button
        onClick={() => onChange(FitPreference.TIGHT)}
        className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-md transition-all ${
          mode === FitPreference.TIGHT
            ? 'bg-fashion-black text-white shadow-md'
            : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200'
        }`}
        title="Trang phục ôm sát cơ thể"
      >
        <Shirt size={16} />
        <span>Ôm sát</span>
      </button>
      <button
        onClick={() => onChange(FitPreference.LOOSE)}
        className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-md transition-all ${
          mode === FitPreference.LOOSE
            ? 'bg-white text-fashion-black shadow-sm border border-gray-100'
            : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200'
        }`}
        title="Trang phục rộng rãi, thoải mái"
      >
        <Shirt size={16} className="rotate-90" /> {/* Biểu tượng xoay để gợi ý độ rộng */}
        <span>Rộng rãi</span>
      </button>
    </div>
  );
};