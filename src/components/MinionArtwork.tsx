import React from 'react';
import { reportBrokenMemeImage } from '../modules/MemeValidator';
import type {
  MemeBackdropTheme,
  MinionCharacterName,
  MinionMeme,
  MinionMoodVisual,
  MinionPropType,
} from '../types/minion';

interface MinionArtworkProps {
  character: MinionCharacterName;
  mood: MinionMoodVisual;
  prop?: MinionPropType;
  backdrop?: MemeBackdropTheme;
  speechBubble?: string;
  goggleTint?: 'clear' | 'foggy' | 'starry' | 'intense';
  svgRef?: React.Ref<SVGSVGElement>;
  className?: string;
  eyeOffset?: { x: number; y: number };
  hideBackdrop?: boolean;
}

const CHAR_CONFIG: Record<
  MinionCharacterName,
  {
    oneEye: boolean;
    tall: boolean;
    chubby: boolean;
    hair: 'bald' | 'sprout' | 'parted' | 'spiky' | 'fuzz';
    heterochromia?: boolean;
    braces?: boolean;
  }
> = {
  Bob: { oneEye: false, tall: false, chubby: true, hair: 'bald', heterochromia: true },
  Kevin: { oneEye: false, tall: true, chubby: false, hair: 'sprout' },
  Stuart: { oneEye: true, tall: false, chubby: false, hair: 'parted' },
  Otto: { oneEye: false, tall: false, chubby: true, hair: 'fuzz', braces: true },
  Dave: { oneEye: false, tall: false, chubby: false, hair: 'parted' },
  Jerry: { oneEye: false, tall: false, chubby: true, hair: 'spiky' },
  Tim: { oneEye: false, tall: true, chubby: false, hair: 'spiky' },
  Phil: { oneEye: true, tall: false, chubby: false, hair: 'fuzz' },
  Carl: { oneEye: true, tall: false, chubby: true, hair: 'spiky' },
  Jorge: { oneEye: false, tall: false, chubby: true, hair: 'spiky' },
  Mel: { oneEye: true, tall: false, chubby: false, hair: 'parted' },
  Mark: { oneEye: false, tall: false, chubby: false, hair: 'spiky' },
};

function getBackdropColors(theme: MemeBackdropTheme) {
  switch (theme) {
    case 'sunburst_yellow':
      return { bg1: '#FFE94D', bg2: '#F59E0B', ray: 'rgba(255, 253, 243, 0.36)' };
    case 'denim_blue':
      return { bg1: '#2D85CC', bg2: '#10497A', ray: 'rgba(255, 217, 0, 0.16)' };
    case 'chaos_orange':
      return { bg1: '#FF9F2E', bg2: '#EA580C', ray: 'rgba(255, 247, 214, 0.28)' };
    case 'midnight_slate':
      return { bg1: '#334155', bg2: '#0F172A', ray: 'rgba(148, 163, 184, 0.14)' };
    case 'alert_red':
      return { bg1: '#EF4444', bg2: '#991B1B', ray: 'rgba(255, 217, 0, 0.24)' };
    case 'banana_confetti':
      return { bg1: '#FFF7D6', bg2: '#FCD34D', ray: 'rgba(23, 105, 170, 0.13)' };
    case 'monster_purple':
      return { bg1: '#7C3AED', bg2: '#3B0764', ray: 'rgba(255, 217, 0, 0.18)' };
    case 'disco_gold':
      return { bg1: '#F59E0B', bg2: '#B45309', ray: 'rgba(255, 253, 243, 0.28)' };
    case 'avl_emerald':
      return { bg1: '#059669', bg2: '#064E3B', ray: 'rgba(255, 217, 0, 0.18)' };
    case 'comic_cream':
    default:
      return { bg1: '#FFFDF3', bg2: '#FDE68A', ray: 'rgba(245, 158, 11, 0.22)' };
  }
}

