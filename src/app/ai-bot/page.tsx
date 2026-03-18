'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  ChevronLeft, Send, Mic, MicOff, Paperclip,
  User, Bot, Volume2, VolumeX, Loader2, FileText, Languages
} from 'lucide-react';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { conversationalAIAssistant } from '@/ai/flows/conversational-ai-assistant';
import { documentTextToSpeech } from '@/ai/flows/document-text-to-speech-flow';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/hooks/use-language';
import { PlaceHolderImages } from '@/lib/placeholder-images';

type Message = {
  role: 'user' | 'bot';
  text: string;
  speaking?: boolean;
  audioRef?: HTMLAudioElement | null;
  isPlaying?: boolean;
};

const LANGUAGES = [
  { label: '🇬🇧 English', value: 'English' },
  { label: '🇲🇾 Malay', value: 'Malay' },
  { label: '🇨🇳 Chinese', value: 'Chinese' },
  { label: '🇮🇳 Tamil', value: 'Tamil' },
  { label: '🇪🇸 Spanish', value: 'Spanish' },
  { label: '🇮🇳 Hindi', value: 'Hindi' },
];

const SEALION_DIALECTS = ['Cantonese', 'Hokkien', 'Hakka', 'Teochew', 'Singlish', 'Manglish'];

const BOT_UI: Record<string, {
  listening: string;
  askInDialect: string;
  askAnything: string;
  replyHint: string;
  docActive: string;
  voiceError: string;
  networkError: string;
  listenIn: string;
  langChanged: string;
  langChangedDesc: string;
  tapAgain: string;
  tapAgainDesc: string;
}> = {
  English: {
    listening: 'Listening...',
    askInDialect: 'Ask in',
    askAnything: 'Ask anything about the document...',
    replyHint: 'Ask in {dialect} · AI replies in {dialect}',
    docActive: 'Document Context Active',
    voiceError: 'Could not generate speech.',
    networkError: "Sorry, I'm having trouble connecting. Please try again.",
    listenIn: 'Listen in',
    langChanged: 'Language changed',
    langChangedDesc: 'AI will now reply in',
    tapAgain: 'Tap Again to Play',
    tapAgainDesc: 'Browser blocked autoplay. Tap the speaker again.',
  },
  Malay: {
    listening: 'Mendengar...',
    askInDialect: 'Tanya dalam',
    askAnything: 'Tanya apa sahaja tentang dokumen...',
    replyHint: 'Tanya dalam {dialect} · AI balas dalam {dialect}',
    docActive: 'Konteks Dokumen Aktif',
    voiceError: 'Tidak dapat menjana suara.',
    networkError: 'Maaf, saya mengalami masalah sambungan. Sila cuba lagi.',
    listenIn: 'Dengar dalam',
    langChanged: 'Bahasa ditukar',
    langChangedDesc: 'AI kini akan balas dalam',
    tapAgain: 'Ketik Lagi untuk Main',
    tapAgainDesc: 'Pelayar menyekat main automatik. Ketik pembesar suara lagi.',
  },
  Chinese: {
    listening: '聆听中...',
    askInDialect: '用以下方言提问',
    askAnything: '询问有关文件的任何问题...',
    replyHint: '用 {dialect} 提问 · AI 用 {dialect} 回答',
    docActive: '文件内容已激活',
    voiceError: '无法生成语音。',
    networkError: '抱歉，我连接遇到问题，请再试一次。',
    listenIn: '用以下方言收听',
    langChanged: '语言已更改',
    langChangedDesc: 'AI 现在将用以下语言回复',
    tapAgain: '再次点击播放',
    tapAgainDesc: '浏览器阻止了自动播放，请再次点击喇叭。',
  },
  Tamil: {
    listening: 'கேட்கிறது...',
    askInDialect: 'கேளுங்கள்',
    askAnything: 'ஆவணத்தைப் பற்றி எதையும் கேளுங்கள்...',
    replyHint: '{dialect} இல் கேளுங்கள் · AI {dialect} இல் பதிலளிக்கும்',
    docActive: 'ஆவண சூழல் செயலில் உள்ளது',
    voiceError: 'பேச்சு உருவாக்க முடியவில்லை.',
    networkError: 'மன்னிக்கவும், இணைப்பில் சிக்கல் உள்ளது. மீண்டும் முயற்சிக்கவும்.',
    listenIn: 'இல் கேளுங்கள்',
    langChanged: 'மொழி மாற்றப்பட்டது',
    langChangedDesc: 'AI இனி பதிலளிக்கும்',
    tapAgain: 'மீண்டும் தட்டவும்',
    tapAgainDesc: 'உலாவி தானியங்கி இயக்கத்தை தடுத்தது. மீண்டும் தட்டவும்.',
  },
  Hindi: {
    listening: 'सुन रहा है...',
    askInDialect: 'में पूछें',
    askAnything: 'दस्तावेज़ के बारे में कुछ भी पूछें...',
    replyHint: '{dialect} में पूछें · AI {dialect} में जवाब देगा',
    docActive: 'दस्तावेज़ संदर्भ सक्रिय',
    voiceError: 'भाषण उत्पन्न नहीं हो सका।',
    networkError: 'क्षमा करें, कनेक्शन में समस्या है। कृपया पुनः प्रयास करें।',
    listenIn: 'में सुनें',
    langChanged: 'भाषा बदली',
    langChangedDesc: 'AI अब जवाब देगा',
    tapAgain: 'फिर से टैप करें',
    tapAgainDesc: 'ब्राउज़र ने ऑटोप्ले ब्लॉक किया। स्पीकर फिर से टैप करें।',
  },
};

