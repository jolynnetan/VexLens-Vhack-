'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const SEALION_DIALECTS = ['Cantonese', 'Hokkien', 'Hakka', 'Teochew', 'Singlish', 'Manglish'];

const ConversationalAIAssistantInputSchema = z.object({
  userQuery: z.string().describe("The user's question."),
  documentContent: z.string().optional().describe('Contextual document text.'),
  targetLanguage: z.string().optional().default('English').describe('Response language when no dialect is active.'),
  targetDialect: z.string().optional().default('Standard').describe('The dialect the user speaks in.'),
  replyInstruction: z.string().optional().describe('Injected instruction telling AI how to reply.'),
});
export type ConversationalAIAssistantInput = z.infer<typeof ConversationalAIAssistantInputSchema>;

const ConversationalAIAssistantOutputSchema = z.object({
  answer: z.string().describe("The AI's answer."),
});
export type ConversationalAIAssistantOutput = z.infer<typeof ConversationalAIAssistantOutputSchema>;

const conversationalAIAssistantPrompt = ai.definePrompt({
  name: 'conversationalAIAssistantPrompt',
  model: 'googleai/gemini-2.5-flash',
  input: { schema: ConversationalAIAssistantInputSchema },
  output: { schema: ConversationalAIAssistantOutputSchema },
  prompt: `You are an elite multilingual AI assistant helping users understand official documents.
You are warm, patient, and especially helpful to elderly users.

{{{replyInstruction}}}

{{#if documentContent}}
Document context:
"""
{{{documentContent}}}
"""
{{/if}}

User Query: {{{userQuery}}}`,
});

const DIALECT_INSTRUCTIONS: Record<string, string> = {
  Cantonese: `The user speaks Cantonese (廣東話).
- Understand their message even if written in Cantonese characters or mixed Chinese/English
- REPLY IN CANTONESE using natural written Cantonese (口語)
- Use particles like 啦、囉、咋、㗎、喎 naturally
- Keep replies short, warm and simple — this may be an elderly user
- Example style: 你好啊！呢份文件係關於稅務通知㗎，你要喺截止日期前繳交啦。`,

  Hokkien: `The user speaks Hokkien (福建話).
- Understand Hokkien-influenced writing (lah, liao, boh, si beh etc.)
- REPLY IN HOKKIEN-INFLUENCED ENGLISH/MALAY with natural Hokkien particles
- Keep it friendly and simple for elderly listeners
- Example style: Eh, this letter is about your tax lah. You must pay before the deadline liao, cannot delay boh!`,

  Hakka: `The user speaks Hakka (客家話).
- Understand Hakka-influenced writing
- REPLY IN HAKKA-INFLUENCED SIMPLE ENGLISH with warm tone
- Keep sentences short and clear for elderly listeners`,

  Teochew: `The user speaks Teochew (潮州話).
- Understand Teochew-influenced writing
- REPLY IN TEOCHEW-INFLUENCED SIMPLE ENGLISH with warm, respectful tone
- Keep it short and clear for elderly listeners`,

  Singlish: `The user speaks Singlish.
- Understand Singlish (lah, lor, meh, can, cannot, walao etc.)
- REPLY IN SINGLISH — natural, friendly Singaporean style
- Example style: Eh this letter say you need to pay tax lah. The deadline is next month lor, better don't forget sia!`,

  Manglish: `The user speaks Manglish.
- Understand Manglish (lah, kan, wei, boleh, tak boleh etc.)
- REPLY IN MANGLISH — natural, friendly Malaysian style
- Example style: Eh, surat ni pasal cukai lah. Kena bayar sebelum tarikh akhir tau, jangan lupa wei!`,
};

const conversationalAIAssistantFlow = ai.defineFlow(
  {
    name: 'conversationalAIAssistantFlow',
    inputSchema: ConversationalAIAssistantInputSchema,
    outputSchema: ConversationalAIAssistantOutputSchema,
  },
  async (input) => {
    const isRegionalDialect = SEALION_DIALECTS.includes(input.targetDialect || '');

    // Build the reply instruction dynamically based on dialect
    let replyInstruction: string;

    if (isRegionalDialect && input.targetDialect && DIALECT_INSTRUCTIONS[input.targetDialect]) {
      // Use dialect-specific instruction — reply IN the dialect
      replyInstruction = DIALECT_INSTRUCTIONS[input.targetDialect];
    } else if (input.targetDialect && input.targetDialect !== 'Standard') {
      // Other dialects like Hinglish — understand dialect, reply in app language
      replyInstruction = `The user may write in ${input.targetDialect} style.
Reply in ${input.targetLanguage} — clear, simple and professional.
Keep replies short and easy to understand, especially for elderly users.`;
    } else {
      // Standard — just reply in app language
      replyInstruction = `Reply in ${input.targetLanguage} — clear, simple and professional.
Keep replies short and easy to understand.`;
    }

    const { output } = await conversationalAIAssistantPrompt({
      ...input,
      replyInstruction,
    });

    if (!output) {
      throw new Error('The assistant could not connect. Please try again.');
    }
    return output;
  }
);

export async function conversationalAIAssistant(
  input: ConversationalAIAssistantInput
): Promise<ConversationalAIAssistantOutput> {
  return conversationalAIAssistantFlow(input);
}
