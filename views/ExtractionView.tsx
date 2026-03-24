
import React, { useState } from 'react';
import { ImageUpload } from '../components/ImageUpload';
import { Button } from '../components/Button';
import { QualityToggle } from '../components/QualityToggle';
import { AspectRatio } from '../types';
import { generateFashionImage, fileToBase64 } from '../services/geminiService';
import { Scissors, Check, AlertTriangle, Download } from 'lucide-react';

interface ExtractionViewProps {
  onResetKey: () => void;
}

export const ExtractionView: React.FC<ExtractionViewProps> = ({ onResetKey }) => {
  const [image, setImage] = useState<File | null>(null);
  const [option, setOption] = useState<'all' | 'shirt' | 'pants' | 'dress'>('all');
  const [quality, setQuality] = useState<'high' | 'fast'>('high');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; isPermission: boolean } | null>(null);

  const handleGenerate = async () => {
    if (!image) return;
    setLoading(true);
    setError(null);
    try {
      const imgBase64 = await fileToBase64(image);
      
      let promptDetail = "";
      if (option === 'dress') promptDetail = "Product is a Dress. Extract full dress.";
      else if (option === 'shirt') promptDetail = "Extract ONLY the Shirt/Top. Remove pants or skirt.";
      else if (option === 'pants') promptDetail = "Extract ONLY the Pants/Skirt. Remove shirt/top.";
      else promptDetail = "Extract the full outfit set.";

      const prompt = `
        TASK: Extract garment onto pure white (#FFFFFF). 
        ${promptDetail}
        STYLE: High-resolution invisible mannequin or professional flat lay. 
        Remove model and background. Pure clothing focus.
      `;

      const url = await generateFashionImage({
        prompt,
        images: [imgBase64],
        aspectRatio: AspectRatio.SQUARE,
        quality: quality
      });
      setResult(url);
    } catch (e: any) {
      setError({ message: e.message || "Lỗi xử lý", isPermission: JSON.stringify(e).includes('PERMISSION_DENIED') });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
      <div className="space-y-6 overflow-y-auto pr-2">
        <div className="bg-white p-6 shadow-sm border border-gray-100">
          <h2 className="text-2xl font-serif font-bold mb-4 flex items-center gap-2">
            <Scissors className="w-6 h-6" /> Bóc tách sản phẩm
          </h2>
          <QualityToggle mode={quality} onChange={setQuality} />
          <ImageUpload label="Ảnh sản phẩm gốc" image={image} onImageChange={setImage} />
          
          <div className="mt-6">
            <label className="block text-xs font-semibold uppercase tracking-wider text-fashion-gray mb-3">Tùy chọn tách</label>
            <div className="grid grid-cols-2 gap-3">
               {[
                 { id: 'all', label: 'Toàn bộ set' },
                 { id: 'dress', label: 'Váy liền' },
                 { id: 'shirt', label: 'Chỉ Áo' },
                 { id: 'pants', label: 'Chỉ Quần/Váy' },
               ].map((opt) => (
                 <button
                   key={opt.id}
                   onClick={() => setOption(opt.id as any)}
                   className={`p-3 text-sm font-medium border transition-all flex items-center justify-between ${
                     option === opt.id 
                     ? 'border-fashion-black bg-fashion-black text-white' 
                     : 'border-gray-200 text-gray-600 hover:border-gray-400'
                   }`}
                 >
                   {opt.label}
                   {option === opt.id && <Check size={14} />}
                 </button>
               ))}
            </div>
          </div>

          <div className="mt-8">
             <Button onClick={handleGenerate} disabled={!image} isLoading={loading} className="w-full">
               Tiến hành bóc tách
             </Button>
          </div>
        </div>
      </div>

      <div className="bg-gray-100 border border-gray-200 flex items-center justify-center min-h-[400px] relative overflow-hidden">
        {loading && (
           <div className="absolute inset-0 bg-white/80 z-10 flex flex-col items-center justify-center">
             <div className="w-16 h-16 border-4 border-fashion-gold border-t-transparent rounded-full animate-spin mb-4"></div>
             <p className="font-serif text-lg text-fashion-black">Nano Banana is processing...</p>
           </div>
        )}
        
        {result ? (
          <div className="relative group w-full h-full flex items-center justify-center p-4 bg-white">
             <img src={result} alt="Result" className="max-w-full max-h-[80vh] object-contain" />
             <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                <a href={result} download="product_extraction.png" className="bg-fashion-black text-white px-6 py-3 rounded-full flex items-center gap-2 hover:bg-fashion-gold transition-all">
                    <Download size={18} /> Tải ảnh
                </a>
             </div>
          </div>
        ) : !loading && (
          <div className="text-center text-gray-300">
            <Scissors size={48} className="mx-auto mb-2 opacity-30" />
            <p className="italic">Kết quả bóc tách sẽ hiển thị tại đây</p>
          </div>
        )}
      </div>
    </div>
  );
};
