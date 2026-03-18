
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { 
  Scan, 
  Upload, 
  Bot, 
  Bell, 
  FileText, 
  Settings, 
  LogOut,
  ChevronRight,
  UserCircle
} from 'lucide-react';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import translations from '@/lib/translations.json';

export default function DashboardPage() {
  const [name, setName] = useState('Guest');
  const [lang, setLang] = useState('English');
  const [pendingCount, setPendingCount] = useState(0);
  const logo = PlaceHolderImages.find(img => img.id === 'hero-illustration');

  useEffect(() => {
    const savedName = localStorage.getItem('userName');
    const savedLang = localStorage.getItem('userLanguage') || 'English';
    const savedReminders = JSON.parse(localStorage.getItem('userReminders') || '[]');
    
    setLang(savedLang);
    
    // Calculate actual pending reminders
    const count = savedReminders.filter((r: any) => r.status === 'pending').length;
    setPendingCount(count);

    if (savedName) {
      const cleanName = savedName.split(' ')[0].replace(/[^a-zA-Z]/g, '');
      setName(cleanName || 'User');
    }
  }, []);

  const t = (translations as any)[lang] || translations.English;

  return (
    <main className="min-h-screen gradient-bg p-6 pb-24">
      <header className="flex justify-between items-center mb-12">
        <div className="w-12 h-12 bg-white/40 rounded-full flex items-center justify-center border border-white/50 shadow-inner overflow-hidden">
          {logo && (
            <Image 
              src={logo.imageUrl} 
              alt="Logo" 
              width={40} 
              height={27} 
              className="object-contain"
              data-ai-hint={logo.imageHint}
            />
          )}
        </div>
        <div className="flex gap-2">
           <Link href="/settings" passHref>
            <Button size="icon" variant="ghost" className="rounded-full bg-white/20 hover:bg-white/40">
              <Settings className="w-6 h-6" />
            </Button>
           </Link>
           <Link href="/" passHref>
            <Button size="icon" variant="ghost" className="rounded-full bg-white/20 text-destructive hover:bg-destructive/10">
              <LogOut className="w-6 h-6" />
            </Button>
           </Link>
        </div>
      </header>

      <section className="mb-12">
        <div className="flex items-center gap-2 mb-2">
          <UserCircle className="w-5 h-5 text-primary opacity-50" />
          <p className="font-body text-[10px] font-bold text-primary uppercase tracking-widest">VoxLens Verified</p>
        </div>
        <h1 className="font-headline text-5xl mb-3 font-bold tracking-tight">{t.welcome}, {name}</h1>
        <p className="font-body text-foreground/70 text-lg">{t.dashboard_subtitle}</p>
      </section>

      <div className="grid grid-cols-2 gap-5 mb-10">
        <Link href="/scan" className="col-span-1">
          <Card className="aspect-square p-6 flex flex-col items-center justify-center text-center gap-4 hover:bg-white/95 transition-all rounded-[2.5rem] shadow-xl border-white/50 bg-white/70 backdrop-blur-sm group hover:scale-105 active:scale-95">
            <div className="w-16 h-16 bg-primary/10 rounded-3xl flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors">
              <Scan className="w-8 h-8" />
            </div>
            <span className="font-headline text-xl font-bold">{t.scan_doc}</span>
          </Card>
        </Link>
        <Link href="/upload" className="col-span-1">
          <Card className="aspect-square p-6 flex flex-col items-center justify-center text-center gap-4 hover:bg-white/95 transition-all rounded-[2.5rem] shadow-xl border-white/50 bg-white/70 backdrop-blur-sm group hover:scale-105 active:scale-95">
            <div className="w-16 h-16 bg-accent/20 rounded-3xl flex items-center justify-center text-primary group-hover:bg-accent group-hover:text-primary transition-colors">
              <Upload className="w-8 h-8" />
            </div>
            <span className="font-headline text-xl font-bold">{t.upload}</span>
          </Card>
        </Link>
      </div>

      <div className="space-y-4">
        <Link href="/ai-bot" passHref>
          <Card className="p-6 flex items-center gap-4 hover:bg-white/95 transition-all rounded-3xl shadow-lg border-white/50 bg-white/70 backdrop-blur-sm hover:scale-[1.02] active:scale-95">
            <div className="w-14 h-14 bg-primary text-white rounded-2xl flex items-center justify-center shadow-lg">
              <Bot className="w-7 h-7" />
            </div>
            <div className="flex-1">
              <h3 className="font-headline text-2xl font-bold">{t.ai_assistant}</h3>
              <p className="font-body text-xs text-muted-foreground font-medium">{t.ask_about_docs}</p>
            </div>
            <ChevronRight className="w-6 h-6 opacity-30" />
          </Card>
        </Link>

        <Link href="/reminders" passHref>
          <Card className="p-6 flex items-center gap-4 hover:bg-white/95 transition-all rounded-3xl shadow-lg border-white/50 bg-white/70 backdrop-blur-sm hover:scale-[1.02] active:scale-95">
            <div className="w-14 h-14 bg-accent text-primary rounded-2xl flex items-center justify-center shadow-lg">
              <Bell className="w-7 h-7" />
            </div>
            <div className="flex-1">
              <h3 className="font-headline text-2xl font-bold">{t.reminders}</h3>
              <p className="font-body text-xs text-muted-foreground font-medium">{t.never_miss_deadline}</p>
            </div>
            {pendingCount > 0 && (
              <div className="bg-primary text-white text-[10px] px-3 py-1 rounded-full font-bold shadow-md animate-in fade-in zoom-in">
                {pendingCount} NEW
              </div>
            )}
            <ChevronRight className="w-6 h-6 opacity-30" />
          </Card>
        </Link>

        <Link href="/reports" passHref>
          <Card className="p-6 flex items-center gap-4 hover:bg-white/95 transition-all rounded-3xl shadow-lg border-white/50 bg-white/70 backdrop-blur-sm hover:scale-[1.02] active:scale-95">
            <div className="w-14 h-14 bg-white/80 rounded-2xl flex items-center justify-center text-primary border border-primary/10 shadow-lg">
              <FileText className="w-7 h-7" />
            </div>
            <div className="flex-1">
              <h3 className="font-headline text-2xl font-bold">{t.user_report}</h3>
              <p className="font-body text-xs text-muted-foreground font-medium">{t.analyze_history}</p>
            </div>
            <ChevronRight className="w-6 h-6 opacity-30" />
          </Card>
        </Link>
      </div>
    </main>
  );
}
