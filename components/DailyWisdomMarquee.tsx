
import React, { useMemo } from 'react';
import { SparklesIcon, ShieldCheckIcon } from './icons.tsx';

const WISDOM_MESSAGES = [
  "La politesse est la clé qui ouvre toutes les portes : un 'Bonjour' sincère change la journée du client.",
  "Traite le client en face de toi tel que tu souhaiterais être traité si tu étais à sa place.",
  "L'écoute active est la moitié de la réparation : laissez le client s'exprimer sans l'interrompre.",
  "La patience est une vertu : un client stressé par sa panne a besoin de votre calme, pas de votre hâte.",
  "Traite chaque MacBook comme s'il contenait les souvenirs les plus précieux d'une vie entière.",
  "L'honnêteté renforce la confiance : si vous ne connaissez pas la réponse, dites-le et cherchez-la.",
  "La propreté de ton espace d'accueil reflète la précision et le soin de tes réparations.",
  "Un client satisfait est ton meilleur ambassadeur ; un client déçu est une leçon que tu n'as pas encore apprise.",
  "L'empathie n'est pas une faiblesse : comprendre la détresse du client, c'est déjà commencer à l'aider.",
  "Le professionnalisme réside dans les détails : écriture soignée, bureau rangé, accueil impeccable.",
  "La ponctualité est la première forme de respect envers le temps précieux de nos clients.",
  "Tous les clients méritent la même considération, sans aucune distinction de genre, d'origine ou d'apparence.",
  "La gratitude est la mémoire du cœur : remercie chaque client pour la confiance qu'il accorde à TGS-CI.",
  "Un problème technique est avant tout une opportunité de démontrer ton excellence humaine.",
  "La discrétion est absolue : les données d'un client sont son jardin secret, n'y jetez jamais un œil.",
  "Le sourire s'entend même au travers d'un masque ou au bout du fil.",
  "La persévérance transforme chaque difficulté technique en une victoire partagée avec le client.",
  "Soyez toujours une source de solutions constructives, jamais une source de complications inutiles.",
  "Le respect ne se demande pas, il se gagne par la constance de votre excellence au quotidien.",
  "Chaque interaction à l'accueil est une chance de rendre le monde un peu plus agréable aujourd'hui.",
  "La connaissance s'accroît quand on la partage : aide tes collègues comme tu aides tes clients.",
  "Un engagement est une dette : si tu as promis d'appeler à une heure précise, fais-le sans faute.",
  "La maîtrise de soi est la plus haute des puissances face à un client difficile.",
  "Le silence est parfois la meilleure des réponses face à la colère d'autrui : restez maître de vos émotions.",
  "Visez l'excellence dans chaque geste, car la perfection est un chemin, pas une destination.",
  "L'intégrité, c'est faire ce qui est juste pour le client, même quand personne ne vous regarde.",
  "Un 'Merci' authentique a souvent plus de valeur qu'une remise commerciale pour fidéliser un cœur.",
  "Apprends quelque chose de nouveau chaque jour sur ton métier pour mieux conseiller ceux qui comptent sur toi.",
  "La communication claire et transparente évite tous les malentendus futurs : soyez précis.",
  "Reste humble dans tes succès et garde ta dignité dans tes échecs : chaque jour est un nouveau départ.",
  "La bienveillance est un langage universel que même les sourds entendent et que les aveugles voient.",
];

const DailyWisdomMarquee: React.FC = () => {
  const dailyMessage = useMemo(() => {
    const today = new Date();
    const dayOfMonth = today.getDate(); // 1 to 31
    return WISDOM_MESSAGES[(dayOfMonth - 1) % WISDOM_MESSAGES.length];
  }, []);

  return (
    <div className="relative w-full bg-apple-blue/10 border-y border-apple-blue/20 overflow-hidden py-2 backdrop-blur-md">
      <div className="flex whitespace-nowrap animate-marquee">
        <div className="flex items-center gap-4 px-4">
          <SparklesIcon className="w-4 h-4 text-apple-blue" />
          <span className="text-[11px] font-black uppercase tracking-widest text-white italic">
            Conseil du Jour :
          </span>
          <span className="text-xs font-bold text-apple-blue/90 mr-20">
            {dailyMessage}
          </span>
        </div>
        {/* Répétition pour le défilement continu */}
        <div className="flex items-center gap-4 px-4">
          <SparklesIcon className="w-4 h-4 text-apple-blue" />
          <span className="text-[11px] font-black uppercase tracking-widest text-white italic">
            Conseil du Jour :
          </span>
          <span className="text-xs font-bold text-apple-blue/90 mr-20">
            {dailyMessage}
          </span>
        </div>
         <div className="flex items-center gap-4 px-4">
          <ShieldCheckIcon className="w-4 h-4 text-apple-blue" />
          <span className="text-[11px] font-black uppercase tracking-widest text-white italic">
            Valeur TGS-CI :
          </span>
          <span className="text-xs font-bold text-apple-blue/90 mr-20">
            L'excellence commence par votre regard sur le client.
          </span>
        </div>
      </div>

      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee {
          display: flex;
          width: fit-content;
          animation: marquee 40s linear infinite;
        }
        .animate-marquee:hover {
          animation-play-state: paused;
        }
      `}</style>
    </div>
  );
};

export default DailyWisdomMarquee;
