'use server';

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DocumentInformationExtractionInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo, scan, or PDF of a document, as a data URI that must include a MIME type (image/jpeg, image/png, or application/pdf) and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  targetLanguage: z.string().optional().default('English').describe('The language the summary and guidance should be provided in.')
});
export type DocumentInformationExtractionInput = z.infer<typeof DocumentInformationExtractionInputSchema>;

const DocumentInformationExtractionOutputSchema = z.object({
  sender: z.string().describe("The name of the sending entity (e.g., 'Tax Department', 'Utility Company')."),
  recipient: z.string().describe("The name of the recipient identified in the document."),
  documentType: z.string().describe("The type of the document (e.g., 'Tax Notice', 'Bill', 'Notification')."),
  documentDate: z.string().describe("The issue date of the document (YYYY-MM-DD)."),
  deadlines: z.array(z.string()).describe("A list of important dates or deadlines mentioned."),
  requiredActions: z.array(z.string()).describe("Specific steps the recipient needs to take or guidance on what to fill in."),
  summary: z.string().describe("A professional 3-sentence summary in the target language."),
  fullOcrText: z.string().describe("A clean, complete transcription of all readable text in the document.")
});
export type DocumentInformationExtractionOutput = z.infer<typeof DocumentInformationExtractionOutputSchema>;

const documentInformationExtractionPrompt = ai.definePrompt({
  name: 'documentInformationExtractionPrompt',
  model: 'googleai/gemini-2.5-flash',
  input: { schema: DocumentInformationExtractionInputSchema },
  output: { schema: DocumentInformationExtractionOutputSchema },
  prompt: `You are an elite AI document analyst specializing in global OCR. 
You will be provided with a file of an official document (Image or PDF) which could be in ANY language (Malay, Chinese, Tamil, Hindi, etc.).

Your task is to:
1. Perform high-fidelity OCR to extract text in its original language.
2. Analyze the text and provide the summary, guidance, sender, and document type in {{targetLanguage}}.

CRITICAL:
- 'summary': MUST be in {{targetLanguage}}. Highlight key deadlines and critical information.
- 'requiredActions': MUST be in {{targetLanguage}}. Provide clear, actionable steps.
- 'fullOcrText': MUST be the verbatim original text as found in the document.

Document: {{media url=photoDataUri}}`,
});

const documentInformationExtractionFlow = ai.defineFlow(
  {
    name: 'documentInformationExtractionFlow',
    inputSchema: DocumentInformationExtractionInputSchema,
    outputSchema: DocumentInformationExtractionOutputSchema,
  },
  async (input) => {
    const { output } = await documentInformationExtractionPrompt(input);
    if (!output) {
      throw new Error('Analysis failed. Please try a clearer document image.');
    }
    return output;
  }
);

export async function extractDocumentInformation(
  input: DocumentInformationExtractionInput
): Promise<DocumentInformationExtractionOutput> {
  return documentInformationExtractionFlow(input);
}