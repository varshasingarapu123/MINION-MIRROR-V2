import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  ChevronDown,
  Filter,
  Film,
  Search,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  ALL_CHARACTERS,
  ALL_EXPRESSIONS,
  ALL_MOVIES,
  getValidationReport,
  getValidMemes,
  subscribeMemeValidation,
} from '../modules/MemeValidator';
import { sharedExpressionMatcher } from '../modules/ExpressionMatcher';
import { MemeArtworkCard } from './MinionArtwork';
import { MemeRecreateModal } from './MemeRecreateModal';
import { BananaIllustration, MinionGoggleSticker } from './MinionDecorations';
import type { MinionMeme } from '../types/minion';

const PAGE_SIZE = 24;

export const MemeVault: React.FC = () => {
  const [validMemes, setValidMemes] = useState<MinionMeme[]>(() => getValidMemes());
  const [report, setReport] = useState(() => getValidationReport());
  const [activeMemeModal, setActiveMemeModal] = useState<MinionMeme | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedExpression, setSelectedExpression] = useState<string>('ALL');
  const [selectedMovie, setSelectedMovie] = useState<string>('ALL');
  const [selectedCharacter, setSelectedCharacter] = useState<string>('ALL');
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [showAudit, setShowAudit] = useState<boolean>(false);

  useEffect(() => {
    const sync = () => {
      setValidMemes([...getValidMemes()]);
      setReport(getValidationReport());
    };
    const unsubscribe = subscribeMemeValidation(sync);
    sync();
    return unsubscribe;
  }, []);

  const filteredMemes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return validMemes.filter((m) => {
      if (selectedExpression !== 'ALL' && m.specificExpression !== selectedExpression) {
        return false;
      }
      if (selectedMovie !== 'ALL' && m.movie !== selectedMovie) {
        return false;
      }
      if (selectedCharacter !== 'ALL' && m.character !== selectedCharacter) {
        return false;
      }
      if (!q) return true;
      return (
        m.caption.toLowerCase().includes(q) ||
        m.specificExpression.toLowerCase().includes(q) ||
        m.character.toLowerCase().includes(q) ||
        m.movie.toLowerCase().includes(q) ||
        m.compoundTags.some((t) => t.toLowerCase().includes(q)) ||
        m.alternativeCaptions.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [validMemes, searchQuery, selectedExpression, selectedMovie, selectedCharacter]);

  // Reset pagination back to initial 24 whenever filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [searchQuery, selectedExpression, selectedMovie, selectedCharacter]);

  const visibleMemes = useMemo(
    () => filteredMemes.slice(0, visibleCount),
    [filteredMemes, visibleCount]
  );

  const hasMore = visibleCount < filteredMemes.length;
  const remaining = Math.max(0, filteredMemes.length - visibleCount);
  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedExpression !== 'ALL' ||
    selectedMovie !== 'ALL' ||
    selectedCharacter !== 'ALL';

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedExpression('ALL');
    setSelectedMovie('ALL');
    setSelectedCharacter('ALL');
    setVisibleCount(PAGE_SIZE);
  };

  const handleRandomMeme = () => {
    const random = sharedExpressionMatcher.getRandomMeme();
    setActiveMemeModal(random);
  };

  return (
    <section
      id="meme-vault-section"
      className="py-10 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto border-t-4 border-[#171717]/15 relative"
    >
      {/* Decorative Floating Bananas */}
      <div
        aria-hidden="true"
        className="hidden xl:block pointer-events-none absolute top-8 -left-6 opacity-90 animate-float-banana"
      >
        <BananaIllustration className="w-12 h-12 -rotate-12" />
      </div>
      <div
        aria-hidden="true"
        className="hidden xl:block pointer-events-none absolute top-12 -right-6 opacity-90 animate-float-banana-alt"
      >
        <BananaIllustration className="w-12 h-12 rotate-12" peeled />
      </div>

      {/* Vault Header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-display font-bold uppercase tracking-wider text-[#1769AA] mb-1">
            <Sparkles className="w-4 h-4 text-[#F9B900]" />
            <span>Authentic Minion Movie Archive · 2010–2024</span>
          </div>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-[#171717]">
            The Minion Meme Vault
          </h2>
          <p className="text-sm sm:text-base text-[#171717]/75 mt-1 max-w-2xl">
            Browse all {report.validCount} authentic Minion reactions across {ALL_MOVIES.length} movies, {ALL_CHARACTERS.length} characters, and {ALL_EXPRESSIONS.length} expressions. Click any meme to recreate it with a photo and download!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-[#FFD900] border-3 border-[#171717] rounded-2xl px-4 py-2 cartoon-shadow-sm flex items-center gap-2.5">
            <BananaIllustration className="w-6 h-6 shrink-0" />
            <div>
              <p className="font-display font-bold text-base leading-none text-[#171717] tabular-nums">
                {report.validCount} Authentic Memes
              </p>
              <p className="text-[11px] font-bold text-[#1769AA]">
                {ALL_EXPRESSIONS.length} Expressions Covered
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRandomMeme}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#1769AA] hover:bg-[#13558A] text-[#FFFDF3] font-display font-bold text-sm border-3 border-[#171717] comic-btn-3d cursor-pointer whitespace-nowrap"
          >
            <Shuffle className="w-4 h-4 shrink-0" />
            <span>Random Meme</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-[#FFFDF3] border-4 border-[#171717] rounded-[28px] p-4 sm:p-6 cartoon-shadow-sm mb-8 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5">
          {/* Search Input */}
          <div className="lg:col-span-4 relative">
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-[#1769AA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search captions, moods, characters..."
              aria-label="Search memes"
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#FFF7D6] border-2 border-[#171717] text-sm font-medium text-[#171717] placeholder:text-[#171717]/50 focus:outline-none focus:ring-2 focus:ring-[#1769AA]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#171717]/60 hover:text-[#171717] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Expression Filter */}
          <div className="lg:col-span-3 relative">
            <Filter
              aria-hidden="true"
              className="w-4 h-4 text-[#1769AA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <select
              aria-label="Filter by expression"
              value={selectedExpression}
              onChange={(e) => setSelectedExpression(e.target.value)}
              className="w-full pl-10 pr-8 py-2.5 rounded-xl bg-[#FFF7D6] border-2 border-[#171717] text-sm font-semibold text-[#171717] appearance-none focus:outline-none focus:ring-2 focus:ring-[#1769AA] cursor-pointer"
            >
              <option value="ALL">All Expressions ({ALL_EXPRESSIONS.length})</option>
              {ALL_EXPRESSIONS.map((expr) => (
                <option key={expr} value={expr}>
                  {expr} ({report.byExpression[expr] || 0})
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="w-4 h-4 text-[#171717]/70 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
          </div>

          {/* Movie Filter */}
          <div className="lg:col-span-3 relative">
            <Film
              aria-hidden="true"
              className="w-4 h-4 text-[#1769AA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <select
              aria-label="Filter by movie"
              value={selectedMovie}
              onChange={(e) => setSelectedMovie(e.target.value)}
              className="w-full pl-10 pr-8 py-2.5 rounded-xl bg-[#FFF7D6] border-2 border-[#171717] text-sm font-semibold text-[#171717] appearance-none focus:outline-none focus:ring-2 focus:ring-[#1769AA] cursor-pointer"
            >
              <option value="ALL">All Movies ({ALL_MOVIES.length})</option>
              {ALL_MOVIES.map((mv) => (
                <option key={mv} value={mv}>
                  {mv} ({report.byMovie[mv] || 0})
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="w-4 h-4 text-[#171717]/70 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
          </div>

          {/* Character Filter */}
          <div className="lg:col-span-2 relative">
            <Users
              aria-hidden="true"
              className="w-4 h-4 text-[#1769AA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <select
              aria-label="Filter by character"
              value={selectedCharacter}
              onChange={(e) => setSelectedCharacter(e.target.value)}
              className="w-full pl-10 pr-8 py-2.5 rounded-xl bg-[#FFF7D6] border-2 border-[#171717] text-sm font-semibold text-[#171717] appearance-none focus:outline-none focus:ring-2 focus:ring-[#1769AA] cursor-pointer"
            >
              <option value="ALL">All Squad ({ALL_CHARACTERS.length})</option>
              {ALL_CHARACTERS.map((ch) => (
                <option key={ch} value={ch}>
                  {ch} ({report.byCharacter[ch] || 0})
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="w-4 h-4 text-[#171717]/70 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
          </div>
        </div>

        {/* Status Bar + Validation Audit Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs sm:text-sm">
          <div className="flex flex-wrap items-center gap-3 font-semibold text-[#171717]/80">
            <span className="tabular-nums">
              Showing <strong>{visibleMemes.length}</strong> of{' '}
              <strong>{filteredMemes.length}</strong> matching memes
              {filteredMemes.length !== report.validCount &&
                ` (${report.validCount} total validated)`}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFD900] text-[#171717] font-bold text-xs border border-[#171717] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear Filters</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowAudit((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1769AA] hover:underline cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              {showAudit ? 'Hide Validation Summary' : 'Library Validation Report'}
            </span>
          </button>
        </div>

        {showAudit && (
          <div className="rounded-2xl bg-[#FFF7D6] border-2 border-[#171717] p-4 text-xs space-y-2">
            <div className="flex flex-wrap items-center gap-4 font-bold text-[#171717]">
              <span>Total Entries: {report.totalEntries}</span>
              <span>Valid Available: {report.validCount}</span>
              <span>Unique Assets: {report.uniqueImageAssets}</span>
              <span>Missing / Invalid: {report.missingOrInvalidCount}</span>
              <span>
                Asset Check:{' '}
                {report.assetVerificationStatus === 'complete' ? 'Verified' : 'Checking...'}
              </span>
            </div>
            <p className="text-[#171717]/75">
              Every entry stores source attribution and usage permission metadata, passes unique ID &amp; unique image validation, and covers all {ALL_MOVIES.length} movies and {ALL_EXPRESSIONS.length} expressions.
            </p>
          </div>
        )}
      </div>

      {/* Responsive Meme Grid */}
      {filteredMemes.length === 0 ? (
        <div className="bg-[#FFFDF3] border-4 border-[#171717] rounded-3xl p-10 text-center space-y-4 cartoon-shadow-sm">
          <div className="flex justify-center">
            <MinionGoggleSticker className="w-20 h-11" />
          </div>
          <h3 className="font-display font-bold text-2xl text-[#171717]">
            No Minions matched those filters!
          </h3>
          <p className="text-sm text-[#171717]/75 max-w-md mx-auto">
            Try clearing your search or expression filter to explore all {report.validCount} validated Minion memes.
          </p>
          <button
            type="button"
            onClick={handleClearFilters}
            className="px-5 py-2.5 rounded-xl bg-[#FFD900] text-[#171717] font-display font-bold text-sm border-2 border-[#171717] cursor-pointer"
          >
            Show All {report.validCount} Memes
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {visibleMemes.map((meme) => (
              <article
                key={meme.id}
                className="bg-[#FFFDF3] border-3 border-[#171717] rounded-3xl overflow-hidden cartoon-shadow-sm flex flex-col justify-between group hover:-translate-y-1 transition-transform"
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveMemeModal(meme)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveMemeModal(meme);
                    }
                  }}
                  aria-label={`Open ${meme.character} ${meme.specificExpression} meme to recreate`}
                  className="cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1769AA]"
                >
                  <div className="bg-[#1769AA] text-[#FFFDF3] px-3.5 py-2 flex items-center justify-between gap-2 border-b-2 border-[#171717]">
                    <span className="font-display font-bold text-sm text-[#FFD900] truncate">
                      {meme.character} · {meme.specificExpression}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-[#171717]/40 px-2 py-0.5 rounded-md shrink-0">
                      Movie
                    </span>
                  </div>

                  <div className="aspect-[4/3] w-full bg-[#171717] overflow-hidden">
                    <MemeArtworkCard meme={meme} />
                  </div>

                  <div className="p-4 space-y-1.5">
                    <p className="font-display font-bold text-base text-[#171717] leading-snug line-clamp-2">
                      &ldquo;{meme.caption}&rdquo;
                    </p>
                    <p className="text-[11px] font-semibold text-[#1769AA] truncate">
                      {meme.movie}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-1 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-bold text-[#171717]/50">
                    #{meme.id.toUpperCase()}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveMemeModal(meme)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFD900] hover:bg-[#F9B900] text-[#171717] font-display font-bold text-xs border-2 border-[#171717] comic-btn-3d cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 shrink-0" />
                    <span>Recreate Meme</span>
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Pagination / Load More */}
          {hasMore && (
            <div className="mt-8 flex flex-col items-center gap-2.5">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-2xl bg-[#FFD900] hover:bg-[#F9B900] text-[#171717] font-display font-bold text-base border-3 border-[#171717] comic-btn-3d cursor-pointer"
              >
                <BananaIllustration className="w-6 h-6 shrink-0" />
                <span>
                  LOAD MORE MEMES (+{Math.min(PAGE_SIZE, remaining)} of {remaining} left)
                </span>
              </button>
              <p className="text-xs font-semibold text-[#171717]/70 tabular-nums">
                Viewing {visibleMemes.length} of {filteredMemes.length} authentic memes
              </p>
            </div>
          )}
        </>
      )}

      <MemeRecreateModal
        meme={activeMemeModal}
        onClose={() => setActiveMemeModal(null)}
      />
    </section>
  );
};
