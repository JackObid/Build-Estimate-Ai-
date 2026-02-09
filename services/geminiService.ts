
import { GoogleGenAI, Type } from "@google/genai";
import { EstimateResult, RenovationSuggestion, UserSettings } from "../types";

export const analyzeConstructionImage = async (
  base64Images: string[], 
  location: { lat: number, lng: number } | undefined,
  settings: UserSettings,
  userPrompt?: string
): Promise<Omit<EstimateResult, 'id' | 'date' | 'images'>> => {
  // Initialization according to guidelines
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Construct location context based on GPS and User Settings
  const gpsString = location ? `GPS Coordinates: ${location.lat}, ${location.lng}` : "No GPS data provided";
  const regionContext = `
    Target Market: ${settings.country}, ${settings.region}.
    Currency for pricing: ${settings.currencyCode} (${settings.currencySymbol}).
    ${gpsString}.
  `;

  const prompt = `
    Role: Senior Quantity Surveyor & Building Inspector.
    Task: Analyze these construction inputs (Photos/Blueprints) to provide a detailed material estimate, check for regulatory compliance, and suggest waste reduction strategies.
    
    CRITICAL INSTRUCTIONS:
    1. PRICING: Use local market rates for ${settings.country} (${settings.region}). Currency: ${settings.currencyCode}.
    2. REGULATORY COMPLIANCE: Identify visual aspects that must adhere to local building codes (e.g., structural integrity, fire safety, setbacks). Flag potential issues.
    3. WASTE REDUCTION: Identify materials where specific cutting lists or handling methods could save money (e.g., brick off-cuts, rebar optimization).
    
    Context: ${regionContext}
    User Request: ${userPrompt || "General material estimate"}
    
    REQUIREMENTS:
    1. MATERIAL LIST: Identify visible/inferred materials with specifications.
    2. COMPLIANCE CHECK: 3-5 checks based on local codes for ${settings.country}.
    3. WASTE ADVISOR: Practical tips to save material cost.

    Return JSON only matching the schema.
  `;

  // Create image parts for all inputs with correct MIME type extraction
  const imageParts = base64Images.map(img => {
    let mimeType = "image/jpeg"; // Default
    let data = img;

    if (img.startsWith("data:")) {
      const matches = img.match(/^data:([^;]+);base64,(.+)$/);
      if (matches) {
        mimeType = matches[1];
        data = matches[2];
      }
    } else if (img.includes(',')) {
      // Fallback split if regex fails but comma exists
      const parts = img.split(',');
      data = parts[1];
    }

    return {
      inlineData: {
        mimeType: mimeType,
        data: data
      }
    };
  });

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: {
        parts: [
          ...imageParts,
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  category: { type: Type.STRING },
                  quantity: { type: Type.NUMBER },
                  unit: { type: Type.STRING },
                  unitPrice: { type: Type.NUMBER },
                  totalPrice: { type: Type.NUMBER },
                  confidence: { type: Type.NUMBER },
                  supplierLink: { type: Type.STRING }
                },
                required: ["name", "quantity", "unit", "unitPrice", "totalPrice"]
              }
            },
            totalCost: { type: Type.NUMBER },
            currency: { type: Type.STRING },
            currencySymbol: { type: Type.STRING },
            analysisNotes: { type: Type.STRING },
            dimensions: {
              type: Type.OBJECT,
              properties: {
                width: { type: Type.STRING },
                height: { type: Type.STRING },
                area: { type: Type.STRING }
              }
            },
            compliance: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  status: { type: Type.STRING, enum: ["pass", "warning", "fail"] },
                  description: { type: Type.STRING },
                  codeReference: { type: Type.STRING }
                },
                required: ["category", "status", "description"]
              }
            },
            wasteReduction: {
              type: Type.OBJECT,
              properties: {
                totalPotentialSaving: { type: Type.NUMBER },
                tips: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      material: { type: Type.STRING },
                      tip: { type: Type.STRING },
                      potentialSaving: { type: Type.NUMBER }
                    }
                  }
                }
              },
              required: ["totalPotentialSaving", "tips"]
            }
          }
        }
      }
    });

    if (response.text) {
      const data = JSON.parse(response.text);
      // Add unique IDs for React keys and ensure items array exists
      const items = Array.isArray(data.items) ? data.items : [];
      data.items = items.map((item: any, index: number) => ({
        ...item,
        id: `item-${index}-${Date.now()}`
      }));
      // Fallback if AI forgets symbol
      if (!data.currencySymbol) data.currencySymbol = settings.currencySymbol;
      
      // Safety checks for new fields
      if (!data.compliance) data.compliance = [];
      if (!data.wasteReduction) data.wasteReduction = { totalPotentialSaving: 0, tips: [] };

      return data;
    }
    throw new Error("No data returned");

  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
};

export const suggestImprovements = async (
  base64Images: string[],
  settings: UserSettings
): Promise<RenovationSuggestion[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const imageParts = base64Images.map(img => {
    let mimeType = "image/jpeg";
    let data = img;
    if (img.startsWith("data:")) {
      const matches = img.match(/^data:([^;]+);base64,(.+)$/);
      if (matches) {
        mimeType = matches[1];
        data = matches[2];
      }
    } else if (img.includes(',')) {
      const parts = img.split(',');
      data = parts[1];
    }
    return { inlineData: { mimeType, data } };
  });

  const prompt = `
    Role: Creative Architect & Cost Estimator.
    Task: Analyze the building in these images and suggest 3 valuable improvements.
    
    RULES:
    1. Must be implementable during the CURRENT construction phase (e.g. changing window sizes, adding a porch, reinforcing foundation) or immediate post-construction.
    2. Include ROI justification.
    
    Location Context: ${settings.country}, ${settings.region}.
    Currency: ${settings.currencyCode} (${settings.currencySymbol}).
    
    For each suggestion:
    1. Title & Description.
    2. Materials needed (Specific list).
    3. Estimated Cost in ${settings.currencyCode}.
    4. Added Value/ROI (e.g. "Increases resale value by 15%").
    
    Return JSON format only.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: {
      parts: [...imageParts, { text: prompt }]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            addedValue: { type: Type.STRING },
            estimatedCost: { type: Type.NUMBER },
            materials: { type: Type.ARRAY, items: { type: Type.STRING } },
            roi: { type: Type.STRING }
          }
        }
      }
    }
  });

  if (response.text) {
    const data = JSON.parse(response.text);
    // Ensure data is an array before mapping
    if (Array.isArray(data)) {
        return data.map((item: any, idx: number) => ({
        ...item,
        id: `renov-${idx}-${Date.now()}`
        }));
    }
  }
  return [];
};

export const askSiteAssistant = async (question: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: question,
    config: {
      systemInstruction: "You are a helpful, expert construction site assistant. Answer questions about building materials, methods, codes, and unit conversions concisely. Keep responses short and practical for a mobile screen."
    }
  });
  return response.text || "I'm not sure about that, sorry.";
};
