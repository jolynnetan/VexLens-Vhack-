'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  ChevronLeft, 
  LogOut, 
  Globe,
  Type,
  Eye,
  AudioLines,
  Sparkles,
  MessageSquare,
  Trash2,
  CheckCircle2
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import translations from '@/lib/translations.json';

const DIALECT_OPTIONS = [
  // Standard
  { label: '🌐 Standard English', value: 'Standard', group: 'Standard' },

  // SEA-Lion powered — elderly-friendly regional dialects
  { label: '🇨🇳 Cantonese 廣東話', value: 'Cantonese', group: 'SEA-Lion' },
  { label: '🏠 Hokkien 福建話', value: 'Hokkien', group: 'SEA-Lion' },
  { label: '🏡 Hakka 客家話', value: 'Hakka', group: 'SEA-Lion' },
  { label: '🎋 Teochew 潮州話', value: 'Teochew', group: 'SEA-Lion' },
  { label: '🇸🇬 Singlish', value: 'Singlish', group: 'SEA-Lion' },
  { label: '🇲🇾 Manglish', value: 'Manglish', group: 'SEA-Lion' },

  // Gemini powered
  { label: '🇮🇳 Hinglish', value: 'Hinglish', group: 'Gemini' },
  { label: '🇮🇩 Bahasa Gaul', value: 'Bahasa Gaul', group: 'Gemini' },
];

const SEALION_DIALECTS = ['Cantonese', 'Hokkien', 'Hakka', 'Teochew', 'Singlish', 'Manglish'];