export const MinionArtwork: React.FC<MinionArtworkProps> = ({
  character,
  mood,
  prop = 'none',
  backdrop = 'comic_cream',
  speechBubble,
  goggleTint = 'clear',
  svgRef,
  className = '',
  eyeOffset = { x: 0, y: 0 },
  hideBackdrop = false,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const cfg = CHAR_CONFIG[character] || CHAR_CONFIG.Bob;
  const bg = getBackdropColors(backdrop);

  const bodyW = cfg.chubby ? 174 : cfg.tall ? 142 : 154;
  const bodyH = cfg.tall ? 276 : cfg.chubby ? 226 : 244;
  const bodyX = 250 - bodyW / 2;
  const bodyY = cfg.tall ? 78 : cfg.chubby ? 114 : 98;
  const bodyRx = bodyW / 2;

  const eyeCenterY = bodyY + (cfg.tall ? 88 : 80);
  const goggleR = cfg.oneEye ? 48 : 34;
  const leftEyeX = cfg.oneEye ? 250 : 250 - 34;
  const rightEyeX = cfg.oneEye ? 250 : 250 + 34;

  const mouthY = eyeCenterY + 62;
  const overallTopY = bodyY + bodyH * 0.56;

  let gazeX = eyeOffset.x;
  let gazeY = eyeOffset.y;
  if (mood === 'skeptical' || mood === 'smirk') {
    gazeX += 5;
    gazeY -= 2;
  } else if (mood === 'awkward' || mood === 'nervous') {
    gazeX -= 5;
    gazeY += 2;
  } else if (mood === 'curious') {
    gazeX += 3;
    gazeY -= 4;
  }

  const isWide = mood === 'shocked' || mood === 'jawdrop' || mood === 'joy' || mood === 'curious' || mood === 'scared';
  const isSleepy = mood === 'sleepy' || mood === 'bored' || mood === 'relieved';
  const isSad = mood === 'sad' || mood === 'tears';
  const isAngry = mood === 'angry' || mood === 'furious' || mood === 'determined' || mood === 'jealous';
  const isLaughing = mood === 'laughing';
  const isWinking = mood === 'winking';

  const pupilRadius =
    mood === 'shocked' || mood === 'jawdrop'
      ? 7.5
      : mood === 'joy' || mood === 'proud'
      ? 12.5
      : 10.5;

  const renderEye = (cx: number, cy: number, r: number, isRight: boolean) => {
    const irisColor = cfg.heterochromia && !isRight ? '#65A30D' : '#78350F';
    const irisDark = cfg.heterochromia && !isRight ? '#365314' : '#451A03';
    const isClosedWink = isWinking && (cfg.oneEye || isRight);

    return (
      <g key={`eye-${isRight ? 'r' : 'l'}`}>
        {/* Drop shadow */}
        <circle cx={cx} cy={cy + 4} r={r + 9} fill="rgba(15,23,42,0.28)" />
        {/* Brushed 3D metallic goggle bezel */}
        <circle
          cx={cx}
          cy={cy}
          r={r + 9}
          fill={`url(#metal-${uid})`}
          stroke="#171717"
          strokeWidth="3.5"
        />
        <circle
          cx={cx}
          cy={cy}
          r={r + 5}
          fill="none"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="2"
        />
        <circle
          cx={cx}
          cy={cy}
          r={r + 1.5}
          fill="#1E293B"
          stroke="#171717"
          strokeWidth="2"
        />

        <clipPath id={`clip-${uid}-${isRight ? 'r' : 'l'}`}>
          <circle cx={cx} cy={cy} r={r - 1.5} />
        </clipPath>

        <g clipPath={`url(#clip-${uid}-${isRight ? 'r' : 'l'})`}>
          {/* 3D Sclera gradient */}
          <circle cx={cx} cy={cy} r={r} fill={`url(#sclera-${uid})`} />

          {isClosedWink ? (
            <path
              d={`M ${cx - r * 0.7} ${cy + 2} Q ${cx} ${cy - r * 0.55} ${cx + r * 0.7} ${cy + 2}`}
              fill="none"
              stroke="#171717"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
          ) : isLaughing ? (
            <path
              d={`M ${cx - r * 0.68} ${cy + 6} Q ${cx} ${cy - r * 0.65} ${cx + r * 0.68} ${cy + 6}`}
              fill="none"
              stroke="#171717"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
          ) : (
            <g transform={`translate(${gazeX}, ${gazeY})`}>
              {/* Outer iris ring */}
              <circle cx={cx} cy={cy} r={pupilRadius + 6} fill={irisDark} />
              <circle cx={cx} cy={cy} r={pupilRadius + 4.5} fill={irisColor} />
              {/* Pupil */}
              <circle cx={cx} cy={cy} r={pupilRadius} fill="#0F172A" />
              {/* Dual glossy movie catchlights */}
              <circle
                cx={cx - pupilRadius * 0.42}
                cy={cy - pupilRadius * 0.45}
                r={pupilRadius * 0.42}
                fill="#FFFFFF"
              />
              <circle
                cx={cx + pupilRadius * 0.35}
                cy={cy + pupilRadius * 0.35}
                r={pupilRadius * 0.18}
                fill="rgba(255,255,255,0.8)"
              />
              {goggleTint === 'starry' && (
                <path
                  d={`M ${cx + 5} ${cy - 8} L ${cx + 7} ${cy - 3} L ${cx + 12} ${cy - 1} L ${cx + 7} ${cy + 1} L ${cx + 5} ${cy + 6} L ${cx + 3} ${cy + 1} L ${cx - 2} ${cy - 1} L ${cx + 3} ${cy - 3} Z`}
                  fill="#FFD900"
                />
              )}
              {mood === 'mystery' && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={pupilRadius + 3}
                  fill="none"
                  stroke="#FFD900"
                  strokeWidth="2.5"
                  strokeDasharray="5 4"
                />
              )}
            </g>
          )}

          {/* Eyelids */}
          {isSleepy && (
            <>
              <rect
                x={cx - r}
                y={cy - r}
                width={r * 2}
                height={r * 1.05}
                fill="#F5C400"
                stroke="#171717"
                strokeWidth="3"
              />
              <rect
                x={cx - r}
                y={cy + r * 0.42}
                width={r * 2}
                height={r * 0.7}
                fill="#EAB308"
              />
            </>
          )}

          {isAngry && (
            <path
              d={
                isRight
                  ? `M ${cx - r} ${cy - r * 0.05} L ${cx + r} ${cy - r * 0.55} L ${cx + r} ${cy - r} L ${cx - r} ${cy - r} Z`
                  : `M ${cx - r} ${cy - r * 0.55} L ${cx + r} ${cy - r * 0.05} L ${cx + r} ${cy - r} L ${cx - r} ${cy - r} Z`
              }
              fill="#F5C400"
              stroke="#171717"
              strokeWidth="3"
            />
          )}

          {isSad && (
            <path
              d={
                isRight
                  ? `M ${cx - r} ${cy - r * 0.52} L ${cx + r} ${cy - r * 0.12} L ${cx + r} ${cy - r} L ${cx - r} ${cy - r} Z`
                  : `M ${cx - r} ${cy - r * 0.12} L ${cx + r} ${cy - r * 0.52} L ${cx + r} ${cy - r} L ${cx - r} ${cy - r} Z`
              }
              fill="#F5C400"
              stroke="#171717"
              strokeWidth="3"
            />
          )}

          {(mood === 'skeptical' || mood === 'smirk') && (
            <rect
              x={cx - r}
              y={cy - r}
              width={r * 2}
              height={isRight ? r * 0.58 : r * 0.85}
              fill="#F5C400"
              stroke="#171717"
              strokeWidth="3"
            />
          )}

          {mood === 'disgusted' && (
            <>
              <rect
                x={cx - r}
                y={cy - r}
                width={r * 2}
                height={r * 0.72}
                fill="#F5C400"
                stroke="#171717"
                strokeWidth="3"
              />
              <rect
                x={cx - r}
                y={cy + r * 0.45}
                width={r * 2}
                height={r * 0.6}
                fill="#EAB308"
                stroke="#171717"
                strokeWidth="2.5"
              />
            </>
          )}

          {mood === 'tears' && (
            <ellipse
              cx={cx}
              cy={cy + r * 0.62}
              rx={r * 0.65}
              ry={r * 0.34}
              fill="rgba(96, 165, 250, 0.78)"
            />
          )}

          {goggleTint === 'foggy' && (
            <circle cx={cx} cy={cy} r={r} fill="rgba(255,255,255,0.24)" />
          )}

          {/* Curved glass lens reflection */}
          {!isWide && (
            <path
              d={`M ${cx - r * 0.65} ${cy - r * 0.45} A ${r * 0.8} ${r * 0.8} 0 0 1 ${cx + r * 0.35} ${cy - r * 0.65}`}
              fill="none"
              stroke="rgba(255,255,255,0.55)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          )}
        </g>
      </g>
    );
  };

  const renderMouth = () => {
    const mx = 250;
    const my = mouthY;

    if (mood === 'joy' || mood === 'laughing' || mood === 'proud' || mood === 'affectionate' || mood === 'relieved') {
      return (
        <g>
          <path
            d={`M ${mx - 36} ${my - 6} Q ${mx} ${my + 42} ${mx + 36} ${my - 6} Z`}
            fill="#7F1D1D"
            stroke="#171717"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d={`M ${mx - 30} ${my - 4} Q ${mx} ${my + 4} ${mx + 30} ${my - 4} L ${mx + 26} ${my + 7} Q ${mx} ${my + 12} ${mx - 26} ${my + 7} Z`}
            fill="#FFFFFF"
          />
          <ellipse cx={mx} cy={my + 18} rx="15" ry="7" fill="#FB7185" />
          {cfg.braces && (
            <path
              d={`M ${mx - 24} ${my + 2} Q ${mx} ${my + 6} ${mx + 24} ${my + 2}`}
              fill="none"
              stroke="#94A3B8"
              strokeWidth="2.5"
            />
          )}
        </g>
      );
    }

    if (mood === 'grin') {
      return (
        <g>
          <path
            d={`M ${mx - 34} ${my - 4} Q ${mx} ${my + 30} ${mx + 34} ${my - 4} Q ${mx} ${my + 4} ${mx - 34} ${my - 4} Z`}
            fill="#FFFFFF"
            stroke="#171717"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {cfg.braces && (
            <g>
              <line x1={mx - 25} y1={my + 4} x2={mx + 25} y2={my + 4} stroke="#64748B" strokeWidth="2" />
              {[-16, -6, 6, 16].map((ox) => (
                <rect key={ox} x={mx + ox - 2} y={my + 1} width="4" height="5" fill="#94A3B8" />
              ))}
            </g>
          )}
        </g>
      );
    }

    if (mood === 'smirk' || mood === 'winking') {
      return (
        <path
          d={`M ${mx - 22} ${my + 4} Q ${mx + 6} ${my + 12} ${mx + 28} ${my - 10}`}
          fill="none"
          stroke="#171717"
          strokeWidth="4"
          strokeLinecap="round"
        />
      );
    }

    if (mood === 'jawdrop' || mood === 'furious' || mood === 'scared') {
      return (
        <g>
          <ellipse
            cx={mx}
            cy={my + 10}
            rx={mood === 'jawdrop' ? 22 : 28}
            ry={mood === 'jawdrop' ? 26 : 19}
            fill="#7F1D1D"
            stroke="#171717"
            strokeWidth="3.5"
          />
          <ellipse cx={mx} cy={my + 22} rx="12" ry="7" fill="#FB7185" />
          <path
            d={`M ${mx - 15} ${my - 6} L ${mx + 15} ${my - 6} L ${mx + 12} ${my + 2} L ${mx - 12} ${my + 2} Z`}
            fill="#FFFFFF"
          />
        </g>
      );
    }

    if (mood === 'shocked') {
      return (
        <ellipse
          cx={mx}
          cy={my + 6}
          rx="13"
          ry="17"
          fill="#7F1D1D"
          stroke="#171717"
          strokeWidth="3.5"
        />
      );
    }

    if (mood === 'sad' || mood === 'tears' || mood === 'angry') {
      return (
        <path
          d={`M ${mx - 24} ${my + 12} Q ${mx} ${my - 10} ${mx + 24} ${my + 12}`}
          fill="none"
          stroke="#171717"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
      );
    }

    if (mood === 'disgusted' || mood === 'nervous' || mood === 'awkward') {
      return (
        <path
          d={`M ${mx - 24} ${my + 4} Q ${mx - 12} ${my - 5} ${mx} ${my + 4} Q ${mx + 12} ${my + 13} ${mx + 24} ${my + 3}`}
          fill="none"
          stroke="#171717"
          strokeWidth="4"
          strokeLinecap="round"
        />
      );
    }

    if (mood === 'sleepy') {
      return (
        <ellipse
          cx={mx}
          cy={my + 6}
          rx="10"
          ry="12"
          fill="#7F1D1D"
          stroke="#171717"
          strokeWidth="3"
        />
      );
    }

    if (mood === 'confused' || mood === 'curious' || mood === 'mystery') {
      return (
        <path
          d={`M ${mx - 18} ${my + 5} Q ${mx} ${my + 2} ${mx + 18} ${my - 4}`}
          fill="none"
          stroke="#171717"
          strokeWidth="4"
          strokeLinecap="round"
        />
      );
    }

    return (
      <line
        x1={mx - 22}
        y1={my + 4}
        x2={mx + 22}
        y2={my + 4}
        stroke="#171717"
        strokeWidth="4"
        strokeLinecap="round"
      />
    );
  };

  const renderHair = () => {
    const topY = bodyY + 2;
    if (cfg.hair === 'bald') return null;
    if (cfg.hair === 'sprout') {
      return (
        <g stroke="#171717" strokeWidth="3.5" fill="none" strokeLinecap="round">
          <path d={`M 250 ${topY} Q 244 ${topY - 24} 230 ${topY - 30}`} />
          <path d={`M 250 ${topY} Q 250 ${topY - 28} 252 ${topY - 36}`} />
          <path d={`M 250 ${topY} Q 258 ${topY - 22} 272 ${topY - 26}`} />
        </g>
      );
    }
    if (cfg.hair === 'parted') {
      return (
        <g stroke="#171717" strokeWidth="3.5" fill="none" strokeLinecap="round">
          <path d={`M 248 ${topY + 2} Q 222 ${topY - 12} 200 ${topY + 12}`} />
          <path d={`M 248 ${topY + 2} Q 230 ${topY - 18} 206 ${topY + 2}`} />
          <path d={`M 252 ${topY + 2} Q 278 ${topY - 12} 300 ${topY + 12}`} />
          <path d={`M 252 ${topY + 2} Q 270 ${topY - 18} 294 ${topY + 2}`} />
        </g>
      );
    }
    if (cfg.hair === 'spiky') {
      return (
        <g stroke="#171717" strokeWidth="3.5" fill="none" strokeLinecap="round">
          {[-26, -14, 0, 14, 26].map((ox, i) => (
            <line
              key={ox}
              x1={250 + ox * 0.7}
              y1={topY + 3}
              x2={250 + ox}
              y2={topY - 18 - (i % 2) * 8}
            />
          ))}
        </g>
      );
    }
    return (
      <g stroke="#171717" strokeWidth="3" fill="none" strokeLinecap="round">
        {[-16, -6, 6, 16].map((ox) => (
          <path
            key={ox}
            d={`M ${250 + ox} ${topY + 2} Q ${250 + ox * 1.3} ${topY - 14} ${250 + ox * 1.5} ${topY - 16}`}
          />
        ))}
      </g>
    );
  };

  const renderProps = () => {
    switch (prop) {
      case 'banana':
        return (
          <g transform="translate(342, 232) rotate(-18)">
            <path
              d="M 0 0 Q 26 18 14 58 Q 2 34 -8 10 Z"
              fill="#FFD900"
              stroke="#171717"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <rect x="-4" y="-6" width="8" height="8" rx="2" fill="#78350F" />
          </g>
        );
      case 'bananas_rain':
        return (
          <g>
            {[
              { x: 74, y: 74, r: -25 },
              { x: 410, y: 92, r: 30 },
              { x: 92, y: 270, r: 18 },
              { x: 405, y: 278, r: -22 },
            ].map((b, i) => (
              <g key={i} transform={`translate(${b.x}, ${b.y}) rotate(${b.r}) scale(0.85)`}>
                <path
                  d="M 0 0 Q 24 16 12 52 Q 2 30 -7 8 Z"
                  fill="#FFD900"
                  stroke="#171717"
                  strokeWidth="3.5"
                />
              </g>
            ))}
          </g>
        );
      case 'teddy':
        return (
          <g transform="translate(110, 250)">
            <circle cx="14" cy="14" r="9" fill="#92400E" stroke="#171717" strokeWidth="2.5" />
            <circle cx="42" cy="14" r="9" fill="#92400E" stroke="#171717" strokeWidth="2.5" />
            <circle cx="28" cy="28" r="20" fill="#B45309" stroke="#171717" strokeWidth="3" />
            <ellipse cx="28" cy="56" rx="18" ry="20" fill="#B45309" stroke="#171717" strokeWidth="3" />
            <circle cx="22" cy="24" r="3" fill="#171717" />
            <circle cx="34" cy="24" r="3" fill="#171717" />
            <ellipse cx="28" cy="32" rx="6" ry="4" fill="#FDE68A" />
            <circle cx="28" cy="30" r="2.2" fill="#171717" />
          </g>
        );
      case 'coffee':
        return (
          <g transform="translate(345, 248)">
            <path d="M 38 10 Q 52 10 52 24 Q 52 38 38 38" fill="none" stroke="#171717" strokeWidth="4" />
            <rect x="0" y="0" width="40" height="46" rx="6" fill="#FFFDF3" stroke="#171717" strokeWidth="3.5" />
            <rect x="6" y="14" width="28" height="16" rx="3" fill="#1769AA" />
            <path d="M 12 -8 Q 16 -18 12 -26" fill="none" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
            <path d="M 26 -6 Q 30 -16 26 -24" fill="none" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
          </g>
        );
      case 'siren':
        return (
          <g transform="translate(232, 38)">
            <rect x="4" y="24" width="28" height="10" rx="3" fill="#475569" stroke="#171717" strokeWidth="3" />
            <path d="M 8 24 L 10 6 Q 18 0 26 6 L 28 24 Z" fill="#EF4444" stroke="#171717" strokeWidth="3" />
            <line x1="-10" y1="8" x2="-2" y2="12" stroke="#FFD900" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="38" y1="12" x2="46" y2="8" stroke="#FFD900" strokeWidth="3.5" strokeLinecap="round" />
          </g>
        );
      case 'crown':
        return (
          <g transform="translate(205, 42)">
            <path
              d="M 8 36 L 0 6 L 26 22 L 45 0 L 64 22 L 90 6 L 82 36 Z"
              fill="#FFD900"
              stroke="#171717"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <circle cx="45" cy="24" r="5" fill="#EF4444" stroke="#171717" strokeWidth="2" />
            <circle cx="22" cy="26" r="4" fill="#1769AA" stroke="#171717" strokeWidth="2" />
            <circle cx="68" cy="26" r="4" fill="#1769AA" stroke="#171717" strokeWidth="2" />
          </g>
        );
      case 'guitar':
        return (
          <g transform="translate(325, 225) rotate(-18)">
            <ellipse cx="22" cy="52" rx="22" ry="26" fill="#EF4444" stroke="#171717" strokeWidth="3.5" />
            <circle cx="22" cy="50" r="8" fill="#171717" />
            <rect x="17" y="-12" width="10" height="44" rx="3" fill="#78350F" stroke="#171717" strokeWidth="3" />
          </g>
        );
      case 'megaphone':
        return (
          <g transform="translate(342, 232) rotate(-15)">
            <path
              d="M 0 18 L 44 0 L 44 48 L 0 30 Z"
              fill="#1769AA"
              stroke="#171717"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <rect x="6" y="28" width="10" height="20" rx="3" fill="#171717" />
          </g>
        );
      case 'unicorn':
        return (
          <g transform="translate(348, 228)">
            <ellipse cx="24" cy="40" rx="22" ry="18" fill="#FFFDF3" stroke="#171717" strokeWidth="3" />
            <circle cx="16" cy="22" r="14" fill="#FFFDF3" stroke="#171717" strokeWidth="3" />
            <path d="M 14 8 L 20 -10 L 24 10 Z" fill="#FFD900" stroke="#171717" strokeWidth="2.5" />
            <path d="M 28 16 Q 42 20 38 34" fill="none" stroke="#EC4899" strokeWidth="6" strokeLinecap="round" />
            <circle cx="12" cy="20" r="2.5" fill="#171717" />
          </g>
        );
      case 'fire':
        return (
          <g>
            <path
              d="M 80 355 Q 60 300 95 268 Q 92 294 110 296 Q 124 252 140 286 Q 152 330 120 355 Z"
              fill="#F97316"
              stroke="#171717"
              strokeWidth="3"
            />
            <path
              d="M 380 355 Q 355 315 385 275 Q 395 296 410 270 Q 438 308 415 355 Z"
              fill="#EF4444"
              stroke="#171717"
              strokeWidth="3"
            />
          </g>
        );
      case 'question_marks':
        return (
          <g fontFamily="Fredoka, sans-serif" fontWeight="700" fill="#1769AA" stroke="#171717" strokeWidth="2">
            <text x="86" y="135" fontSize="54" transform="rotate(-14 86 135)">?</text>
            <text x="385" y="128" fontSize="48" transform="rotate(15 385 128)">?</text>
          </g>
        );
      case 'sweat':
        return (
          <path
            d="M 332 132 Q 344 152 336 164 Q 324 166 324 152 Z"
            fill="#60A5FA"
            stroke="#171717"
            strokeWidth="2.5"
          />
        );
      case 'zzz':
        return (
          <g fontFamily="Fredoka, sans-serif" fontWeight="700" fill="#FFD900" stroke="#171717" strokeWidth="2">
            <text x="355" y="125" fontSize="34">Z</text>
            <text x="382" y="96" fontSize="26">Z</text>
            <text x="404" y="72" fontSize="20">z</text>
          </g>
        );
      case 'sparkles':
        return (
          <g fill="#FFD900" stroke="#171717" strokeWidth="2">
            {[
              { x: 96, y: 120, s: 1 },
              { x: 398, y: 140, s: 1.1 },
              { x: 108, y: 270, s: 0.8 },
            ].map((sp, i) => (
              <path
                key={i}
                transform={`translate(${sp.x}, ${sp.y}) scale(${sp.s})`}
                d="M 0 -16 L 4 -4 L 16 0 L 4 4 L 0 16 L -4 4 L -16 0 L -4 -4 Z"
              />
            ))}
          </g>
        );
      case 'popcorn':
        return (
          <g transform="translate(345, 232)">
            <polygon points="4,16 38,16 33,54 9,54" fill="#FFFDF3" stroke="#171717" strokeWidth="3" />
            <rect x="13" y="17" width="6" height="36" fill="#EF4444" />
            <rect x="25" y="17" width="6" height="36" fill="#EF4444" />
            <circle cx="12" cy="12" r="7" fill="#FDE047" stroke="#171717" strokeWidth="2" />
            <circle cx="23" cy="9" r="8" fill="#FEF08A" stroke="#171717" strokeWidth="2" />
            <circle cx="32" cy="13" r="6" fill="#FDE047" stroke="#171717" strokeWidth="2" />
          </g>
        );
      case 'heart':
        return (
          <g transform="translate(352, 224)">
            <path d="M 24 38 C 2 24 4 4 24 14 C 44 4 46 24 24 38 Z" fill="#EF4444" stroke="#171717" strokeWidth="3.5" />
          </g>
        );
      case 'potion':
        return (
          <g transform="translate(348, 236)">
            <rect x="14" y="-8" width="12" height="14" fill="#E2E8F0" stroke="#171717" strokeWidth="2.5" />
            <circle cx="20" cy="28" r="18" fill="#A855F7" stroke="#171717" strokeWidth="3" />
            <circle cx="14" cy="24" r="4" fill="#FDE047" />
          </g>
        );
      case 'pet_rock':
        return (
          <g transform="translate(348, 252)">
            <ellipse cx="20" cy="20" rx="20" ry="15" fill="#94A3B8" stroke="#171717" strokeWidth="3" />
            <circle cx="13" cy="17" r="3.5" fill="#FFF" stroke="#171717" strokeWidth="1.5" />
            <circle cx="26" cy="17" r="3.5" fill="#FFF" stroke="#171717" strokeWidth="1.5" />
            <circle cx="13" cy="17" r="1.5" fill="#171717" />
            <circle cx="26" cy="17" r="1.5" fill="#171717" />
            <path d="M 14 25 Q 20 30 26 25" fill="none" stroke="#171717" strokeWidth="2" />
          </g>
        );
      default:
        return null;
    }
  };

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 500 380"
      className={`w-full h-full select-none ${className}`}
      role="img"
      aria-label={`${character} Minion character looking ${mood}`}
    >
      <defs>
        <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={bg.bg1} />
          <stop offset="100%" stopColor={bg.bg2} />
        </linearGradient>
        {/* 3D Spherical Volume Skin Shading */}
        <radialGradient id={`skin-${uid}`} cx="38%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FFF078" />
          <stop offset="45%" stopColor="#FFD900" />
          <stop offset="82%" stopColor="#EAB308" />
          <stop offset="100%" stopColor="#CA8A04" />
        </radialGradient>
        <radialGradient id={`sclera-${uid}`} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="75%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </radialGradient>
        <linearGradient id={`denim-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3B82C4" />
          <stop offset="55%" stopColor="#1D6CA8" />
          <stop offset="100%" stopColor="#124773" />
        </linearGradient>
        <linearGradient id={`metal-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="30%" stopColor="#E2E8F0" />
          <stop offset="65%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <pattern id={`dots-${uid}`} width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="1.8" fill="rgba(23,23,23,0.07)" />
        </pattern>
      </defs>

      {!hideBackdrop && (
        <g>
          <rect x="0" y="0" width="500" height="380" fill={`url(#bg-${uid})`} />
          <rect x="0" y="0" width="500" height="380" fill={`url(#dots-${uid})`} />
          <g transform="translate(250, 210)">
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
              <polygon
                key={deg}
                points="0,0 -22,-320 22,-320"
                fill={bg.ray}
                transform={`rotate(${deg})`}
              />
            ))}
          </g>
        </g>
      )}

      {!hideBackdrop && (
        <ellipse cx="250" cy={bodyY + bodyH + 14} rx={bodyW * 0.56} ry="15" fill="rgba(15,23,42,0.22)" />
      )}

      {/* Arms */}
      <g stroke="#171717" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        {mood === 'shocked' || mood === 'jawdrop' ? (
          <>
            <path d={`M ${bodyX + 6} ${overallTopY + 12} Q ${bodyX - 38} ${overallTopY - 12} ${bodyX - 10} ${mouthY}`} fill="none" stroke="#EAB308" strokeWidth="18" />
            <path d={`M ${bodyX + 6} ${overallTopY + 12} Q ${bodyX - 38} ${overallTopY - 12} ${bodyX - 10} ${mouthY}`} fill="none" stroke="#171717" strokeWidth="4" />
            <circle cx={bodyX - 10} cy={mouthY} r="12" fill="#171717" />
            <path d={`M ${bodyX + bodyW - 6} ${overallTopY + 12} Q ${bodyX + bodyW + 38} ${overallTopY - 12} ${bodyX + bodyW + 10} ${mouthY}`} fill="none" stroke="#EAB308" strokeWidth="18" />
            <path d={`M ${bodyX + bodyW - 6} ${overallTopY + 12} Q ${bodyX + bodyW + 38} ${overallTopY - 12} ${bodyX + bodyW + 10} ${mouthY}`} fill="none" stroke="#171717" strokeWidth="4" />
            <circle cx={bodyX + bodyW + 10} cy={mouthY} r="12" fill="#171717" />
          </>
        ) : mood === 'joy' || mood === 'proud' ? (
          <>
            <path d={`M ${bodyX + 4} ${overallTopY + 12} Q ${bodyX - 36} ${overallTopY - 22} ${bodyX - 42} ${eyeCenterY + 10}`} fill="none" stroke="#EAB308" strokeWidth="18" />
            <circle cx={bodyX - 42} cy={eyeCenterY + 10} r="12" fill="#171717" />
            <path d={`M ${bodyX + bodyW - 4} ${overallTopY + 12} Q ${bodyX + bodyW + 36} ${overallTopY - 22} ${bodyX + bodyW + 42} ${eyeCenterY + 10}`} fill="none" stroke="#EAB308" strokeWidth="18" />
            <circle cx={bodyX + bodyW + 42} cy={eyeCenterY + 10} r="12" fill="#171717" />
          </>
        ) : (
          <>
            <path d={`M ${bodyX + 4} ${overallTopY + 16} Q ${bodyX - 30} ${overallTopY + 46} ${bodyX - 18} ${overallTopY + 84}`} fill="none" stroke="#EAB308" strokeWidth="18" />
            <circle cx={bodyX - 18} cy={overallTopY + 84} r="11" fill="#171717" />
            <path d={`M ${bodyX + bodyW - 4} ${overallTopY + 16} Q ${bodyX + bodyW + 30} ${overallTopY + 46} ${bodyX + bodyW + 18} ${overallTopY + 84}`} fill="none" stroke="#EAB308" strokeWidth="18" />
            <circle cx={bodyX + bodyW + 18} cy={overallTopY + 84} r="11" fill="#171717" />
          </>
        )}
      </g>

      <ellipse cx="222" cy={bodyY + bodyH + 6} rx="22" ry="12" fill="#171717" />
      <ellipse cx="278" cy={bodyY + bodyH + 6} rx="22" ry="12" fill="#171717" />

      {renderHair()}

      {/* Main 3D-shaded capsule body */}
      <rect
        x={bodyX}
        y={bodyY}
        width={bodyW}
        height={bodyH}
        rx={bodyRx}
        fill={`url(#skin-${uid})`}
        stroke="#171717"
        strokeWidth="4.5"
      />

      {/* Specular head highlight */}
      <ellipse
        cx={250 - bodyW * 0.16}
        cy={bodyY + 34}
        rx={bodyW * 0.22}
        ry="18"
        fill="rgba(255,255,255,0.35)"
      />

      <clipPath id={`body-clip-${uid}`}>
        <rect x={bodyX} y={bodyY} width={bodyW} height={bodyH} rx={bodyRx} />
      </clipPath>

      <g clipPath={`url(#body-clip-${uid})`}>
        <rect
          x={bodyX - 4}
          y={overallTopY + 34}
          width={bodyW + 8}
          height={bodyH}
          fill={`url(#denim-${uid})`}
          stroke="#171717"
          strokeWidth="4"
        />
        <rect
          x={250 - bodyW * 0.34}
          y={overallTopY}
          width={bodyW * 0.68}
          height={56}
          rx="8"
          fill={`url(#denim-${uid})`}
          stroke="#171717"
          strokeWidth="4"
        />
        {/* Golden denim stitching */}
        <rect
          x={250 - bodyW * 0.31}
          y={overallTopY + 4}
          width={bodyW * 0.62}
          height={48}
          rx="6"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="1.8"
          strokeDasharray="5 4"
        />
        <path
          d={`M ${bodyX} ${overallTopY - 12} L ${250 - bodyW * 0.25} ${overallTopY + 10}`}
          stroke="#1769AA"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <path
          d={`M ${bodyX + bodyW} ${overallTopY - 12} L ${250 + bodyW * 0.25} ${overallTopY + 10}`}
          stroke="#1769AA"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <circle cx={250 - bodyW * 0.25} cy={overallTopY + 12} r="5.5" fill="#171717" />
        <circle cx={250 + bodyW * 0.25} cy={overallTopY + 12} r="5.5" fill="#171717" />

        <path
          d={`M ${250 - 26} ${overallTopY + 26} L ${250 + 26} ${overallTopY + 26} L ${250 + 24} ${overallTopY + 58} Q 250 ${overallTopY + 72} ${250 - 24} ${overallTopY + 58} Z`}
          fill="#1769AA"
          stroke="#171717"
          strokeWidth="3"
        />
        <circle cx="250" cy={overallTopY + 46} r="10" fill="#171717" />
        <polygon points={`250,${overallTopY + 39} 257,${overallTopY + 46} 250,${overallTopY + 53} 243,${overallTopY + 46}`} fill="#FFD900" />
      </g>

      <rect
        x={bodyX - 3}
        y={eyeCenterY - 12}
        width={bodyW + 6}
        height="24"
        rx="6"
        fill="#1F2937"
        stroke="#171717"
        strokeWidth="3.5"
      />

      {cfg.oneEye ? (
        renderEye(250, eyeCenterY, goggleR, false)
      ) : (
        <>
          {renderEye(leftEyeX, eyeCenterY, goggleR, false)}
          {renderEye(rightEyeX, eyeCenterY, goggleR, true)}
        </>
      )}

      {(mood === 'angry' || mood === 'furious') && (
        <g stroke="#171717" strokeWidth="6" strokeLinecap="round">
          <line x1={250 - 48} y1={eyeCenterY - 46} x2={250 - 10} y2={eyeCenterY - 32} />
          <line x1={250 + 48} y1={eyeCenterY - 46} x2={250 + 10} y2={eyeCenterY - 32} />
        </g>
      )}
      {(mood === 'skeptical' || mood === 'smirk') && (
        <g stroke="#171717" strokeWidth="5.5" strokeLinecap="round">
          <path d={`M ${250 - 44} ${eyeCenterY - 40} Q ${250 - 22} ${eyeCenterY - 44} ${250 - 8} ${eyeCenterY - 36}`} fill="none" />
          <path d={`M ${250 + 8} ${eyeCenterY - 48} Q ${250 + 26} ${eyeCenterY - 62} ${250 + 46} ${eyeCenterY - 44}`} fill="none" />
        </g>
      )}
      {(mood === 'shocked' || mood === 'jawdrop' || mood === 'curious') && (
        <g stroke="#171717" strokeWidth="5" strokeLinecap="round" fill="none">
          <path d={`M ${250 - 44} ${eyeCenterY - 48} Q ${250 - 24} ${eyeCenterY - 60} ${250 - 6} ${eyeCenterY - 48}`} />
          <path d={`M ${250 + 6} ${eyeCenterY - 48} Q ${250 + 24} ${eyeCenterY - 60} ${250 + 44} ${eyeCenterY - 48}`} />
        </g>
      )}

      {renderMouth()}

      {(mood === 'awkward' || mood === 'joy') && (
        <>
          <ellipse cx={250 - 46} cy={mouthY - 2} rx="10" ry="6" fill="rgba(244, 63, 94, 0.35)" />
          <ellipse cx={250 + 46} cy={mouthY - 2} rx="10" ry="6" fill="rgba(244, 63, 94, 0.35)" />
        </>
      )}

      {renderProps()}

      {speechBubble && !hideBackdrop && (
        <g transform="translate(24, 22)">
          <rect
            x="0"
            y="0"
            width={Math.max(106, speechBubble.length * 14 + 34)}
            height="46"
            rx="16"
            fill="#FFFDF3"
            stroke="#171717"
            strokeWidth="3.5"
          />
          <polygon
            points="44,44 64,44 74,60"
            fill="#FFFDF3"
            stroke="#171717"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <rect x="40" y="39" width="28" height="8" fill="#FFFDF3" />
          <text
            x={Math.max(106, speechBubble.length * 14 + 34) / 2}
            y="29"
            textAnchor="middle"
            fontFamily="Fredoka, sans-serif"
            fontWeight="700"
            fontSize="20"
            fill="#171717"
          >
            {speechBubble}
          </text>
        </g>
      )}
    </svg>
  );
};

