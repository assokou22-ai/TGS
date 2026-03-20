import React, { useState, useEffect, useRef } from 'react';
import { Role, FeatureId } from '../types.ts';
import SyncStatusIndicator from './SyncStatusIndicator.tsx';
import { ArrowLeftIcon, ArrowUturnLeftIcon, ListBulletIcon, XCircleIcon } from './icons.tsx';
import GlobalSearch from './GlobalSearch.tsx';
import { useAppSettings } from '../hooks/useAppSettings.ts';
import DailyWisdomMarquee from './DailyWisdomMarquee.tsx';

export interface NavItem {
    id: string;
    label: string;
    icon: React.FC<React.SVGProps<SVGSVGElement>>;
    onClick?: () => void;
    isActive?: boolean;
    featureId?: FeatureId;
}

interface DashboardLayoutProps {
    title: string;
    subtitle?: string;
    navItems: NavItem[];
    children: React.ReactNode;
    sidebarFooter?: React.ReactNode;
    onBack?: () => void;
    onExitRole?: () => void;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ title, navItems, children, onBack, onExitRole }) => {
    const { isFeatureEnabled } = useAppSettings();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    
    const roleFromUrl = new URLSearchParams(window.location.search).get('role');
    const roleMap: Record<string, Role> = {
        'accueil': 'Accueil',
        'technicien': 'Technicien',
        'editeur': 'Editeur',
        'factureetcommande': 'Facture et Commande'
    };
    const currentRole = roleMap[roleFromUrl || ''] || 'Accueil';

    // Amélioration scroll horizontal PC (convertit scroll vertical en horizontal au survol)
    useEffect(() => {
        const el = scrollContainerRef.current;
        if (!el) return;

        const onWheel = (e: WheelEvent) => {
            if (e.deltaY === 0) return;
            e.preventDefault();
            el.scrollTo({
                left: el.scrollLeft + e.deltaY * 2,
                behavior: 'smooth'
            });
        };

        el.addEventListener('wheel', onWheel, { passive: false });
        return () => el.removeEventListener('wheel', onWheel);
    }, []);

    const handleNavClick = (onClick?: () => void) => {
        if (onClick) onClick();
        setIsMobileMenuOpen(false);
    };

    const visibleItems = navItems.filter(item => !item.featureId || isFeatureEnabled(item.featureId));

    return (
        <div className="flex flex-col min-h-screen bg-black text-white">
            {/* BARRE DE NAVIGATION FIXE */}
            <header className="fixed top-0 left-0 right-0 z-50 glass h-16 flex items-center shadow-2xl px-3 md:px-6">
                <div className="max-w-[1800px] w-full mx-auto flex items-center justify-between gap-2 md:gap-4">
                    
                    <div className="flex items-center gap-2 md:gap-4 shrink-0 overflow-hidden">
                        <button 
                            onClick={onExitRole}
                            className="p-2 hover:bg-white/10 rounded-full transition-all text-apple-muted hover:text-white shrink-0"
                            title="Menu Principal"
                        >
                            <ArrowUturnLeftIcon className="w-5 h-5" />
                        </button>

                        <div className="w-px h-6 bg-white/10 hidden xs:block shrink-0"></div>

                        <div className="flex items-center gap-2 md:gap-3 shrink-0 overflow-hidden">
                            {onBack && (
                                <button 
                                    onClick={onBack}
                                    className="flex items-center justify-center w-8 h-8 md:w-9 md:h-9 bg-apple-blue rounded-full text-white shadow-lg hover:scale-105 active:scale-95 transition-all shrink-0"
                                >
                                    <ArrowLeftIcon className="w-4 h-4 md:w-5 md:h-5" />
                                </button>
                            )}
                            
                            <h1 className="text-[10px] xs:text-xs md:text-sm font-black text-apple-blue uppercase tracking-[0.2em] italic truncate max-w-[120px] xs:max-w-none">
                                {title}
                            </h1>
                        </div>
                    </div>
                    
                    {/* NAVIGATION DESKTOP : SCROLLABLE HORIZONTAL AVEC DÉGRADÉS */}
                    <div className="hidden lg:block relative flex-1 mx-2 overflow-hidden">
                        {/* Masques de dégradé pour indiquer le scroll */}
                        <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-black to-transparent z-10 pointer-events-none opacity-50"></div>
                        <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-black to-transparent z-10 pointer-events-none opacity-50"></div>
                        
                        <nav 
                            ref={scrollContainerRef}
                            className="flex items-center gap-1 overflow-x-auto no-scrollbar py-2 px-8 mask-scroll"
                        >
                            {visibleItems.map((item) => (
                                <button
                                    key={item.id}
                                    onClick={() => handleNavClick(item.onClick)}
                                    className={`
                                        flex items-center gap-2 px-5 py-2 rounded-full font-black text-[10px] uppercase tracking-widest transition-all duration-300 shrink-0
                                        ${item.isActive 
                                            ? 'bg-apple-blue text-white shadow-lg shadow-blue-500/30' 
                                            : 'text-slate-400 hover:text-white hover:bg-white/5'
                                        }
                                    `}
                                >
                                    {item.icon && <item.icon className="w-3.5 h-3.5 opacity-70" />}
                                    <span>{item.label}</span>
                                </button>
                            ))}
                        </nav>
                    </div>
                    
                    <div className="flex items-center gap-3 md:gap-4 shrink-0">
                        <GlobalSearch currentRole={currentRole} />
                        
                        <div className="w-px h-6 bg-white/10 hidden sm:block"></div>
                        
                        <div className="hidden md:block">
                            <SyncStatusIndicator />
                        </div>

                        <button 
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                            className={`lg:hidden p-2 rounded-xl transition-all ${isMobileMenuOpen ? 'bg-apple-blue text-white' : 'bg-white/5 text-apple-muted border border-white/10'}`}
                        >
                            {isMobileMenuOpen ? <XCircleIcon className="w-6 h-6" /> : <ListBulletIcon className="w-6 h-6" />}
                        </button>
                    </div>
                </div>
            </header>

            {/* OVERLAY MENU MOBILE */}
            {isMobileMenuOpen && (
                <div className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-2xl animate-fade-in flex flex-col overflow-y-auto">
                    <div className="p-8 pt-24 max-w-lg mx-auto w-full">
                        <div className="mb-10 text-center">
                            <p className="text-apple-blue font-black uppercase tracking-[0.3em] text-[10px] mb-2">Modules {title}</p>
                            <h2 className="text-3xl font-black text-white tracking-tighter uppercase">Menu Rapide</h2>
                        </div>
                        
                        <div className="grid grid-cols-2 xs:grid-cols-3 gap-4">
                            {visibleItems.map((item) => (
                                <button
                                    key={item.id}
                                    onClick={() => handleNavClick(item.onClick)}
                                    className={`
                                        flex flex-col items-center justify-center aspect-square rounded-[32px] border transition-all gap-3 p-4
                                        ${item.isActive 
                                            ? 'bg-apple-blue border-blue-400 text-white shadow-2xl shadow-blue-500/40' 
                                            : 'bg-white/5 border-white/10 text-apple-muted'
                                        }
                                    `}
                                >
                                    <item.icon className={`w-8 h-8 ${item.isActive ? 'text-white' : 'text-apple-blue'}`} />
                                    <span className="text-[10px] font-black uppercase text-center leading-tight tracking-widest">{item.label}</span>
                                </button>
                            ))}
                        </div>

                        <div className="mt-12 flex justify-center pt-8 border-t border-white/5">
                            <button onClick={() => setIsMobileMenuOpen(false)} className="text-xs font-black uppercase text-slate-500 hover:text-white transition-colors">Fermer</button>
                        </div>
                    </div>
                </div>
            )}

            <main className="flex-1 mt-16 flex flex-col overflow-x-hidden">
                <DailyWisdomMarquee />
                <div className="max-w-[1800px] w-full mx-auto p-4 md:p-8 transition-all animate-slide-up">
                    {children}
                </div>
            </main>
            
            <div className="sm:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-40">
                <SyncStatusIndicator />
            </div>
        </div>
    );
};

export default DashboardLayout;