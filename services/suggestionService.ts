
import { dbGetSuggestions, dbPutSuggestion, dbClearSuggestions } from './dbService.ts';
import { SuggestionRecord, SuggestionCategory } from '../types.ts';

/**
 * Récupère les suggestions pour une catégorie donnée.
 */
export const getSuggestions = async (category: SuggestionCategory): Promise<string[]> => {
    try {
        const records = await dbGetSuggestions();
        const record = records.find(r => r.category === category);
        return record ? record.values : [];
    } catch (e) {
        return [];
    }
};

/**
 * Enregistre une nouvelle valeur dans la mémoire de l'application.
 */
export const addSuggestion = async (category: SuggestionCategory, value: string): Promise<void> => {
    try {
        const cleanedValue = value.trim();
        // On ne stocke que les phrases significatives (ex: "Écran cassé" oui, "e" non)
        if (!cleanedValue || cleanedValue.length < 3) return;

        const records = await dbGetSuggestions();
        const record = records.find(r => r.category === category);

        if (record) {
            // Éviter les doublons (insensible à la casse)
            const exists = record.values.some(v => v.toLowerCase() === cleanedValue.toLowerCase());
            if (!exists) {
                // On garde les 50 dernières suggestions les plus pertinentes/récentes
                const newValues = [cleanedValue, ...record.values].slice(0, 50);
                await dbPutSuggestion({ ...record, values: newValues });
            }
        } else {
            await dbPutSuggestion({ category, values: [cleanedValue] });
        }
    } catch (error) {
        console.warn(`Suggestion non enregistrée [${category}]:`, error);
    }
};

/**
 * Apprend d'un objet (ex: un ticket entier) en extrayant les champs pertinents.
 */
export const learnFromData = async (data: any, mappings: Record<string, SuggestionCategory>) => {
    for (const [field, category] of Object.entries(mappings)) {
        const value = data[field];
        if (typeof value === 'string' && value.length > 3) {
            await addSuggestion(category, value);
        }
    }
};

export const clearSuggestions = async (): Promise<void> => {
    await dbClearSuggestions();
    window.location.reload();
};
