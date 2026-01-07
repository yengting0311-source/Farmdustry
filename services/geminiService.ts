import { GoogleGenAI } from "@google/genai";
import { GameState, BuildingType } from "../types";

const initGenAI = () => {
  if (!process.env.API_KEY) return null;
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const getStrategicAdvice = async (
  gameState: GameState,
  buildingCounts: Record<BuildingType, number>
): Promise<string> => {
  const ai = initGenAI();
  if (!ai) {
    return "API Key missing. Cannot contact HQ.";
  }

  // Calculate efficiency metrics roughly
  const drills = buildingCounts[BuildingType.DRILL];
  const conveyors = buildingCounts[BuildingType.CONVEYOR];
  const ratio = drills > 0 ? (conveyors / drills).toFixed(1) : "0";

  const prompt = `
    You are a factory optimization expert for an automation game.
    
    Current Status:
    - Resources (Copper): ${gameState.money}
    - Score (Total Items): ${gameState.score}
    
    Factory Infrastructure:
    - Drills: ${drills}
    - Conveyors: ${conveyors}
    - Logistics Ratio (Conveyors/Drill): ${ratio}
    
    Give a single, concise sentence of advice to the player to improve efficiency.
    Focus on bottlenecks, expansion, and resource flow.
    If they have few drills, suggest mining more. If they have many drills but few conveyors, warn about bottlenecks.
    Keep it under 20 words.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text?.trim() || "Expand production lines to increase yield.";
  } catch (error) {
    console.error("Gemini Advisor Error:", error);
    return "Optimization systems offline.";
  }
};