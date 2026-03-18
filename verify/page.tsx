'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  ChevronLeft, 
  User, 
  Globe, 
  CreditCard, 
  MapPin, 
  Calendar, 
  Camera,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  Loader2,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { verifyIdentity } from '@/ai/flows/identity-verification-flow';

function VerifyContent() {
  const [step, setStep] = useState<'camera' | 'preview' | 'processing' | 'review'>('camera');
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [scanAttempts, setScanAttempts] = useState(0);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const router = useRouter();
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const type = (searchParams.get('type') || 'IC').toUpperCase() as 'IC' | 'PASSPORT';
  const displayType = type === 'IC' ? 'Malaysia IC' : 'Passport';

  const [userData, setUserData] = useState({
    name: '',
    idNumber: '',
    nationality: type === 'IC' ? 'Malaysian' : '',
    address: '',
    birth: '',
    summary: ''
  });

  useEffect(() => {
    const getCameraPermission = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            facingMode: 'environment',
            width: { ideal: 1920 },
            height: { ideal: 1080 }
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
          description: 'Please enable camera permissions to verify your identity.',
        });
      }
    };

    if (step === 'camera') {
      getCameraPermission();
    }

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
        tracks.forEach(track => track.stop());
      }
    };
  }, [step, toast]);

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const context = canvas.getContext('2d');
      if (context) {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        setCapturedImage(dataUrl);
        setStep('preview');
        if (video.srcObject) {
          const tracks = (video.srcObject as MediaStream).getTracks();
          tracks.forEach(track => track.stop());
        }
      }
    }
  };

  const handleStartAIScan = async () => {
    if (!capturedImage) return;
    setStep('processing');

    try {
      const res = await verifyIdentity({ 
        photoDataUri: capturedImage, 
        documentType: type 
      });
      
      setUserData({
        name: res.name || '',
        idNumber: res.idNumber || '',
        nationality: res.nationality || (type === 'IC' ? 'Malaysian' : ''),
        address: res.address || '',
        birth: res.birth || '',
        summary: res.summary || ''
      });
      setStep('review');
      toast({
        title: 'OCR Successful',
        description: 'Personal information has been automatically extracted.',
      });
    } catch (e) {
      setScanAttempts(prev => prev + 1);
      toast({
        variant: 'destructive',
        title: 'Scan Error',
        description: 'Failed to extract data. You can try again or enter details manually.',
      });
      setStep('review');
    }
  };

  const handleConfirm = () => {
    localStorage.setItem('userNationality', userData.nationality);
    localStorage.setItem('userName', userData.name || 'VoxLens User');
    localStorage.setItem('userVerified', 'true');
    router.push('/dashboard');
  };

  if (step === 'processing') {
    return (
      <main className="min-h-screen gradient-bg flex flex-col items-center justify-center p-6 text-center">
        <div className="space-y-6">
          <div className="relative w-24 h-24 mx-auto">
            <Loader2 className="w-full h-full text-primary animate-spin opacity-20" />
            <Sparkles className="absolute inset-0 w-12 h-12 m-auto text-primary animate-pulse" />
          </div>
          <h2 className="font-headline text-3xl font-bold text-primary">AI Analyzing Scan...</h2>
          <p className="font-body text-foreground/60 max-w-xs mx-auto">
            Gemini is performing OCR to automatically fill your details.
          </p>
        </div>
      </main>
    );
  }

  if (step === 'camera' || step === 'preview') {
    return (
      <main className="min-h-screen bg-[#BFCAFF] p-6 flex flex-col">
        <header className="flex items-center justify-between mb-8">
          <Button variant="ghost" onClick={() => router.back()} className="p-0 h-auto hover:bg-transparent text-primary flex items-center gap-1 font-semibold">
            <ChevronLeft className="w-6 h-6" />
            <span>Back</span>
          </Button>
          <div className="flex flex-col items-center text-center">
            <h1 className="font-headline text-2xl font-bold">OCR Login</h1>
            <p className="text-[10px] font-bold text-primary uppercase tracking-widest">{displayType} Verification</p>
          </div>
          <div className="w-12" />
        </header>

        <div className="flex-1 flex flex-col items-center gap-8 max-w-md mx-auto w-full">
          <div className="relative w-full aspect-[3/4] bg-black rounded-3xl border-2 border-primary/20 overflow-hidden shadow-2xl">
            <video 
              ref={videoRef} 
              className={`w-full h-full object-cover ${step === 'preview' ? 'hidden' : 'block'}`} 
              autoPlay 
              muted 
              playsInline
            />
            
            {step === 'preview' && capturedImage && (
              <img 
                src={capturedImage} 
                alt="Captured" 
                className="w-full h-full object-contain bg-white" 
              />
            )}

            <canvas ref={canvasRef} className="hidden" />

            {step === 'camera' && hasCameraPermission === false && (
              <div className="absolute inset-0 flex items-center justify-center p-6 bg-slate-900/80">
                <Alert variant="destructive">
                  <AlertTitle>Camera Required</AlertTitle>
                  <AlertDescription>
                    Please enable camera access for automatic OCR extraction.
                  </AlertDescription>
                </Alert>
              </div>
            )}
          </div>

          {step === 'camera' ? (
            <div className="text-center space-y-8">
              <div className="space-y-2">
                <p className="font-headline text-lg">Align your {displayType} for OCR</p>
                <p className="text-xs text-muted-foreground font-body">Details will be extracted automatically</p>
              </div>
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
                <Button 
                  variant="outline" 
                  onClick={() => setStep('camera')} 
                  className="flex-1 h-16 rounded-2xl font-headline text-lg bg-white/30 border-2"
                >
                  <RefreshCw className="mr-2 h-5 w-5" /> Retake
                </Button>
                <Button 
                  onClick={handleStartAIScan}
                  className="flex-1 h-16 rounded-2xl font-headline text-lg bg-primary text-white shadow-xl hover:bg-primary/90"
                >
                  Start OCR <Sparkles className="ml-2 h-5 w-5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#BFCAFF] p-6 flex flex-col items-center pb-20">
      <div className="max-w-md w-full space-y-8 mt-12">
        <header className="flex items-center w-full">
          <Button variant="ghost" onClick={() => setStep('camera')} className="p-0 h-auto hover:bg-transparent text-primary flex items-center gap-1 font-semibold">
            <ChevronLeft className="w-6 h-6" />
            <span>Back</span>
          </Button>
          <h2 className="ml-4 font-headline text-3xl font-bold">Review Details</h2>
        </header>
        
        <Card className="p-8 space-y-6 shadow-2xl rounded-[2.5rem] min-h-[400px] border-none bg-white/95 backdrop-blur-sm relative overflow-hidden">
          <div className="flex items-center gap-2 mb-4 p-3 bg-primary/5 rounded-2xl border border-primary/10">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <span className="text-[10px] font-bold text-primary uppercase tracking-widest">OCR Verified Profile</span>
          </div>

          <div className="space-y-5">
            <div className="space-y-2">
              <Label className="text-[10px] uppercase font-body font-bold text-muted-foreground tracking-widest">Full Name</Label>
              <div className="relative">
                <Input 
                  value={userData.name} 
                  onChange={(e) => setUserData({...userData, name: e.target.value})}
                  placeholder="Extracted Name"
                  className="h-12 pl-10 rounded-xl border-primary/20 bg-white shadow-sm"
                />
                <User className="absolute left-3 top-3.5 w-4 h-4 text-muted-foreground" />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label className="text-[10px] uppercase font-body font-bold text-muted-foreground tracking-widest">
                {type === 'PASSPORT' ? 'Passport ID' : 'MyKad Number'}
              </Label>
              <div className="relative">
                <Input 
                  value={userData.idNumber} 
                  onChange={(e) => setUserData({...userData, idNumber: e.target.value})}
                  placeholder="Extracted ID"
                  className="h-12 pl-10 rounded-xl border-primary/20 bg-white shadow-sm"
                />
                <CreditCard className="absolute left-3 top-3.5 w-4 h-4 text-muted-foreground" />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] uppercase font-body font-bold text-muted-foreground tracking-widest">Nationality</Label>
              <div className="relative">
                <Input 
                  value={userData.nationality} 
                  onChange={(e) => setUserData({...userData, nationality: e.target.value})}
                  className="h-12 pl-10 rounded-xl border-primary/20 bg-white shadow-sm"
                />
                <Globe className="absolute left-3 top-3.5 w-4 h-4 text-muted-foreground" />
              </div>
            </div>

            {type === 'IC' ? (
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-body font-bold text-muted-foreground tracking-widest">Address</Label>
                <div className="relative">
                  <Input 
                    value={userData.address} 
                    onChange={(e) => setUserData({...userData, address: e.target.value})}
                    placeholder="Extracted Address"
                    className="h-12 pl-10 rounded-xl border-primary/20 bg-white shadow-sm"
                  />
                  <MapPin className="absolute left-3 top-3.5 w-4 h-4 text-muted-foreground" />
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <Label className="text-[10px] uppercase font-body font-bold text-muted-foreground tracking-widest">Birth Details</Label>
                <div className="relative">
                  <Input 
                    value={userData.birth} 
                    onChange={(e) => setUserData({...userData, birth: e.target.value})}
                    placeholder="Extracted Birth Info"
                    className="h-12 pl-10 rounded-xl border-primary/20 bg-white shadow-sm"
                  />
                  <Calendar className="absolute left-3 top-3.5 w-4 h-4 text-muted-foreground" />
                </div>
              </div>
            )}
          </div>
        </Card>

        <div className="flex gap-4 w-full">
          <Button 
            variant="outline" 
            onClick={() => setStep('camera')}
            className="flex-1 h-14 rounded-2xl font-headline text-lg bg-white/30 border-2 border-white/50 backdrop-blur-sm shadow-md"
          >
            Rescan
          </Button>
          <Button 
            onClick={handleConfirm} 
            className="flex-1 h-14 rounded-2xl font-headline text-lg bg-primary text-white shadow-xl hover:bg-primary/90 transition-all"
            disabled={!userData.name || !userData.idNumber}
          >
            Confirm & Login
          </Button>
        </div>
      </div>
    </main>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<div className="min-h-screen gradient-bg" />}>
      <VerifyContent />
    </Suspense>
  );
}
