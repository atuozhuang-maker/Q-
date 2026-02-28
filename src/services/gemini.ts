import { GoogleGenAI } from "@google/genai";

// Initialize the Gemini API client
// Note: GEMINI_API_KEY is automatically injected by the environment
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function analyzeImage(base64Data: string, mimeType: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Data,
            mimeType: mimeType,
          },
        },
        {
          text: "Analyze this image and describe the person's appearance in extreme detail so it can be used to recreate them as a cartoon character. Include: gender, age, hairstyle, hair color, eye color/shape, facial features, clothing style, clothing colors, specific patterns or details on clothing, accessories (glasses, earrings, necklaces, hats, etc.), and overall temperament/vibe. Return ONLY the description.",
        },
      ],
    },
  });
  return response.text || "";
}

export async function generateEmoji(description: string, emotion: string): Promise<string> {
  const prompt = `A chibi style (Q-version) emoji sticker of a person with the following details: ${description}. The person is showing a ${emotion} expression/pose. Solid white background, cute, expressive, thick outlines, flat colors, vector art style, sticker style. IMPORTANT: Do NOT generate any text, letters, or words in the image. Leave some empty space at the bottom of the sticker.`;
  
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        {
          text: prompt,
        },
      ],
    },
    config: {
      imageConfig: {
        aspectRatio: "1:1",
      }
    }
  });
  
  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
    }
  }
  throw new Error("Failed to generate image");
}
