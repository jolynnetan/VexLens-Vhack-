
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ChevronLeft, Camera, RefreshCw, ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { incrementStat } from '@/lib/stats-service';

export default function ScanPage() {
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    const getCameraPermission = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            facingMode: 'environment',
            width: { ideal: 1280 },
            height: { ideal: 720 }
          } 
        });
        setHasCameraPermission(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (error) {
        console.error('Error accessing camera:', error);
        setHasCameraPermission(false);
        toast({
          variant: 'destructive',
          title: 'Camera Access Denied',
          description: 'Please enable camera permissions in your browser settings to use the scanner.',
        });
      }
    };

    if (!capturedImage) {
      getCameraPermission();
    }

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
        tracks.forEach(track => track.stop());
      }
    };
  }, [capturedImage, toast]);

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const context = canvas.getContext('2d');
      if (context) {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setCapturedImage(dataUrl);
        
        if (video.srcObject) {
          const tracks = (video.srcObject as MediaStream).getTracks();
          tracks.forEach(track => track.stop());
        }
      }
    }
  };

  const handleContinue = () => {
    if (capturedImage) {
      setIsProcessing(true);
      
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1000; 
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxDim) {
            height *= maxDim / width;
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width *= maxDim / height;
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const optimizedUrl = canvas.toDataURL('image/jpeg', 0.6);
          try {
            localStorage.setItem('lastScannedImage', optimizedUrl);
            incrementStat('scans');
            router.push('/document/details');
          } catch (e) {
            toast({
              variant: 'destructive',
              title: 'Storage Full',
              description: 'Please clear your browser cache in Settings.',
            });
            setIsProcessing(false);
          }
        }
      };
      img.src = capturedImage;
    }
  };

  const handleRetake = () => {
    setCapturedImage(null);
  };

  return (
    <main className="min-h-screen bg-[#BFCAFF] p-6 flex flex-col">
      <header className="flex items-center justify-between mb-8">
        <Button variant="ghost" onClick={() => router.back()} className="p-0 h-auto hover:bg-transparent text-primary flex items-center gap-1 font-semibold">
          <ChevronLeft className="w-6 h-6" />
          <span>Back</span>
        </Button>
        <div className="flex flex-col items-center">
          <h1 className="font-headline text-2xl font-bold">Smart Scanner</h1>
          <p className="text-[8px] font-bold text-primary uppercase tracking-widest flex items-center gap-1">
            <Sparkles className="w-2 h-2" /> Gemini AI Powered
          </p>
        </div>
        <div className="w-12" />
      </header>

      <div className="flex-1 flex flex-col items-center gap-8 max-w-md mx-auto w-full">
        <div className="relative w-full aspect-[3/4] bg-black rounded-3xl overflow-hidden shadow-2xl border-4 border-white/20">
          <video 
            ref={videoRef} 
            className={`w-full h-full object-cover ${capturedImage ? 'hidden' : 'block'}`} 
            autoPlay 
            muted 
            playsInline
          />
          {capturedImage && <img src={capturedImage} alt="Captured" className="w-full h-full object-contain bg-white" />}
          <canvas ref={canvasRef} className="hidden" />
          {!capturedImage && hasCameraPermission === false && (
            <div className="absolute inset-0 flex items-center justify-center p-6 bg-slate-900/80">
              <Alert variant="destructive">
                <AlertTitle>Camera Access Required</AlertTitle>
                <AlertDescription>Please allow camera access to scan documents.</AlertDescription>
              </Alert>
            </div>
          )}
        </div>

        {!capturedImage ? (
          <div className="text-center space-y-8">
            <p className="font-headline text-lg text-slate-700">Align document within the frame</p>
            <button 
              onClick={handleCapture}
              disabled={hasCameraPermission !== true}
              className="w-20 h-20 bg-white border-4 border-primary/20 rounded-full shadow-lg flex items-center justify-center hover:scale-110 active:scale-95 transition-all mx-auto disabled:opacity-50"
            >
              <div className="w-14 h-14 border-2 border-primary/50 rounded-full bg-primary/10 flex items-center justify-center">
                <Camera className="w-6 h-6 text-primary" />
              </div>
            </button>
          </div>
        ) : (
          <div className="w-full space-y-4">
            <p className="text-center font-headline text-lg text-primary font-bold">Document Captured</p>
            <div className="flex gap-4">
              <Button variant="outline" onClick={handleRetake} disabled={isProcessing} className="flex-1 h-16 rounded-2xl font-headline text-lg bg-white/30 border-2">
                <RefreshCw className="mr-2 h-5 w-5" /> Retake
              </Button>
              <Button onClick={handleContinue} disabled={isProcessing} className="flex-1 h-16 rounded-2xl font-headline text-lg bg-primary text-white shadow-xl hover:bg-primary/90">
                {isProcessing ? <Loader2 className="animate-spin" /> : <>Analyze with AI <ArrowRight className="ml-2 h-5 w-5" /></>}
              </Button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
