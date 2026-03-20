
import React from 'react';
import { RepairTicket, CustomFieldDef } from '../types.ts';
import { AppleLogo } from './icons.tsx';
import { useAppSettings } from '../hooks/useAppSettings.ts';

interface PrintableTicketProps {
  ticket: RepairTicket;
  printSettings: any;
  customFieldDefs: CustomFieldDef[];
}

const PrintableTicket: React.FC<PrintableTicketProps> = ({ ticket }) => {
  const diagCost = ticket.costs?.diagnostic || 0;
  
  // Calcul intelligent des prestations
  const servicesTotal = ticket.services?.reduce((sum, s) => sum + s.price, 0) || 0;
  const total = diagCost + servicesTotal;
  
  const advance = ticket.costs?.advance || 0;
  const balance = Math.abs(total - advance);

  const dateStr = new Date(ticket.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const hourStr = new Date(ticket.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  const textLabel = { fontSize: '7pt', fontWeight: 'bold', color: '#666', textTransform: 'uppercase' as const };
  const textValue = { fontSize: '9pt', fontWeight: '900', color: '#000' };

  const getPowerStatusLabel = (status: PowerOnStatus) => {
    switch(status) {
      case 'charge_systeme': return "OUI, CHARGE LE SYSTÈME";
      case 'ne_charge_pas': return "OUI, NE CHARGE PAS LE SYSTÈME";
      case 'bootloop': return "AFFICHAGE / BOOT LOOP";
      case 'ecran_casse': return "OUI, ÉCRAN CASSÉ";
      case 'ecran_non_fonctionnel': return "OUI, ÉCRAN NON FONCTIONNEL";
      case 'rien_ne_saffiche': return "OUI, PAS D'AFFICHAGE";
      case 'non':
      default: return "NON, NE S'ALLUME PAS";
    }
  };

  return (
    <div className="printable-page" style={{ padding: '8mm 10mm', justifyContent: 'flex-start', gap: '2.5mm' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1.5pt solid #000', paddingBottom: '2mm' }}>
          <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '2mm', marginBottom: '1mm' }}>
                <AppleLogo style={{ width: '18pt', height: '18pt', color: '#000' }} />
                <h1 style={{ fontSize: '20pt', fontWeight: '900', letterSpacing: '-0.05em', margin: 0 }}>TGS - CI</h1>
              </div>
              <p style={{ fontSize: '7pt', fontWeight: 'bold', textTransform: 'uppercase', color: '#000', margin: '0 0 1mm 0' }}>Expertise & Réparation MacBook Apple</p>
              <div style={{ fontSize: '7pt', color: '#444', lineHeight: '1.2' }}>Cocody Faya, Carrefour Coq Ivoir, Abidjan<br/><strong>+225 07 57 13 35 07</strong></div>
          </div>
          <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '8pt', fontWeight: '900', color: '#FFF', background: '#000', padding: '1mm 3mm', marginBottom: '1mm', borderRadius: '0.8mm', display: 'inline-block' }}>FICHE DE DÉPÔT</div>
              {ticket.isReIntervention && (
                  <div style={{ fontSize: '7pt', fontWeight: '900', color: '#FFF', background: '#c53030', padding: '1mm 2mm', marginLeft: '2mm', borderRadius: '0.8mm', display: 'inline-block' }}>RÉ-INTERVENTION / SAV</div>
              )}
              <div style={{ fontSize: '16pt', fontWeight: '900', fontFamily: 'monospace', color: '#0071e3' }}>#{ticket.id}</div>
              <div style={{ fontSize: '7.5pt', fontWeight: '900', marginTop: '0.5mm', color: '#000' }}>
                ENREGISTRÉ LE : {dateStr} À {hourStr}
              </div>
          </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4mm' }}>
          <section style={{ border: '0.5pt solid #000', padding: '2mm', borderRadius: '1.5mm' }}>
              <h2 style={{ fontSize: '7.5pt', fontWeight: '900', borderBottom: '0.5pt solid #000', paddingBottom: '0.5mm', marginBottom: '1.5mm' }}>👤 CLIENT</h2>
              <div style={textLabel}>Nom Complet</div>
              <div style={textValue}>{ticket.client.name.toUpperCase()}</div>
              <div style={textLabel}>Contact WhatsApp</div>
              <div style={{ ...textValue, color: '#0071e3' }}>{ticket.client.phone}</div>
          </section>
          <section style={{ border: '0.5pt solid #000', padding: '2mm', borderRadius: '1.5mm' }}>
              <h2 style={{ fontSize: '7.5pt', fontWeight: '900', borderBottom: '0.5pt solid #000', paddingBottom: '0.5mm', marginBottom: '1.5mm' }}>💻 APPAREIL</h2>
              <div style={textLabel}>Modèle & N° de Modèle</div>
              <div style={textValue}>{ticket.macModel} {ticket.modelNumber ? `(${ticket.modelNumber})` : ''}</div>
              <div style={textLabel}>N° de Série (S/N)</div>
              <div style={{ ...textValue, fontSize: '8.5pt', fontFamily: 'monospace' }}>{ticket.serialNumber || 'NON SPÉCIFIÉ'}</div>
          </section>
      </div>

      {/* SECTION ÉTAT & INVENTAIRE */}
      <section style={{ border: '0.6pt solid #000', padding: '2mm', borderRadius: '1.5mm' }}>
          <h2 style={{ fontSize: '7.5pt', fontWeight: '900', textTransform: 'uppercase', marginBottom: '2mm', borderBottom: '0.3pt solid #EEE' }}>📦 État à la réception & Inventaire</h2>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: '5mm' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5mm' }}>
                  <div style={{ fontSize: '7pt' }}>
                      <strong style={{ color: '#0071e3' }}>ALLUMAGE :</strong> {getPowerStatusLabel(ticket.powerOnStatus)}
                  </div>
                  <div style={{ fontSize: '7pt' }}>
                      <strong style={{ color: '#0071e3' }}>ÉTAT BATTERIE :</strong> {ticket.batteryFunctional === 'yes' ? 'FONCTIONNELLE' : ticket.batteryFunctional === 'no' ? 'HS / DÉGRADÉE' : 'INCONNU (À TESTER)'}
                  </div>
                  <div style={{ fontSize: '7pt' }}>
                      <strong style={{ color: '#0071e3' }}>COQUE PROTECTION :</strong> {ticket.caseIncluded ? `OUI (Couleur: ${ticket.caseColor || 'non précisée'})` : 'NON'}
                  </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5mm' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.5mm', fontSize: '7pt' }}>
                      <div style={{ width: '2.5mm', height: '2.5mm', border: '0.5pt solid #000', background: ticket.chargerIncluded ? '#000' : 'transparent' }}></div>
                      <strong>CHARGEUR :</strong> {ticket.chargerIncluded ? 'OUI (A TESTER)' : 'NON'}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.5mm', fontSize: '7pt' }}>
                      <div style={{ width: '2.5mm', height: '2.5mm', border: '0.5pt solid #000', background: ticket.bagIncluded ? '#000' : 'transparent' }}></div>
                      <strong>SAC DE TRANSPORT :</strong> {ticket.bagIncluded ? 'OUI' : 'NON'}
                  </div>
                  {ticket.bagIncluded && ticket.bagDescription && (
                      <div style={{ fontSize: '6.5pt', fontStyle: 'italic', paddingLeft: '4mm', color: '#555' }}>
                          Desc: {ticket.bagDescription}
                      </div>
                  )}
              </div>
          </div>
      </section>

      {/* Avertissements conditionnels pour machine ne démarrant pas ou batterie inconnue */}
      {(!ticket.powersOn || ticket.batteryFunctional === 'unknown') && (
        <div style={{ border: '1pt solid #000', padding: '3mm', borderRadius: '1.5mm', backgroundColor: '#fff', marginTop: '2mm' }}>
             {!ticket.powersOn && (
                <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#000', marginBottom: ticket.batteryFunctional === 'unknown' ? '2mm' : '0', lineHeight: '1.8' }}>
                    ⚠️ Attention : Le diagnostic basique de 5.000 F CFA ne permet pas de savoir ce qui fonctionne ou pas sur les reste des elements ( ecran, clavier, batterie, touchbar,trackpad,etc ) tant que la carte mère ne démarre pas.
                </div>
             )}
             {ticket.batteryFunctional === 'unknown' && (
                <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#000', lineHeight: '1.8' }}>
                    ℹ️ C'est uniquement lorsque la carte mère pourra démarrer et charger que nous pourrons vérifier l'état réel de la batterie.
                </div>
             )}
        </div>
      )}

      <div style={{ border: '0.6pt solid #000', padding: '2mm', backgroundColor: '#f5f5f7', borderRadius: '1.5mm' }}>
          <h2 style={{ fontSize: '7pt', fontWeight: '900', textTransform: 'uppercase', marginBottom: '1mm', color: '#0071e3' }}>📝 SYMPTÔME SIGNALÉ</h2>
          <p style={{ fontSize: '8pt', fontStyle: 'italic', margin: 0, fontWeight: '500', lineHeight: '1.3' }}>"{ticket.problemDescription}"</p>
      </div>

      <div style={{ flex: '1 1 auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                  <tr style={{ backgroundColor: '#000', color: '#FFF', fontSize: '7pt' }}>
                      <th style={{ padding: '1.5mm 2mm', textAlign: 'left' }}>DÉSIGNATION TRAVAUX / PIÈCES</th>
                      <th style={{ padding: '1.5mm 2mm', textAlign: 'right', width: '25%' }}>MONTANT (F)</th>
                  </tr>
              </thead>
              <tbody>
                  <tr style={{ borderBottom: '0.4pt solid #EEE' }}>
                      <td style={{ padding: '1.5mm 2mm', fontSize: '8pt', fontWeight: '600' }}>Expertise & Diagnostic Technique</td>
                      <td style={{ padding: '1.5mm 2mm', textAlign: 'right', fontWeight: '900', fontSize: '8pt' }}>{diagCost.toLocaleString()}</td>
                  </tr>
                  
                  <tr style={{ borderBottom: '0.4pt solid #EEE', backgroundColor: '#f0f7ff' }}>
                      <td style={{ padding: '1.5mm 2mm', fontSize: '8pt', fontWeight: '900', color: '#0071e3' }}>Détails Devis & Prestations (Sous-total)</td>
                      <td style={{ padding: '1.5mm 2mm', textAlign: 'right', fontWeight: '900', fontSize: '8pt', color: '#0071e3' }}>{servicesTotal.toLocaleString()}</td>
                  </tr>

                  {ticket.services.map((s, i) => (
                    <tr key={i} style={{ borderBottom: '0.4pt solid #EEE' }}>
                        <td style={{ padding: '1mm 4mm', fontSize: '7.5pt', color: '#555' }}>• {s.name}</td>
                        <td style={{ padding: '1mm 2mm', textAlign: 'right', fontSize: '7.5pt', color: '#555' }}>{s.price.toLocaleString()}</td>
                    </tr>
                  ))}

                  <tr style={{ borderTop: '0.8pt solid #000' }}>
                      <td style={{ padding: '2mm', textAlign: 'right', fontWeight: '900', fontSize: '8.5pt', color: '#666' }}>TOTAL ESTIMÉ</td>
                      <td style={{ padding: '2mm', textAlign: 'right', fontSize: '8.5pt', fontWeight: '900' }}>{total.toLocaleString()}</td>
                  </tr>
                  <tr style={{ color: '#c53030' }}>
                      <td style={{ padding: '1mm 2mm', textAlign: 'right', fontSize: '7.5pt', fontWeight: 'bold' }}>ACOMPTE VERSÉ (-)</td>
                      <td style={{ padding: '1mm 2mm', textAlign: 'right', fontSize: '8pt', fontWeight: '900' }}>{advance.toLocaleString()}</td>
                  </tr>
                  <tr style={{ background: '#0071e3', color: '#FFF' }}>
                      <td style={{ padding: '2mm', textAlign: 'right', fontSize: '9pt', fontWeight: '900' }}>SOLDE À RÉGLER</td>
                      <td style={{ padding: '2mm', textAlign: 'right', fontSize: '10pt', fontWeight: '900' }}>{balance.toLocaleString()} F CFA</td>
                  </tr>
              </tbody>
          </table>
      </div>

      <div style={{ border: '0.6pt solid #000', padding: '2mm', borderRadius: '1.5mm' }}>
          <div style={{ fontSize: '7px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '1mm', borderBottom: '0.4pt solid #000', lineHeight: '1.5' }}>📄 Conditions TGS - CI</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1mm', fontSize: '6px', fontWeight: 'bold', lineHeight: '1.6' }}>
            <div style={{ textAlign: 'justify' }}><span style={{ fontWeight: '900', color: '#0071e3' }}>Diagnostic :</span> Forfait fixe de 5 000 F CFA dû dès l'ouverture de l'appareil.</div>
            <div style={{ textAlign: 'justify' }}><span style={{ fontWeight: '900', color: '#0071e3' }}>Garantie Apple :</span> Le client reconnaît que l'intervention technique sur les circuits logiques et composants propriétaires (Puces Mx, T2 Security) par nos soins annule définitivement la garantie constructeur Apple d'origine.</div>
            <div style={{ textAlign: 'justify' }}><span style={{ fontWeight: '900', color: '#0071e3' }}>Limitation de Responsabilité :</span> TGS-CI est tenu à une obligation de moyens. En raison de la complexité des cartes mères MacBook, l'atelier ne peut être tenu responsable des pannes intermittentes ou des défauts de structure (oxydation cachée, micro-fissures) révélés lors du démontage.</div>
            <div style={{ textAlign: 'justify' }}><span style={{ fontWeight: '900', color: '#0071e3' }}>Sauvegarde :</span> La responsabilité des données stockées (SSD soudés) incombe exclusivement au client. TGS-CI ne garantit pas la récupération des données en cas de défaillance critique du circuit logique.</div>
            <div style={{ textAlign: 'justify' }}><span style={{ fontWeight: '900', color: '#0071e3' }}>Abandon :</span> Tout matériel non récupéré dans un délai de 90 jours après notification est considéré comme abandonné et pourra être recyclé pour couvrir les frais engagés.</div>
          </div>
          <div style={{ marginTop: '1mm', fontSize: '7px', fontWeight: '900', color: '#c53030', textAlign: 'center', paddingTop: '1mm', borderTop: '0.3pt dashed #DDD' }}>⚠ L'OUVERTURE DE L'APPAREIL ANNULE LA GARANTIE CONSTRUCTEUR APPLE ⚠</div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6mm', marginTop: '2mm' }}>
          <div style={{ textAlign: 'center' }}>
              <p style={{ fontSize: '7pt', fontWeight: '900', margin: '0 0 1mm 0' }}>SIGNATURE DU CLIENT</p>
              <div style={{ height: '12mm', border: '0.5pt solid #000', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#FBFBFD' }}>
                  {ticket.clientSignature && <img src={ticket.clientSignature} style={{ maxHeight: '90%' }} />}
              </div>
          </div>
          <div style={{ textAlign: 'center' }}>
              <p style={{ fontSize: '7pt', fontWeight: '900', margin: '0 0 1mm 0' }}>VISA ATELIER / CACHET</p>
              <div style={{ height: '12mm', border: '0.6pt dashed #AAA', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ color: '#AAA', fontWeight: '900', fontSize: '7pt' }}>TGS - CÔTE D'IVOIRE</span>
              </div>
          </div>
      </div>
    </div>
  );
};

export default PrintableTicket;
