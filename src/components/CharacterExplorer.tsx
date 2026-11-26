import React, { useMemo, useState } from 'react';
import { CHARACTER_PROFILES, getMemesByCharacter } from '../data/MemeDatabase';
import { MinionArtwork } from './MinionArtwork';
import { BananaIllustration, MinionGoggleSticker } from './MinionDecorations';
import type { MinionCharacterName } from '../types/minion';

export const CharacterExplorer: React.FC = () => {
  const [selectedChar, setSelectedChar] = useState<MinionCharacterName>('Bob');
  const [selectedMemeIdx, setSelectedMemeIdx] = useState<number>(0);
  const [imgFailed, setImgFailed] = useState<boolean>(false);

  const activeProfile =
    CHARACTER_PROFILES.find((c) => c.name === selectedChar) || CHARACTER_PROFILES[0];

  const characterMemes = useMemo(
    () => getMemesByCharacter(activeProfile.name),
    [activeProfile.name]
  );

  const activeMeme =
    characterMemes[selectedMemeIdx % Math.max(1, characterMemes.length)] ||
    characterMemes[0];

  return (
    <section
      id="characters-section"
      className="py-10 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto relative"
    >
      <div
        aria-hidden="true"
        className="hidden xl:block pointer-events-none absolute top-8 -left-5 opacity-85 animate-float-banana"
      >
        <BananaIllustration className="w-12 h-12 -rotate-12" />
      </div>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-display font-bold text-xs sm:text-sm uppercase tracking-wider text-[#1769AA]">
            Meet The Squad · 3D Minion Lineup
          </p>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-[#171717]">
            Minion Character Explorer
          </h2>
          <p className="text-sm sm:text-base text-[#171717]/75 mt-1 max-w-2xl">
            Pick a Minion to view their 3D character render and browse their authentic movie reactions!
          </p>
        </div>

        <div aria-hidden="true" className="hidden sm:flex items-center gap-2.5">
          <BananaIllustration className="w-10 h-10 -rotate-12" />
          <MinionGoggleSticker
            className="w-14 h-8"
            double={activeProfile.goggleType === 'two-eye'}
          />
          <BananaIllustration className="w-10 h-10 rotate-12" peeled />
        </div>
      </div>

      {/* Character Selector Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {CHARACTER_PROFILES.map((c) => {
          const active = c.name === selectedChar;
          return (
            <button
              key={c.name}
              type="button"
              onClick={() => {
                setSelectedChar(c.name);
                setSelectedMemeIdx(0);
                setImgFailed(false);
              }}
              className={`px-3.5 py-2 rounded-xl font-display font-bold text-sm border-2 border-[#171717] transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#FFD900] text-[#171717] cartoon-shadow-sm -translate-y-0.5'
                  : 'bg-[#FFFDF3] text-[#171717] hover:bg-[#FFF7D6]'
              }`}
            >
              {c.name}
            </button>
          );
        })}
      </div>

      {/* 3D Comic Profile Card featuring Official 3D Character Images */}
      <div className="bg-[#FFFDF3] border-4 border-[#171717] rounded-[32px] p-5 sm:p-7 comic-panel-3d grid grid-cols-1 lg:grid-cols-12 gap-6 items-center relative">
        <div
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute -top-5 right-6 rotate-12"
        >
          <BananaIllustration className="w-11 h-11" peeled />
        </div>

        {/* Left: 3D Metallic Goggle Showcase Frame featuring the Character's 3D Render */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="w-full max-w-[340px] aspect-square rounded-full goggle-metal-bezel border-4 border-[#171717] p-3.5 sm:p-4">
            <div className="w-full h-full rounded-full goggle-bluegrey-ring border-3 border-[#171717] p-2">
              <div
                className={`relative w-full h-full rounded-full border-3 border-[#171717] overflow-hidden ${
                  activeProfile.portraitBg === 'cutout'
                    ? 'bg-[radial-gradient(circle_at_50%_40%,#FFFFFF_0%,#FFF7D6_65%,#FFE14D_100%)]'
                    : 'goggle-inner-barrel'
                }`}
              >
                {!imgFailed ? (
                  <img
                    src={activeProfile.portrait3dUrl}
                    alt={`${activeProfile.name} 3D Minion character`}
                    className={`w-full h-full transition-transform duration-300 ${
                      activeProfile.portraitBg === 'cutout'
                        ? 'object-contain p-5 drop-shadow-[0_10px_14px_rgba(23,23,23,0.28)]'
                        : 'object-cover'
                    }`}
                    onError={() => setImgFailed(true)}
                  />
                ) : (
                  <MinionArtwork
                    character={activeProfile.name}
                    mood={activeMeme?.visual?.mood || 'joy'}
                    prop={activeMeme?.visual?.prop || 'banana'}
                    backdrop={activeMeme?.visual?.backdrop || 'sunburst_yellow'}
                  />
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full goggle-glass-sheen opacity-65"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Character Bio + Real Movie Expression Switcher */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display font-bold text-3xl sm:text-4xl text-[#171717]">
              {activeProfile.name}
            </h3>
            <span className="text-xs sm:text-sm font-bold text-[#1769AA] tabular-nums">
              {activeProfile.goggleType === 'one-eye' ? 'Single Goggle' : 'Double Goggle'} ·{' '}
              {activeProfile.heightClass.charAt(0).toUpperCase() +
                activeProfile.heightClass.slice(1)}
            </span>
          </div>

          <p className="text-base sm:text-lg font-medium text-[#171717]/90 leading-relaxed">
            {activeProfile.tagline}
          </p>

          <div className="text-sm sm:text-base text-[#171717]/85 bg-[#FFF7D6] border-2 border-[#171717] rounded-2xl p-4">
            <strong className="font-display text-[#171717]">Signature Trait:</strong>{' '}
            {activeProfile.quirk}
          </div>

          {/* Authentic Movie Expression Switcher for this Minion */}
          {characterMemes.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#1769AA]">
                {activeProfile.name}&apos;s Real Movie Reactions ({characterMemes.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {characterMemes.map((m, idx) => {
                  const isSelected = idx === selectedMemeIdx % characterMemes.length;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMemeIdx(idx)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border-2 border-[#171717] transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#1769AA] text-[#FFFDF3]'
                          : 'bg-[#FFFDF3] text-[#171717] hover:bg-[#FFF7D6]'
                      }`}
                    >
                      {m.specificExpression}
                    </button>
                  );
                })}
              </div>

              {activeMeme && (
                <div className="pt-2">
                  <p className="text-sm font-display font-bold text-[#171717] italic">
                    &ldquo;{activeMeme.caption}&rdquo;
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
