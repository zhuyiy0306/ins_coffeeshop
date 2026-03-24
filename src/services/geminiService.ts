import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generateProductDescription(productName: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Generate a short, elegant, INS-style description for a coffee shop item named "${productName}". Keep it under 15 words.`,
  });
  return response.text?.trim() || "A delicious treat for your day.";
}
