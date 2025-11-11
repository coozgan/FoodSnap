import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Recipe } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const nutritionSchema = {
    type: Type.OBJECT,
    description: "Detailed nutrition facts for a single serving.",
    properties: {
        calories: { type: Type.OBJECT, properties: { value: { type: Type.NUMBER, description: "Number of calories." } }, required: ["value"] },
        protein: { type: Type.OBJECT, properties: { value: { type: Type.NUMBER, description: "Grams of protein." }, dv: { type: Type.NUMBER, description: "Daily Value percentage for protein." } }, required: ["value", "dv"] },
        carbs: { type: Type.OBJECT, properties: { value: { type: Type.NUMBER, description: "Grams of carbohydrates." }, dv: { type: Type.NUMBER, description: "Daily Value percentage for carbs." } }, required: ["value", "dv"] },
        fat: { type: Type.OBJECT, properties: { value: { type: Type.NUMBER, description: "Grams of fat." }, dv: { type: Type.NUMBER, description: "Daily Value percentage for fat." } }, required: ["value", "dv"] },
        other: {
            type: Type.ARRAY,
            description: "List of other key nutrients like Sodium, Vitamin C, Calcium, and Iron.",
            items: {
                type: Type.OBJECT,
                properties: {
                    name: { type: Type.STRING, description: "Name of the nutrient." },
                    amount: { type: Type.STRING, description: "Amount with unit, e.g., '600mg'." },
                    dv: { type: Type.NUMBER, description: "Daily Value percentage." }
                },
                required: ["name", "amount", "dv"]
            }
        }
    },
    required: ["calories", "protein", "carbs", "fat", "other"]
};

const recipeSchema = {
  type: Type.OBJECT,
  properties: {
    recipeName: { type: Type.STRING, description: "The name of the identified dish." },
    cookingTime: { type: Type.STRING, description: "e.g., '30 Mins'" },
    difficulty: { type: Type.STRING, description: "e.g., 'Easy', 'Medium', 'Hard'" },
    ingredients: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "A list of ingredients with quantities."
    },
    instructions: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "A list of step-by-step instructions."
    },
    nutrition: nutritionSchema,
    suggestedDishes: {
      type: Type.ARRAY,
      description: "A list of 3-4 names of dishes that are either similar to or would complement the main dish.",
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING, description: "The name of the suggested dish." }
        },
        required: ["name"]
      }
    }
  },
  required: ["recipeName", "cookingTime", "difficulty", "ingredients", "instructions", "nutrition", "suggestedDishes"]
};

const parseRecipeResponse = (responseText: string): Recipe => {
  try {
    const cleanJson = responseText.trim().replace(/^```json/, '').replace(/```$/, '');
    return JSON.parse(cleanJson) as Recipe;
  } catch(e) {
    console.error("Failed to parse Gemini JSON response:", responseText);
    throw new Error("Received an invalid recipe format from the AI.");
  }
};

export const getRecipeFromImage = async (imageDataBase64: string): Promise<Recipe> => {
  const imagePart = {
    inlineData: { data: imageDataBase64, mimeType: "image/jpeg" },
  };
  const textPart = {
    text: `Identify the dish in the image and provide a detailed recipe for it. Provide detailed nutrition facts per serving. Also, suggest 3-4 dishes that are either similar or would be a good complement to the main dish, and provide just their names. If you cannot identify a food item in the image, please set the recipeName field to "Food not found".`,
  };

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts: [imagePart, textPart] },
    config: {
      responseMimeType: "application/json",
      responseSchema: recipeSchema,
    }
  });
  
  return parseRecipeResponse(response.text);
};

export const getRecipeFromName = async (dishName: string): Promise<Recipe> => {
  const textPart = {
    text: `Provide a detailed recipe for ${dishName}. Provide detailed nutrition facts per serving. Also, suggest 3-4 dishes that are either similar or would be a good complement to the main dish, and provide just their names.`,
  };
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts: [textPart] },
    config: {
      responseMimeType: "application/json",
      responseSchema: recipeSchema,
    }
  });
  return parseRecipeResponse(response.text);
};

export const generateImageForDish = async (dishName: string): Promise<string> => {
    const prompt = `A high-quality, delicious, professional studio photo of ${dishName}, presented beautifully on a plate.`;
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [{ text: prompt }] },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error('Image generation failed.');
};