const WHITE_BG_IMAGES = new Set([
  '/memes/bob-teddy.webp',
  '/memes/bob-yay.webp',
  '/memes/bob-portrait.webp',
  '/memes/kevin-portrait.webp',
  '/memes/otto-portrait.webp',
  '/memes/carl-clean.webp',
  '/memes/jorge-suspicious.webp',
  '/memes/phil-maid.webp',
  '/memes/grus-plan.jpg',
  '/memes/hd-banana-song.webp',
]);

const CONTAIN_IMAGES = new Set([
  ...WHITE_BG_IMAGES,
  '/memes/dave-sad.webp',
  '/memes/dave-banana.webp',
  '/memes/jerry-banana.webp',
  '/memes/phil-hawaii.webp',
]);

const OBJECT_POSITIONS: Record<string, string> = {
  '/memes/bob-captured.webp': '50% 35%',
  '/memes/bob-happy.webp': '50% 32%',
  '/memes/bob-hiding.webp': '50% 38%',
  '/memes/carl-alert.webp': '50% 38%',
  '/memes/dave-glasses.webp': '50% 30%',
  '/memes/dave-question.webp': '50% 35%',
  '/memes/dave-scream.webp': '50% 40%',
  '/memes/dm3-twin.webp': '50% 38%',
  '/memes/hd-credits-1.webp': '50% 35%',
  '/memes/hd-credits-2.webp': '50% 35%',
  '/memes/hd-dm3-prison-1.webp': '50% 35%',
  '/memes/hd-dm3-prison-2.webp': '50% 35%',
  '/memes/hd-kevin-acupuncture.webp': '50% 38%',
  '/memes/hd-kungfu.webp': '50% 35%',
  '/memes/hd-laughing-5.webp': '50% 42%',
  '/memes/hd-mel-mega.webp': '50% 30%',
  '/memes/hd-minions-01.webp': '50% 36%',
  '/memes/hd-minions-02.webp': '50% 40%',
  '/memes/hd-minions-03.webp': '50% 38%',
  '/memes/hd-minions-05.webp': '50% 36%',
  '/memes/hd-minions-06.webp': '50% 30%',
  '/memes/hd-minions-laughing.webp': '50% 42%',
  '/memes/hd-popcorn.webp': '50% 38%',
  '/memes/hd-purple-minion.webp': '50% 35%',
  '/memes/hd-rog-2213.webp': '50% 38%',
  '/memes/hd-rog-4653.webp': '50% 38%',
  '/memes/hd-rog-4861.webp': '50% 38%',
  '/memes/hd-rog-5224.webp': '50% 38%',
  '/memes/hd-trio-living.webp': '50% 40%',
  '/memes/jerry-highfive.webp': '50% 36%',
  '/memes/kevin-bored.webp': '50% 35%',
  '/memes/kevin-cheese.webp': '50% 35%',
  '/memes/kevin-terrified.webp': '50% 35%',
  '/memes/kevin-watch.webp': '50% 32%',
  '/memes/king-bob.webp': '50% 32%',
  '/memes/otto-angel.webp': '50% 35%',
  '/memes/otto-kungfu.webp': '50% 35%',
  '/memes/otto-love.webp': '50% 35%',
  '/memes/stuart-flirt.webp': '50% 35%',
  '/memes/stuart-glare.webp': '50% 35%',
  '/memes/stuart-guitar.webp': '50% 38%',
  '/memes/stuart-pink.webp': '50% 34%',
  '/memes/stuart-smirk.webp': '50% 34%',
  '/memes/tim-stare.webp': '50% 32%',
  '/memes/trio-plea.webp': '50% 38%',
};

