'use client';

import React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { ChevronLeft } from 'lucide-react';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isImpaired = searchParams.get('mode') === 'impaired';
  const logo = PlaceHolderImages.find(img => img.id === 'hero-illustration');

  return (
    <main className={`min-h-screen gradient-bg flex flex-col items-center p-6 pt-12 ${isImpaired ? 'visually-impaired' : ''}`}>
      <div className="max-w-md w-full relative z-10 flex flex-col h-full">
        <header className="flex items-center mb-12">
          <Button variant="ghost" onClick={() => router.back()} className="p-0 h-auto hover:bg-transparent text-primary flex items-center gap-1 font-semibold">
            <ChevronLeft className="w-6 h-6" />
            <span>Back</span>
          </Button>
        </header>

        <div className="space-y-12 flex-1">
          <div className="text-center flex flex-col items-center space-y-4">
            {logo && (
              <div className="relative w-48 h-32 mb-4 flex items-center justify-center overflow-hidden">
                <Image 
                  src={logo.imageUrl} 
                  alt={logo.description} 
                  fill
                  className="object-contain drop-shadow-xl animate-in fade-in zoom-in duration-500"
                  data-ai-hint={logo.imageHint}
                  priority
                />
              </div>
            )}
            <div>
              <p className="font-body text-sm font-medium opacity-80 uppercase tracking-widest text-primary">VoxLens</p>
              <h2 className="font-headline text-3xl text-foreground/90 mt-1">Login to continue:</h2>
            </div>
          </div>

          <div className="grid gap-6">
            <Button 
              variant="outline"
              onClick={() => router.push('/verify?type=ic')}
              className="w-full h-20 text-xl font-headline bg-white/50 backdrop-blur-md border-2 border-white/30 hover:bg-white/70 shadow-md rounded-2xl transition-all"
            >
              Login with Malaysia IC
            </Button>
            <Button 
              variant="outline"
              onClick={() => router.push('/verify?type=passport')}
              className="w-full h-20 text-xl font-headline bg-white/50 backdrop-blur-md border-2 border-white/30 hover:bg-white/70 shadow-md rounded-2xl transition-all"
            >
              Login with Passport
            </Button>
          </div>
        </div>

        <div className="mt-12 text-center text-xs opacity-50 font-body">
          Secure Identity Verification System
        </div>
      </div>
    </main>
  );
}
