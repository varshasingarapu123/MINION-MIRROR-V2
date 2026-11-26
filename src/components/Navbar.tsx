import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  onHome: () => void;
  onVault: () => void;
  onTalkToBob: () => void;
  onCharacters: () => void;
}

export const BananaIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    {/* Curved stem */}
    <path
      d="M 12 6 L 16 5 L 17 11 L 13 12 Z"
      fill="#78350F"
      stroke="#171717"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    {/* Authentic curved crescent banana body */}
    <path
      d="M 13 11 C 7 25, 16 42, 41 35 C 42 33, 41 31, 39 31 C 25 31, 18 22, 17 11 Z"
      fill="#FFD900"
      stroke="#171717"
      strokeWidth="2.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    />
    {/* Subtle bottom shading ridge */}
    <path
      d="M 13 21 C 14 31, 23 37, 36 34"
      fill="none"
      stroke="#EAB308"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    {/* Highlight gleam */}
    <path
      d="M 15 17 C 16 24, 21 29, 29 31"
      fill="none"
      stroke="#FFFDF3"
      strokeWidth="2"
      strokeLinecap="round"
      opacity="0.85"
    />
    {/* Pointed dark tip */}
    <circle cx="40.5" cy="33.2" r="1.8" fill="#78350F" />
  </svg>
);

export const Navbar: React.FC<NavbarProps> = ({
  onHome,
  onVault,
  onTalkToBob,
  onCharacters,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ label: string; action: () => void }> = [
    { label: 'Home', action: onHome },
    { label: 'Talk to Bob', action: onTalkToBob },
    { label: 'Characters', action: onCharacters },
    { label: 'Meme Vault', action: onVault },
  ];

  const handleLinkClick = (action: () => void) => {
    setMobileOpen(false);
    action();
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FFFDF3]/95 backdrop-blur-sm border-b-3 border-[#171717]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick(onHome)}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1769AA] rounded-lg cursor-pointer"
        >
          <BananaIcon className="w-8 h-8 shrink-0" />
          <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#171717]">
            MINION MIRROR
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-4 lg:gap-7 text-sm font-semibold text-[#171717]"
        >
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleLinkClick(item.action)}
              className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent text-[#171717]/85 hover:text-[#1769AA] hover:border-[#FFD900] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1769AA]"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 Primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick(onTalkToBob)}
            className="px-4 sm:px-5 py-2 rounded-xl bg-[#FFD900] hover:bg-[#F9B900] text-[#171717] font-display font-bold text-sm tracking-wide border-2 border-[#171717] comic-btn-3d whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1769AA]"
          >
            TALK TO BOB
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden p-2 rounded-lg border-2 border-[#171717] bg-[#FFF7D6] text-[#171717] min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t-2 border-[#171717] bg-[#FFF7D6] px-4 py-3 flex flex-col gap-1"
        >
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleLinkClick(item.action)}
              className="w-full text-left px-3 py-2.5 rounded-lg font-semibold text-[#171717] hover:bg-[#FFD900]/40 transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
};
