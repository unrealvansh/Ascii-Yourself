import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult } from '../types';

const initClient = () => {
  const key = process.env.GEMINI_API_KEY || process.env.API_KEY;
  if (!key) {
    throw new Error("Gemini API key is missing. Set GEMINI_API_KEY in your .env.local file.");
  }
  return new GoogleGenAI({ apiKey: key });
};

export const analyzeImage = async (base64Image: string): Promise<AnalysisResult> => {
  try {
    const ai = initClient();
    const imageData = base64Image.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");

    const prompt = `
      You are an advanced AI vision system analyzing a camera feed rendered as ASCII art.
      Describe what you observe in 2 concise sentences.
      Assign a safety assessment level (LOW, MODERATE, HIGH, CRITICAL, or UNKNOWN).
      List 3-5 identifying keywords as tags.
      
      Return valid JSON only.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/png', data: imageData } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            description: { type: Type.STRING, description: "A brief 2-sentence analysis of the scene." },
            threatLevel: { type: Type.STRING, description: "Safety assessment level." },
            tags: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3-5 identifying keywords." }
          },
          required: ["description", "threatLevel", "tags"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("Empty response from API");

    return JSON.parse(text) as AnalysisResult;

  } catch (error) {
    console.error("API Error:", error);
    return {
      description: "Analysis could not be completed. The service may be temporarily unavailable.",
      threatLevel: "UNKNOWN",
      tags: ["ERROR", "RETRY"]
    };
  }
};