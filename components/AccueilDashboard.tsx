
import React, { useState, useEffect, useMemo } from 'react';
import { RepairTicket, RepairStatus, Role } from '../types.ts';
import RepairList from './RepairList.tsx';
import RepairDetail from './RepairDetail.tsx';
import RepairForm from './RepairForm.tsx';
import EnterpriseRepairForm from './EnterpriseRepairForm.tsx';
import { PlusCircleIcon, CalendarDaysIcon, ListBulletIcon, BookOpenIcon, BuildingStorefrontIcon } from './icons.tsx';
import AppointmentCalendarView from './AppointmentCalendarView.tsx';
import PreviewModal from './PreviewModal.tsx';
import PrintableTicket from './PrintableTicket.tsx';
import PrintableEnterpriseBon from './PrintableEnterpriseBon.tsx';
import ConfirmationModal from './ConfirmationModal.tsx';
import { useAppSettings } from '../hooks/useAppSettings.ts';
import DashboardLayout, { NavItem } from './DashboardLayout.tsx';
import TicketArchive from './TicketArchive.tsx';

interface AccueilDashboardProps {
    tickets: RepairTicket[];
    addTicket: (ticket: Partial<RepairTicket>, role: Role) => Promise<RepairTicket>;
    updateTicket: (ticket: RepairTicket, oldId?: string) => Promise<void>;
    deleteTicket: (ticketId: string) => Promise<void>;
}

