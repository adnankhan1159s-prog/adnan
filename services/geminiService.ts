
import { GoogleGenAI } from "@google/genai";

// Fix: Use process.env.API_KEY directly for initialization as per @google/genai guidelines
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeImage = async (file: File): Promise<string> => {
  try {
    const base64Data = await fileToBase64(file);
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: file.type,
              data: base64Data,
            },
          },
          { text: "Provide a very brief (max 15 words) caption or description for this image for inclusion in a PDF report." },
        ],
      },
    });

    return response.text?.trim() || "No description available.";
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return "Analysis failed.";
  }
};

export const generateDocumentSummary = async (descriptions: string[]): Promise<string> => {
  try {
    const prompt = `Write a professional 2-sentence executive summary for a document containing images described as follows: ${descriptions.join(', ')}`;
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    return response.text?.trim() || "Summary not available.";
  } catch (error) {
    console.error("Summary Generation Error:", error);
    return "Summary generation failed.";
  }
};

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve(base64String);
    };
    reader.onerror = (error) => reject(error);
  });
};
