'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export default function Home() {
  const logo = PlaceHolderImages.find(img => img.id === 'hero-illustration');

  return (
    <main className="min-h-screen gradient-bg flex flex-col items-center justify-center p-6 sm:p-12 relative overflow-hidden text-center">
      <div className="max-w-md w-full space-y-8 z-10 flex flex-col items-center">
        <div className="flex flex-col items-center text-center">
          {logo && (
            <div className="relative w-64 h-40 mb-2 flex items-center justify-center overflow-hidden">
              <Image 
                src={logo.imageUrl} 
                alt={logo.description} 
                fill
                className="object-contain drop-shadow-2xl animate-in fade-in zoom-in duration-700"
                data-ai-hint={logo.imageHint}
                priority
              />
            </div>
          )}
          <h1 className="font-headline text-5xl sm:text-6xl text-primary font-bold tracking-tight">
            VoxLens
          </h1>
          <p className="font-body text-foreground/80 font-medium mt-2">
            Making Government Documents Accessible
          </p>
        </div>

        <div className="space-y-6 pt-8 w-full">
          <p className="font-headline text-2xl text-foreground/90">
            Choose Your Mode:
          </p>
          <div className="grid gap-4">
            <Link href="/login" passHref className="w-full">
              <Button 
                size="lg" 
                className="w-full h-16 text-xl font-headline bg-white text-primary hover:bg-white/90 shadow-lg rounded-2xl transition-all hover:scale-105 active:scale-95"
              >
                Standard Mode
              </Button>
            </Link>
            <Link href="/login?mode=impaired" passHref className="w-full">
              <Button 
                size="lg" 
                className="w-full h-16 text-xl font-headline bg-[#B1EAF0] text-primary hover:bg-[#A1DAE0] shadow-lg rounded-2xl transition-all hover:scale-105 active:scale-95"
              >
                Visually Impaired Mode
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Background decorative elements */}
      <div className="absolute top-[-10%] left-[-10%] w-64 h-64 bg-primary/10 rounded-full blur-3xl" />
      <div className="absolute bottom-[-10%] right-[-10%] w-64 h-64 bg-accent/20 rounded-full blur-3xl" />
    </main>
  );
}
