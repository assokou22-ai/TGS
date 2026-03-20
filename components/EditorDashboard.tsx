
import React, { useState, useMemo, useEffect } from 'react';
import useServices from '../hooks/useServices.ts';
import StockManager from './StockManager.tsx';
import { 
    PencilIcon, 
    TrashIcon,
    ChartBarIcon,
    WrenchScrewdriverIcon,
    CurrencyEuroIcon,
    UserGroupIcon,
    BookOpenIcon,
    ClockIcon,
    ListBulletIcon,
    DocumentArrowDownIcon,
    ArrowPathIcon,
    CloudArrowDownIcon,
    DocumentDuplicateIcon,
    ExclamationTriangleIcon,
    PlusCircleIcon,
    SparklesIcon,
    GlobeAltIcon,
    ShoppingCartIcon,
    BuildingStorefrontIcon
} from './icons.tsx';
import { RepairServiceItem, LogEntry, RepairTicket, Client, Appointment } from '../types.ts';
import ERPDashboard from './ERPDashboard.tsx';
import useLogs from '../hooks/useLogs.ts';
import ClientManager from './ClientManager.tsx';
import Modal from './Modal.tsx';
import AppSettingsManager from './AppSettingsManager.tsx';
import CustomCssEditor from './CustomCssEditor.tsx';
import RepairDetail from './RepairDetail.tsx';
import RepairForm from './RepairForm.tsx';
import CustomFieldsManager from './CustomFieldsManager.tsx';
import DeviceHistoryViewer from './DeviceHistoryViewer.tsx';
import InternalDocSearch from './InternalDocSearch.tsx';
import MacModelWebSearch from './MacModelWebSearch.tsx';
import OngoingOrdersView from './OngoingOrdersView.tsx';
import { playTone } from '../utils/audio.ts';
import ExportManager from './ExportManager.tsx';
import BackupManager from './BackupManager.tsx';
import KnowledgeBaseManager from './KnowledgeBaseManager.tsx';
import DashboardLayout, { NavItem } from './DashboardLayout.tsx';
import SimpleDocumentGenerator from './SimpleDocumentGenerator.tsx';
import TicketArchive from './TicketArchive.tsx';
import PreviewModal from './PreviewModal.tsx';
import PrintableTicket from './PrintableTicket.tsx';
import { useAppSettings } from '../hooks/useAppSettings.ts';
import ProblemModelMatrix from './ProblemModelMatrix.tsx';
import ConfirmationModal from './ConfirmationModal.tsx';
import ErrorBoundaryWrapper from './ErrorBoundaryWrapper.tsx';

