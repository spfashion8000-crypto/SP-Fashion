import { GoogleGenAI } from "@google/genai";
import { AppState } from "../types";

// NOTE: In a real production app, this should be proxied through a backend to protect the key.
// For this demo, we assume the environment variable is available.
const API_KEY = process.env.API_KEY || ''; 

export const generateShopInsight = async (appState: AppState, userQuery?: string): Promise<string> => {
  if (!API_KEY) return "API Key not configured. Please set process.env.API_KEY.";

  try {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    
    // Prepare a summarized context to avoid token limits and keep it relevant
    const summary = {
      totalCustomers: appState.customers.length,
      totalReceivables: appState.customers.reduce((acc, c) => acc + c.balance, 0),
      topDebtors: appState.customers
        .sort((a, b) => b.balance - a.balance)
        .slice(0, 5)
        .map(c => ({ name: c.name, balance: c.balance })),
      totalSuppliers: appState.suppliers.length,
      totalPayables: appState.suppliers.reduce((acc, s) => acc + s.balance, 0),
      recentSales: appState.dailySales.slice(0, 3),
    };

    const prompt = userQuery 
      ? `Data Context: ${JSON.stringify(summary)}. \nUser Query: "${userQuery}"\nAnswer the user based on the shop data. Keep it brief and helpful.`
      : `Analyze the shop's financial health based on this summary: ${JSON.stringify(summary)}. Provide 3 actionable insights (e.g., who to collect money from, spending trends). Keep it concise.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "No insights generated.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Sorry, I couldn't analyze the data at the moment.";
  }
};
