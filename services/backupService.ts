
import { BackupData, EntityType, RepairTicket, SerializedAppSettings } from '../types.ts';
import { 
    dbGetTickets, dbGetStock, dbGetServices, dbGetSuggestions, 
    dbGetAppointments, dbGetFactures, dbGetProformas, dbGetCommandes,
    dbGetSimpleDocuments, dbGetStoredDocuments, dbGetStockUsage, dbGetExternalPurchases,
    dbClearSyncQueue, dbClearLogs, dbRunRestoreTransaction, dbGet, dbPutDirect
} from './dbService.ts';
import { mergeUpdates } from '../utils/merge.ts';

const SETTINGS_LS_KEY = 'mac-repair-app-appSettings';

/**
 * Génère un nom de fichier classable par date/heure (Standard ISO Sortable)
 */
export const generateSortableFileName = (type: 'FULL' | 'FINANCE' | 'TECH'): string => {
    const now = new Date();
    const datePart = now.toISOString().split('T')[0]; // YYYY-MM-DD
    const timePart = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', 'h');
    const deviceName = (navigator.userAgent.match(/(Macintosh|Windows|iPhone|Android)/) || ['Atelier'])[0];
    
    return `${datePart}_${timePart}_TGS-CI_${type}_ARCHIVE_${deviceName}.json`;
};

/**
 * Compile les données pour une catégorie spécifique ou un élément unique
 */
export const compileSpecificBackupData = async (category?: string, id?: string, customItems?: any[]): Promise<any> => {
    const [
        tickets, stock, services, suggestions, 
        appointments, factures, proformas, commandes, 
        simpleDocs, storedDocs, stockUsage, externalPurchases
    ] = await Promise.all([
        dbGetTickets(), dbGetStock(), dbGetServices(), dbGetSuggestions(),
        dbGetAppointments(), dbGetFactures(), dbGetProformas(), dbGetCommandes(),
        dbGetSimpleDocuments(), dbGetStoredDocuments(), dbGetStockUsage(), dbGetExternalPurchases()
    ]);

    let appSettings: SerializedAppSettings | undefined;
    const storedSettings = localStorage.getItem(SETTINGS_LS_KEY);
    if (storedSettings) {
        try { appSettings = JSON.parse(storedSettings); } catch (e) { console.warn("Settings skipped."); }
    }

    const data: any = {
        identite_export: {
            logiciel: "TGS-CI Repair Management Pro",
            version_schema: "4.0",
            date_generation: new Date().toISOString(),
            origine_systeme: navigator.userAgent,
            encodage: "UTF-8",
            type_export: category || "FULL",
            cible_id: id
        },
        registre_technique: {},
        comptabilite_flux: {},
        inventaire_materiel: {},
        archives_et_memoire: {}
    };

    const filterById = (list: any[]) => {
        if (customItems) return customItems;
        return id ? list.filter(item => item.id === id) : list;
    };

    if (!category || category === 'TICKETS') {
        data.registre_technique.fiches_reparation = filterById(tickets);
    }
    if (!category || category === 'FINANCE') {
        data.comptabilite_flux.factures_clients = filterById(factures);
        data.comptabilite_flux.devis_proforma = filterById(proformas);
        data.comptabilite_flux.bons_commande = filterById(commandes);
        data.comptabilite_flux.achats_confreres_1h = filterById(externalPurchases);
    }
    if (!category || category === 'STOCK') {
        data.inventaire_materiel.catalogue_stock = filterById(stock);
        data.inventaire_materiel.historique_sorties = filterById(stockUsage);
        data.inventaire_materiel.prestations_services = filterById(services);
    }
    if (!category || category === 'DOCUMENTS') {
        data.archives_et_memoire.courriers_generes = filterById(simpleDocs);
        data.archives_et_memoire.base_connaissance_fichiers = filterById(storedDocs);
    }
    if (!category || category === 'SETTINGS') {
        data.archives_et_memoire.configuration_interface = appSettings;
        data.archives_et_memoire.lexique_ia = suggestions;
        data.archives_et_memoire.rendez_vous = appointments;
    }

    return data;
};

/**
 * Déclenche le téléchargement du fichier JSON pour une liste d'éléments personnalisée
 */
export const backupCustomData = async (category: string, items: any[], label?: string) => {
    try {
        const data = await compileSpecificBackupData(category, undefined, items);
        const now = new Date();
        const datePart = now.toISOString().split('T')[0];
        const timePart = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', 'h');
        
        const fileName = `${datePart}_${timePart}_TGS-CI_${category}_FILTERED_${label || 'LIST'}.json`;
        
        const dataStr = JSON.stringify(data, null, 2); 
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        return data;
    } catch (error) {
        console.error("Échec sauvegarde personnalisée:", error);
        throw error;
    }
};

