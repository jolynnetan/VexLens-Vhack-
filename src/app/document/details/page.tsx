'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { 
  ChevronLeft, Volume2, VolumeX, Bot, Sparkles,
  Loader2, Bell, Languages, CheckCircle, FileText
} from 'lucide-react';
import { extractDocumentInformation, type DocumentInformationExtractionOutput } from '@/ai/flows/ai-document-information-extraction';
import { documentTextToSpeech } from '@/ai/flows/document-text-to-speech-flow';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/hooks/use-language';
import { incrementStat } from '@/lib/stats-service';

const LANGUAGES = [
  { label: '🇬🇧 English', value: 'English' },
  { label: '🇲🇾 Malay', value: 'Malay' },
  { label: '🇨🇳 Chinese', value: 'Chinese' },
  { label: '🇮🇳 Tamil', value: 'Tamil' },
  { label: '🇪🇸 Spanish', value: 'Spanish' },
  { label: '🇮🇳 Hindi', value: 'Hindi' },
];

export default function DocumentDetailsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { lang: appLang, t } = useLanguage();
  const [isExtracting, setIsExtracting] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioReady, setAudioReady] = useState(false); // ✅ tracks if audio is cached
  const [docData, setDocData] = useState<DocumentInformationExtractionOutput | null>(null);
  const [targetLang, setTargetLang] = useState('English');
  const [dialect, setDialect] = useState('Standard');
  const [showLangPicker, setShowLangPicker] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const performExtraction = useCallback(async (lang: string) => {
    setIsExtracting(true);
    const imageData = localStorage.getItem('lastScannedImage');
    if (!imageData) {
      setIsExtracting(false);
      router.push('/dashboard');
      return;
    }
    try {
      const res = await extractDocumentInformation({ 
        photoDataUri: imageData,
        targetLanguage: lang,
      });
      if (res) {
        setDocData(res);
        localStorage.setItem('lastDocSummary', res.summary);
        localStorage.setItem('lastDocFullText', res.fullOcrText);
        localStorage.setItem('lastDocActions', JSON.stringify(res.requiredActions));
      } else {
        throw new Error('No data returned from analysis.');
      }
    } catch (e: any) {
      console.error(e);
      toast({ 
        variant: 'destructive',
        title: t.finished_analysis,
        description: e.message || 'AI could not process the document. Please try a clearer photo.',
      });
    } finally {
      setIsExtracting(false);
    }
  }, [toast, router, t]);

  useEffect(() => {
    const savedDialect = localStorage.getItem('userDialect') || 'Standard';
    const savedLang = localStorage.getItem('userLanguage') || 'English';
    setDialect(savedDialect);
    setTargetLang(savedLang);
    performExtraction(savedLang);
    return () => { if (audioRef.current) audioRef.current.pause(); };
  }, [performExtraction]);

  const handleTranslate = (lang: string) => {
    setTargetLang(lang);
    localStorage.setItem('userLanguage', lang);
    incrementStat('translations');
    setShowLangPicker(false);

    // Clear cached audio — new language needs new audio
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      setAudioReady(false);
      setIsPlaying(false);
    }

    performExtraction(lang);
  };

  const handleListen = async () => {
    // ── Stop if currently playing ──
    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
      return;
    }

    // ── Replay cached audio (second tap — browser allows this) ──
    if (audioRef.current && audioReady) {
      try {
        await audioRef.current.play();
        setIsPlaying(true);
      } catch (e) {
        toast({ variant: 'destructive', title: 'Audio Error', description: 'Failed to play audio.' });
      }
      return;
    }

    // ── First time: fetch audio from API ──
    const textToSpeak = docData?.summary;
    if (!textToSpeak) return;

    setIsProcessing(true);
    try {
      const res = await documentTextToSpeech({ 
        documentText: textToSpeak,
        targetDialect: targetLang !== 'English' ? targetLang : dialect,
      });

      const audio = new Audio(res.audioDataUri);
      audioRef.current = audio;

      audio.onplay = () => { setIsPlaying(true); incrementStat('voiceUsage'); };
      audio.onended = () => setIsPlaying(false);
      audio.onerror = () => {
        setIsPlaying(false);
        setAudioReady(false);
        toast({ variant: 'destructive', title: 'Audio Error', description: 'Failed to play audio.' });
      };

      // ✅ Load audio first, then attempt play
      audio.load();
      setAudioReady(true);

      await audio.play().catch((e: any) => {
        // Browser blocked autoplay — audio is cached, next tap will work
        console.warn('Autoplay blocked, audio cached for next tap:', e);
        setIsPlaying(false);
        toast({
          title: '🔊 Tap Again to Listen',
          description: 'Browser requires a second tap to play audio.',
        });
      });

    } catch (e) {
      toast({ variant: 'destructive', title: 'Audio Error', description: 'Failed to generate speech.' });
      setAudioReady(false);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSetReminder = () => {
    if (!docData) return;
    const existing = JSON.parse(localStorage.getItem('userReminders') || '[]');
    const newReminder = {
      id: Math.random().toString(36).substr(2, 9),
      title: `${docData.documentType} from ${docData.sender}`,
      date: docData.deadlines[0] || new Date().toISOString().split('T')[0],
      status: 'pending',
    };
    localStorage.setItem('userReminders', JSON.stringify([newReminder, ...existing]));
    toast({ title: t.add_to_reminders, description: t.never_miss_deadline });
    router.push('/reminders');
  };

  if (isExtracting) {
    return (
      <main className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center">
        <div className="space-y-6">
          <div className="relative w-32 h-32 mx-auto">
            <Loader2 className="w-full h-full text-primary animate-spin opacity-20" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Sparkles className="w-12 h-12 text-primary animate-pulse" />
            </div>
          </div>
          <h2 className="font-headline text-3xl font-bold text-slate-800">
            {t.finished_analysis}...
          </h2>
          <p className="font-body text-slate-500 animate-pulse italic">
            Gemini {t.ai_summary.toLowerCase()}...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white flex flex-col items-center">
      <div className="w-full max-w-md flex flex-col min-h-screen p-8">
        <header className="mb-8">
          <Button
            variant="ghost"
            onClick={() => router.push('/dashboard')}
            className="p-0 h-12 w-12 rounded-full border shadow-sm flex items-center justify-center hover:bg-slate-100"
          >
            <ChevronLeft className="w-6 h-6 text-slate-600" />
          </Button>
        </header>

        <section className="flex-1 flex flex-col items-center">
          <h1 className="font-headline text-4xl font-bold text-slate-900 mb-8 text-center">
            {t.ocr_results}
          </h1>

          {docData ? (
            <div className="w-full space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">

              {/* Summary Card */}
              <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-200">
                <div className="flex items-center gap-2 mb-4 text-primary">
                  <Sparkles className="w-5 h-5" />
                  <h2 className="font-headline text-xl font-bold">{t.ai_summary}</h2>
                </div>
                <div className="font-body text-lg leading-relaxed text-slate-700 space-y-4">
                  <p>Sender: <span className="font-bold text-slate-900">{docData.sender}</span></p>
                  <p>Type: <span className="font-bold text-slate-900">{docData.documentType}</span></p>
                  <div className="p-4 bg-white rounded-2xl border border-slate-100 italic">
                    {docData.summary}
                  </div>
                </div>
              </div>

              {/* Required Actions */}
              {docData.requiredActions.length > 0 && (
                <div className="space-y-4">
                  <h3 className="font-headline text-xl font-bold text-slate-800">
                    {t.guidance_what_to_do}
                  </h3>
                  <div className="space-y-3">
                    {docData.requiredActions.map((action, i) => (
                      <div key={i} className="flex gap-3 bg-white border border-slate-100 p-4 rounded-2xl shadow-sm">
                        <CheckCircle className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                        <p className="text-sm font-body text-slate-600 leading-snug">{action}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-4 w-full pt-4 pb-12">

                {/* Translate Button */}
                <Button
                  onClick={() => setShowLangPicker(prev => !prev)}
                  className="h-16 rounded-full bg-slate-200 text-slate-900 hover:bg-slate-300 text-xl font-headline transition-all"
                >
                  <Languages className="w-5 h-5 mr-3 opacity-50" />
                  {t.language} · {LANGUAGES.find(l => l.value === targetLang)?.label ?? targetLang}
                </Button>

                {/* Inline language grid */}
                {showLangPicker && (
                  <div className="grid grid-cols-2 gap-2 animate-in fade-in slide-in-from-top-2 duration-200">
                    {LANGUAGES.map(lang => (
                      <button
                        key={lang.value}
                        onClick={() => handleTranslate(lang.value)}
                        className={`h-12 rounded-2xl text-sm font-bold font-body transition-all border ${
                          targetLang === lang.value
                            ? 'bg-primary text-white border-primary shadow-md'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {lang.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Listen Button */}
                <Button
                  onClick={handleListen}
                  disabled={isProcessing}
                  className={`h-16 rounded-full text-xl font-headline transition-all ${
                    isPlaying
                      ? 'bg-red-100 text-red-600 hover:bg-red-200 border border-red-200'
                      : audioReady && !isPlaying
                      ? 'bg-green-100 text-green-700 hover:bg-green-200 border border-green-200'
                      : 'bg-slate-200 text-slate-900 hover:bg-slate-300'
                  }`}
                >
                  {isProcessing ? (
                    <><Loader2 className="w-5 h-5 mr-3 animate-spin" /> {t.voice_guidance}...</>
                  ) : isPlaying ? (
                    <><VolumeX className="w-5 h-5 mr-3" /> {t.voice_guidance} ✕</>
                  ) : (
                    <>
                      <Volume2 className="w-5 h-5 mr-3 opacity-50" />
                      {/* ✅ Show "Tap to Play" if audio ready but blocked */}
                      {audioReady ? `▶ ${t.voice_guidance}` : t.voice_guidance}
                      <span className="ml-2 text-xs opacity-60 font-body">
                        ({targetLang !== 'English' ? targetLang : dialect !== 'Standard' ? dialect : 'English'})
                      </span>
                    </>
                  )}
                </Button>

                {/* Ask AI */}
                <Button
                  onClick={() => router.push('/ai-bot')}
                  className="h-16 rounded-full bg-primary text-white hover:bg-primary/90 text-xl font-headline transition-all shadow-lg"
                >
                  <Bot className="w-5 h-5 mr-3 opacity-50" /> {t.ai_assistant}
                </Button>

                {/* Reminder */}
                <Button
                  onClick={handleSetReminder}
                  className="h-16 rounded-full bg-slate-200 text-slate-900 hover:bg-slate-300 text-xl font-headline transition-all"
                >
                  <Bell className="w-5 h-5 mr-3 opacity-50" /> {t.add_to_reminders}
                </Button>

              </div>
            </div>
          ) : (
            <div className="text-center py-20 opacity-30">
              <FileText className="w-20 h-20 mx-auto mb-4" />
              <p>{t.original_document}</p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
