
import React, { useState } from 'react';
import { ImageUpload } from '../components/ImageUpload';
import { Button } from '../components/Button';
import { QualityToggle } from '../components/QualityToggle';
import { FitPreferenceToggle } from '../components/FitPreferenceToggle';
import { AspectRatio, Base64Image, FitPreference } from '../types';
import { generateFashionImage, fileToBase64 } from '../services/geminiService';
import { User, AlertTriangle, Layers, Camera, Image as ImageIcon, Smartphone, Download, Rotate3D, Shirt, MapPin, Box } from 'lucide-react';

interface ModelViewProps {
  onResetKey: () => void;
}

export const ModelView: React.FC<ModelViewProps> = ({ onResetKey }) => {
  const [modelImg, setModelImg] = useState<File | null>(null);
  const [garmentImg, setGarmentImg] = useState<File | null>(null);
  const [bgImg, setBgImg] = useState<File | null>(null);
  const [mirrorImg, setMirrorImg] = useState<File | null>(null);
  const [prompt, setPrompt] = useState('');
  const [mirrorContext, setMirrorContext] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(AspectRatio.PORTRAIT);
  const [quality, setQuality] = useState<'high' | 'fast'>('high');
  const [backgroundMode, setBackgroundMode] = useState<'studio' | 'upload' | 'describe' | 'mirror'>('studio');
  const [fitPreference, setFitPreference] = useState<FitPreference>(FitPreference.TIGHT);
  const [matchPoseFromBackground, setMatchPoseFromBackground] = useState(false);
  const [isLookbookMode, setIsLookbookMode] = useState(true);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<string[]>([]);
  const [error, setError] = useState<{ message: string; isPermission: boolean } | null>(null);

  const handleGenerate = async () => {
    if (!modelImg || !garmentImg) return;
    setLoading(true);
    setError(null);
    setResults([]);

    try {
      const images: Base64Image[] = [];
      const modelBase64 = await fileToBase64(modelImg);
      const garmentBase64 = await fileToBase64(garmentImg);
      images.push(modelBase64);
      images.push(garmentBase64);

      let baseSystemInstruction = `
        ROLE: High-End Fashion & Interior Photographer.
        MODELING: Nano Banana Imaging Technology.
        STRICT REQUIREMENT: The garment in Image 2 must be rendered IDENTICALLY. 
        FIT: ${fitPreference === FitPreference.TIGHT ? 'Slim/Tailored fit.' : 'Oversized/Relaxed fit.'}
      `;

      let userProvidedText = prompt.trim();
      let backgroundDescription = "";
      
      if (backgroundMode === 'studio') {
          backgroundDescription = "Minimalist fashion studio, professional softbox lighting.";
      } else if (backgroundMode === 'mirror') {
          if (mirrorImg) {
              const mirrorBase64 = await fileToBase64(mirrorImg);
              images.push(mirrorBase64);
              backgroundDescription = `Mirror selfie setup. Use the EXACT mirror design, frame, and style from Image 3. Place this mirror in ${mirrorContext || 'a luxury interior'}. The model's reflection must be sharp and realistic.`;
              baseSystemInstruction += `\nSTRICT REQUIREMENT: Preserve the mirror frame and design from Image 3 100%.`;
          } else {
              backgroundDescription = `Mirror selfie setup in ${mirrorContext || 'a luxury interior'} with a high-quality large floor mirror.`;
          }
      } else if (backgroundMode === 'upload' && bgImg) {
          const bgBase64 = await fileToBase64(bgImg);
          images.push(bgBase64);
          backgroundDescription = "Use the exact background provided in Image 3.";
      } else {
          backgroundDescription = userProvidedText || "Modern chic editorial location.";
      }

      const views = isLookbookMode 
        ? ['front', 'back', 'top-full', 'bottom-full'] 
        : ['front'];

      for (let i = 0; i < views.length; i++) {
        const view = views[i];
        if (i > 0) await new Promise(r => setTimeout(r, 2000));

        let viewPrompt = `Background: ${backgroundDescription}\n`;
        
        if (view === 'front') {
            viewPrompt += "SHOT: FULL BODY FRONT VIEW. Model facing mirror/camera.";
            if (backgroundMode === 'mirror') viewPrompt += " POSE: Natural mirror selfie with smartphone.";
            else if (backgroundMode === 'upload' && matchPoseFromBackground) viewPrompt += " POSE: Match pose from Image 3.";
            else viewPrompt += ` POSE: ${userProvidedText || "Standing fashion pose."}`;
        } 
        else if (view === 'back') {
            viewPrompt += "SHOT: FULL BODY BACK VIEW. Model showing the back design clearly.";
        }
        else if (view === 'top-full') {
            viewPrompt += "SHOT: UPPER BODY PORTRAIT. Focus on the top garment design, collar, and sleeves.";
        }
        else if (view === 'bottom-full') {
            viewPrompt += "SHOT: LOWER BODY PORTRAIT. Focus on the pants/skirt silhouette and shoes.";
        }

        const url = await generateFashionImage({
          systemInstruction: baseSystemInstruction,
          prompt: viewPrompt,
          images: images,
          aspectRatio: aspectRatio,
          quality: quality
        });

        setResults(prev => [...prev, url]);
      }

    } catch (e: any) {
      console.error(e);
      setError({ message: e.message || "Lỗi hệ thống", isPermission: JSON.stringify(e).includes('PERMISSION_DENIED') });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
      <div className="space-y-6 overflow-y-auto pr-2">
        <div className="bg-white p-6 shadow-sm border border-pink-100 rounded-xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-serif font-bold flex items-center gap-2 text-fashion-black">
              <User className="w-6 h-6 text-fashion-gold" /> Người mẫu ảo
            </h2>
            <div className="flex items-center gap-1 text-[10px] uppercase font-bold text-fashion-gold bg-pink-50 px-2 py-1 rounded border border-pink-100">
                <Rotate3D size={12} /> Nano Banana
            </div>
          </div>
          
          <QualityToggle mode={quality} onChange={setQuality} />
          <FitPreferenceToggle mode={fitPreference} onChange={setFitPreference} />

          <div className="grid grid-cols-2 gap-4">
             <ImageUpload label="1. Ảnh người mẫu" image={modelImg} onImageChange={setModelImg} />
             <ImageUpload label="2. Ảnh trang phục" image={garmentImg} onImageChange={setGarmentImg} />
          </div>
          
          <div className="mt-6">
            <label className="block text-xs font-semibold uppercase tracking-wider text-fashion-gray mb-3">Tùy chọn bối cảnh</label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: 'studio', icon: <Layers size={14} />, label: 'Studio' },
                { id: 'mirror', icon: <Smartphone size={14} />, label: 'Gương' },
                { id: 'upload', icon: <ImageIcon size={14} />, label: 'Tải lên' },
                { id: 'describe', icon: <Camera size={14} />, label: 'Mô tả' }
              ].map(mode => (
                <button
                  key={mode.id}
                  onClick={() => { setBackgroundMode(mode.id as any); setMatchPoseFromBackground(false); }}
                  className={`py-2 text-[11px] font-bold border transition-all flex flex-col items-center justify-center gap-1 rounded-md ${
                    backgroundMode === mode.id 
                    ? 'border-fashion-black bg-fashion-black text-white shadow-md' 
                    : 'border-gray-200 text-gray-600 hover:border-pink-300 bg-white'
                  }`}
                >
                  {mode.icon}
                  {mode.label}
                </button>
              ))}
            </div>

            {backgroundMode === 'mirror' && (
               <div className="mt-4 space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="p-4 bg-pink-50 border border-pink-100 rounded-lg">
                    <ImageUpload 
                      label="Chiếc gương mẫu (Tùy chỉnh gương)" 
                      image={mirrorImg} 
                      onImageChange={setMirrorImg} 
                      className="h-40 bg-white"
                    />
                    <p className="text-[10px] text-pink-500 mt-2 flex items-center gap-1 italic">
                      <Box size={10} /> Tải ảnh gương để AI "khoá" thiết kế khung gương này.
                    </p>
                  </div>

                  <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                    <label className="flex items-center gap-2 text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-2">
                      <MapPin size={12} /> Bối cảnh phòng đặt gương
                    </label>
                    <input 
                      type="text"
                      className="w-full border-b border-gray-300 bg-transparent py-2 text-sm focus:border-fashion-black outline-none placeholder:text-gray-400"
                      placeholder="Ví dụ: Căn hộ Penthouse, Shop thời trang tối giản..."
                      value={mirrorContext}
                      onChange={(e) => setMirrorContext(e.target.value)}
                    />
                  </div>
               </div>
            )}

            {backgroundMode === 'upload' && (
               <div className="mt-4 p-4 bg-gray-50 border rounded-lg animate-in fade-in slide-in-from-top-2 duration-300">
                 <ImageUpload label="Ảnh bối cảnh riêng" image={bgImg} onImageChange={setBgImg} className="h-32" />
                 <label className="flex items-center gap-2 mt-3 cursor-pointer">
                   <input 
                     type="checkbox" 
                     className="form-checkbox h-4 w-4 text-fashion-black rounded focus:ring-0"
                     checked={matchPoseFromBackground}
                     onChange={(e) => setMatchPoseFromBackground(e.target.checked)}
                     disabled={!bgImg}
                   />
                   <span className="text-[12px] font-medium text-fashion-black">Lấy tư thế từ người trong ảnh bối cảnh</span>
                 </label>
               </div>
            )}
          </div>

          <div className="mt-6">
            <label className="block text-xs font-semibold uppercase tracking-wider text-fashion-gray mb-3">Chế độ Lookbook</label>
            <label className={`flex items-start gap-3 p-3 border rounded-lg cursor-pointer transition-all ${isLookbookMode ? 'bg-pink-50 border-fashion-gold' : 'border-gray-200 hover:border-pink-300'}`}>
                <div className={`p-2 rounded-full ${isLookbookMode ? 'bg-fashion-gold text-white' : 'bg-gray-200 text-gray-500'}`}>
                    <Rotate3D size={18} />
                </div>
                <div className="flex-1">
                    <div className="flex items-center justify-between">
                         <span className="font-bold text-sm text-gray-800">Tạo Lookbook (4 góc nhìn)</span>
                         <input 
                           type="checkbox" 
                           checked={isLookbookMode}
                           onChange={(e) => setIsLookbookMode(e.target.checked)}
                           className="w-5 h-5 text-fashion-gold rounded focus:ring-0 accent-fashion-gold"
                         />
                    </div>
                    <p className="text-[10px] text-gray-500 mt-1 leading-relaxed">
                        Nano Banana sẽ tự động tạo: <b>Mặt trước, Mặt sau, Cận cảnh Áo, Cận cảnh Quần.</b>
                    </p>
                </div>
            </label>
          </div>

          <div className="mt-6">
            <label className="block text-xs font-semibold uppercase tracking-wider text-fashion-gray mb-2">Ghi chú bổ sung (Tư thế, Biểu cảm...)</label>
            <textarea 
              className="w-full border border-gray-300 p-3 text-sm focus:border-fashion-gold focus:ring-0 outline-none h-20 rounded-lg"
              placeholder="Ví dụ: Ánh mắt lạnh lùng, tay cầm điện thoại selfie..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
          </div>

          <div className="mt-8">
            <Button onClick={handleGenerate} disabled={!modelImg || !garmentImg} isLoading={loading} className="w-full" variant="secondary">
              <User size={18} /> {isLookbookMode ? 'Bắt đầu tạo Lookbook' : 'Tạo 1 Ảnh duy nhất'}
            </Button>
          </div>
        </div>
      </div>

      <div className="bg-white border border-gray-200 p-4 flex items-center justify-center min-h-[500px] relative overflow-y-auto rounded-xl">
        {loading && (
           <div className="text-center relative z-10 p-10 bg-white/95 shadow-2xl rounded-xl border-2 border-pink-100 max-w-sm">
             <div className="w-16 h-16 border-4 border-fashion-gold border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
             <h3 className="font-serif text-lg font-bold mb-1 text-pink-600">Mirror-Lock Engine</h3>
             <p className="text-gray-500 text-xs">Đang xử lý ảnh {results.length + 1} / {isLookbookMode ? 4 : 1}...</p>
             <div className="w-48 h-1.5 bg-gray-100 rounded-full mt-4 mx-auto overflow-hidden">
                <div className="h-full bg-fashion-gold transition-all duration-500" style={{ width: `${((results.length + 1) / (isLookbookMode ? 4 : 1)) * 100}%` }}></div>
             </div>
           </div>
        )}

        {error && (
          <div className="absolute inset-0 bg-white/95 z-20 flex flex-col items-center justify-center p-8 text-center h-full">
            <AlertTriangle className="w-12 h-12 text-red-500 mb-4" />
            <p className="text-fashion-black font-medium mb-2">Đã xảy ra lỗi</p>
            <p className="text-gray-500 text-sm mb-6 max-w-xs">{error.message}</p>
            {error.isPermission ? (
              <Button onClick={onResetKey} variant="secondary">Đổi API Key</Button>
            ) : (
              <Button onClick={() => setError(null)} variant="outline">Thử lại</Button>
            )}
          </div>
        )}
        
        {results.length > 0 && (
          <div className={`w-full h-full grid gap-4 ${results.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
             {results.map((imgUrl, index) => (
               <div key={index} className="relative group aspect-[3/4] bg-gray-50 rounded-lg overflow-hidden border border-gray-100 shadow-md">
                  <img src={imgUrl} alt={`Góc nhìn ${index + 1}`} className="w-full h-full object-cover" />
                  
                  <div className="absolute top-2 left-2 flex flex-col gap-1">
                    <span className="bg-black/70 text-white text-[10px] uppercase font-bold px-2 py-0.5 rounded backdrop-blur-md border border-white/20 w-fit">
                        {index === 0 ? "Mặt trước" : index === 1 ? "Mặt sau" : index === 2 ? "Cận cảnh Áo" : "Cận cảnh Quần"}
                    </span>
                  </div>

                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                    <a href={imgUrl} download={`lookbook_${index + 1}.png`} className="bg-white text-black p-3 rounded-full shadow-xl hover:bg-fashion-gold hover:text-white transition-all transform scale-90 group-hover:scale-100">
                      <Download size={20} />
                    </a>
                  </div>
               </div>
             ))}
             {loading && isLookbookMode && Array.from({ length: 4 - results.length - 1 }).map((_, i) => (
                <div key={`skeleton-${i}`} className="aspect-[3/4] bg-gray-100 animate-pulse rounded-lg border border-dashed flex flex-col items-center justify-center text-gray-300">
                   <ImageIcon size={32} className="mb-2 opacity-20" />
                   <span className="text-[10px] font-bold tracking-widest uppercase">Đang bóc tách dữ liệu...</span>
                </div>
             ))}
          </div>
        )}

        {!loading && results.length === 0 && !error && (
          <div className="text-gray-300 text-center">
             <div className="w-24 h-24 border-2 border-dashed border-pink-200 rounded-full flex items-center justify-center mx-auto mb-4 bg-pink-50/50">
                <Smartphone size={48} className="opacity-30 text-pink-300" />
             </div>
             <p className="font-serif italic text-gray-400">Tải ảnh lên để bắt đầu thiết kế Người mẫu ảo</p>
          </div>
        )}
      </div>
    </div>
  );
};
