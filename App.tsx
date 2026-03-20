import React, { useState, useEffect, ErrorInfo, ReactNode } from 'react';
import { Role } from './types.ts';
import RoleSelection from './components/RoleSelection.tsx';
import StoreSelection from './components/StoreSelection.tsx';
import AdminDashboard from './components/AdminDashboard.tsx';
import AccueilDashboard from './components/AccueilDashboard.tsx';
import EditorDashboard from './components/EditorDashboard.tsx';
import FactureCommandeDashboard from './components/FactureCommandeDashboard.tsx';
import CustomStyleInjector from './components/CustomStyleInjector.tsx';
import useRepairTickets from './hooks/useRepairTickets.ts';
import useAppointments from './hooks/useAppointments.ts';
import { useTheme } from './hooks/useTheme.ts';
import { initializeSyncService, processSyncQueue } from './services/syncService.ts';
import { initializeRealtimeSync } from './services/realtimeService.ts';
import { dbAddDeviceSession } from './services/dbService.ts';

interface ErrorBoundaryProps {
  children?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Composant Error Boundary pour capturer les erreurs fatales de l'interface.
 */
class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("App Error Boundary caught an uncaught error:", error, errorInfo);
  }

  render() {
    const { hasError } = this.state;
    const { children } = this.props;

    if (hasError) {
      return (
        <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-8 text-center font-sans">
          <div className="max-w-md bg-zinc-900 border border-red-900/50 p-10 rounded-3xl shadow-2xl">
            <div className="w-16 h-16 bg-red-600/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="text-3xl">⚠️</span>
            </div>
            <h1 className="text-2xl font-black uppercase tracking-tight mb-2">Instabilité Système</h1>
            <p className="text-zinc-400 text-sm mb-8 leading-relaxed">
                Une erreur inattendue a interrompu l'interface. Vos données locales sont protégées.
            </p>
            <button 
                onClick={() => window.location.reload()} 
                className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-2xl uppercase tracking-widest text-xs transition-all shadow-xl shadow-blue-900/40"
            >
                Redémarrer le logiciel
            </button>
          </div>
        </div>
      );
    }
    
    return children;
  }
}

const AppContent: React.FC = () => {
    useTheme();

    const [storeId, setStoreId] = useState<string | null>(sessionStorage.getItem('mac-repair-app-storeId'));
    const [role, setRole] = useState<Role | null>(null);
    const [isKeySelected, setIsKeySelected] = useState<boolean>(true);

    useEffect(() => {
        const checkApiKey = async () => {
            try {
                if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
                    const selected = await window.aistudio.hasSelectedApiKey();
                    setIsKeySelected(selected);
                }
            } catch (err) {
                console.warn("AI Studio API key check failed, assuming standard environment.", err);
            }
        };
        checkApiKey();
    }, []);

    const { tickets, addTicket, updateTicket, deleteTicket, bulkUpdateTickets } = useRepairTickets(!!storeId);
    const { appointments } = useAppointments();

    useEffect(() => {
        if (storeId) {
            initializeSyncService().catch(console.error);
            initializeRealtimeSync();
            
            dbAddDeviceSession({
                id: `sess-${Date.now()}`,
                timestamp: new Date().toISOString()
            }).catch(console.error);

            const handleSyncRequest = () => processSyncQueue().catch(console.error);
            window.addEventListener('requestsync', handleSyncRequest);
            return () => window.removeEventListener('requestsync', handleSyncRequest);
        }
    }, [storeId]);

    useEffect(() => {
        const handlePopState = () => {
            const params = new URLSearchParams(window.location.search);
            const roleParam = params.get('role');
            if (roleParam) {
                const roleMap: Record<string, Role> = {
                    'accueil': 'Accueil',
                    'technicien': 'Technicien',
                    'editeur': 'Editeur',
                    'factureetcommande': 'Facture et Commande'
                };
                setRole(roleMap[roleParam.toLowerCase()] || null);
            } else {
                setRole(null);
            }
        };

        window.addEventListener('popstate', handlePopState);
        handlePopState();
        return () => window.removeEventListener('popstate', handlePopState);
    }, []);

    const handleSelectStore = (id: string) => {
        sessionStorage.setItem('mac-repair-app-storeId', id);
        setStoreId(id);
    };

    const handleSelectRole = (selectedRole: Role) => {
        const roleParam = selectedRole.toLowerCase().replace(/\s/g, '');
        const newUrl = new URL(window.location.href);
        newUrl.searchParams.set('role', roleParam);
        window.history.pushState({}, '', newUrl);
        setRole(selectedRole);
    };

    const handleOpenKeySelector = async () => {
        try {
            if (window.aistudio && typeof window.aistudio.openSelectKey === 'function') {
                await window.aistudio.openSelectKey();
                setIsKeySelected(true); 
            } else {
                setIsKeySelected(true);
            }
        } catch (err) {
            console.error("Failed to open key selector:", err);
            setIsKeySelected(true);
        }
    };

    if (!isKeySelected) {
        return (
            <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-8 text-center font-sans">
                <div className="max-w-md bg-zinc-900 border border-blue-900/50 p-10 rounded-3xl shadow-2xl">
                    <div className="w-16 h-16 bg-blue-600/20 rounded-full flex items-center justify-center mx-auto mb-6 text-2xl">🔑</div>
                    <h1 className="text-2xl font-black uppercase tracking-tight mb-2">Activation Requise</h1>
                    <p className="text-zinc-400 text-sm mb-8 leading-relaxed">
                        Pour utiliser les fonctionnalités d'IA (Recherche Hardware, Gemini 3 Pro), vous devez sélectionner une clé API valide issue d'un projet GCP payant.
                    </p>
                    <div className="mb-6">
                        <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-blue-400 text-[10px] font-black uppercase tracking-widest hover:underline">
                            Documentation Facturation →
                        </a>
                    </div>
                    <button 
                        onClick={handleOpenKeySelector} 
                        className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-2xl uppercase tracking-widest text-xs transition-all shadow-xl shadow-blue-900/40"
                    >
                        Sélectionner ma clé API
                    </button>
                </div>
            </div>
        );
    }

    if (!storeId) return <StoreSelection onSelectStore={handleSelectStore} />;
    if (!role) return <RoleSelection onSelectRole={handleSelectRole} />;

    return (
        <>
            <CustomStyleInjector />
            {role === 'Accueil' && <AccueilDashboard tickets={tickets} addTicket={addTicket} updateTicket={updateTicket} deleteTicket={deleteTicket} />}
            {role === 'Technicien' && <AdminDashboard tickets={tickets} updateTicket={updateTicket} deleteTicket={deleteTicket} />}
            {role === 'Editeur' && <EditorDashboard tickets={tickets} updateTicket={updateTicket} deleteTicket={deleteTicket} appointments={appointments} bulkUpdateTickets={bulkUpdateTickets} />}
            {role === 'Facture et Commande' && <FactureCommandeDashboard />}
        </>
    );
};

const App: React.FC = () => {
    return (
        <ErrorBoundary>
            <AppContent />
        </ErrorBoundary>
    );
};

export default App;