const LogViewer: React.FC<{ logs: LogEntry[] }> = ({ logs }) => {
    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
            <h2 className="text-xl font-bold mb-4">Journal des Modifications</h2>
            {logs.length > 0 ? (
                <ul className="space-y-2 max-h-96 overflow-y-auto pr-2">
                    {logs.map(log => (
                        <li key={log.id} className="flex items-center p-2 bg-gray-100 dark:bg-gray-700 rounded-md text-sm">
                            <span className={`w-2 h-2 rounded-full ${log.type === 'Ajout' ? 'bg-green-500' : 'bg-red-500'} mr-3 flex-shrink-0`} title={log.type}></span>
                            <span className="text-gray-500 dark:text-gray-400 mr-3 flex-shrink-0">
                                {new Date(log.timestamp).toLocaleString('fr-FR')}
                            </span>
                            <span className="truncate">{log.message}</span>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-gray-500">Aucune modification enregistrée.</p>
            )}
        </div>
    );
};

const ServiceEditForm: React.FC<{
    service: RepairServiceItem;
    onSave: (service: RepairServiceItem) => void;
    onCancel: () => void;
}> = ({ service, onSave, onCancel }) => {
    const [formData, setFormData] = useState(service);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: name === 'price' ? Number(value) || 0 : value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };

    const inputStyle = "mt-1 block w-full p-2.5 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 outline-none transition-all";

    return (
        <form onSubmit={handleSubmit} className="p-2 space-y-6">
            <div>
                <h2 className="text-2xl font-black text-gray-900 dark:text-white uppercase tracking-tighter">Édition Service</h2>
                <p className="text-xs text-gray-500 uppercase font-bold tracking-widest mt-1">Identifiant : {service.id}</p>
            </div>

            <div className="space-y-4">
                <div>
                    <label htmlFor="name" className="block text-[10px] font-black uppercase text-gray-500 mb-1 ml-1">Libellé de la prestation</label>
                    <input type="text" id="name" name="name" value={formData.name} onChange={handleChange} className={inputStyle} required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="price" className="block text-[10px] font-black uppercase text-gray-500 mb-1 ml-1">Prix de vente (F CFA)</label>
                        <input type="number" id="price" name="price" value={formData.price} onChange={handleChange} className={inputStyle} required />
                    </div>
                    <div>
                        <label htmlFor="category" className="block text-[10px) font-black uppercase text-gray-500 mb-1 ml-1">Catégorie métier</label>
                        <input type="text" id="category" name="category" value={formData.category} onChange={handleChange} className={inputStyle} required />
                    </div>
                </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                <button type="button" onClick={onCancel} className="px-6 py-2.5 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-gray-200 transition-all">Annuler</button>
                <button type="submit" className="px-8 py-2.5 bg-blue-600 text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-900/40 hover:bg-blue-500 transition-all">Mettre à jour</button>
            </div>
        </form>
    );
};

const ServiceManager: React.FC<{ addLog: (category: 'Service', type: 'Ajout' | 'Suppression', message: string) => void; }> = ({ addLog }) => {
    const { services, addService, updateService, deleteService } = useServices();
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [serviceToEdit, setServiceToEdit] = useState<RepairServiceItem | null>(null);
    const [serviceToDelete, setServiceToDelete] = useState<RepairServiceItem | null>(null);
    const [filter, setFilter] = useState('');

    const filteredServices = useMemo(() => {
        if (!filter) return services;
        const low = filter.toLowerCase();
        return services.filter(s => s.name.toLowerCase().includes(low) || s.category.toLowerCase().includes(low));
    }, [services, filter]);

    const handleAdd = async () => {
        const name = prompt("Nom du service :");
        const priceStr = prompt("Prix (en F CFA) :");
        const category = prompt("Catégorie (ex: Remplacement, Logiciel) :");
        if (name && priceStr && category) {
            try {
                const price = parseInt(priceStr, 10);
                if (!isNaN(price)) {
                    await addService({ name, price, category });
                    addLog('Service', 'Ajout', `Service ajouté : ${name}`);
                    playTone(660, 150);
                } else {
                    alert("Le prix doit être un nombre.");
                }
            } catch (error) {
                console.error("Failed to add service:", error);
            }
        }
    };
    
    const confirmDelete = async () => {
        if (serviceToDelete) {
            try {
                await deleteService(serviceToDelete.id);
                addLog('Service', 'Suppression', `Service supprimé : ${serviceToDelete.name}`);
                setServiceToDelete(null);
            } catch (error) {
                console.error("Failed to delete service:", error);
            }
        }
    };

    const handleEdit = (service: RepairServiceItem) => {
        setServiceToEdit(service);
        setIsEditModalOpen(true);
    };

    const handleUpdate = async (service: RepairServiceItem) => {
        if (serviceToEdit) {
            try {
                await updateService(service);
                addLog('Service', 'Ajout', `Service modifié : ${service.name} -> ${service.price} F`);
                playTone(660, 150);
            } catch (error) {
                 console.error("Failed to update service:", error);
            } finally {
                setIsEditModalOpen(false);
                setServiceToEdit(null);
            }
        }
    };

    return (
      <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 animate-fade-in">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
                <h2 className="text-2xl font-black text-gray-900 dark:text-white uppercase tracking-tighter">Catalogue Services & Tarifs</h2>
                <p className="text-sm text-gray-500 font-medium">Configurez les prestations proposées à l'accueil et leurs prix fixes.</p>
            </div>
            <div className="flex gap-2 w-full md:w-auto">
                <div className="relative flex-grow md:w-64">
                    <input 
                        type="text" 
                        placeholder="Filtrer un service..." 
                        value={filter}
                        onChange={e => setFilter(e.target.value)}
                        className="w-full p-2.5 pl-10 rounded-xl bg-gray-50 dark:bg-gray-900 text-sm border border-gray-200 dark:border-gray-700 focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    <ListBulletIcon className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
                </div>
                <button onClick={handleAdd} className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-blue-900/20 hover:bg-blue-500 transition-all">
                    <PlusCircleIcon className="w-5 h-5"/>
                    Ajouter
                </button>
            </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-700">
            <table className="w-full text-sm text-left text-gray-700 dark:text-gray-300">
                <thead className="text-[10px] font-black text-gray-500 dark:text-gray-400 uppercase bg-gray-50 dark:bg-gray-900/50 border-b border-gray-100 dark:border-gray-700 tracking-[0.15em]">
                    <tr>
                        <th className="px-6 py-4">Nom de la Prestation</th>
                        <th className="px-6 py-4">Catégorie</th>
                        <th className="px-6 py-4 text-right">Tarif (F CFA)</th>
                        <th className="px-6 py-4 text-center">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                    {filteredServices.map(service => (
                        <tr key={service.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors group">
                            <td className="px-6 py-4 font-bold text-gray-900 dark:text-white uppercase tracking-tight">{service.name}</td>
                            <td className="px-6 py-4">
                                <span className="px-3 py-1 bg-gray-100 dark:bg-gray-800 text-[10px] font-black rounded-lg uppercase tracking-wider">{service.category}</span>
                            </td>
                            <td className="px-6 py-4 text-right font-mono font-black text-blue-600 dark:text-blue-400">{service.price.toLocaleString('fr-FR')} F</td>
                            <td className="px-6 py-4">
                                <div className="flex justify-center gap-2">
                                    <button onClick={() => handleEdit(service)} className="p-2 bg-blue-600/5 hover:bg-blue-600 text-blue-600 hover:text-white rounded-lg transition-all" title="Modifier">
                                        <PencilIcon className="w-4 h-4"/>
                                    </button>
                                    <button onClick={() => setServiceToDelete(service)} className="p-2 bg-red-600/5 hover:bg-red-600 text-red-600 hover:text-white rounded-lg transition-all" title="Supprimer">
                                        <TrashIcon className="w-4 h-4"/>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
        
        {filteredServices.length === 0 && (
            <div className="py-20 text-center text-gray-400 font-bold uppercase tracking-widest text-xs">
                Aucun service ne correspond à votre recherche
            </div>
        )}

         <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} containerClassName="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-full max-w-lg m-4 p-8 border border-gray-200 dark:border-gray-700">
            {serviceToEdit && <ServiceEditForm service={serviceToEdit} onSave={handleUpdate} onCancel={() => setIsEditModalOpen(false)} />}
        </Modal>

        <ConfirmationModal
            isOpen={!!serviceToDelete}
            onClose={() => setServiceToDelete(null)}
            onConfirm={confirmDelete}
            title="Supprimer le service ?"
            message={`Voulez-vous vraiment retirer définitivement la prestation "${serviceToDelete?.name}" du catalogue ?`}
            confirmText="Supprimer du catalogue"
        />
      </div>
    );
};

interface EditorDashboardProps {
    tickets: RepairTicket[];
    updateTicket: (ticket: RepairTicket) => Promise<void>;
    deleteTicket: (ticketId: string) => Promise<void>;
    appointments: Appointment[];
    bulkUpdateTickets: (tickets: RepairTicket[]) => Promise<void>;
}

type EditorView = 'stats' | 'matrix' | 'stock' | 'services' | 'clients' | 'fiches' | 'settings' | 'design' | 'history' | 'logs' | 'docsearch' | 'websearch' | 'exports' | 'backup' | 'knowledge' | 'simpledocs' | 'ongoing_orders' | 'enterprise';

const EditorDashboard: React.FC<EditorDashboardProps> = ({ tickets, updateTicket, deleteTicket, appointments, bulkUpdateTickets }) => {
  const { logs, addLog } = useLogs();
  const [currentView, setCurrentView] = useState<EditorView>(() => {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('stockFilter') ? 'stock' : 'stats';
  });
  const [ticketToEdit, setTicketToEdit] = useState<RepairTicket | null>(null);
  const [ticketToPrint, setTicketToPrint] = useState<RepairTicket | null>(null);
  const [stockFilter] = useState<string | null>(() => {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('stockFilter');
  });
  const [locationSearch, setLocationSearch] = useState(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('stockFilter')) {
        const newUrl = new URL(window.location.href);
        newUrl.searchParams.delete('stockFilter');
        window.history.replaceState({}, '', newUrl);
        return newUrl.search;
    }
    return window.location.search;
  });
  const { settings } = useAppSettings();

  const selectedTicket = useMemo(() => {
    const urlParams = new URLSearchParams(locationSearch);
    const ticketId = urlParams.get('ticketId');
    if (ticketId) {
        return tickets.find(t => t.id === ticketId) || null;
    }
    return null;
  }, [tickets, locationSearch]);

  useEffect(() => {
    const handlePopState = () => {
        setLocationSearch(window.location.search);
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
        window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const handleSelectTicket = (ticket: RepairTicket) => {
    const newUrl = new URL(window.location.href);
    newUrl.searchParams.set('ticketId', ticket.id);
    window.history.pushState({}, '', newUrl);
    setLocationSearch(newUrl.search);
  };

  const handleBackToList = () => {
      if (ticketToEdit) {
          setTicketToEdit(null);
          return;
      }
      const newUrl = new URL(window.location.href);
      newUrl.searchParams.delete('ticketId');
      window.history.pushState({}, '', newUrl);
      setLocationSearch(newUrl.search);
  };
  
  const handleEdit = (ticket: RepairTicket) => {
    setTicketToEdit(ticket);
  };

  const handleSaveTicket = async (ticketData: Partial<RepairTicket>) => {
    if (ticketToEdit) {
        await updateTicket(ticketData as RepairTicket);
        setTicketToEdit(null);
        handleSelectTicket(ticketData as RepairTicket);
    }
  };

  const handleCancelForm = () => {
    const ticketBeingEdited = ticketToEdit;
    setTicketToEdit(null);
    if (ticketBeingEdited) {
        handleSelectTicket(ticketBeingEdited);
    }
  };
  
  const handleClientUpdate = async (originalClient: Client, newClientData: Client) => {
      const ticketsToUpdate = tickets.filter(t => {
          if(originalClient.id) return t.client.id === originalClient.id;
          return t.client.name === originalClient.name && t.client.phone === originalClient.phone;
      });
      
      if (ticketsToUpdate.length > 0) {
        const updatedTickets = ticketsToUpdate.map(ticket => ({
            ...ticket,
            client: { ...ticket.client, ...newClientData },
            updatedAt: new Date().toISOString(),
        }));
        await bulkUpdateTickets(updatedTickets);
      }
  };

  const handleDeleteClient = async (clientIdentifiers: { name: string; phone: string; id?: string }) => {
    const ticketsToDelete = tickets.filter(t => {
        if(clientIdentifiers.id) return t.client.id === clientIdentifiers.id;
        return t.client.name === clientIdentifiers.name && t.client.phone === clientIdentifiers.phone;
    });
    
    if (ticketsToDelete.length > 0) {
        for (const t of ticketsToDelete) {
            await deleteTicket(t.id);
        }
        addLog('Service' as any, 'Suppression' as any, `Client ${clientIdentifiers.name} et ses ${ticketsToDelete.length} fiche(s) supprimé(s).`);
    }
  };

  const handleExitRole = () => {
      const url = new URL(window.location.href);
      url.searchParams.delete('role');
      window.history.pushState({}, '', url);
      window.dispatchEvent(new PopStateEvent('popstate'));
  };

  const navItems: NavItem[] = [
      {id: 'stats', label: 'Supervision', icon: ChartBarIcon, isActive: currentView === 'stats', onClick: () => setCurrentView('stats') },
      {id: 'stock', label: 'Stock', icon: WrenchScrewdriverIcon, isActive: currentView === 'stock', onClick: () => setCurrentView('stock'), featureId: 'mod_stock' },
      {id: 'services', label: 'Tarifs Prestations', icon: CurrencyEuroIcon, isActive: currentView === 'services', onClick: () => setCurrentView('services') },
      {id: 'clients', label: 'Clients', icon: UserGroupIcon, isActive: currentView === 'clients', onClick: () => setCurrentView('clients'), featureId: 'mod_clients' },
      {id: 'enterprise', label: 'Fiches client Entreprise', icon: BuildingStorefrontIcon, isActive: currentView === 'enterprise', onClick: () => setCurrentView('enterprise') },
      {id: 'simpledocs', label: 'Documents', icon: DocumentDuplicateIcon, isActive: currentView === 'simpledocs', onClick: () => setCurrentView('simpledocs'), featureId: 'mod_documents' },
      {id: 'knowledge', label: 'Base de Fichiers', icon: CloudArrowDownIcon, isActive: currentView === 'knowledge', onClick: () => setCurrentView('knowledge'), featureId: 'mod_knowledge' },
      {id: 'websearch', label: 'Grounding Web', icon: GlobeAltIcon, isActive: currentView === 'websearch', onClick: () => setCurrentView('websearch'), featureId: 'tool_ai_search' },
      {id: 'docsearch', label: 'Recherche IA', icon: BookOpenIcon, isActive: currentView === 'docsearch', onClick: () => setCurrentView('docsearch'), featureId: 'tool_ai_search' },
      {id: 'matrix', label: 'Matrice Pannes', icon: ExclamationTriangleIcon, isActive: currentView === 'matrix', onClick: () => setCurrentView('matrix') },
      {id: 'fiches', label: 'Archives Fiches', icon: ListBulletIcon, isActive: currentView === 'fiches', onClick: () => setCurrentView('fiches') },
      {id: 'ongoing_orders', label: 'Suivi Commandes', icon: ShoppingCartIcon, isActive: currentView === 'ongoing_orders', onClick: () => setCurrentView('ongoing_orders'), featureId: 'menu_finance' },
      {id: 'exports', label: 'Exports', icon: DocumentArrowDownIcon, isActive: currentView === 'exports', onClick: () => setCurrentView('exports'), featureId: 'mod_exports' },
      {id: 'settings', label: 'Paramètres', icon: PencilIcon, isActive: currentView === 'settings', onClick: () => setCurrentView('settings') },
      {id: 'design', label: 'Design CSS', icon: SparklesIcon, isActive: currentView === 'design', onClick: () => setCurrentView('design') },
      {id: 'history', label: 'Historique', icon: ClockIcon, isActive: currentView === 'history', onClick: () => setCurrentView('history') },
      {id: 'logs', label: 'Logs', icon: ListBulletIcon, isActive: currentView === 'logs', onClick: () => setCurrentView('logs') },
      {id: 'backup', label: 'Sauvegarde', icon: ArrowPathIcon, isActive: currentView === 'backup', onClick: () => setCurrentView('backup'), featureId: 'mod_backup' },
  ];

  const viewLabels: Record<EditorView, string | undefined> = {
      stats: undefined,
      matrix: 'Analyse Pannes',
      fiches: 'Archives Clients',
      ongoing_orders: 'Suivi Commandes en Cours',
      stock: 'Gestion Matériel',
      services: 'Tarification',
      clients: 'Fichier Clients',
      enterprise: 'Comptes Entreprise',
      simpledocs: 'Générateur Documents',
      knowledge: 'Base de Données Fichiers',
      websearch: 'Vérificateur Compatibilité Web',
      docsearch: 'Expert IA Documentaire',
      exports: 'Centre d\'Exportation',
      settings: 'Configuration Logiciel',
      design: 'Studio CSS Live',
      history: 'Historique Connexions',
      logs: 'Journal Modifications',
      backup: 'Archivage Système'
  };

  const renderCurrentView = () => {
    switch (currentView) {
      case 'stats': return <ERPDashboard tickets={tickets} appointments={appointments} />;
      case 'matrix': return <ProblemModelMatrix tickets={tickets} />;
      case 'fiches': return <TicketArchive tickets={tickets} onSelectTicket={handleSelectTicket} onPrintTicket={setTicketToPrint} onEditTicket={handleEdit} onDeleteTicket={deleteTicket} />;
      case 'ongoing_orders': return <OngoingOrdersView />;
      case 'enterprise': return <TicketArchive tickets={tickets.filter(t => t.client.isEnterprise)} onSelectTicket={handleSelectTicket} onPrintTicket={setTicketToPrint} onEditTicket={handleEdit} onDeleteTicket={deleteTicket} />;
      case 'stock': return <StockManager addLog={addLog} initialFilter={stockFilter || undefined} />;
      case 'services': return <ServiceManager addLog={addLog} />;
      case 'clients': return <ClientManager tickets={tickets} onUpdateClient={handleClientUpdate} onDeleteClient={handleDeleteClient} />;
      case 'simpledocs': return <SimpleDocumentGenerator />;
      case 'websearch': return <MacModelWebSearch />;
      case 'docsearch': return <InternalDocSearch />;
      case 'knowledge': return <KnowledgeBaseManager />;
      case 'exports': return <ExportManager />;
      case 'settings': return <div className="space-y-6"><AppSettingsManager /><CustomFieldsManager /></div>;
      case 'design': return <CustomCssEditor />;
      case 'history': return <DeviceHistoryViewer />;
      case 'logs': return <LogViewer logs={logs} />;
      case 'backup': return <BackupManager />;
      default: return null;
    }
  };

  if (ticketToEdit) {
    return (
        <DashboardLayout title="Éditeur" navItems={navItems} onBack={handleBackToList} onExitRole={handleExitRole}>
            <ErrorBoundaryWrapper name="Formulaire Édition">
                <RepairForm tickets={tickets} ticketToEdit={ticketToEdit} onSave={handleSaveTicket} onCancel={handleCancelForm} role="Editeur" />
            </ErrorBoundaryWrapper>
        </DashboardLayout>
    );
  }
  
  if (selectedTicket) {
    return (
        <DashboardLayout 
            title="Éditeur" 
            navItems={navItems} 
            onBack={handleBackToList} 
            onExitRole={handleExitRole}
        >
            <ErrorBoundaryWrapper name="Détail Réparation">
                <RepairDetail 
                    ticket={selectedTicket} 
                    onBack={handleBackToList} 
                    onUpdate={updateTicket} 
                    onDelete={deleteTicket} 
                    role="Editeur" 
                    onEdit={handleEdit} 
                />
            </ErrorBoundaryWrapper>
        </DashboardLayout>
    );
  }

  return (
    <DashboardLayout 
        title="Éditeur" 
        subtitle={viewLabels[currentView]} 
        navItems={navItems}
        onBack={currentView !== 'stats' ? () => setCurrentView('stats') : undefined}
        onExitRole={handleExitRole}
    >
        <ErrorBoundaryWrapper name={viewLabels[currentView] || 'Vue Console'}>
            {renderCurrentView()}
        </ErrorBoundaryWrapper>
        {ticketToPrint && (
            <PreviewModal
                isOpen={!!ticketToPrint}
                onClose={() => setTicketToPrint(null)}
                fileName={`fiche_${ticketToPrint.id}.pdf`}
            >
                <PrintableTicket 
                    ticket={ticketToPrint} 
                    printSettings={settings.print} 
                    customFieldDefs={settings.customFields.ticket} 
                />
            </PreviewModal>
        )}
    </DashboardLayout>
  );
};

export default EditorDashboard;
