
'use client';

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { ChevronLeft, Upload, X, Loader2, FileText, Sparkles, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { incrementStat } from '@/lib/stats-service';

export default function UploadPage() {
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [fileData, setFileData] = useState<{ url: string; type: string; name: string; size: number } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      const isImage = selectedFile.type.startsWith('image/');
      const isPDF = selectedFile.type === 'application/pdf';

      if (!isImage && !isPDF) {
        toast({ variant: 'destructive', title: 'Invalid file type', description: 'Please upload an image or a PDF.' });
        return;
      }

      if (selectedFile.size > 8 * 1024 * 1024) {
        toast({ variant: 'destructive', title: 'File too large', description: 'Please use files smaller than 8MB.' });
        return;
      }

      const reader = new FileReader();
      reader.onprogress = (data) => {
        if (data.lengthComputable) setProgress(Math.round((data.loaded / data.total) * 100));
      };
      reader.onloadend = () => {
        setFileData({ url: reader.result as string, type: selectedFile.type, name: selectedFile.name, size: selectedFile.size });
        setProgress(100);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleStartAnalysis = () => {
    if (!fileData) return;
    setIsProcessing(true);
    
    const optimizeAndStore = () => {
      if (fileData.type.startsWith('image/')) {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxDim = 1000; 
          let width = img.width;
          let height = img.height;
          if (width > height ? width > maxDim : height > maxDim) {
            const ratio = maxDim / (width > height ? width : height);
            width *= ratio;
            height *= ratio;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const optimizedUrl = canvas.toDataURL('image/jpeg', 0.6);
            try {
              localStorage.setItem('lastScannedImage', optimizedUrl);
              incrementStat('uploads');
              router.push('/document/details');
            } catch (err) {
              toast({ variant: 'destructive', title: 'Storage Error', description: 'File is too large for cache.' });
              setIsProcessing(false);
            }
          }
        };
        img.src = fileData.url;
      } else {
        try {
          localStorage.setItem('lastScannedImage', fileData.url);
          incrementStat('uploads');
          router.push('/document/details');
        } catch (e) {
          setIsProcessing(false);
          toast({ variant: 'destructive', title: 'Limit Reached', description: 'PDF too large for storage.' });
        }
      }
    };

    optimizeAndStore();
  };

  return (
    <main className="min-h-screen gradient-bg p-6 flex flex-col">
      <header className="flex items-center justify-between mb-8">
        <Button variant="ghost" onClick={() => router.back()} className="p-0 h-auto text-primary flex items-center gap-1 font-semibold" disabled={isProcessing}>
          <ChevronLeft className="w-6 h-6" />
          <span>Back</span>
        </Button>
        <div className="text-center">
          <h1 className="font-headline text-2xl font-bold">Upload Doc</h1>
          <p className="text-[8px] font-bold text-primary uppercase tracking-widest flex items-center justify-center gap-1">
            <Sparkles className="w-2 h-2" /> Gemini AI Analysis
          </p>
        </div>
        <div className="w-12" />
      </header>

      <div className="max-w-md mx-auto w-full flex-1 flex flex-col gap-6">
        {!fileData ? (
          <Card 
            className="flex-1 flex flex-col items-center justify-center p-10 border-2 border-dashed border-primary/30 bg-white/40 backdrop-blur-sm rounded-3xl cursor-pointer hover:bg-white/60 transition-all shadow-inner group"
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-6 text-primary group-hover:scale-110 transition-transform">
              <Upload className="w-10 h-10" />
            </div>
            <h2 className="font-headline text-2xl mb-2 text-slate-800">Select Document</h2>
            <p className="font-body text-sm text-center text-muted-foreground px-4">Browse images or PDF documents</p>
            <input type="file" ref={fileInputRef} className="hidden" accept="image/*,application/pdf" onChange={handleFileChange} />
          </Card>
        ) : (
          <div className="flex-1 flex flex-col gap-6">
            <Card className="relative overflow-hidden bg-white/60 backdrop-blur-sm rounded-3xl p-6 flex flex-col items-center justify-center min-h-[300px]">
              {fileData.type === 'application/pdf' ? (
                <div className="flex flex-col items-center gap-4">
                  <div className="w-24 h-24 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center shadow-lg"><FileText className="w-12 h-12" /></div>
                  <div className="text-center">
                    <p className="font-headline text-xl font-bold text-slate-700 truncate max-w-[250px] mb-1">{fileData.name}</p>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">PDF • {(fileData.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                </div>
              ) : (
                <img src={fileData.url} alt="Preview" className="max-h-[350px] w-auto object-contain rounded-xl shadow-md" />
              )}
              {!isProcessing && (
                <Button variant="destructive" size="icon" className="absolute top-4 right-4 rounded-full shadow-lg" onClick={() => setFileData(null)}>
                  <X className="w-4 h-4" />
                </Button>
              )}
            </Card>
            <Button onClick={handleStartAnalysis} disabled={isProcessing} className="w-full h-16 text-xl font-headline bg-primary text-white shadow-xl rounded-2xl hover:bg-primary/90">
              {isProcessing ? <Loader2 className="animate-spin" /> : <>Analyze with Gemini <Sparkles className="w-5 h-5" /></>}
            </Button>
          </div>
        )}
      </div>
    </main>
  );
}
