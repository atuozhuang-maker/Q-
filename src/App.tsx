import React, { useState, useRef } from 'react';
import { Upload, Image as ImageIcon, Loader2, Download, Sparkles, RefreshCw, Heart } from 'lucide-react';
import { analyzeImage, generateEmoji } from './services/gemini';
import { motion, AnimatePresence } from 'motion/react';

const EMOTIONS = [
  { id: 'happy', prompt: 'Happy and laughing joyfully, big smile', label: '开心' },
  { id: 'sad', prompt: 'Sad and crying with big tears', label: '大哭' },
  { id: 'angry', prompt: 'Angry and pouting with crossed arms', label: '生气' },
  { id: 'shocked', prompt: 'Shocked and surprised with wide eyes', label: '震惊' },
  { id: 'love', prompt: 'In love with heart eyes', label: '比心' },
  { id: 'cool', prompt: 'Cool wearing sunglasses, confident', label: '耍酷' },
  { id: 'confused', prompt: 'Confused with a question mark over head', label: '疑惑' },
  { id: 'thumbsup', prompt: 'Giving a big thumbs up, approving', label: '点赞' },
  { id: 'sleepy', prompt: 'Sleepy and yawning with a sleep bubble', label: '犯困' }
];

export default function App() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [generatedEmojis, setGeneratedEmojis] = useState<{id: string, url: string, label: string}[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setSelectedImage(base64);
      setGeneratedEmojis([]);
    };
    reader.readAsDataURL(file);
  };

  const generateEmojis = async () => {
    if (!selectedImage) return;
    
    setIsProcessing(true);
    setGeneratedEmojis([]);
    
    try {
      setProgressText('正在提取你的可爱特征... ✨');
      
      // Extract base64 data and mime type
      const match = selectedImage.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
      if (!match) throw new Error('Invalid image format');
      
      const mimeType = match[1];
      const base64Data = match[2];
      
      const description = await analyzeImage(base64Data, mimeType);
      console.log("Character Description:", description);
      
      const newEmojis: {id: string, url: string, label: string}[] = [];
      
      // Generate emojis in small batches to avoid rate limits
      for (let i = 0; i < EMOTIONS.length; i += 3) {
        const batch = EMOTIONS.slice(i, i + 3);
        setProgressText(`正在施展魔法画画中 (${i + 1}-${Math.min(i + 3, EMOTIONS.length)}/9)... 🎨`);
        
        const batchPromises = batch.map(async (emotion) => {
          try {
            const url = await generateEmoji(description, emotion.prompt);
            return { id: emotion.id, url, label: emotion.label };
          } catch (err) {
            console.error(`Failed to generate ${emotion.id}:`, err);
            return null;
          }
        });
        
        const results = await Promise.all(batchPromises);
        const validResults = results.filter(Boolean) as {id: string, url: string, label: string}[];
        
        newEmojis.push(...validResults);
        setGeneratedEmojis([...newEmojis]);
      }
      
      setProgressText('生成完成！ 🎉');
    } catch (error) {
      console.error('Error generating emojis:', error);
      setProgressText('生成失败，请重试 😢');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = async (url: string, label: string) => {
    try {
      const img = new window.Image();
      img.crossOrigin = "anonymous";
      img.src = url;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error("No canvas context");

      // Draw image
      ctx.drawImage(img, 0, 0);

      // Draw text
      const fontSize = Math.floor(img.width * 0.18);
      ctx.font = `${fontSize}px "ZCOOL KuaiLe", "Nunito", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      
      const x = img.width / 2;
      const y = img.height - (img.height * 0.05);

      // Text stroke (outline)
      ctx.lineWidth = fontSize * 0.25;
      ctx.strokeStyle = 'white';
      ctx.lineJoin = 'round';
      ctx.strokeText(label, x, y);

      // Text fill
      ctx.fillStyle = '#ec4899';
      ctx.fillText(label, x, y);

      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `chibi_emoji_${label}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      console.error("Failed to download image with text", err);
      const a = document.createElement('a');
      a.href = url;
      a.download = `chibi_emoji_${label}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  return (
    <div className="min-h-screen flex justify-center font-sans text-gray-800 selection:bg-pink-200">
      <div className="w-full max-w-md bg-white/90 backdrop-blur-xl min-h-screen shadow-2xl relative flex flex-col">
        {/* Header */}
        <header className="bg-gradient-to-r from-pink-400 to-purple-400 text-white pt-8 pb-6 px-6 rounded-b-[40px] shadow-lg relative z-10">
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-2xl font-cute tracking-wider text-center">🐱一键把你变成表情包🐶</h1>
          </div>
          <p className="text-center text-pink-100 text-sm mt-2 font-medium">定制你的专属可爱瞬间</p>
        </header>

        <main className="flex-1 overflow-y-auto p-5 space-y-6 pb-12">
          {/* Upload Section */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-[32px] p-6 shadow-sm border-2 border-pink-100 relative"
          >
            <div className="absolute -top-4 -right-2 bg-yellow-300 text-yellow-800 text-xs font-bold px-3 py-1 rounded-full transform rotate-12 shadow-sm">
              Step 1
            </div>
            <h2 className="text-lg font-cute text-pink-500 mb-4 flex items-center gap-2">
              <ImageIcon size={20} /> 上传美照
            </h2>
            
            <div 
              className={`border-4 border-dashed rounded-[24px] p-6 text-center cursor-pointer transition-all duration-300
                ${selectedImage ? 'border-pink-200 bg-pink-50' : 'border-pink-100 hover:border-pink-300 hover:bg-pink-50/50'}`}
              onClick={() => fileInputRef.current?.click()}
            >
              <input 
                type="file" 
                ref={fileInputRef}
                className="hidden" 
                accept="image/*"
                onChange={handleImageUpload}
              />
              
              {selectedImage ? (
                <div className="relative aspect-square w-full max-w-[180px] mx-auto rounded-2xl overflow-hidden shadow-md group">
                  <img src={selectedImage} alt="Selected" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                    <RefreshCw className="text-white" size={28} />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3 py-4">
                  <div className="w-16 h-16 bg-gradient-to-tr from-pink-100 to-purple-100 text-pink-500 rounded-full flex items-center justify-center shadow-inner">
                    <Upload size={28} />
                  </div>
                  <div>
                    <p className="font-bold text-gray-700">点击这里上传照片</p>
                    <p className="text-xs text-gray-400 mt-1">越清晰越好看哦~</p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>

          {/* Generate Button */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <button
              onClick={generateEmojis}
              disabled={!selectedImage || isProcessing}
              className={`w-full py-4 px-6 rounded-full font-cute text-xl flex items-center justify-center gap-2 transition-all duration-300
                ${!selectedImage 
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                  : isProcessing
                    ? 'bg-pink-100 text-pink-500 cursor-wait'
                    : 'bg-gradient-to-r from-pink-400 to-purple-400 hover:from-pink-500 hover:to-purple-500 text-white shadow-xl hover:shadow-pink-300/50 active:scale-95'
                }`}
            >
              {isProcessing ? (
                <>
                  <Loader2 size={24} className="animate-spin" />
                  <span className="text-base">{progressText}</span>
                </>
              ) : (
                <>
                  <Heart size={24} className="fill-current" />
                  一键生成可爱表情包！
                </>
              )}
            </button>
          </motion.div>

          {/* Results Section */}
          <div className="pt-4">
            <div className="flex items-center justify-between mb-4 px-2">
              <h2 className="text-lg font-cute text-gray-700">✨ 你的专属表情库</h2>
              {generatedEmojis.length > 0 && (
                <span className="text-xs font-bold text-pink-600 bg-pink-100 px-3 py-1 rounded-full">
                  {generatedEmojis.length} / 9
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <AnimatePresence>
                {generatedEmojis.map((emoji, index) => (
                  <motion.div
                    key={emoji.id}
                    initial={{ opacity: 0, scale: 0.5, rotate: -10 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 200, damping: 15, delay: (index % 3) * 0.1 }}
                    className="group relative aspect-square rounded-[24px] overflow-hidden bg-white border-4 border-pink-50 shadow-md hover:shadow-lg transition-all hover:-translate-y-1"
                  >
                    <img 
                      src={emoji.url} 
                      alt={emoji.label} 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    
                    {/* Visual Text Overlay */}
                    <div className="absolute inset-x-0 bottom-3 flex justify-center pointer-events-none">
                      <span 
                        className="text-pink-500 font-cute text-2xl sm:text-3xl"
                        style={{ 
                          textShadow: '3px 3px 0 #fff, -3px -3px 0 #fff, 3px -3px 0 #fff, -3px 3px 0 #fff, 0px 4px 8px rgba(0,0,0,0.15)'
                        }}
                      >
                        {emoji.label}
                      </span>
                    </div>

                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-3 backdrop-blur-sm">
                      <button 
                        onClick={() => handleDownload(emoji.url, emoji.label)}
                        className="bg-white text-pink-500 hover:bg-pink-50 w-12 h-12 rounded-full flex items-center justify-center shadow-lg transform active:scale-90 transition-all"
                      >
                        <Download size={20} />
                      </button>
                      <p className="text-white font-cute text-sm mt-2">下载表情</p>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              
              {/* Loading placeholders */}
              {isProcessing && Array.from({ length: 9 - generatedEmojis.length }).map((_, i) => (
                <motion.div
                  key={`skeleton-${i}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="aspect-square rounded-[24px] bg-pink-50/50 animate-pulse flex flex-col items-center justify-center border-4 border-white shadow-sm"
                >
                  <Loader2 size={28} className="text-pink-300 animate-spin mb-2" />
                  <span className="text-xs text-pink-300 font-cute">画画中...</span>
                </motion.div>
              ))}
            </div>
            
            {!selectedImage && generatedEmojis.length === 0 && (
              <div className="py-12 flex flex-col items-center justify-center text-pink-200">
                <ImageIcon size={64} className="mb-4 opacity-50" />
                <p className="font-cute text-lg">等待美照上传中...</p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
