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

      <section
        aria-label="A Little Note"
        className="bg-[#FFFDF3]/75 border-t-2 border-[#171717]/10 py-6 sm:py-7 px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-3xl mx-auto text-center space-y-2">
          <h3 className="font-display font-semibold text-xs sm:text-sm tracking-wide text-[#171717]/80">
            A Little Note 💛
          </h3>
          <div className="space-y-1.5 text-[11px] sm:text-xs leading-relaxed text-[#171717]/65">
            <p>
              Minion Mirror is an unofficial, fan-made project created purely for fun and entertainment.
            </p>
            <p>
              All Minions characters, names, images, GIFs, and related intellectual property belong to their respective owners, including Illumination and Universal Pictures. This project is independently created and is not affiliated with, endorsed by, or sponsored by them.
            </p>
            <p className="font-medium text-[#171717]/75">
              All rights belong to their respective owners.
            </p>
          </div>
        </div>
      </section>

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

        <div className="max-w-6xl mx-auto mt-5 pt-4 border-t border-[#FFFDF3]/10 flex items-center justify-center gap-2.5 text-xs sm:text-sm text-[#FFFDF3]/70 relative z-10">
          <span>Created by Varsha Singarapu</span>
          <a
            href="https://www.linkedin.com/in/varsha-singarapu-9b2a33416"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Varsha Singarapu on LinkedIn"
            title="LinkedIn"
            className="inline-flex items-center justify-center p-1.5 rounded-lg text-[#FFFDF3]/80 hover:text-[#FFD900] hover:bg-[#FFFDF3]/10 transition-colors"
          >
            <svg
              className="w-4 h-4 fill-current"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
            </svg>
          </a>
        </div>
      </footer>
    </div>
  );
}
