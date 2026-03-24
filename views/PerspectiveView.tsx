
import React, { useState } from 'react';
import { ImageUpload } from '../components/ImageUpload';
import { Button } from '../components/Button';
import { QualityToggle } from '../components/QualityToggle';
import { AspectRatio, Base64Image } from '../types';
import { generateFashionImage, fileToBase64 } from '../services/geminiService';
import { Camera, RefreshCcw, AlertTriangle, ShieldCheck, Lock, Download, Layers, Smartphone, Plus, Trash2, Box, Square, Monitor, Sparkles, Palette, Type, ShieldAlert, ToggleLeft, ToggleRight, Image as ImageIcon } from 'lucide-react';

interface PerspectiveViewProps {
  onResetKey: () => void;
}

export const PerspectiveView: React.FC<PerspectiveViewProps> = ({ onResetKey }) => {
  const [designRef, setDesignRef] = useState<File | null>(null); 
  const [refImgs, setRefImgs] = useState<(File | null)[]>([null]); 
  const [isTextLockActive, setIsTextLockActive] = useState(true);
  
  // Background Sync States
  const [bgSource, setBgSource] = useState<'ai' | 'upload'>('ai');
  const [bgRef, setBgRef] = useState<File | null>(null);

  const [mainBrand, setMainBrand] = useState(''); 
  const [subText, setSubText] = useState('');     
  const [prompt, setPrompt] = useState('');
  const [presetMode, setPresetMode] = useState<'custom' | 'studio' | 'aesthetic'>('studio');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(AspectRatio.SQUARE);
  const [quality, setQuality] = useState<'high' | 'fast'>('high');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; isPermission: boolean } | null>(null);

  const addImageSlot = () => {
    if (refImgs.length < 10) {
      setRefImgs([...refImgs, null]);
    }
  };

  const removeImageSlot = (index: number) => {
    const newImgs = [...refImgs];
    newImgs.splice(index, 1);
    if (newImgs.length === 0) newImgs.push(null);
    setRefImgs(newImgs);
  };

  const updateImage = (index: number, file: File | null) => {
    const newImgs = [...refImgs];
    newImgs[index] = file;
    setRefImgs(newImgs);
  };

  const handleGenerate = async () => {
    const validProductImgs = refImgs.filter(img => img !== null) as File[];
    if (validProductImgs.length === 0) return;
    
    setLoading(true);
    setError(null);
    try {
      const images: Base64Image[] = [];
      
      // Index Tracking for Prompt Clarity
      let imgIndex = 1;
      let styleRefIndex = -1;
      let bgRefIndex = -1;

      // 1. Style Ref
      if (designRef) {
        const designBase64 = await fileToBase64(designRef);
        images.push(designBase64);
        styleRefIndex = imgIndex++;
      }

      // 2. Background Ref (Only if mode is upload)
      if (bgSource === 'upload' && bgRef) {
        const bgBase64 = await fileToBase64(bgRef);
        images.push(bgBase64);
        bgRefIndex = imgIndex++;
      }

      // 3. Product Images
      const productBase64s = await Promise.all(validProductImgs.map(img => fileToBase64(img)));
      images.push(...productBase64s);
      
      // System Instruction
      let systemInstruction = "";
      if (isTextLockActive && mainBrand) {
        systemInstruction = `
          ROLE: High-Precision Commercial CGI Artist & Typography Expert.
          MISSION: Reconstruct product packaging with 100% text fidelity.
          
          CRITICAL TEXT PROTOCOL:
          1. MAIN BRANDING: "${mainBrand}"
          2. SECONDARY TEXT: "${subText}"
          
          STRICT RULES FOR TYPOGRAPHY:
          - NEVER hallucinate or invent characters. 
          - The characters in the final image MUST MATCH the provided text strings character-by-character.
          - Render the text as a vector-sharp layer. No blurring, no warping, no "AI gibberish".
          - Maintain the font style and color visible in the product reference images.
        `;
      } else {
        systemInstruction = `
          ROLE: Professional Product Photographer.
          MISSION: Reconstruct the product into a new scene while preserving all visual details from the reference images.
          STRICT RULE: Focus on the visual identity, shape, and overall packaging appearance.
        `;
      }

      // Context / Prompt Construction
      let envInstruction = "";
      if (bgSource === 'upload' && bgRefIndex !== -1) {
          envInstruction = `ENVIRONMENT: Use Image ${bgRefIndex} as the BACKGROUND. Composite the product into this scene exactly. Maintain the background's perspective and lighting.`;
          if (prompt) envInstruction += ` ADJUSTMENT NOTE: ${prompt}`;
      } else {
          let context = prompt;
          if (presetMode === 'studio') context = "High-end product photography in a professional studio, ultra-clean background, commercial lighting.";
          else if (presetMode === 'aesthetic') context = "Luxury lifestyle editorial, soft natural lighting, elegant shadows, blurred architectural background.";
          envInstruction = `ENVIRONMENT: ${context || "A clean professional setup"}. ${prompt ? `ADDITIONAL NOTE: ${prompt}` : ''}`;
      }

      const fullPrompt = `
        TASK: Synthesize the product from the reference images into a new scene.
        ${envInstruction}
        ${styleRefIndex !== -1 ? `STYLE REFERENCE: Match the lighting/mood of Image ${styleRefIndex}.` : ''}
        ${isTextLockActive && mainBrand ? `LABEL TEXT REQUIREMENT: Render the text "${mainBrand}" and "${subText}" exactly on the product label.` : ""}
      `;

      const url = await generateFashionImage({
        systemInstruction: systemInstruction,
        prompt: fullPrompt,
        images: images,
        aspectRatio: aspectRatio,
        quality: quality
      });
      setResult(url);
    } catch (e: any) {
      setError({ message: e.message || "Lỗi xử lý", isPermission: JSON.stringify(e).includes('PERMISSION_DENIED') });
    } finally {
      setLoading(false);
    }
  };

  const activeProductCount = refImgs.filter(img => img !== null).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
      <div className="space-y-6 overflow-y-auto pr-2 pb-10">
        <div className="bg-white p-6 shadow-sm border border-pink-100 rounded-xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-serif font-bold flex items-center gap-2 text-fashion-black">
              <RefreshCcw className="w-6 h-6 text-fashion-gold" /> Đa dạng góc nhìn
            </h2>
            <div className="bg-pink-50 text-pink-500 text-[10px] font-bold px-2 py-1 rounded border border-pink-100 flex items-center gap-1">
                <ShieldCheck size={12} /> NANO-10 ENGINE
            </div>
          </div>
          
          <QualityToggle mode={quality} onChange={setQuality} />

          <div className="mb-6">
            <label className="block text-xs font-semibold uppercase tracking-wider text-fashion-gray mb-3">Tỉ lệ hình ảnh đầu ra</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: AspectRatio.SQUARE, label: '1:1 Vuông', icon: <Square size={14} /> },
                { id: AspectRatio.PORTRAIT, label: '9:16 Dọc', icon: <Smartphone size={14} /> },
                { id: AspectRatio.LANDSCAPE, label: '16:9 Ngang', icon: <Monitor size={14} /> }
              ].map(ratio => (
                <button
                  key={ratio.id}
                  onClick={() => setAspectRatio(ratio.id)}
                  className={`p-2 text-[11px] font-bold border transition-all flex flex-col items-center gap-1 rounded-md ${
                    aspectRatio === ratio.id 
                    ? 'bg-fashion-black text-white border-fashion-black shadow-md' 
                    : 'bg-white text-gray-500 border-gray-200 hover:border-pink-300'
                  }`}
                >
                  {ratio.icon} {ratio.label}
                </button>
              ))}
            </div>
          </div>

          {/* TEXT LOCK SECTION */}
          <div className={`mb-8 p-5 rounded-xl shadow-inner transition-all duration-300 border ${
            isTextLockActive ? 'bg-gradient-to-br from-pink-50 to-white border-pink-200' : 'bg-gray-50 border-gray-200 opacity-80'
          }`}>
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <Type className={`w-5 h-5 ${isTextLockActive ? 'text-pink-500' : 'text-gray-400'}`} />
                    <label className={`text-xs font-bold uppercase tracking-widest ${isTextLockActive ? 'text-pink-600' : 'text-gray-500'}`}>
                      {isTextLockActive ? 'Khoá nội dung bao bì: BẬT' : 'Khoá nội dung bao bì: TẮT'}
                    </label>
                </div>
                <button 
                  onClick={() => setIsTextLockActive(!isTextLockActive)}
                  className={`transition-colors duration-300 ${isTextLockActive ? 'text-pink-500' : 'text-gray-400'}`}
                >
                  {isTextLockActive ? <ToggleRight size={32} /> : <ToggleLeft size={32} />}
                </button>
            </div>
            
            <div className={`space-y-4 ${!isTextLockActive ? 'pointer-events-none' : ''}`}>
                <div>
                    <label className={`block text-[10px] font-bold uppercase mb-1 ml-1 ${isTextLockActive ? 'text-pink-500' : 'text-gray-400'}`}>Tên thương hiệu (Chính)</label>
                    <input 
                      type="text"
                      disabled={!isTextLockActive}
                      className="w-full border border-pink-200 p-3 text-sm font-bold tracking-tight focus:border-fashion-gold focus:ring-2 focus:ring-pink-100 outline-none bg-white rounded-lg transition-all disabled:bg-gray-100 disabled:border-gray-200"
                      placeholder="VD: PHỞ HOC 2024"
                      value={mainBrand}
                      onChange={(e) => setMainBrand(e.target.value)}
                    />
                </div>
                <div>
                    <label className={`block text-[10px] font-bold uppercase mb-1 ml-1 ${isTextLockActive ? 'text-pink-500' : 'text-gray-400'}`}>Slogan / Thông số (Phụ)</label>
                    <input 
                      type="text"
                      disabled={!isTextLockActive}
                      className="w-full border border-pink-200 p-3 text-sm focus:border-fashion-gold focus:ring-2 focus:ring-pink-100 outline-none bg-white rounded-lg transition-all disabled:bg-gray-100 disabled:border-gray-200"
                      placeholder="VD: Gia truyền 3 đời - 500ml"
                      value={subText}
                      onChange={(e) => setSubText(e.target.value)}
                    />
                </div>
            </div>
            {isTextLockActive && (
              <div className="mt-3 flex items-start gap-2 bg-white/50 p-2 rounded-md animate-in fade-in slide-in-from-top-1 border border-pink-100">
                  <ShieldAlert size={14} className="text-pink-400 mt-0.5 flex-shrink-0" />
                  <p className="text-[10px] text-pink-600 leading-tight">Gợi ý: Chỉ bật khi bạn muốn AI ghi chính xác văn bản lên vỏ chai/hộp.</p>
              </div>
            )}
          </div>

          <div className="mb-8 p-4 bg-purple-50/50 border border-purple-100 rounded-lg">
            <div className="flex items-center gap-2 mb-3">
                <Palette className="w-4 h-4 text-purple-500" />
                <label className="text-xs font-bold uppercase tracking-wider text-purple-600">Ảnh thiết kế tham khảo (Phong cách)</label>
            </div>
            <ImageUpload 
              label="Tải ảnh mẫu bố cục/ánh sáng mong muốn" 
              image={designRef} 
              onImageChange={setDesignRef} 
              className="h-32 bg-white"
            />
          </div>

          <div className="space-y-4 mb-6">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase tracking-wider text-fashion-gray">
                Dữ liệu bao bì thực tế (Nguồn Identity)
              </label>
              <button 
                onClick={addImageSlot}
                disabled={refImgs.length >= 10}
                className="text-fashion-gold hover:text-pink-600 disabled:opacity-30 flex items-center gap-1 text-[11px] font-bold"
              >
                <Plus size={14} /> THÊM GÓC ({refImgs.length}/10)
              </button>
            </div>
            
            <div className="grid grid-cols-1 gap-4">
              {refImgs.map((img, index) => (
                <div key={index} className="relative group animate-in fade-in slide-in-from-right-2 duration-300">
                  <ImageUpload 
                    label={`Dữ liệu sản phẩm gốc ${index + 1}`} 
                    image={img} 
                    onImageChange={(file) => updateImage(index, file)} 
                    className="h-32"
                  />
                  {refImgs.length > 1 && (
                    <button 
                      onClick={(e) => { e.stopPropagation(); removeImageSlot(index); }}
                      className="absolute top-8 right-2 p-1.5 bg-white text-red-500 rounded-full opacity-0 group-hover:opacity-100 transition-all hover:bg-red-500 hover:text-white shadow-lg border border-gray-100"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* ENVIRONMENT CONFIGURATION */}
          <div className="mt-6 border-t border-pink-100 pt-6">
            <div className="flex items-center justify-between mb-4">
                <label className="block text-xs font-bold uppercase tracking-wider text-fashion-gray flex items-center gap-2">
                   <Layers size={14} /> Cấu hình Bối cảnh (Environment)
                </label>
            </div>
            
            <div className="flex bg-gray-50 p-1 rounded-lg mb-5 border border-gray-200">
                <button 
                    onClick={() => setBgSource('ai')}
                    className={`flex-1 py-2.5 text-[11px] font-bold rounded-md transition-all flex items-center justify-center gap-2 uppercase tracking-wide ${bgSource === 'ai' ? 'bg-white shadow-md text-fashion-black border border-pink-100' : 'text-gray-400 hover:text-gray-600'}`}
                >
                    <Sparkles size={14} /> AI Tự sáng tạo
                </button>
                <button 
                    onClick={() => setBgSource('upload')}
                    className={`flex-1 py-2.5 text-[11px] font-bold rounded-md transition-all flex items-center justify-center gap-2 uppercase tracking-wide ${bgSource === 'upload' ? 'bg-white shadow-md text-pink-500 border border-pink-100' : 'text-gray-400 hover:text-gray-600'}`}
                >
                    <ImageIcon size={14} /> Đồng bộ Background
                </button>
            </div>

            {bgSource === 'ai' ? (
                <div className="animate-in fade-in zoom-in-95 duration-200">
                    <div className="grid grid-cols-3 gap-2 mb-4">
                       {[
                         { id: 'studio', label: 'Studio', icon: <Layers size={14} /> },
                         { id: 'aesthetic', label: 'Lối sống', icon: <Smartphone size={14} /> },
                         { id: 'custom', label: 'Tùy chỉnh', icon: <Camera size={14} /> },
                       ].map(m => (
                         <button
                           key={m.id}
                           onClick={() => setPresetMode(m.id as any)}
                           className={`p-3 text-[11px] font-bold border transition-all flex flex-col items-center gap-2 rounded-lg ${
                             presetMode === m.id ? 'bg-fashion-black text-white border-fashion-black shadow-lg ring-1 ring-pink-200' : 'bg-white text-gray-500 border-gray-200 hover:border-pink-300 hover:bg-pink-50'
                           }`}
                         >
                           {m.icon} {m.label}
                         </button>
                       ))}
                    </div>
                    <textarea 
                      className="w-full border border-gray-200 bg-white p-3 text-sm focus:border-fashion-gold focus:ring-1 focus:ring-pink-200 outline-none h-20 rounded-lg placeholder:text-gray-400"
                      placeholder={presetMode === 'custom' ? "Mô tả chi tiết bối cảnh bạn muốn..." : "Ghi chú thêm về ánh sáng, màu sắc..."}
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                    />
                </div>
            ) : (
                <div className="animate-in fade-in zoom-in-95 duration-200 space-y-4">
                    <div className="p-4 bg-pink-50/50 border border-pink-100 rounded-lg">
                        <ImageUpload 
                            label="Tải ảnh nền (Background)" 
                            image={bgRef} 
                            onImageChange={setBgRef} 
                            className="h-40 bg-white"
                        />
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold uppercase text-gray-400 mb-2">Điều chỉnh vị trí / Ánh sáng (Tùy chọn)</label>
                        <textarea 
                          className="w-full border border-gray-200 bg-white p-3 text-sm focus:border-pink-500 focus:ring-1 focus:ring-pink-200 outline-none h-20 rounded-lg placeholder:text-gray-400"
                          placeholder="VD: Đặt sản phẩm ở chính giữa, đổ bóng nhẹ xuống mặt bàn..."
                          value={prompt}
                          onChange={(e) => setPrompt(e.target.value)}
                        />
                    </div>
                </div>
            )}
          </div>

          <div className="mt-8">
            <Button 
              onClick={handleGenerate} 
              disabled={activeProductCount === 0 || (isTextLockActive && !mainBrand) || (bgSource === 'upload' && !bgRef)} 
              isLoading={loading} 
              className="w-full" 
              variant="secondary"
            >
              <Sparkles size={18} /> {isTextLockActive ? 'Render với Text Lock' : 'Render Tự do'}
            </Button>
            {isTextLockActive && !mainBrand && activeProductCount > 0 && (
                <p className="text-[10px] text-red-500 mt-2 text-center animate-pulse">Vui lòng nhập "Tên thương hiệu" hoặc Tắt Text Lock.</p>
            )}
            {bgSource === 'upload' && !bgRef && (
                <p className="text-[10px] text-red-500 mt-2 text-center animate-pulse">Vui lòng tải ảnh nền lên để đồng bộ.</p>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white border border-gray-200 p-4 flex items-center justify-center min-h-[400px] relative overflow-hidden overflow-y-auto rounded-xl">
        {loading && (
           <div className="text-center relative z-10 p-10 bg-white/90 shadow-2xl rounded-2xl border-2 border-pink-100 max-w-sm">
             <div className="w-16 h-16 border-4 border-pink-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
             <h3 className="font-serif text-lg font-bold mb-1 text-pink-600">{isTextLockActive ? 'Text-Lock Engine' : 'CGI Engine'}</h3>
             <p className="text-gray-500 text-xs">Đang khởi tạo bối cảnh và đồng bộ bao bì...</p>
           </div>
        )}

        {error && (
          <div className="absolute inset-0 bg-white/95 z-20 flex flex-col items-center justify-center p-8 text-center">
            <AlertTriangle className="w-12 h-12 text-red-500 mb-4" />
            <p className="text-fashion-black font-medium mb-2">Đã xảy ra lỗi</p>
            <p className="text-gray-500 text-sm mb-6 max-w-xs">{error.message}</p>
            <Button onClick={() => setError(null)} variant="outline">Thử lại</Button>
          </div>
        )}
        
        {!loading && result && (
          <div className="relative group w-full flex flex-col items-center justify-center">
             <div className="relative">
                <img src={result} alt="Kết quả" className="max-w-full max-h-[75vh] shadow-2xl rounded-lg object-contain border border-gray-100" />
                <div className={`absolute top-4 right-4 text-white text-[10px] font-bold px-3 py-1 rounded-full flex items-center gap-1 shadow-lg backdrop-blur-sm ${isTextLockActive ? 'bg-pink-500' : 'bg-fashion-black'}`}>
                    {isTextLockActive ? <Lock size={12} /> : <ShieldCheck size={12} />}
                    {isTextLockActive ? 'VĂN BẢN ĐÃ ĐƯỢC KHOÁ' : 'SẢN PHẨM ĐÃ ĐƯỢC BẢO VỆ'}
                </div>
             </div>
             <div className="mt-6 flex gap-4">
                <a href={result} download={`render_${aspectRatio.replace(':', '_')}.png`} className="bg-fashion-black text-white px-8 py-3 text-sm font-bold uppercase tracking-widest hover:bg-fashion-dark transition-all shadow-lg flex items-center gap-2 rounded-md">
                    <Download size={18} /> Tải ảnh ({aspectRatio})
                </a>
             </div>
          </div>
        )}

        {!loading && !result && !error && (
          <div className="text-gray-300 text-center">
             <div className="w-24 h-24 border-2 border-dashed border-pink-200 rounded-full flex items-center justify-center mx-auto mb-4 bg-pink-50/50">
                <Type size={40} className="opacity-30 text-pink-400" />
             </div>
             <p className="font-serif italic text-gray-400">Thiết lập dữ liệu và nội dung bao bì để bắt đầu</p>
          </div>
        )}
      </div>
    </div>
  );
};
