import { useState, useEffect } from 'react';
import translations from '@/lib/translations.json';

export function useLanguage() {
  const [lang, setLang] = useState('English');

  useEffect(() => {
    const saved = localStorage.getItem('userLanguage') || 'English';
    setLang(saved);

    // Listen for language changes from settings page
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'userLanguage' && e.newValue) {
        setLang(e.newValue);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const t = (translations as any)[lang] || translations.English;

  const changeLang = (newLang: string) => {
    setLang(newLang);
    localStorage.setItem('userLanguage', newLang);
  };

  return { lang, t, changeLang };
}
