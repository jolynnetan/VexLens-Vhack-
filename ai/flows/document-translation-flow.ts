'use server';

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DocumentTranslationInputSchema = z.object({
  documentContent: z.string().describe('The content of the document to be translated.'),
  targetLanguage: z.string().describe('The language to translate the document content into (e.g., "Chinese", "Spanish").'),
});
export type DocumentTranslationInput = z.infer<typeof DocumentTranslationInputSchema>;

const DocumentTranslationOutputSchema = z.object({
  translatedContent: z.string().describe('The translated content of the document.'),
});
export type DocumentTranslationOutput = z.infer<typeof DocumentTranslationOutputSchema>;

const documentTranslationPrompt = ai.definePrompt({
  name: 'documentTranslationPrompt',
  model: 'googleai/gemini-2.5-flash',   // ✅ FIXED
  input: {schema: DocumentTranslationInputSchema},
  output: {schema: DocumentTranslationOutputSchema},
  prompt: `You are an expert translator specializing in government documents.

Please translate the following document content into {{targetLanguage}}.

Document Content:
"""{{{documentContent}}}"""

Provide only the translated content, formatted as plain text.`, 
  config: {
    safetySettings: [
      {
        category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
        threshold: 'BLOCK_NONE',
      },
    ],
  },
});

const documentTranslationFlow = ai.defineFlow(
  {
    name: 'documentTranslationFlow',
    inputSchema: DocumentTranslationInputSchema,
    outputSchema: DocumentTranslationOutputSchema,
  },
  async (input) => {
    const {output} = await documentTranslationPrompt(input);
    if (!output) {
      throw new Error('Failed to get translated content from the model.');
    }
    return output;
  }
);

export async function translateDocument(input: DocumentTranslationInput): Promise<DocumentTranslationOutput> {
  return documentTranslationFlow(input);
}