// ✅ Helper to safely play audio and handle autoplay block
async function safePlay(
  audio: HTMLAudioElement,
  onBlocked: () => void
): Promise<void> {
  try {
    audio.load();
    await audio.play();
  } catch (e: any) {
    if (e.name === 'NotAllowedError') {
      onBlocked();
    } else {
      throw e;
    }
  }
}

export default function AIBotPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { lang, t, changeLang } = useLanguage();
  const [query, setQuery] = useState('');
  const [dialect, setDialect] = useState('Standard');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [showLangSelect, setShowLangSelect] = useState(false);
  const recognitionRef = useRef<any>(null);
  const [docContext, setDocContext] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const logo = PlaceHolderImages.find(img => img.id === 'hero-illustration');

  const ui = BOT_UI[lang] || BOT_UI.English;

  useEffect(() => {
    const savedDialect = localStorage.getItem('userDialect') || 'Standard';
    const savedDocText = localStorage.getItem('lastDocFullText');
    const savedDocSummary = localStorage.getItem('lastDocSummary');

    setDialect(savedDialect);
    setDocContext(savedDocText || null);

    let greeting = t.bot_greeting;
    if (savedDocSummary) {
      greeting = `${t.bot_greeting} ${savedDocSummary.split('.')[0]}.`;
    }
    setMessages([{ role: 'bot', text: greeting }]);

    const langMap: Record<string, string> = {
      'Standard': 'en-US',
      'Singlish': 'en-SG',
      'Manglish': 'en-MY',
      'Hinglish': 'en-IN',
      'Cantonese': 'zh-HK',
      'Hokkien': 'zh-TW',
      'Hakka': 'zh-TW',
      'Teochew': 'zh-TW',
    };

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = langMap[savedDialect] || 'en-US';
      recognition.onresult = (event: any) => {
        setQuery(event.results[0][0].transcript);
        setIsListening(false);
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);
      recognitionRef.current = recognition;
    }
  }, [t]);

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleLangChange = (newLang: string) => {
    changeLang(newLang);
    setShowLangSelect(false);
    const newUi = BOT_UI[newLang] || BOT_UI.English;
    toast({ 
      title: `${newUi.langChanged} → ${newLang}`,
      description: `${newUi.langChangedDesc} ${newLang}`,
    });
  };

  const toggleListening = () => {
    if (!recognitionRef.current) return;
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  const handleSend = async () => {
    if (!query.trim() || loading) return;
    const userMessage = query;
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setQuery('');
    setLoading(true);

    try {
      const res = await conversationalAIAssistant({ 
        userQuery: userMessage,
        targetLanguage: lang,
        targetDialect: dialect,
        documentContent: docContext || undefined,
      });
      setMessages(prev => [...prev, { role: 'bot', text: res.answer }]);
    } catch (e: any) {
      setMessages(prev => [...prev, { 
        role: 'bot', 
        text: `${ui.networkError} (${e.message || 'Network error'})`,
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleReadAloud = async (index: number) => {
    const msg = messages[index];
    if (msg.role !== 'bot') return;

    // ── Stop if playing ──
    if (msg.isPlaying && msg.audioRef) {
      msg.audioRef.pause();
      msg.audioRef.currentTime = 0;
      setMessages(prev => prev.map((m, i) => i === index ? { ...m, isPlaying: false } : m));
      return;
    }

    // ── Replay cached audio ──
    if (msg.audioRef) {
      await safePlay(msg.audioRef, () => {
        toast({ variant: 'destructive', title: ui.tapAgain, description: ui.tapAgainDesc });
      });
      setMessages(prev => prev.map((m, i) => i === index ? { ...m, isPlaying: true } : m));
      return;
    }

    // ── Fetch new audio ──
    setMessages(prev => prev.map((m, i) => i === index ? { ...m, speaking: true } : m));

    try {
      const res = await documentTextToSpeech({ 
        documentText: msg.text,
        targetDialect: dialect,
      });

      const audio = new Audio(res.audioDataUri);

      audio.onplay = () => {
        setMessages(prev => prev.map((m, i) => i === index
          ? { ...m, isPlaying: true, speaking: false } : m));
      };
      audio.onended = () => {
        setMessages(prev => prev.map((m, i) => i === index
          ? { ...m, isPlaying: false } : m));
      };
      audio.onerror = () => {
        setMessages(prev => prev.map((m, i) => i === index
          ? { ...m, isPlaying: false, speaking: false } : m));
      };

      // Store audioRef first so second tap replays from cache
      setMessages(prev => prev.map((m, i) => i === index
        ? { ...m, audioRef: audio, speaking: false } : m));

      // ✅ Safe play with autoplay-block handling
      await safePlay(audio, () => {
        toast({
          variant: 'destructive',
          title: ui.tapAgain,
          description: ui.tapAgainDesc,
        });
        setMessages(prev => prev.map((m, i) => i === index
          ? { ...m, isPlaying: false, speaking: false } : m));
      });

    } catch (e) {
      setMessages(prev => prev.map((m, i) => i === index
        ? { ...m, speaking: false } : m));
      toast({ variant: 'destructive', title: 'Voice Error', description: ui.voiceError });
    }
  };

  const isDialectActive = dialect !== 'Standard';
  const isSEALion = SEALION_DIALECTS.includes(dialect);
  const replyHint = ui.replyHint.replace('{dialect}', dialect).replace('{lang}', lang);

  return (
    <main className="min-h-screen bg-white flex flex-col">
      <header className="p-6 border-b flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="p-0 h-auto hover:bg-transparent text-primary flex items-center gap-1 font-semibold"
        >
          <ChevronLeft className="w-6 h-6" />
          <span>{t.back}</span>
        </Button>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center border shadow-sm overflow-hidden">
            {logo && (
              <Image 
                src={logo.imageUrl} alt="VoxLens Logo"
                width={36} height={24} className="object-contain"
                data-ai-hint={logo.imageHint}
              />
            )}
          </div>
          <div>
            <h1 className="font-headline text-lg font-bold leading-none">{t.ai_assistant}</h1>
            <p className="font-body text-[8px] text-green-500 font-bold tracking-widest uppercase">
              Online · {lang} · {dialect}
            </p>
          </div>
        </div>

        {/* Language selector */}
        <div className="relative">
          {showLangSelect ? (
            <Select value={lang} onValueChange={handleLangChange} open={showLangSelect} onOpenChange={setShowLangSelect}>
              <SelectTrigger className="w-10 h-10 rounded-full border shadow-sm p-0 flex items-center justify-center">
                <Languages className="w-4 h-4 text-primary" />
              </SelectTrigger>
              <SelectContent className="rounded-2xl border-none shadow-2xl">
                {LANGUAGES.map(l => (
                  <SelectItem key={l.value} value={l.value} className="h-10 font-bold">{l.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Button
              variant="ghost" size="icon"
              onClick={() => setShowLangSelect(true)}
              className="w-10 h-10 rounded-full border shadow-sm hover:bg-slate-100"
            >
              <Languages className="w-4 h-4 text-primary" />
            </Button>
          )}
        </div>
      </header>

      {/* Status banners */}
      {docContext && (
        <div className="bg-primary/5 px-6 py-2 border-b flex items-center gap-2">
          <FileText className="w-3 h-3 text-primary" />
          <span className="text-[10px] font-bold text-primary uppercase tracking-widest">
            {ui.docActive}
          </span>
        </div>
      )}
      {isDialectActive && (
        <div className={`px-6 py-2 border-b flex items-center gap-2 ${isSEALion ? 'bg-violet-50' : 'bg-blue-50'}`}>
          <span className={`text-[10px] font-bold uppercase tracking-widest ${isSEALion ? 'text-violet-600' : 'text-blue-600'}`}>
            {isSEALion ? '✨ SEA-Lion' : '⚡ Gemini'} · {replyHint}
          </span>
        </div>
      )}

      <ScrollArea className="flex-1 p-6">
        <div className="space-y-6 max-w-2xl mx-auto">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                msg.role === 'user' ? 'bg-accent text-primary' : 'bg-primary text-white'
              }`}>
                {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div className="flex flex-col gap-1 max-w-[80%]">
                <div className={`p-4 rounded-2xl font-body text-sm relative ${
                  msg.role === 'user'
                    ? 'bg-primary text-white rounded-tr-none'
                    : 'bg-muted rounded-tl-none'
                }`}>
                  {msg.text}
                  {msg.role === 'bot' && (
                    <button
                      onClick={() => handleReadAloud(i)}
                      disabled={msg.speaking}
                      className={`absolute -right-10 top-2 p-2 rounded-full transition-colors disabled:opacity-50 ${
                        msg.isPlaying
                          ? 'bg-red-100 text-red-500 hover:bg-red-200'
                          : 'bg-slate-100 text-primary hover:bg-primary hover:text-white'
                      }`}
                    >
                      {msg.speaking
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : msg.isPlaying
                        ? <VolumeX className="w-4 h-4" />
                        : <Volume2 className="w-4 h-4" />
                      }
                    </button>
                  )}
                </div>
                {msg.role === 'bot' && isDialectActive && (
                  <span className="text-[9px] text-slate-400 ml-1">
                    🔊 {ui.listenIn} {dialect}
                  </span>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="p-4 rounded-2xl bg-muted rounded-tl-none w-24 flex gap-1 items-center justify-center">
                <span className="w-1.5 h-1.5 bg-foreground/20 rounded-full animate-bounce" />
                <span className="w-1.5 h-1.5 bg-foreground/20 rounded-full animate-bounce [animation-delay:0.2s]" />
                <span className="w-1.5 h-1.5 bg-foreground/20 rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      <footer className="p-6 border-t bg-white">
        {isDialectActive && (
          <p className="text-center text-[10px] text-slate-400 mb-3 font-bold uppercase tracking-widest">
            {replyHint}
          </p>
        )}
        <div className="max-w-2xl mx-auto flex items-center gap-3 bg-muted p-2 rounded-3xl border-2 border-primary/10">
          <Button size="icon" variant="ghost" className="rounded-full text-muted-foreground">
            <Paperclip className="w-5 h-5" />
          </Button>
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={
              isListening
                ? ui.listening
                : isDialectActive
                ? `${ui.askInDialect} ${dialect}...`
                : ui.askAnything
            }
            className={`flex-1 border-none bg-transparent focus-visible:ring-0 text-sm font-body shadow-none ${
              isListening ? 'placeholder:text-primary placeholder:font-bold animate-pulse' : ''
            }`}
          />
          <Button
            size="icon" variant="ghost" onClick={toggleListening}
            className={`rounded-full transition-all ${
              isListening ? 'bg-primary text-white scale-110 shadow-lg' : 'text-muted-foreground'
            }`}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </Button>
          <Button
            size="icon" onClick={handleSend}
            disabled={!query.trim() || loading}
            className="rounded-full bg-primary text-white shadow-lg"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </footer>
    </main>
  );
}
