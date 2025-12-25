
import { GoogleGenAI, Type } from "@google/genai";
import { Language, ProblemType, ProblemSolution } from "../types";

// Correctly initialize the GoogleGenAI client using a named parameter for the API key.
// As per guidelines, the API key must be obtained exclusively from process.env.API_KEY.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function solveProblem(
  problem: string,
  language: Language,
  type: ProblemType
): Promise<ProblemSolution> {
  const model = "gemini-3-pro-preview";
  
  const systemInstruction = `
    You are an elite academic problem solver and tutor.
    Your task is to solve the provided problem in the specified language: ${language}.
    The category of the problem is: ${type}.
    
    Guidelines:
    1. Provide a step-by-step logical solution.
    2. Use clear, educational language suitable for a student.
    3. Include a concise summary and a meaningful conclusion.
    4. If applicable (especially for Math/Science/Coding), provide a small dataset (4-6 points) for visualization that represents the core concept (e.g., a function's growth, distribution of elements, or frequency).
    5. If visualization data is provided, you MUST also provide a 'visualizationDescription' that explains what the chart represents and how it relates to the problem solution in ${language}.
    6. Ensure the entire response is in ${language}.
  `;

  // Always use ai.models.generateContent to query the model with both parameters in the same call.
  const response = await ai.models.generateContent({
    model,
    contents: `Please solve this problem: ${problem}`,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingBudget: 16000 },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          steps: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING }
              },
              required: ["title", "description"]
            }
          },
          conclusion: { type: Type.STRING },
          visualizationData: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                value: { type: Type.NUMBER }
              },
              required: ["name", "value"]
            }
          },
          visualizationDescription: { type: Type.STRING }
        },
        required: ["summary", "steps", "conclusion"]
      }
    }
  });

  try {
    // The .text property is a getter on the GenerateContentResponse object.
    const data = JSON.parse(response.text || "{}");
    return {
      problem,
      language,
      type,
      ...data
    };
  } catch (error) {
    console.error("Failed to parse Gemini response:", error);
    throw new Error("Could not interpret the solution data.");
  }
}
