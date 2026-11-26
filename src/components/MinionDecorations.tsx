import React from 'react';

export const BananaIllustration: React.FC<{
  className?: string;
  flip?: boolean;
  peeled?: boolean;
}> = ({ className = 'w-12 h-12', flip = false, peeled = false }) => (
  <svg
    viewBox="0 0 80 80"
    className={`${className} ${flip ? '-scale-x-100' : ''}`}
    aria-hidden="true"
  >
    {peeled ? (
      <g>
        <path
          d="M 38 14 C 50 18 54 34 50 48 C 44 52 34 52 30 48 C 28 34 30 18 38 14 Z"
          fill="#FFF7D6"
          stroke="#171717"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M 30 46 Q 16 56 14 66 Q 28 64 36 52 Z"
          fill="#FFD900"
          stroke="#171717"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M 50 46 Q 64 56 66 66 Q 52 64 44 52 Z"
          fill="#FFD900"
          stroke="#171717"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M 38 48 Q 40 62 42 70 Q 48 64 46 50 Z"
          fill="#F9B900"
          stroke="#171717"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <rect
          x="35"
          y="9"
          width="7"
          height="6"
          rx="2"
          fill="#78350F"
          stroke="#171717"
          strokeWidth="2.5"
        />
      </g>
    ) : (
      <g>
        {/* Top dark stem */}
        <path
          d="M 19 10 L 25 8 L 27 17 L 20 19 Z"
          fill="#78350F"
          stroke="#171717"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Crisp curved banana crescent */}
        <path
          d="M 20 18 C 11 41, 26 70, 68 58 C 70 55, 68 52, 65 52 C 42 52, 30 37, 27 18 Z"
          fill="#FFD900"
          stroke="#171717"
          strokeWidth="3.8"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {/* Peel ridge shading */}
        <path
          d="M 21 34 C 23 51, 38 61, 59 56"
          fill="none"
          stroke="#EAB308"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Gloss highlight */}
        <path
          d="M 24 27 C 26 40, 35 49, 49 51"
          fill="none"
          stroke="#FFFDF3"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.88"
        />
        {/* Tip nub */}
        <circle cx="67.5" cy="55.5" r="2.8" fill="#78350F" />
      </g>
    )}
  </svg>
);

export const MinionGoggleSticker: React.FC<{
  className?: string;
  double?: boolean;
}> = ({ className = 'w-16 h-9', double = true }) => (
  <svg
    viewBox={double ? '0 0 110 56' : '0 0 64 56'}
    className={className}
    aria-hidden="true"
  >
    {double ? (
      <g>
        <rect x="2" y="21" width="106" height="14" rx="5" fill="#171717" />
        <circle cx="34" cy="28" r="22" fill="#CBD5E1" stroke="#171717" strokeWidth="4" />
        <circle cx="34" cy="28" r="15" fill="#FFFDF3" stroke="#171717" strokeWidth="3" />
        <circle cx="36" cy="28" r="7" fill="#78350F" />
        <circle cx="36" cy="28" r="3.5" fill="#171717" />
        <circle cx="33" cy="25" r="2.2" fill="#FFFFFF" />

        <circle cx="76" cy="28" r="22" fill="#CBD5E1" stroke="#171717" strokeWidth="4" />
        <circle cx="76" cy="28" r="15" fill="#FFFDF3" stroke="#171717" strokeWidth="3" />
        <circle cx="74" cy="28" r="7" fill="#78350F" />
        <circle cx="74" cy="28" r="3.5" fill="#171717" />
        <circle cx="71" cy="25" r="2.2" fill="#FFFFFF" />
      </g>
    ) : (
      <g>
        <rect x="2" y="21" width="60" height="14" rx="5" fill="#171717" />
        <circle cx="32" cy="28" r="22" fill="#CBD5E1" stroke="#171717" strokeWidth="4" />
        <circle cx="32" cy="28" r="15" fill="#FFFDF3" stroke="#171717" strokeWidth="3" />
        <circle cx="32" cy="28" r="7.5" fill="#78350F" />
        <circle cx="32" cy="28" r="3.8" fill="#171717" />
        <circle cx="29" cy="25" r="2.4" fill="#FFFFFF" />
      </g>
    )}
  </svg>
);

export const BananaCornerBackdrop: React.FC = () => (
  <div aria-hidden="true" className="pointer-events-none select-none">
    <div className="hidden md:block absolute top-5 right-6 opacity-85 animate-float-banana">
      <BananaIllustration className="w-11 h-11 rotate-12" />
    </div>
    <div className="hidden md:block absolute bottom-5 left-6 opacity-85 animate-float-banana-alt">
      <BananaIllustration className="w-10 h-10 -rotate-12" flip peeled />
    </div>
  </div>
);

export const ComicStarburstSticker: React.FC<{
  text: string;
  className?: string;
  fill?: string;
  textColor?: string;
}> = ({
  text,
  className = 'w-24 h-24',
  fill = '#EF4444',
  textColor = '#FFFDF3',
}) => (
  <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
    {/* Hard 3D ink shadow */}
    <polygon
      points="63,7 75,26 98,17 94,40 116,49 100,67 115,87 92,90 95,113 73,101 60,118 47,101 25,113 28,90 5,87 20,67 4,49 26,40 22,17 45,26"
      fill="#171717"
    />
    {/* Comic Starburst Body */}
    <polygon
      points="60,3 72,22 95,13 91,36 113,45 97,63 112,83 89,86 92,109 70,97 57,114 44,97 22,109 25,86 2,83 17,63 1,45 23,36 19,13 42,22"
      fill={fill}
      stroke="#171717"
      strokeWidth="4.5"
      strokeLinejoin="round"
    />
    <text
      x="58"
      y="64"
      textAnchor="middle"
      fontFamily="Fredoka, sans-serif"
      fontWeight="700"
      fontSize={text.length > 7 ? '15' : '18'}
      fill={textColor}
      stroke="#171717"
      strokeWidth="3"
      paintOrder="stroke"
    >
      {text}
    </text>
  </svg>
);
