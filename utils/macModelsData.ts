
export interface MacModelInfo {
  model_number: string;
  name: string;
  colors: string[];
}

export const MAC_MODELS_DB: MacModelInfo[] = [
  // MODÈLES SPÉCIFIQUES DEMANDÉS
  {
    model_number: "A3113",
    name: "MacBook Air 13",
    colors: ["Minuit", "Lumière stellaire", "Gris sidéral", "Argent"]
  },
  {
    model_number: "A1708",
    name: "MacBook Pro 13",
    colors: ["Gris sidéral", "Argent"]
  },
  // MODÈLES SILICON (M1/M2/M3/M4)
  {
    model_number: "A2337",
    name: "MacBook Air 13 (M1)",
    colors: ["Gris sidéral", "Argent", "Or"]
  },
  {
    model_number: "A2338",
    name: "MacBook Pro 13 (M1/M2)",
    colors: ["Gris sidéral", "Argent"]
  },
  {
    model_number: "A2681",
    name: "MacBook Air 13 (M2)",
    colors: ["Minuit", "Lumière stellaire", "Gris sidéral", "Argent"]
  },
  {
    model_number: "A2442",
    name: "MacBook Pro 14 (M1)",
    colors: ["Gris sidéral", "Argent"]
  },
  {
    model_number: "A2779",
    name: "MacBook Pro 14 (M2)",
    colors: ["Gris sidéral", "Argent"]
  },
  {
    model_number: "A2992",
    name: "MacBook Pro 14 (M3)",
    colors: ["Noir sidéral", "Argent"]
  },
  {
    model_number: "A3114",
    name: "MacBook Air 15 (M3)",
    colors: ["Minuit", "Lumière stellaire", "Gris sidéral", "Argent"]
  },
  {
    model_number: "A2941",
    name: "MacBook Air 15 (M2)",
    colors: ["Minuit", "Lumière stellaire", "Gris sidéral", "Argent"]
  },
  // MODÈLES INTEL COURANTS (Atelier)
  {
    model_number: "A1466",
    name: "MacBook Air 13 (Legacy)",
    colors: ["Argent"]
  },
  {
    model_number: "A1502",
    name: "MacBook Pro 13 (Retina)",
    colors: ["Argent"]
  },
  {
    model_number: "A1706",
    name: "MacBook Pro 13 (Touch Bar)",
    colors: ["Gris sidéral", "Argent"]
  },
  {
    model_number: "A1989",
    name: "MacBook Pro 13 (Touch Bar)",
    colors: ["Gris sidéral", "Argent"]
  },
  {
    model_number: "A2159",
    name: "MacBook Pro 13 (Touch Bar)",
    colors: ["Gris sidéral", "Argent"]
  },
  {
    model_number: "A1398",
    name: "MacBook Pro 15 (Retina)",
    colors: ["Argent"]
  }
];

export const findMacByModel = (modelPart: string): MacModelInfo | undefined => {
  const normalized = modelPart.trim().toUpperCase();
  return MAC_MODELS_DB.find(m => m.model_number === normalized);
};
