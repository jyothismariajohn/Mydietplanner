import { GoogleGenerativeAI } from '@google/generative-ai';
import type { Ingredient, IngredientCategory } from '../types';

// The developer/user needs to add their API key in a .env file:
// VITE_GEMINI_API_KEY=your_api_key
const API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';

const genAI = new GoogleGenerativeAI(API_KEY);

function fileToGenerativePart(base64Image: string, mimeType: string) {
  // Extract the base64 data (remove "data:image/jpeg;base64," part)
  const base64Data = base64Image.split(',')[1];
  return {
    inlineData: {
      data: base64Data,
      mimeType
    },
  };
}

export async function analyzeImageForIngredients(base64Image: string): Promise<Ingredient[]> {
  if (!API_KEY) {
    throw new Error("Missing VITE_GEMINI_API_KEY in environment.");
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-3-flash-preview' });

    const prompt = `
      Analyze this image of a dish or raw food ingredients.
      Identify the main ingredients present.
      For each ingredient, classify it into one of three categories based on its primary energy source: 'Proteins', 'Carbs', or 'Fats'.
      Provide an estimated nutritional profile per 100g (calories, protein, carbs, fats).
      
      Respond STRICTLY with a valid JSON array of objects. Do not use markdown blocks like \`\`\`json. Only output the raw JSON array.
      Format of each object:
      {
        "name": "Ingredient Name",
        "category": "Proteins" | "Carbs" | "Fats",
        "caloriesPer100g": number,
        "proteinPer100g": number,
        "carbsPer100g": number,
        "fatsPer100g": number
      }
    `;

    // Try to guess mime type from the base64 string
    const match = base64Image.match(/data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+).*,.*/);
    const mimeType = match ? match[1] : 'image/jpeg';

    const imagePart = fileToGenerativePart(base64Image, mimeType);

    const result = await model.generateContent([prompt, imagePart]);
    const responseText = result.response.text().trim();

    // Clean up potential markdown blocks if the model ignored the strict instruction
    const cleanedText = responseText.replace(/^```json/i, '').replace(/```$/i, '').trim();

    const parsedIngredients = JSON.parse(cleanedText);

    // Map to the internal Ingredient type by adding a unique ID
    const ingredients: Ingredient[] = parsedIngredients.map((ing: any) => ({
      id: `ai_${Math.random().toString(36).substr(2, 9)}`,
      name: ing.name,
      category: ing.category as IngredientCategory,
      caloriesPer100g: Number(ing.caloriesPer100g),
      proteinPer100g: Number(ing.proteinPer100g),
      carbsPer100g: Number(ing.carbsPer100g),
      fatsPer100g: Number(ing.fatsPer100g),
    }));

    return ingredients;
  } catch (error) {
    console.error("AI Analysis failed:", error);
    throw error;
  }
}
