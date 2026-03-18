'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';
import wav from 'wav';

const DocumentTextToSpeechInputSchema = z.object({
  documentText: z.string().describe('The text content to be read aloud.'),
  targetDialect: z.string().optional().describe('The dialect or language to speak in.'),
});
export type DocumentTextToSpeechInput = z.infer<typeof DocumentTextToSpeechInputSchema>;

const DocumentTextToSpeechOutputSchema = z.object({
  audioDataUri: z.string().describe('The audio in WAV format as a data URI.'),
  spokenText: z.string().describe('The actual text that was spoken.'),
});
export type DocumentTextToSpeechOutput = z.infer<typeof DocumentTextToSpeechOutputSchema>;

// SEA-Lion handles regional elderly-friendly dialects
const SEALION_DIALECTS = ['Cantonese', 'Hokkien', 'Hakka', 'Teochew', 'Singlish', 'Manglish'];

// These are translated languages — text is already in the right language, just speak it
const TRANSLATED_LANGUAGES = ['Malay', 'Chinese', 'Tamil', 'Hindi', 'Spanish'];

async function toWav(pcmData: Buffer, channels = 1, rate = 24000, sampleWidth = 2): Promise<string> {
  return new Promise((resolve, reject) => {
    const writer = new wav.Writer({ channels, sampleRate: rate, bitDepth: sampleWidth * 8 });
    const bufs: any[] = [];
    writer.on('error', reject);
    writer.on('data', (d: any) => bufs.push(d));
    writer.on('end', () => resolve(Buffer.concat(bufs).toString('base64')));
    writer.write(pcmData);
    writer.end();
  });
}

async function rephraseWithSEALion(text: string, dialect: string): Promise<string> {
  const apiKey = process.env.SEALION_API_KEY;
  if (!apiKey) {
    console.warn('No SEALION_API_KEY found, falling back to original text');
    return text;
  }

  const dialectPrompts: Record<string, string> = {
    'Cantonese': `You are helping elderly Cantonese-speaking people understand official documents. 
Rephrase the following text using simple, warm Cantonese-style phrasing mixed with written Chinese characters where natural. 
Keep it short, clear and respectful for elderly listeners. Use 啦, 囉, 咋 particles where appropriate.`,
    'Hokkien': `You are helping elderly Hokkien-speaking people understand official documents.
Rephrase the following text in a simple, friendly Hokkien-influenced Malay/English style.
Use common Hokkien words like "lah", "liao", "boh" naturally. Keep it clear for elderly listeners.`,
    'Hakka': `You are helping elderly Hakka-speaking people understand official documents.
Rephrase the following text in simple, clear language with Hakka-influenced expressions.
Keep sentences short and easy to understand for elderly listeners.`,
    'Teochew': `You are helping elderly Teochew-speaking people understand official documents.
Rephrase the following in simple language with Teochew-influenced expressions.
Keep it warm, short and clear for elderly listeners.`,
    'Singlish': `You are helping Singaporeans understand official documents.
Rephrase in natural Singlish with lah, lor, meh particles. Keep it friendly and clear lah.`,
    'Manglish': `You are helping Malaysians understand official documents.
Rephrase in natural Manglish style - mix of Malay, English with lah, kan, wei particles. 
Keep it friendly and easy to understand lor.`,
  };

  const systemPrompt = dialectPrompts[dialect] || 
    `Rephrase the following text in ${dialect} dialect, keeping it simple and clear for elderly listeners.`;

  try {
    const response = await fetch('https://api.sea-lion.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'aisingapore/Gemma-SEA-LION-v4-27B-IT',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Rephrase this for elderly listeners:\n\n"${text}"` }
        ],
        max_tokens: 500,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      console.warn('SEA-Lion API error:', response.status);
      return text;
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content?.trim() || text;
  } catch (e) {
    console.warn('SEA-Lion failed, using original text:', e);
    return text;
  }
}

const dialectRephrasePrompt = ai.definePrompt({
  name: 'dialectRephrasePrompt',
  model: 'googleai/gemini-2.5-flash',
  input: { schema: z.object({ text: z.string(), dialect: z.string() }) },
  output: { schema: z.object({ rephrasedText: z.string() }) },
  prompt: `You are an expert in Southeast Asian linguistics. 
Rephrase the following text into the specified dialect using natural sentence patterns and local particles.
Keep it simple and clear for elderly listeners.

Dialect: {{dialect}}
Text: "{{text}}"`,
});

export async function documentTextToSpeech(input: DocumentTextToSpeechInput): Promise<DocumentTextToSpeechOutput> {
  return documentTextToSpeechFlow(input);
}

const documentTextToSpeechFlow = ai.defineFlow(
  {
    name: 'documentTextToSpeechFlow',
    inputSchema: DocumentTextToSpeechInputSchema,
    outputSchema: DocumentTextToSpeechOutputSchema,
  },
  async (input) => {
    let textToSpeak = input.documentText;

    if (input.targetDialect && input.targetDialect !== 'Standard' && input.targetDialect !== 'English') {

      if (TRANSLATED_LANGUAGES.includes(input.targetDialect)) {
        // Text is already translated into this language — just speak it as-is
        textToSpeak = input.documentText;

      } else if (SEALION_DIALECTS.includes(input.targetDialect)) {
        // Use SEA-Lion for regional elderly dialects
        textToSpeak = await rephraseWithSEALion(input.documentText, input.targetDialect);

      } else {
        // Use Gemini for other dialects (Hinglish, Bahasa Gaul etc.)
        const { output } = await dialectRephrasePrompt({ 
          text: input.documentText, 
          dialect: input.targetDialect 
        });
        if (output?.rephrasedText) textToSpeak = output.rephrasedText;
      }
    }

    const { media } = await ai.generate({
      model: googleAI.model('gemini-2.5-flash-preview-tts'),
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Algenib' },
          },
        },
      },
      prompt: textToSpeak,
    });

    if (!media) {
      throw new Error('No audio media returned from text-to-speech model.');
    }

    const audioBuffer = Buffer.from(
      media.url.substring(media.url.indexOf(',') + 1),
      'base64'
    );

    const wavBase64 = await toWav(audioBuffer);

    return {
      audioDataUri: 'data:audio/wav;base64,' + wavBase64,
      spokenText: textToSpeak,
    };
  }
);
