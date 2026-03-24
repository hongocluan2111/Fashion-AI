
import React, { useState, useEffect } from 'react';
import { Scissors, User, RefreshCcw, Menu, Info } from 'lucide-react';
import { AppMode } from './types';
import { ExtractionView } from './views/ExtractionView';
import { ModelView } from './views/ModelView';
import { PerspectiveView } from './views/PerspectiveView';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.EXTRACTION);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [apiKeyReady, setApiKeyReady] = useState(false);

  // Check for API Key on mount
  useEffect(() => {
    const checkApiKey = async () => {
      try {
        if (window.aistudio) {
          const hasKey = await window.aistudio.hasSelectedApiKey();
          if (hasKey) {
            setApiKeyReady(true);
          }
        }
      } catch (e) {
        console.error("Lỗi khi kiểm tra API key", e);
      }
    };
    checkApiKey();
  }, []);

  const handleConnect = async () => {
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
      setApiKeyReady(true);
    } else {
      alert("Môi trường này không hỗ trợ AI Studio Key Selection. Vui lòng chạy trên Google IDX hoặc môi trường tương thích.");
    }
  };

  const handleResetKey = async () => {
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
      setApiKeyReady(true); 
    }
  };

  const renderContent = () => {
    if (!apiKeyReady) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-center p-8 max-w-2xl mx-auto">
          <h1 className="text-4xl font-serif font-bold mb-6 text-fashion-black">Fashion Studio AI</h1>
          <p className="text-gray-600 mb-8 leading-relaxed">
            Chào mừng đến với Studio Thời Trang AI. Để sử dụng tính năng tạo ảnh 4K chất lượng cao (sử dụng model <code>gemini-3-pro-image-preview</code>), bạn cần kết nối với Google Cloud Project có tính phí.
          </p>
          <button 
            onClick={handleConnect}
            className="bg-fashion-black text-white px-8 py-4 text-sm uppercase tracking-widest font-bold hover:bg-fashion-gold transition-colors shadow-lg"
          >
            Kết nối API Key
          </button>
          <a 
            href="https://ai.google.dev/gemini-api/docs/billing" 
            target="_blank" 
            rel="noreferrer"
            className="mt-6 text-xs text-gray-400 underline hover:text-fashion-black"
          >
            Tìm hiểu thêm về chi phí và thanh toán
          </a>
        </div>
      );
    }

    const commonProps = { onResetKey: handleResetKey };

    switch (mode) {
      case AppMode.EXTRACTION:
        return <ExtractionView {...commonProps} />;
      case AppMode.MODEL:
        return <ModelView {...commonProps} />;
      case AppMode.PERSPECTIVE:
        return <PerspectiveView {...commonProps} />;
      default:
        return <ExtractionView {...commonProps} />;
    }
  };

  return (
    <div className="flex h-screen w-full bg-fashion-light overflow-hidden font-sans">
      {/* Sidebar */}
      <aside 
        className={`bg-white border-r border-gray-200 flex-shrink-0 transition-all duration-300 z-20 flex flex-col justify-between
        ${isSidebarOpen ? 'w-64' : 'w-20'}
      `}>
        <div>
          <div className="h-20 flex items-center justify-center border-b border-gray-100">
            {isSidebarOpen ? (
              <h1 className="font-serif text-xl font-bold tracking-widest text-fashion-black">STUDIO.AI</h1>
            ) : (
              <span className="font-serif text-xl font-bold">S.AI</span>
            )}
          </div>

          <nav className="mt-8 flex flex-col gap-2 px-2">
            <SidebarItem 
              icon={<Scissors size={20} />} 
              label="Bóc tách" 
              active={mode === AppMode.EXTRACTION} 
              onClick={() => setMode(AppMode.EXTRACTION)}
              expanded={isSidebarOpen}
            />
            <SidebarItem 
              icon={<User size={20} />} 
              label="Người mẫu ảo" 
              active={mode === AppMode.MODEL} 
              onClick={() => setMode(AppMode.MODEL)}
              expanded={isSidebarOpen}
            />
            <SidebarItem 
              icon={<RefreshCcw size={20} />} 
              label="Đa dạng góc nhìn" 
              active={mode === AppMode.PERSPECTIVE} 
              onClick={() => setMode(AppMode.PERSPECTIVE)}
              expanded={isSidebarOpen}
            />
          </nav>
        </div>

        <div className="p-4 border-t border-gray-100">
           <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="w-full flex items-center justify-center p-2 text-gray-400 hover:text-fashion-black hover:bg-gray-50 rounded"
           >
             <Menu size={20} />
           </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        <header className="h-20 bg-white border-b border-gray-200 flex items-center justify-between px-8 flex-shrink-0">
           <div>
             <h2 className="text-xl font-bold text-fashion-black">
               {mode === AppMode.EXTRACTION && 'Bóc tách sản phẩm'}
               {mode === AppMode.MODEL && 'Tạo mẫu thời trang'}
               {mode === AppMode.PERSPECTIVE && 'Đa dạng góc nhìn & Khoá chữ'}
             </h2>
             <p className="text-xs text-gray-400 mt-1 uppercase tracking-wider">Công cụ thiết kế AI chuyên nghiệp</p>
           </div>
           
           <div className="flex items-center gap-4">
             {apiKeyReady && (
               <button onClick={handleResetKey} className="flex items-center gap-2 text-xs font-medium text-green-600 bg-green-50 px-3 py-1 rounded-full border border-green-200 hover:bg-green-100 transition-colors">
                 <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                 Đã kết nối Gemini
               </button>
             )}
             <button className="text-gray-400 hover:text-fashion-black"><Info size={20} /></button>
           </div>
        </header>

        <div className="flex-1 overflow-auto p-6 lg:p-10">
          <div className="max-w-7xl mx-auto h-full">
            {renderContent()}
          </div>
        </div>
      </main>
    </div>
  );
};

interface SidebarItemProps {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
  expanded: boolean;
}

const SidebarItem: React.FC<SidebarItemProps> = ({ icon, label, active, onClick, expanded }) => (
  <button 
    onClick={onClick}
    className={`flex items-center gap-4 p-4 transition-all duration-200 group
      ${active ? 'bg-fashion-black text-white shadow-md' : 'text-gray-500 hover:bg-gray-50 hover:text-fashion-black'}
      ${expanded ? 'justify-start' : 'justify-center'}
    `}
  >
    <span className={`${active ? 'text-fashion-gold' : 'group-hover:text-fashion-black'}`}>{icon}</span>
    {expanded && <span className="text-sm font-medium tracking-wide uppercase">{label}</span>}
  </button>
);

export default App;