export default function SettingsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [language, setLanguage] = useState('English');
  const [dialect, setDialect] = useState('Standard');
  const [nationality, setNationality] = useState<string | null>(null);

  useEffect(() => {
    const savedNationality = localStorage.getItem('userNationality');
    const savedLanguage = localStorage.getItem('userLanguage') || 'English';
    const savedDialect = localStorage.getItem('userDialect') || 'Standard';
    
    if (savedNationality) setNationality(savedNationality);
    setLanguage(savedLanguage);
    setDialect(savedDialect);
  }, []);

  const handleLanguageChange = (val: string) => {
    setLanguage(val);
    localStorage.setItem('userLanguage', val);
    toast({
      title: "Language Updated",
      description: `App is now set to ${val}.`,
    });
  };

  const handleDialectChange = (val: string) => {
    setDialect(val);
    localStorage.setItem('userDialect', val);
    const isSEALion = SEALION_DIALECTS.includes(val);
    toast({
      title: `Dialect set to ${val}`,
      description: isSEALion
        ? '✨ Powered by SEA-Lion AI — optimised for elderly listeners'
        : val === 'Standard'
        ? 'Standard English voice will be used'
        : 'Powered by Gemini AI',
    });
  };

  const handleClearCache = () => {
    const keysToKeep = ['userName', 'userNationality', 'userLanguage', 'userDialect'];
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
      if (!keysToKeep.includes(key)) {
        localStorage.removeItem(key);
      }
    });
    toast({
      title: "Cache Cleared",
      description: "All stored images and temporary data have been deleted.",
      action: <CheckCircle2 className="w-4 h-4 text-green-500" />
    });
  };

  const t = (translations as any)[language] || translations.English;
  const currentDialect = DIALECT_OPTIONS.find(d => d.value === dialect);

  return (
    <main className="min-h-screen gradient-bg p-6">
      <header className="flex items-center justify-between mb-12">
        <Button variant="ghost" onClick={() => router.back()} className="p-0 h-auto hover:bg-transparent text-primary flex items-center gap-1 font-semibold">
          <ChevronLeft className="w-6 h-6" />
          <span>{t.back}</span>
        </Button>
        <h1 className="font-headline text-3xl font-bold text-primary">{t.settings}</h1>
        <div className="w-12" />
      </header>

      <div className="space-y-6 max-w-md mx-auto">

        {/* Voice Guidance */}
        <div className="flex items-center justify-between p-4 bg-white/40 backdrop-blur-md rounded-2xl border border-white/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              <AudioLines className="w-5 h-5" />
            </div>
            <span className="font-headline text-xl">{t.voice_guidance}</span>
          </div>
          <Switch defaultChecked />
        </div>

        {/* Language Selection */}
        <div className="p-4 bg-white/40 backdrop-blur-md rounded-2xl border border-white/50 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg text-primary">
                <Globe className="w-5 h-5" />
              </div>
              <span className="font-headline text-xl">{t.language}</span>
            </div>
            <Select value={language} onValueChange={handleLanguageChange}>
              <SelectTrigger className="w-[140px] bg-white/50 border-primary/20 rounded-xl font-bold text-primary">
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="English">🇬🇧 English</SelectItem>
                <SelectItem value="Chinese">🇨🇳 Chinese</SelectItem>
                <SelectItem value="Malay">🇲🇾 Malay</SelectItem>
                <SelectItem value="Tamil">🇮🇳 Tamil</SelectItem>
                <SelectItem value="Hindi">🇮🇳 Hindi</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Dialect Selection */}
        <div className="p-4 bg-white/40 backdrop-blur-md rounded-2xl border border-white/50 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg text-primary">
                <MessageSquare className="w-5 h-5" />
              </div>
              <span className="font-headline text-xl">{t.speech_dialect}</span>
            </div>
            <Select value={dialect} onValueChange={handleDialectChange}>
              <SelectTrigger className="w-[160px] bg-white/50 border-primary/20 rounded-xl font-bold text-primary">
                <SelectValue placeholder="Dialect" />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                {/* Standard */}
                <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  Standard
                </div>
                {DIALECT_OPTIONS.filter(d => d.group === 'Standard').map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}

                {/* SEA-Lion */}
                <div className="px-2 py-1 mt-1 text-[10px] font-bold text-violet-400 uppercase tracking-widest">
                  ✨ SEA-Lion · Elderly Friendly
                </div>
                {DIALECT_OPTIONS.filter(d => d.group === 'SEA-Lion').map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}

                {/* Gemini */}
                <div className="px-2 py-1 mt-1 text-[10px] font-bold text-blue-400 uppercase tracking-widest">
                  ⚡ Gemini
                </div>
                {DIALECT_OPTIONS.filter(d => d.group === 'Gemini').map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Badge showing which AI powers current dialect */}
          {dialect !== 'Standard' && (
            <div className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold animate-in fade-in duration-300 ${
              SEALION_DIALECTS.includes(dialect)
                ? 'bg-violet-50 text-violet-600 border border-violet-200'
                : 'bg-blue-50 text-blue-600 border border-blue-200'
            }`}>
              <Sparkles className="w-3 h-3" />
              {SEALION_DIALECTS.includes(dialect)
                ? `SEA-Lion AI · Optimised for elderly ${dialect} speakers`
                : `Gemini AI · ${dialect} dialect`
              }
            </div>
          )}
        </div>

        {/* Data Management */}
        <div className="p-4 bg-white/40 backdrop-blur-md rounded-2xl border border-white/50">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg text-primary">
                <Trash2 className="w-5 h-5" />
              </div>
              <span className="font-headline text-xl">{t.clear_images}</span>
            </div>
            <Button variant="outline" size="sm" onClick={handleClearCache} className="rounded-xl border-primary/20 bg-white/50 text-xs font-bold uppercase tracking-widest">
              {t.delete_all}
            </Button>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 bg-white/40 backdrop-blur-md rounded-2xl border border-white/50">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg text-primary">
                <Type className="w-5 h-5" />
              </div>
              <span className="font-headline text-xl">{t.large_text}</span>
            </div>
            <Switch />
          </div>

          <div className="flex items-center justify-between p-4 bg-white/40 backdrop-blur-md rounded-2xl border border-white/50">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg text-primary">
                <Eye className="w-5 h-5" />
              </div>
              <span className="font-headline text-xl">{t.high_contrast}</span>
            </div>
            <Switch />
          </div>
        </div>

        <Button 
          variant="destructive" 
          onClick={() => {
            localStorage.clear();
            router.push('/');
          }}
          className="w-full h-14 rounded-2xl font-headline text-xl shadow-lg shadow-destructive/10 mt-8"
        >
          <LogOut className="w-5 h-5 mr-2" />
          {t.logout}
        </Button>

      </div>
    </main>
  );
}