/**
 * Déclenche le téléchargement du fichier JSON pour une catégorie ou un élément
 */
export const backupSpecificData = async (category?: string, id?: string, label?: string) => {
    try {
        const data = await compileSpecificBackupData(category, id);
        const now = new Date();
        const datePart = now.toISOString().split('T')[0];
        const timePart = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', 'h');
        
        const fileName = `${datePart}_${timePart}_TGS-CI_${category || 'EXPORT'}_${label || (id ? id : 'ARCHIVE')}.json`;
        
        const dataStr = JSON.stringify(data, null, 2); 
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        return data;
    } catch (error) {
        console.error("Échec sauvegarde spécifique:", error);
        throw error;
    }
};

/**
 * Compile les données dans une structure hiérarchique hautement organisée (V4)
 */
export const compileFullBackupData = async (): Promise<any> => {
    const [
        tickets, stock, services, suggestions, 
        appointments, factures, proformas, commandes, 
        simpleDocs, storedDocs, stockUsage, externalPurchases
    ] = await Promise.all([
        dbGetTickets(), dbGetStock(), dbGetServices(), dbGetSuggestions(),
        dbGetAppointments(), dbGetFactures(), dbGetProformas(), dbGetCommandes(),
        dbGetSimpleDocuments(), dbGetStoredDocuments(), dbGetStockUsage(), dbGetExternalPurchases()
    ]);

    let appSettings: SerializedAppSettings | undefined;
    const storedSettings = localStorage.getItem(SETTINGS_LS_KEY);
    if (storedSettings) {
        try { appSettings = JSON.parse(storedSettings); } catch (e) { console.warn("Settings skipped."); }
    }

    return {
        identite_export: {
            logiciel: "TGS-CI Repair Management Pro",
            version_schema: "4.0",
            date_generation: new Date().toISOString(),
            origine_systeme: navigator.userAgent,
            encodage: "UTF-8"
        },
        registre_technique: {
            fiches_reparation: tickets,
            journal_interventions: tickets.flatMap(t => t.history.map(h => ({ ...h, ticket_id: t.id }))),
            expertises_electroniques: tickets.filter(t => t.diagnosticSheetB).map(t => ({ ticket_id: t.id, ...t.diagnosticSheetB }))
        },
        comptabilite_flux: {
            factures_clients: factures,
            devis_proforma: proformas,
            bons_commande: commandes,
            achats_confreres_1h: externalPurchases
        },
        inventaire_materiel: {
            catalogue_stock: stock,
            historique_sorties: stockUsage,
            prestations_services: services
        },
        archives_et_memoire: {
            base_connaissance_fichiers: storedDocs,
            courriers_generes: simpleDocs,
            rendez_vous: appointments,
            lexique_ia: suggestions,
            configuration_interface: appSettings
        }
    };
};

/**
 * Déclenche le téléchargement du fichier JSON
 */
export const backupData = async (type: 'FULL' | 'FINANCE' | 'TECH' = 'FULL') => {
    try {
        const fullStructuredData = await compileFullBackupData();
        const fileName = generateSortableFileName(type);
        
        const dataStr = JSON.stringify(fullStructuredData, null, 2); 
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        return fullStructuredData;
    } catch (error) {
        console.error("Échec sauvegarde:", error);
        throw error;
    }
};

/**
 * Normalise les données pour supporter l'ancien et le nouveau format (V4)
 */
const normalizeImportData = (raw: any): Partial<BackupData> => {
    if (raw.identite_export) {
        return {
            tickets: raw.registre_technique?.fiches_reparation || [],
            stock: raw.inventaire_materiel?.catalogue_stock || [],
            services: raw.inventaire_materiel?.prestations_services || [],
            factures: raw.comptabilite_flux?.factures_clients || [],
            proformas: raw.comptabilite_flux?.devis_proforma || [],
            commandes: raw.comptabilite_flux?.bons_commande || [],
            externalPurchases: raw.comptabilite_flux?.achats_confreres_1h || [],
            simpleDocuments: raw.archives_et_memoire?.courriers_generes || [],
            storedDocuments: raw.archives_et_memoire?.base_connaissance_fichiers || [],
            appointments: raw.archives_et_memoire?.rendez_vous || [],
            suggestions: raw.archives_et_memoire?.lexique_ia || [],
            appSettings: raw.archives_et_memoire?.configuration_interface
        };
    }
    return raw;
};

/**
 * Fusion complémentaire : ajoute les éléments manquants et met à jour les existants si plus récents
 */
