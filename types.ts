
// types.ts (Version enrichie avec inventaire détaillé)

export type ThemeType = 'system' | 'clair' | 'sombre' | 'bleu-apple' | 'vert-nature' | 'ia-aleatoire' | 'monochrome' | 'vga-classic';

export interface ColorPalette {
    primary: string;
    secondary: string;
    bg: string;
    surface: string;
    text: string;
    textMuted: string;
    accent: string;
}

export type FeatureId = 
    | 'menu_accueil' | 'menu_technicien' | 'menu_editeur' | 'menu_finance'
    | 'tool_ai_reports' | 'tool_ai_diag' | 'tool_ai_price' | 'tool_ai_correction' | 'tool_ai_search'
    | 'mod_stock' | 'mod_clients' | 'mod_documents' | 'mod_knowledge' | 'mod_multimedia' | 'mod_appointments'
    | 'mod_backup' | 'mod_exports' | 'mod_legal_folder' | 'mod_diagnostic_b' | 'mod_enterprise_clients';

export interface AppFeatures {
    enabled: Record<FeatureId, boolean>;
    requireSession: Record<FeatureId, boolean>;
}

export type Role = 'Accueil' | 'Technicien' | 'Editeur' | 'Facture et Commande';

export enum RepairStatus {
    A_DIAGNOSTIQUER = 'À diagnostiquer',
    DIAGNOSTIC_EN_COURS = 'Diagnostic en cours',
    DEVIS_A_VALIDER = 'Devis à valider',
    DEVIS_APPROUVE = 'Devis approuvé',
    EN_ATTENTE_DE_PIECES = 'En attente de pièces',
    REPARATION_EN_COURS = 'Réparation en cours',
    TESTS_EN_COURS = 'Tests en cours',
    TERMINE = 'Terminé',
    RENDU = 'Rendu',
    NON_REPARABLE = 'Non réparable',
    ANNULE = 'Annulé',
}

export enum EntryCondition {
    BOOT_DISPLAY = "Démarre et s'affiche (Scénario A)",
    BOOT_NO_DISPLAY = "Démarre mais pas d'affichage (Scénario B)",
    NO_POWER = "Ne démarre pas / Aucune réaction (Scénario C)",
}

export type PowerOnStatus = 
    | 'non' 
    | 'charge_systeme' 
    | 'ne_charge_pas' 
    | 'bootloop' 
    | 'ecran_casse' 
    | 'ecran_non_fonctionnel' 
    | 'rien_ne_saffiche';

export interface Attachment {
    id: string;
    name: string;
    type: 'image' | 'video' | 'audio' | 'pdf';
    data: string;
    createdAt: string;
}

export interface Client {
    id?: string;
    name: string;
    phone: string;
    secondaryPhone?: string;
    email?: string;
    customFields?: Record<string, string>;
    isEnterprise?: boolean;
}

export interface Costs {
    diagnostic: number;
    repair: number;
    advance: number;
}

export interface RepairServiceItem {
    id: string;
    updatedAt: string;
    name: string;
    price: number;
    category: string;
}

export interface HistoryEntry {
    timestamp: string;
    user: Role;
    action: string;
}

export interface DiagnosticCheck {
    component: string;
    status: 'Non testé' | 'OK' | 'Problème' | 'Non testable (état machine)';
    notes: string;
}

export interface DiagnosticPoint {
    item: string;
    notes: string;
    status?: 'OK' | 'NOK' | 'N/A'; // Ajout pour le rapport P4
}

export interface TensionValue {
    line: string;
    value: string;
    status: 'Correct' | 'Anormal' | 'Absent';
}

export interface DiagnosticSheetBData {
  entryCondition: EntryCondition;
  testDuration: string;
  repairDelay: string;
  diagnosticPoints: DiagnosticPoint[];
  tensionValues: TensionValue[];
  visualInspection: string;
  images?: string[];
}

export type LegalTemplateId = 'bon' | 'attestation' | 'cession';

export interface RepairTicket {
    id: string;
    createdAt: string;
    updatedAt: string;
    diagnosticCreatedAt?: string;
    lastNotifiedAt?: string;
    status: RepairStatus;
    client: Client;
    macBrand: string; 
    macModel: string;
    modelNumber?: string; // Ajout du numéro AXXXX
    macColor?: string;
    serialNumber?: string;
    problemDescription: string;
    technicianNotes?: string;
    estimatedWorkDelay?: string;
    costs: Costs;
    powersOn: boolean;
    powerOnStatus: PowerOnStatus;
    chargerIncluded: boolean; 
    bagIncluded: boolean;
    bagDescription?: string;
    caseIncluded: boolean;
    caseColor?: string;
    batteryFunctional: 'unknown' | 'yes' | 'no';
    warrantyVoidAgreed: boolean;
    dataBackupAck: boolean;
    clientSignature?: string;
    services: RepairServiceItem[];
    history: HistoryEntry[];
    diagnosticReport?: DiagnosticCheck[];
    diagnosticImages?: string[];
    attachments?: Attachment[];
    customFields?: Record<string, string>;
    diagnosticSheetB?: DiagnosticSheetBData;
    multimediaEnabled?: boolean;
    printDiagnosticIntegrated?: boolean; 
    showExpertiseB?: boolean;
    printFunctionalTests?: boolean; // NOUVEAU P4
    printLegalDocument?: boolean;
    selectedLegalTemplate?: LegalTemplateId;
    
    // Champs SAV enrichis
    isReIntervention?: boolean;
    reInterventionReason?: string; // Raison du retour (Client)
    warrantyInterventionReport?: string; // Rapport de correction (Technicien)
}

