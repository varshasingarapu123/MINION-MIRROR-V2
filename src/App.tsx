import { useEffect } from 'react';
import { Navbar, BananaIcon } from './components/Navbar';
import { MemeVault } from './components/MemeVault';
import { CharacterExplorer } from './components/CharacterExplorer';
import { TalkToBobSection } from './components/TalkToMinionsSection';
import { BananaIllustration } from './components/MinionDecorations';
import { initializeMemeValidation } from './modules/MemeValidator';
import { initAnalytics } from './modules/Analytics';

export default function App() {
  // Initialize asset validation and optional Google Analytics at startup
  useEffect(() => {
    void initializeMemeValidation();
    initAnalytics();
  }, []);

  const scrollToId = (id: string) => {
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  };

  const handleGoHome = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleVault = () => {
    scrollToId('meme-vault-section');
  };

  const handleCharacters = () => {
    scrollToId('characters-section');
  };

  const handleTalkToBob = () => {
    scrollToId('talk-to-bob-section');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF7D6] text-[#171717]">
      <Navbar
        onHome={handleGoHome}
        onVault={handleVault}
        onTalkToBob={handleTalkToBob}
        onCharacters={handleCharacters}
      />

      <main className="flex-1">
        {/* Interactive Bob Conversational Companion */}
        <TalkToBobSection />

        {/* Minion Squad Explorer with Authentic Movie Portraits inside 3D Goggles */}
        <CharacterExplorer />

        {/* Searchable, Filterable Authentic Minion Meme Vault with Meme Recreation */}
        <MemeVault />
      </main>

      <footer className="bg-[#171717] text-[#FFFDF3] border-t-4 border-[#171717] py-7 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute left-6 -top-2 opacity-25 -rotate-18"
        >
          <BananaIllustration className="w-14 h-14" peeled />
        </div>
        <div
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute right-8 -bottom-2 opacity-25 rotate-12"
        >
          <BananaIllustration className="w-14 h-14" />
        </div>
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm relative z-10">
          <div className="flex items-center gap-2.5">
            <BananaIcon className="w-6 h-6" />
            <span className="font-display font-bold text-lg text-[#FFD900]">
              MINION MIRROR
            </span>
            <span className="text-[#FFFDF3]/60">· Talk to Bob &amp; Meme Studio</span>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs sm:text-sm text-[#FFFDF3]/80">
            <button
              type="button"
              onClick={handleTalkToBob}
              className="hover:text-[#FFD900] cursor-pointer"
            >
              Talk to Bob
            </button>
            <button
              type="button"
              onClick={handleCharacters}
              className="hover:text-[#FFD900] cursor-pointer"
            >
              Characters
            </button>
            <button
              type="button"
              onClick={handleVault}
              className="hover:text-[#FFD900] cursor-pointer"
            >
              Meme Vault
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