export const mergeDatabaseFromFile = async (raw: any, onProgress?: (msg: string) => void, categories?: string[]) => {
    const data = normalizeImportData(raw);
    
    const storeConfigs: {key: keyof BackupData, store: string, label: string, category: string}[] = [
        {key: 'tickets', store: 'tickets', label: 'Fiches Techniques', category: 'TICKETS'},
        {key: 'stock', store: 'stock', label: 'Catalogue Stock', category: 'STOCK'},
        {key: 'factures', store: 'factures', label: 'Facturations', category: 'FINANCE'},
        {key: 'commandes', store: 'commandes', label: 'Bons de Commande', category: 'FINANCE'},
        {key: 'services', store: 'services', label: 'Grille Tarifaire', category: 'STOCK'},
        {key: 'appointments', store: 'appointments', label: 'Rendez-vous', category: 'SETTINGS'},
        {key: 'simpleDocuments', store: 'simpleDocuments', label: 'Courriers', category: 'DOCUMENTS'}
    ];

    for (const config of storeConfigs) {
        if (categories && !categories.includes(config.category)) continue;

        const items = data[config.key] as any[];
        if (items && Array.isArray(items)) {
            onProgress?.(`Fusion : ${config.label}...`);
            for (const item of items) {
                const localItem = await dbGet(config.store, item.id);
                // mergeUpdates compare les timestamps pour éviter de régresser
                const merged = mergeUpdates(config.key === 'tickets' ? 'ticket' : (config.key as EntityType), localItem, item);
                await dbPutDirect(config.store, merged);
            }
        }
    }
};

/**
 * Restauration totale (Écrase la base actuelle)
 */
export const restoreFullDatabase = async (raw: any, onProgress?: (message: string) => void, categories?: string[]) => {
    let data = normalizeImportData(raw);
    
    if (categories) {
        // Filter data to only include selected categories
        const filteredData: Partial<BackupData> = {};
        if (categories.includes('TICKETS')) filteredData.tickets = data.tickets;
        if (categories.includes('STOCK')) {
            filteredData.stock = data.stock;
            filteredData.services = data.services;
        }
        if (categories.includes('FINANCE')) {
            filteredData.factures = data.factures;
            filteredData.proformas = data.proformas;
            filteredData.commandes = data.commandes;
            filteredData.externalPurchases = data.externalPurchases;
        }
        if (categories.includes('DOCUMENTS')) {
            filteredData.simpleDocuments = data.simpleDocuments;
            filteredData.storedDocuments = data.storedDocuments;
        }
        if (categories.includes('SETTINGS')) {
            filteredData.appointments = data.appointments;
            filteredData.suggestions = data.suggestions;
            filteredData.appSettings = data.appSettings;
        }
        data = filteredData;
    }

    await dbClearSyncQueue();
    await dbClearLogs();
    
    const config = [
        { name: 'tickets', storeName: 'tickets', entityName: 'fiches' },
        { name: 'stock', storeName: 'stock', entityName: 'stock' },
        { name: 'services', storeName: 'services', entityName: 'tarifs' },
        { name: 'factures', storeName: 'factures', entityName: 'factures' },
        { name: 'proformas', storeName: 'proformas', entityName: 'devis' },
        { name: 'commandes', storeName: 'commandes', entityName: 'commandes' },
        { name: 'simpleDocuments', storeName: 'simpleDocuments', entityName: 'courriers' },
        { name: 'storedDocuments', storeName: 'knowledge_files', entityName: 'fichiers' },
        { name: 'appointments', storeName: 'appointments', entityName: 'RDV' },
        { name: 'externalPurchases', storeName: 'externalPurchases', entityName: 'achats_confrères' }
    ];

    // Filter config based on available data keys
    const activeConfig = config.filter(c => data[c.name as keyof BackupData]);

    await dbRunRestoreTransaction(data, activeConfig, onProgress);

    if (data.appSettings) {
        localStorage.setItem(SETTINGS_LS_KEY, JSON.stringify(data.appSettings));
    }
};

export const getDatabaseSummary = async () => {
    const raw = await compileFullBackupData();
    const data = normalizeImportData(raw);

    return {
        tickets: data.tickets?.length || 0,
        stock: data.stock?.length || 0,
        finance: (data.factures?.length || 0) + (data.commandes?.length || 0),
        documents: (data.simpleDocuments?.length || 0),
        v4: !!raw.identite_export
    };
};

export const validateBackupSchema = (data: any): { valid: boolean; errors: string[] } => {
    if (!data) return { valid: false, errors: ['Fichier vide.'] };
    const errors: string[] = [];
    if (!data.identite_export && !data.tickets) errors.push("Format non reconnu.");
    return { valid: errors.length === 0, errors };
};

export const backupFinanceData = async (filename?: string) => backupData('FINANCE');
export const restoreFinanceDatabase = restoreFullDatabase;
export const mergeFinanceDatabaseFromFile = mergeDatabaseFromFile;

export const backupEditorData = async (filename?: string) => backupData('TECH');
export const restoreEditorDatabase = restoreFullDatabase;
export const mergeEditorDatabaseFromFile = mergeDatabaseFromFile;