const AccueilDashboard: React.FC<AccueilDashboardProps> = ({ tickets, addTicket, updateTicket, deleteTicket }) => {
    const [isCreating, setIsCreating] = useState(false);
    const [isCreatingEnterprise, setIsCreatingEnterprise] = useState(false);
    const [ticketToEdit, setTicketToEdit] = useState<RepairTicket | null>(null);
    const [ticketToPrint, setTicketToPrint] = useState<RepairTicket | null>(null);
    const [ticketToDelete, setTicketToDelete] = useState<RepairTicket | null>(null);
    const [view, setView] = useState<'list' | 'calendar' | 'archive' | 'enterprise'>('list');
    const [locationSearch, setLocationSearch] = useState(window.location.search);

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
        const handlePopState = () => setLocationSearch(window.location.search);
        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, []);

    const handleSelectTicket = (ticket: RepairTicket) => {
        setIsCreating(false);
        setIsCreatingEnterprise(false);
        setTicketToEdit(null);
        const newUrl = new URL(window.location.href);
        newUrl.searchParams.set('ticketId', ticket.id);
        window.history.pushState({}, '', newUrl);
        setLocationSearch(newUrl.search);
    };

    const handleBack = () => {
        if (isCreating || isCreatingEnterprise || ticketToEdit) {
            setIsCreating(false);
            setIsCreatingEnterprise(false);
            setTicketToEdit(null);
            if (selectedTicket) handleSelectTicket(selectedTicket);
            return;
        }
        const newUrl = new URL(window.location.href);
        newUrl.searchParams.delete('ticketId');
        window.history.pushState({}, '', newUrl);
        setLocationSearch(newUrl.search);
        if (view !== 'list') setView('list');
    };

    const handleExitRole = () => {
        const url = new URL(window.location.href);
        url.searchParams.delete('role');
        window.history.pushState({}, '', url);
        window.dispatchEvent(new PopStateEvent('popstate'));
    };

    const handleEdit = (ticket: RepairTicket) => {
        setSelectedTicket(null);
        setIsCreating(false);
        setIsCreatingEnterprise(false);
        setTicketToEdit(ticket);
    };

    const confirmDelete = async () => {
        if (ticketToDelete) {
            await deleteTicket(ticketToDelete.id);
            setTicketToDelete(null);
            handleBack();
        }
    };

    const handleSaveTicket = async (ticketData: Partial<RepairTicket>, action: 'new' | 'close' | 'print', oldId?: string): Promise<RepairTicket | void> => {
        if (ticketToEdit) {
            await updateTicket(ticketData as RepairTicket, oldId);
            setTicketToEdit(null);
            handleSelectTicket(ticketData as RepairTicket);
            return ticketData as RepairTicket;
        } else {
            const newTicket = await addTicket(ticketData, 'Accueil');
            if (action === 'close') {
                setIsCreating(false);
                setIsCreatingEnterprise(false);
                handleSelectTicket(newTicket);
            } else if (action === 'print') {
                setIsCreating(false);
                setIsCreatingEnterprise(false);
                setTicketToPrint(newTicket);
            }
            return newTicket;
        }
    };

    const navItems: NavItem[] = [
        { id: 'list', label: 'Suivi', icon: ListBulletIcon, isActive: view === 'list' && !isCreating && !isCreatingEnterprise && !selectedTicket, onClick: () => { setView('list'); handleBack(); } },
        { id: 'archive', label: 'Toutes les Fiches', icon: BookOpenIcon, isActive: view === 'archive' && !isCreating && !isCreatingEnterprise && !selectedTicket, onClick: () => { setView('archive'); handleBack(); } },
        { id: 'calendar', label: 'RDV', icon: CalendarDaysIcon, isActive: view === 'calendar' && !isCreating && !isCreatingEnterprise && !selectedTicket, onClick: () => { setView('calendar'); handleBack(); } },
        { id: 'new', label: 'Nouveau Dossier', icon: PlusCircleIcon, isActive: isCreating, onClick: () => { handleBack(); setIsCreating(true); } },
        { id: 'enterprise', label: 'Fiches client Entreprise', icon: BuildingStorefrontIcon, isActive: (view === 'enterprise' || isCreatingEnterprise) && !selectedTicket, onClick: () => { setView('enterprise'); handleBack(); } },
    ];

    const enterpriseTickets = tickets.filter(t => t.client.isEnterprise);

    return (
        <DashboardLayout 
            title="Accueil" 
            navItems={navItems}
            onBack={(selectedTicket || isCreating || isCreatingEnterprise || ticketToEdit || view !== 'list') ? handleBack : undefined}
            onExitRole={handleExitRole}
        >
            {isCreating || (ticketToEdit && !ticketToEdit.client.isEnterprise) ? (
                <RepairForm tickets={tickets} onSave={handleSaveTicket} onCancel={handleBack} ticketToEdit={ticketToEdit} role="Accueil" />
            ) : isCreatingEnterprise || (ticketToEdit && ticketToEdit.client.isEnterprise) ? (
                <EnterpriseRepairForm tickets={tickets} onSave={handleSaveTicket} onCancel={handleBack} />
            ) : selectedTicket ? (
                <RepairDetail ticket={selectedTicket} onBack={handleBack} onUpdate={updateTicket} onDelete={() => setTicketToDelete(selectedTicket)} role="Accueil" onEdit={handleEdit} />
            ) : view === 'archive' ? (
                <TicketArchive tickets={tickets} onSelectTicket={handleSelectTicket} onPrintTicket={setTicketToPrint} onEditTicket={handleEdit} onDeleteTicket={async (id) => setTicketToDelete(tickets.find(t=>t.id===id)||null)} />
            ) : view === 'enterprise' ? (
                <div className="space-y-6">
                    <div className="apple-card p-8 bg-purple-600/5 border border-purple-500/20 flex flex-col sm:flex-row justify-between items-center gap-4">
                         <div>
                            <h2 className="text-xl font-black text-white uppercase italic tracking-tighter mb-2">Portefeuille Entreprises</h2>
                            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Dossiers techniques liés aux comptes professionnels et flottes de parc.</p>
                         </div>
                         <button 
                            onClick={() => setIsCreatingEnterprise(true)}
                            className="flex items-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-500 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-xl shadow-purple-900/40"
                         >
                            <PlusCircleIcon className="w-5 h-5" />
                            Nouvelle Fiche Entreprise
                         </button>
                    </div>
                    <TicketArchive 
                        tickets={enterpriseTickets} 
                        onSelectTicket={handleSelectTicket} 
                        onPrintTicket={setTicketToPrint} 
                        onEditTicket={handleEdit} 
                        onDeleteTicket={async (id) => setTicketToDelete(tickets.find(t=>t.id===id)||null)} 
                    />
                </div>
            ) : view === 'list' ? (
                 <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 md:gap-6">
                    <RepairList title="À Diagnostiquer" tickets={tickets} onSelectTicket={handleSelectTicket} onEditTicket={handleEdit} onDeleteTicket={async (id) => setTicketToDelete(tickets.find(t=>t.id===id)||null)} statusToShow={[RepairStatus.A_DIAGNOSTIQUER]} loading={false} />
                    <RepairList title="Diagnostic" tickets={tickets} onSelectTicket={handleSelectTicket} onEditTicket={handleEdit} onDeleteTicket={async (id) => setTicketToDelete(tickets.find(t=>t.id===id)||null)} statusToShow={[RepairStatus.DIAGNOSTIC_EN_COURS, RepairStatus.DEVIS_A_VALIDER]} loading={false} />
                    <RepairList title="En réparation" tickets={tickets} onSelectTicket={handleSelectTicket} onEditTicket={handleEdit} onDeleteTicket={async (id) => setTicketToDelete(tickets.find(t=>t.id===id)||null)} statusToShow={[RepairStatus.DEVIS_APPROUVE, RepairStatus.EN_ATTENTE_DE_PIECES, RepairStatus.REPARATION_EN_COURS, RepairStatus.TESTS_EN_COURS]} loading={false} />
                    <RepairList title="Prêt / Terminé" tickets={tickets} onSelectTicket={handleSelectTicket} onEditTicket={handleEdit} onDeleteTicket={async (id) => setTicketToDelete(tickets.find(t=>t.id===id)||null)} statusToShow={[RepairStatus.TERMINE, RepairStatus.NON_REPARABLE]} loading={false} />
                    <RepairList title="Rendus" tickets={tickets} onSelectTicket={handleSelectTicket} onEditTicket={handleEdit} onDeleteTicket={async (id) => setTicketToDelete(tickets.find(t=>t.id===id)||null)} statusToShow={[RepairStatus.RENDU]} loading={false} />
                </div>
            ) : (
                <AppointmentCalendarView tickets={tickets} />
            )}
            
            {ticketToPrint && (
                <PreviewModal isOpen={!!ticketToPrint} onClose={() => setTicketToPrint(null)} fileName={`fiche_${ticketToPrint.id}.pdf`}>
                    <div className="flex flex-col">
                        <PrintableTicket ticket={ticketToPrint} printSettings={settings.print} customFieldDefs={settings.customFields.ticket} />
                        {ticketToPrint.client.isEnterprise && <PrintableEnterpriseBon ticket={ticketToPrint} />}
                    </div>
                </PreviewModal>
            )}

            <ConfirmationModal
                isOpen={!!ticketToDelete}
                onClose={() => setTicketToDelete(null)}
                onConfirm={confirmDelete}
                title="Confirmer la suppression ?"
                message={`Voulez-vous vraiment effacer le dossier de ${ticketToDelete?.client.name} ? Cette opération est définitive.`}
                confirmText="Oui, Supprimer"
                confirmButtonClass="bg-red-600 hover:bg-red-500 shadow-lg shadow-red-900/20"
            />
        </DashboardLayout>
    );
};

export default AccueilDashboard;
