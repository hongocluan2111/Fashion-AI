
import React from 'react';
import { Zap, Sparkles } from 'lucide-react';

interface QualityToggleProps {
  mode: 'high' | 'fast';
  onChange: (mode: 'high' | 'fast') => void;
}

export const QualityToggle: React.FC<QualityToggleProps> = ({ mode, onChange }) => {
  return (
    <div className="flex bg-gray-100 p-1 rounded-lg w-full mb-6 border border-gray-200">
      <button
        onClick={() => onChange('fast')}
        className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-md transition-all ${
          mode === 'fast' 
            ? 'bg-white text-pink-500 shadow-sm border border-pink-100' 
            : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200'
        }`}
        title="Sử dụng Gemini 2.5 Flash Image - Tốc độ cao, ổn định"
      >
        <Zap size={14} />
        <span>CHẾ ĐỘ TỐC ĐỘ</span>
      </button>
      <button
        onClick={() => onChange('high')}
        className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-md transition-all ${
          mode === 'high' 
            ? 'bg-fashion-black text-white shadow-md' 
            : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200'
        }`}
        title="Sử dụng Gemini 3 Pro Image (4K) - Chất lượng cao nhất"
      >
        <Sparkles size={14} />
        <span>CHẾ ĐỘ CAO CẤP (4K)</span>
      </button>
    </div>
  );
};