export function getMemeImageFraming(imageUrl: string): {
  isWhiteBg: boolean;
  useContain: boolean;
  objectPosition: string;
} {
  return {
    isWhiteBg: WHITE_BG_IMAGES.has(imageUrl),
    useContain: CONTAIN_IMAGES.has(imageUrl),
    objectPosition: OBJECT_POSITIONS[imageUrl] || '50% 42%',
  };
}

export const MemeArtworkCard: React.FC<{
  meme: MinionMeme;
  svgRef?: React.Ref<SVGSVGElement>;
  className?: string;
  insideLens?: boolean;
  eager?: boolean;
}> = ({ meme, className = '', insideLens = false, eager = false }) => {
  const [imgFailed, setImgFailed] = React.useState(false);

  React.useEffect(() => {
    setImgFailed(false);
  }, [meme.imageUrl]);

  if (!meme.imageUrl || imgFailed) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center text-center p-6 bg-[#2469A0] denim-texture text-[#FFFDF3] ${className}`}
      >
        <p className="font-display font-bold text-lg sm:text-xl text-[#FFD900]">
          {meme.character} · {meme.specificExpression}
        </p>
        <p className="text-xs text-[#FFFDF3]/85 mt-1 max-w-xs">
          Original meme frame temporarily unavailable ({meme.movie}).
        </p>
      </div>
    );
  }

  const { isWhiteBg, useContain, objectPosition } = getMemeImageFraming(meme.imageUrl);

  return (
    <div
      className={`relative w-full h-full overflow-hidden ${
        isWhiteBg ? 'bg-[#FFFDF3]' : 'bg-[#171717]'
      } ${className}`}
    >
      <img
        src={meme.imageUrl}
        alt={`${meme.character} — ${meme.specificExpression} (${meme.movie})`}
        loading={eager || insideLens ? 'eager' : 'lazy'}
        style={{ objectPosition }}
        onError={() => {
          reportBrokenMemeImage(meme.imageUrl);
          setImgFailed(true);
        }}
        className={`w-full h-full transition-transform duration-300 ${
          useContain
            ? insideLens
              ? 'object-contain p-5 sm:p-7'
              : 'object-contain p-1.5'
            : 'object-cover'
        }`}
      />
    </div>
  );
};
