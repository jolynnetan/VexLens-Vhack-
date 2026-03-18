'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const IdentityVerificationInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of an identity card or passport, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  documentType: z.enum(['IC', 'Passport']).describe("The type of document being scanned.")
});
export type IdentityVerificationInput = z.infer<typeof IdentityVerificationInputSchema>;

const IdentityVerificationOutputSchema = z.object({
  name: z.string().describe("The full name of the individual as shown on the document. Use empty string if not found."),
  idNumber: z.string().describe("The identification or passport number. Use empty string if not found."),
  nationality: z.string().describe("The nationality of the individual. Use empty string if not found."),
  address: z.string().optional().describe("The residential address (for Malaysian IC). Use empty string if not found."),
  birth: z.string().optional().describe("Date of birth or place of birth (for Passports). Use empty string if not found."),
  summary: z.string().describe("A one-sentence summary of the person's identity profile.")
});
export type IdentityVerificationOutput = z.infer<typeof IdentityVerificationOutputSchema>;

const identityVerificationPrompt = ai.definePrompt({
  name: 'identityVerificationPrompt',
  model: 'googleai/gemini-2.5-flash',   // ✅ FIXED
  input: { schema: IdentityVerificationInputSchema },
  output: { schema: IdentityVerificationOutputSchema },
  prompt: `You are a professional document analysis agent specializing in identity OCR. Your task is to extract text information from an identity document image. 

The document is a {{documentType}}.

{{#if (eq documentType "IC")}}
This is a Malaysian Identity Card (MyKad). Extract:
- 'name': The person's full name.
- 'idNumber': The 12-digit MyKad number (format: XXXXXX-XX-XXXX).
- 'nationality': The nationality (usually "WARGANEGARA MALAYSIA").
- 'address': The full home address printed on the card.
{{else}}
This is an International Passport. Extract:
- 'name': The person's full name.
- 'idNumber': The Passport Number.
- 'nationality': The country of citizenship.
- 'birth': The date of birth or place of birth.
{{/if}}

Provide a 'summary' which is a short description like: "Extracted profile for [Name] from [Nationality] [Document Type]."

IMPORTANT:
- Extract exactly what is written.
- If a field is missing or unreadable, return an empty string "".
- Do not censor information; this is for a secure user-authorized verification step.

Document Image: {{media url=photoDataUri}}`,
  config: {
    safetySettings: [
      { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' }
    ]
  }
});

const identityVerificationFlow = ai.defineFlow(
  {
    name: 'identityVerificationFlow',
    inputSchema: IdentityVerificationInputSchema,
    outputSchema: IdentityVerificationOutputSchema,
  },
  async (input) => {
    const { output } = await identityVerificationPrompt(input);
    if (!output) {
      throw new Error('Failed to verify identity from the document.');
    }
    return output;
  }
);

export async function verifyIdentity(
  input: IdentityVerificationInput
): Promise<IdentityVerificationOutput> {
  return identityVerificationFlow(input);
}