export interface StockItem {
    id: string;
    updatedAt: string;
    name: string; 
    quantity: number;
    category: string;
    reference?: string;
    cost?: number; 
    sellingPrice?: number;
    color?: string;
    compatibleModels?: string[];
    condition?: 'Neuf' | 'Occasion' | 'Reconditionné';
    alertThreshold?: number;
    supplier?: string;
    location?: string;
    entryDate?: string;
    isActive?: boolean;
    customFields: Record<string, string>;
}

export interface StockUsage {
    id: string;
    stock_id: string;
    ticket_id: string;
    quantite_utilisee: number;
    date: string;
    stockName?: string;
}

export interface ExternalPurchase {
    id: string;
    ticket_id: string;
    item_name: string;
    collaborator_name: string;
    purchase_price: number;
    sale_price: number;
    date: string;
}

export type SuggestionCategory = 
    | 'problem_description' 
    | 'mac_models' 
    | 'mac_colors'
    | 'service_name' 
    | 'diagnostic_notes' 
    | 'customServiceName' 
    | 'power_on_details'
    | 'collaborator_names'
    | 'bag_descriptions'
    | 'case_colors';

export interface SuggestionRecord {
    category: SuggestionCategory | string;
    values: string[];
}

export interface DocumentItem {
    description: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
}

export type FactureStatus = 'Brouillon' | 'Finalisé' | 'Payé' | 'Annulé';

export interface Facture {
    id: string;
    updatedAt: string;
    numero: string;
    date: string;
    clientName: string;
    clientPhone: string;
    macModel: string;
    macColor?: string;
    macSpecs?: string;
    macSerialNumber?: string;
    macModelNumber?: string;
    macScreenSize?: string;
    macCondition?: 'Neuf' | 'Occasion';
    items: DocumentItem[];
    total: number;
    status: FactureStatus;
    warranty?: string;
    advance: number;
    message?: string;
}

export type DocumentStatus = FactureStatus | 'Envoyé' | 'Accepté' | 'Refusé' | 'Commandé' | 'Reçu';

export interface Proforma {
    id: string;
    updatedAt: string;
    numero: string;
    date: string;
    clientName: string;
    clientPhone: string;
    macModel: string;
    macColor?: string;
    macSpecs?: string;
    items: DocumentItem[];
    total: number;
    status: 'Brouillon' | 'Envoyé' | 'Accepté' | 'Refusé';
    message?: string;
}

export type PurchaseType = 'Écran' | 'MacBook Pro' | 'MacBook Air' | 'Batterie' | 'Clavier' | 'Autre';

export interface Commande {
    id: string;
    updatedAt: string;
    numero: string;
    date: string;
    supplierName: string;
    clientName?: string;
    clientPhone: string;
    macModel: string;
    macColor?: string;
    macSpecs?: string;
    items: DocumentItem[];
    total: number;
    status: 'Brouillon' | 'Commandé' | 'Reçu' | 'Annulé' | 'Payé';
    deliveryDelay?: string;
    warranty?: string;
    advance: number;
    message?: string;
    isRevenue?: boolean; 
    purchaseType?: PurchaseType | string;
    macDetails?: {
        processor?: string;
        ram?: string;
        ssd?: string;
        screenSize?: string;
        condition?: 'Neuf' | 'Occasion';
        hasBox?: 'Oui' | 'Non';
    };
    partDetails?: {
        size?: string;
        color?: string;
        condition?: 'Neuf' | 'Occasion';
    };
}

export interface Appointment {
    id: string;
    createdAt: string;
    updatedAt: string;
    date: string; 
    time: string; 
    clientName: string;
    clientPhone: string;
    reason: 'Récupération' | 'Dépôt' | 'Diagnostic' | 'Autre';
    notes?: string;
    ticketId?: string;
}

export interface DeviceSession {
    id: string;
    timestamp: string;
}

export interface LogEntry {
    id: string;
    timestamp: string;
    category: 'Service' | 'Stock' | 'Finance';
    type: 'Ajout' | 'Suppression';
    message: string;
}

export interface SimpleDocument {
    id: string;
    updatedAt: string;
    title: string;
    content: string;
    date: string;
    recipientName?: string;
}

export interface StoredDocument {
    id: string;
    name: string; 
    type: string; 
    size: number; 
    category: string; 
    uploadDate: string;
    data: string; 
    description: string; 
}

export interface CustomFieldDef {
    id: string;
    label: string;
}

export interface SerializedAppSettings {
  theme: string;
  customCss: string;
  clauses: string[];
  customFields: {
    ticket: CustomFieldDef[];
    stock: CustomFieldDef[];
    client: CustomFieldDef[];
  };
}

export interface BackupData {
    tickets: RepairTicket[];
    stock: StockItem[];
    services: RepairServiceItem[];
    suggestions: SuggestionRecord[];
    appointments: Appointment[];
    factures: Facture[];
    proformas: Proforma[];
    commandes: Commande[];
    simpleDocuments: SimpleDocument[];
    storedDocuments: StoredDocument[];
    stockUsage?: StockUsage[];
    externalPurchases?: ExternalPurchase[];
    appSettings?: SerializedAppSettings;
}

export interface StoredBackup {
    id?: number;
    date: string;
    data: BackupData;
}

export type EntityType = 
    | 'ticket' | 'stock' | 'stockUsage' | 'externalPurchase' | 'service' | 'facture' | 'proforma' | 'commande' 
    | 'appointment' | 'deviceSession' | 'simpleDocument' | 'storedDocument' | 'suggestions';

export interface SyncQueueItem {
    id: number;
    timestamp: number;
    entity: EntityType;
    entityId: string;
    operation: 'put' | 'delete';
    payload?: any;
}
