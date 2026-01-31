
import React, { useState, useCallback, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { ImageFile, PdfConfig } from './types';
import Button from './components/Button';
import { analyzeImage, generateDocumentSummary } from './services/geminiService';
import { generatePdf } from './services/pdfService';
import { 
  Plus, 
  FileText, 
  Trash2, 
  MoveUp, 
  MoveDown, 
  Settings, 
  Sparkles,
  Download,
  Image as ImageIcon
} from 'lucide-react';

const App: React.FC = () => {
  const [images, setImages] = useState<ImageFile[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [config, setConfig] = useState<PdfConfig>({
    margin: 10,
    format: 'a4',
    orientation: 'p',
    includeSummary: true,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Fix: Cast Array.from result to File[] to resolve type errors for mapped elements
    const files = Array.from(e.target.files || []) as File[];
    if (files.length === 0) return;

    const newImages: ImageFile[] = files.map(file => ({
      id: uuidv4(),
      file,
      previewUrl: URL.createObjectURL(file),
      status: 'pending',
    }));

    setImages(prev => [...prev, ...newImages]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeImage = (id: string) => {
    setImages(prev => {
      const filtered = prev.filter(img => img.id !== id);
      const removed = prev.find(img => img.id === id);
      if (removed) URL.revokeObjectURL(removed.previewUrl);
      return filtered;
    });
  };

  const moveImage = (index: number, direction: 'up' | 'down') => {
    const newImages = [...images];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= images.length) return;
    [newImages[index], newImages[targetIndex]] = [newImages[targetIndex], newImages[index]];
    setImages(newImages);
  };

  const runAnalysis = async () => {
    setIsProcessing(true);
    const updatedImages = [...images];
    
    for (let i = 0; i < updatedImages.length; i++) {
      if (updatedImages[i].status === 'completed') continue;
      
      updatedImages[i] = { ...updatedImages[i], status: 'analyzing' };
      setImages([...updatedImages]);

      try {
        const description = await analyzeImage(updatedImages[i].file);
        updatedImages[i] = { 
          ...updatedImages[i], 
          aiDescription: description, 
          status: 'completed' 
        };
      } catch (err) {
        updatedImages[i] = { ...updatedImages[i], status: 'error' };
      }
      setImages([...updatedImages]);
    }
    setIsProcessing(false);
  };

  const handleGeneratePdf = async () => {
    if (images.length === 0) return;
    setIsProcessing(true);

    try {
      let summary = "";
      if (config.includeSummary) {
        const descriptions = images.map(img => img.aiDescription).filter(Boolean) as string[];
        if (descriptions.length > 0) {
          summary = await generateDocumentSummary(descriptions);
        }
      }

      const pdfBlob = await generatePdf(images, config, summary);
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Pixel2PDF_${new Date().getTime()}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert("Failed to generate PDF. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-2 rounded-lg text-white">
              <FileText size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900 leading-tight">Pixel2PDF <span className="text-indigo-600">AI</span></h1>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Professional Image Converter</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
             <Button 
                variant="secondary" 
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
             >
                <Plus size={18} />
                <span className="hidden sm:inline">Add Images</span>
             </Button>
             <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                multiple 
                accept="image/*" 
                className="hidden" 
             />
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 mt-8">
        {images.length === 0 ? (
          <div className="bg-white rounded-2xl border-2 border-dashed border-gray-200 p-12 text-center">
            <div className="bg-indigo-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <ImageIcon className="text-indigo-600" size={32} />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Ready to convert?</h2>
            <p className="text-gray-500 mb-8 max-w-sm mx-auto">Upload images to get started. Our AI can even analyze them to generate captions and summaries for your PDF.</p>
            <Button 
              className="mx-auto h-12 px-8"
              onClick={() => fileInputRef.current?.click()}
            >
              Select Images
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* List and Preview */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-gray-700 flex items-center gap-2">
                  Uploaded Images ({images.length})
                </h3>
                <div className="flex items-center gap-2">
                  <Button 
                    variant="ghost" 
                    className="text-indigo-600 h-8 text-sm"
                    onClick={runAnalysis}
                    disabled={isProcessing || images.every(img => img.status === 'completed')}
                  >
                    <Sparkles size={14} />
                    Auto-Caption
                  </Button>
                </div>
              </div>

              {images.map((img, idx) => (
                <div 
                  key={img.id} 
                  className="bg-white rounded-xl border border-gray-200 p-3 flex items-center gap-4 transition-all hover:shadow-md"
                >
                  <div className="relative group w-20 h-20 flex-shrink-0">
                    <img 
                      src={img.previewUrl} 
                      alt="Preview" 
                      className="w-full h-full object-cover rounded-lg" 
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all rounded-lg" />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {img.file.name}
                    </p>
                    <div className="mt-1">
                      {img.status === 'analyzing' ? (
                        <span className="text-xs text-indigo-600 animate-pulse flex items-center gap-1">
                          <Sparkles size={12} /> Analyzing with Gemini...
                        </span>
                      ) : img.aiDescription ? (
                        <p className="text-xs text-gray-500 italic truncate">"{img.aiDescription}"</p>
                      ) : (
                        <span className="text-xs text-gray-400">No caption yet</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button 
                      onClick={() => moveImage(idx, 'up')} 
                      disabled={idx === 0}
                      className="p-1 text-gray-400 hover:text-indigo-600 disabled:opacity-30"
                    >
                      <MoveUp size={18} />
                    </button>
                    <button 
                      onClick={() => moveImage(idx, 'down')} 
                      disabled={idx === images.length - 1}
                      className="p-1 text-gray-400 hover:text-indigo-600 disabled:opacity-30"
                    >
                      <MoveDown size={18} />
                    </button>
                    <div className="w-px h-6 bg-gray-100 mx-1" />
                    <button 
                      onClick={() => removeImage(img.id)} 
                      className="p-1 text-gray-400 hover:text-red-500"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Config Sidebar */}
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-gray-200 p-6 sticky top-24">
                <h3 className="font-bold text-gray-900 mb-6 flex items-center gap-2">
                  <Settings size={20} className="text-indigo-600" />
                  PDF Settings
                </h3>

                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Page Format</label>
                    <select 
                      className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2 text-sm"
                      value={config.format}
                      onChange={(e) => setConfig({...config, format: e.target.value as any})}
                    >
                      <option value="a4">A4 (Standard)</option>
                      <option value="letter">Letter</option>
                      <option value="legal">Legal</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Orientation</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button 
                        className={`py-2 px-3 text-xs rounded-lg border font-medium transition-all ${config.orientation === 'p' ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-gray-200 text-gray-500'}`}
                        onClick={() => setConfig({...config, orientation: 'p'})}
                      >
                        Portrait
                      </button>
                      <button 
                        className={`py-2 px-3 text-xs rounded-lg border font-medium transition-all ${config.orientation === 'l' ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-gray-200 text-gray-500'}`}
                        onClick={() => setConfig({...config, orientation: 'l'})}
                      >
                        Landscape
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Margin ({config.margin}mm)</label>
                    <input 
                      type="range" 
                      min="0" 
                      max="50" 
                      step="5"
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                      value={config.margin}
                      onChange={(e) => setConfig({...config, margin: parseInt(e.target.value)})}
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 bg-indigo-50 rounded-xl border border-indigo-100">
                    <div className="flex items-center gap-2">
                      <Sparkles size={16} className="text-indigo-600" />
                      <span className="text-sm font-medium text-indigo-900">AI Summary Page</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={config.includeSummary}
                        onChange={() => setConfig({...config, includeSummary: !config.includeSummary})}
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                    </label>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-gray-100 space-y-3">
                  <Button 
                    className="w-full h-12 shadow-lg shadow-indigo-200"
                    onClick={handleGeneratePdf}
                    isLoading={isProcessing}
                    disabled={images.length === 0}
                  >
                    <Download size={18} />
                    Generate PDF
                  </Button>
                  <p className="text-[10px] text-center text-gray-400 uppercase tracking-widest font-bold">
                    Encrypted & Private
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Floating Bottom Nav for Mobile */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-white/80 backdrop-blur-md border border-white/20 shadow-2xl rounded-2xl px-6 py-3 flex items-center gap-6 sm:hidden z-40">
        <button onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center gap-1">
          <Plus size={20} className="text-indigo-600" />
          <span className="text-[10px] font-bold text-gray-500">Add</span>
        </button>
        <button onClick={runAnalysis} className="flex flex-col items-center gap-1">
          <Sparkles size={20} className="text-amber-500" />
          <span className="text-[10px] font-bold text-gray-500">AI</span>
        </button>
        <button onClick={handleGeneratePdf} className="flex flex-col items-center gap-1">
          <Download size={20} className="text-green-600" />
          <span className="text-[10px] font-bold text-gray-500">Export</span>
        </button>
      </div>
    </div>
  );
};

export default App;
