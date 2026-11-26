import React, { useEffect, useState } from 'react';
import type {
  ExpressionControllerOutput,
  MinionCompanionName,
} from '../modules/MinionExpressionController';

export type { MinionCompanionName } from '../modules/MinionExpressionController';

interface TalkingMinionRigProps {
  minionName: MinionCompanionName;
  expression: ExpressionControllerOutput;
  isListening: boolean;
  isThinking: boolean;
  isSpeaking: boolean;
  mouthOpen: number; // 0..1 synchronized to live audio amplitude
}

export const TalkingMinionRig: React.FC<TalkingMinionRigProps> = ({
  minionName,
  expression,
  isListening,
  isThinking,
  isSpeaking,
  mouthOpen,
}) => {
  const [isBlinking, setIsBlinking] = useState(false);
  const [clapPhase, setClapPhase] = useState(false);

  const { emotion, facialRig, animationCssClass } = expression;

  // Natural automatic blinking while idle, listening, or reacting
  useEffect(() => {
    let timeoutId: number;
    let blinkResetId: number;

    const scheduleBlink = () => {
      const delay = emotion === 'neutral' || isListening ? 2100 + Math.random() * 1900 : 2800 + Math.random() * 2400;
      timeoutId = window.setTimeout(() => {
        setIsBlinking(true);
        blinkResetId = window.setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 145);
      }, delay);
    };

    scheduleBlink();
    return () => {
      window.clearTimeout(timeoutId);
      window.clearTimeout(blinkResetId);
    };
  }, [emotion, isListening]);

  // Animated clapping / waving hands for excited, happy, and funny moods
  useEffect(() => {
    if (emotion !== 'excited' && emotion !== 'happy' && emotion !== 'funny') {
      setClapPhase(false);
      return;
    }
    const id = window.setInterval(() => {
      setClapPhase((v) => !v);
    }, emotion === 'excited' ? 190 : 260);
    return () => window.clearInterval(id);
  }, [emotion]);

  const isOneEyed = minionName === 'Stuart';
  const isTall = minionName === 'Kevin';
  const isShortPlump = minionName === 'Bob' || minionName === 'Otto';
  const hasBraces = minionName === 'Otto';

  const bodyX = isShortPlump ? 114 : 118;
  const bodyW = isShortPlump ? 172 : 164;
  const bodyTop = isTall ? 46 : isShortPlump ? 76 : 62;
  const bodyH = isTall ? 284 : isShortPlump ? 250 : 266;
  const bodyRx = bodyW / 2;

  const eyeCenterY = bodyTop + (isTall ? 78 : 74);
  const mouthCenterY = eyeCenterY + (isTall ? 68 : 62);
  const clampedMouth = Math.max(0, Math.min(1, mouthOpen));

  const eyeScaleY = isBlinking ? 0.08 : facialRig.eyeScaleY;
  const pupilRadius = facialRig.pupilRadius;
  const pupilShiftX = isThinking ? -3.5 : facialRig.pupilOffsetX;
  const pupilShiftY = isThinking ? -2.5 : facialRig.pupilOffsetY;

  const tiltStyle: React.CSSProperties = {
    willChange: 'transform',
    transform: isThinking
      ? 'rotate(-4deg)'
      : `rotate(${facialRig.headTiltDeg}deg)`,
    transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
  };

  // Render mouth driven by active emotion + synchronized live audio amplitude
  const renderMouth = () => {
    const preset = facialRig.mouthPreset;
    const baseOpen =
      preset === 'surprised'
        ? 0.85
        : preset === 'laughing'
        ? 0.72
        : preset === 'excited_open'
        ? 0.58
        : preset === 'scared'
        ? 0.52
        : 0;

    const activeOpen = isSpeaking ? Math.max(0.2, clampedMouth) : baseOpen;

    // 1. Surprised open O mouth
    if (preset === 'surprised') {
      const rx = 14 + activeOpen * 8;
      const ry = 18 + activeOpen * 14;
      return (
        <g transform={`translate(200, ${mouthCenterY + 6})`}>
          <ellipse
            cx="0"
            cy="0"
            rx={rx}
            ry={ry}
            fill="#450A0A"
            stroke="#171717"
            strokeWidth="3.8"
          />
          <ellipse cx="0" cy={ry * 0.42} rx={rx * 0.55} ry={ry * 0.28} fill="#FB7185" />
        </g>
      );
    }

    // 2. Scared / terrified trembling grimace
    if (preset === 'scared') {
      const h = 10 + activeOpen * 18;
      return (
        <g transform={`translate(200, ${mouthCenterY + 6})`}>
          <path
            d={`M -28 2 Q -14 ${-h * 0.55} 0 ${-h * 0.35} Q 14 ${-h * 0.55} 28 2 Q 14 ${h * 0.65} 0 ${h * 0.45} Q -14 ${h * 0.65} -28 2 Z`}
            fill="#450A0A"
            stroke="#171717"
            strokeWidth="3.6"
            strokeLinejoin="round"
          />
          <path
            d="M -22 1 L 22 1"
            stroke="#FFFDF3"
            strokeWidth="3.2"
            strokeDasharray="6 3"
          />
        </g>
      );
    }

    // 3. Sad / concerned mouth (never shows happy teeth)
    if (preset === 'concerned') {
      if (activeOpen > 0.16) {
        const openH = 8 + activeOpen * 18;
        return (
          <g transform={`translate(200, ${mouthCenterY + 10})`}>
            <path
              d={`M -22 6 Q 0 ${-14 - openH * 0.35} 22 6 Q 0 ${openH * 0.55} -22 6 Z`}
              fill="#450A0A"
              stroke="#171717"
              strokeWidth="3.6"
              strokeLinejoin="round"
            />
            <ellipse cx="0" cy={openH * 0.18} rx="9" ry={Math.max(2.5, openH * 0.16)} fill="#FB7185" />
          </g>
        );
      }
      return (
        <path
          d={`M 174 ${mouthCenterY + 14} Q 200 ${mouthCenterY - 8} 226 ${mouthCenterY + 14}`}
          fill="none"
          stroke="#171717"
          strokeWidth="4.4"
          strokeLinecap="round"
        />
      );
    }

    // 4. Angry / grumpy mouth (inverted frown or clenched shouting)
    if (preset === 'grumpy') {
      if (activeOpen > 0.16) {
        const openH = 10 + activeOpen * 20;
        return (
          <g transform={`translate(200, ${mouthCenterY + 6})`}>
            <path
              d={`M -26 4 Q 0 -12 26 4 L 22 ${openH} Q 0 ${openH - 6} -22 ${openH} Z`}
              fill="#450A0A"
              stroke="#171717"
              strokeWidth="3.8"
              strokeLinejoin="round"
            />
            <path d="M -21 2 Q 0 -5 21 2" stroke="#FFFDF3" strokeWidth="3.5" fill="none" />
          </g>
        );
      }
      return (
        <path
          d={`M 172 ${mouthCenterY + 12} Q 188 ${mouthCenterY - 2} 200 ${mouthCenterY + 3} Q 212 ${mouthCenterY - 2} 228 ${mouthCenterY + 12}`}
          fill="none"
          stroke="#171717"
          strokeWidth="4.6"
          strokeLinecap="round"
        />
      );
    }

    // 5. Confused / thinking crooked wavy mouth
    if ((preset === 'puzzled' || isThinking) && activeOpen <= 0.16) {
      return (
        <path
          d={`M 178 ${mouthCenterY + 6} Q 190 ${mouthCenterY + 14} 201 ${mouthCenterY + 3} Q 212 ${mouthCenterY - 6} 222 ${mouthCenterY + 4}`}
          fill="none"
          stroke="#171717"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
      );
    }

    // 6. Curious little "ooh" mouth when idle
    if (preset === 'curious' && activeOpen <= 0.16) {
      return (
        <ellipse
          cx="200"
          cy={mouthCenterY + 5}
          rx="8.5"
          ry="7.5"
          fill="#450A0A"
          stroke="#171717"
          strokeWidth="3.6"
        />
      );
    }

    // 7. Speaking / Laughing / Excited open mouth
    if (activeOpen > 0.15) {
      const openH = 11 + activeOpen * 32;
      const openW =
        preset === 'laughing' || preset === 'excited_open'
          ? 50 + activeOpen * 22
          : preset === 'puzzled'
          ? 32 + activeOpen * 12
          : 40 + activeOpen * 18;

      return (
        <g transform={`translate(200, ${mouthCenterY - 2})`}>
          <path
            d={`M ${-openW / 2} -4 Q 0 ${preset === 'puzzled' ? -9 : 3} ${openW / 2} -4 Q ${openW * 0.46} ${openH} 0 ${openH} Q ${-openW * 0.46} ${openH} ${-openW / 2} -4 Z`}
            fill="#450A0A"
            stroke="#171717"
            strokeWidth="3.6"
            strokeLinejoin="round"
          />
          {/* Top teeth */}
          <path
            d={`M ${-openW * 0.42} -3 Q 0 1 ${openW * 0.42} -3 L ${openW * 0.38} 7 Q 0 10 ${-openW * 0.38} 7 Z`}
            fill="#FFFDF3"
            stroke="#171717"
            strokeWidth="1.5"
          />
          {hasBraces && (
            <g stroke="#64748B" strokeWidth="1.4" fill="#CBD5E1">
              <line x1={-openW * 0.32} y1="2" x2={openW * 0.32} y2="2" />
              <rect x="-9" y="0" width="4" height="4" rx="0.5" />
              <rect x="-2" y="0.5" width="4" height="4" rx="0.5" />
              <rect x="5" y="0" width="4" height="4" rx="0.5" />
            </g>
          )}
          {/* Pink tongue */}
          <ellipse
            cx="0"
            cy={openH * 0.72}
            rx={openW * 0.28}
            ry={Math.max(3.5, openH * 0.26)}
            fill="#FB7185"
          />
        </g>
      );
    }

    // 8. Happy big smile vs relaxed Neutral resting smile
    const smileDepth = preset === 'big_smile' ? 24 : 11;
    const smileWidth = preset === 'big_smile' ? 30 : 22;
    return (
      <g>
        <path
          d={`M ${200 - smileWidth} ${mouthCenterY - 2} Q 200 ${mouthCenterY + smileDepth} ${200 + smileWidth} ${mouthCenterY - 2}`}
          fill={preset === 'big_smile' ? '#FFFDF3' : 'none'}
          stroke="#171717"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        {hasBraces && preset === 'big_smile' && (
          <path
            d={`M 182 ${mouthCenterY + 3} Q 200 ${mouthCenterY + 11} 218 ${mouthCenterY + 3}`}
            fill="none"
            stroke="#64748B"
            strokeWidth="1.6"
          />
        )}
      </g>
    );
  };

  // Render eye(s), metallic silver goggles, eyebrows, tears, sweat drops, and laughing squint arcs
  const renderGogglesAndEyes = () => {
    const eyes = isOneEyed
      ? [
          {
            cx: 200,
            r: 34,
            irisColor: '#92400E',
            side: 'center' as const,
          },
        ]
      : [
          {
            cx: 170,
            r: 28,
            irisColor: minionName === 'Bob' ? '#65A30D' : '#92400E',
            side: 'left' as const,
          },
          {
            cx: 230,
            r: 28,
            irisColor: '#92400E',
            side: 'right' as const,
          },
        ];

    return (
      <g>
        {/* Black rubber goggle strap wrapping around head */}
        <rect
          x={bodyX - 4}
          y={eyeCenterY - 12}
          width={bodyW + 8}
          height="24"
          rx="8"
          fill="#171717"
        />

        {eyes.map((eye) => {
          const browAngle =
            eye.side === 'left'
              ? facialRig.browAngleLeft
              : eye.side === 'right'
              ? facialRig.browAngleRight
              : facialRig.browAngleLeft * 0.6;
          const browYOffset = -eye.r + facialRig.browLift;

          return (
            <g key={eye.cx}>
              {/* Outer 3D metallic silver goggle ring */}
              <circle
                cx={eye.cx}
                cy={eyeCenterY}
                r={eye.r + 9}
                fill="url(#goggleSilverGrad)"
                stroke="#171717"
                strokeWidth="3.8"
              />
              {/* Inner recessed bezel */}
              <circle
                cx={eye.cx}
                cy={eyeCenterY}
                r={eye.r + 1}
                fill="#1E293B"
                stroke="#171717"
                strokeWidth="2"
              />

              {facialRig.squintLaugh && !isBlinking ? (
                /* Happy laughing squint eye arc inside goggle */
                <g>
                  <circle cx={eye.cx} cy={eyeCenterY} r={eye.r - 1} fill="#FFFDF3" />
                  <path
                    d={`M ${eye.cx - eye.r * 0.56} ${eyeCenterY + 5} Q ${eye.cx} ${eyeCenterY - 14} ${eye.cx + eye.r * 0.56} ${eyeCenterY + 5}`}
                    fill="none"
                    stroke="#171717"
                    strokeWidth="5.2"
                    strokeLinecap="round"
                  />
                </g>
              ) : (
                /* Eye sclera + animated blink/open scale */
                <g
                  transform={`translate(${eye.cx}, ${eyeCenterY}) scale(${facialRig.eyeScaleX}, ${eyeScaleY})`}
                >
                  <circle cx="0" cy="0" r={eye.r - 1} fill="#FFFDF3" />
                  <circle cx={pupilShiftX} cy={pupilShiftY} r={eye.r * 0.45} fill={eye.irisColor} />
                  <circle cx={pupilShiftX} cy={pupilShiftY} r={pupilRadius} fill="#171717" />
                  <circle
                    cx={pupilShiftX - 3.2}
                    cy={pupilShiftY - 3.6}
                    r="3.2"
                    fill="#FFFFFF"
                  />
                  <circle
                    cx={pupilShiftX + 3.5}
                    cy={pupilShiftY + 3.2}
                    r="1.4"
                    fill="#FFFFFF"
                    opacity="0.8"
                  />
                </g>
              )}

              {/* Specular glass reflection across goggle */}
              <path
                d={`M ${eye.cx - eye.r * 0.55} ${eyeCenterY - eye.r * 0.55} Q ${eye.cx - eye.r * 0.15} ${eyeCenterY - eye.r * 0.8} ${eye.cx + eye.r * 0.35} ${eyeCenterY - eye.r * 0.6}`}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.8"
                strokeLinecap="round"
                opacity="0.55"
              />

              {/* Expressive brow rim */}
              <g
                transform={`translate(${eye.cx}, ${eyeCenterY + browYOffset}) rotate(${browAngle})`}
              >
                <path
                  d={`M ${-eye.r * 0.65} 0 Q 0 -5 ${eye.r * 0.65} 0`}
                  fill="none"
                  stroke="#171717"
                  strokeWidth="4.6"
                  strokeLinecap="round"
                />
              </g>
            </g>
          );
        })}

        {/* Glistening sad tear drops */}
        {facialRig.showTears && !isOneEyed && (
          <g fill="#60A5FA" stroke="#1769AA" strokeWidth="1.5">
            <ellipse cx="152" cy={eyeCenterY + 25} rx="4.5" ry="6.8" />
            <ellipse cx="248" cy={eyeCenterY + 25} rx="4.5" ry="6.8" />
          </g>
        )}

        {/* Comic sweat drop for confused / scared */}
        {facialRig.showSweatDrop && (
          <path
            d={`M ${bodyX + bodyW - 14} ${eyeCenterY - 34} Q ${bodyX + bodyW - 4} ${eyeCenterY - 18} ${bodyX + bodyW - 14} ${eyeCenterY - 14} Q ${bodyX + bodyW - 24} ${eyeCenterY - 18} ${bodyX + bodyW - 14} ${eyeCenterY - 34} Z`}
            fill="#60A5FA"
            stroke="#171717"
            strokeWidth="2.2"
          />
        )}

        {/* Comic anger cross mark */}
        {facialRig.showAngryVein && (
          <g
            transform={`translate(${bodyX + bodyW - 24}, ${bodyTop + 26})`}
            stroke="#EF4444"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          >
            <path d="M -8 -3 Q -2 -1 -3 -8" />
            <path d="M 8 -3 Q 2 -1 3 -8" />
            <path d="M -8 4 Q -2 2 -3 9" />
            <path d="M 8 4 Q 2 2 3 9" />
          </g>
        )}
      </g>
    );
  };

  // Distinct hair styles per Minion character
  const renderHair = () => {
    if (minionName === 'Bob') return null;
    if (minionName === 'Kevin') {
      return (
        <g stroke="#171717" strokeWidth="3.5" strokeLinecap="round" fill="none">
          <path d="M 200 48 Q 194 20 184 14" />
          <path d="M 200 47 Q 202 18 206 11" />
          <path d="M 204 49 Q 214 24 222 18" />
        </g>
      );
    }
    if (minionName === 'Stuart') {
      return (
        <g stroke="#171717" strokeWidth="3.8" strokeLinecap="round" fill="none">
          <path d="M 200 63 Q 178 48 156 58" />
          <path d="M 200 63 Q 222 48 244 58" />
          <path d="M 196 63 Q 182 54 168 62" />
          <path d="M 204 63 Q 218 54 232 62" />
        </g>
      );
    }
    if (minionName === 'Otto') {
      return (
        <g stroke="#171717" strokeWidth="3.5" strokeLinecap="round" fill="none">
          <path d="M 190 77 Q 186 58 178 52" />
          <path d="M 200 76 Q 200 54 201 47" />
          <path d="M 210 77 Q 216 58 224 52" />
        </g>
      );
    }
    return (
      <g stroke="#171717" strokeWidth="3.4" strokeLinecap="round" fill="none">
        <path d="M 170 66 Q 162 46 152 44" />
        <path d="M 186 62 Q 182 40 176 35" />
        <path d="M 200 61 Q 201 38 203 33" />
        <path d="M 214 62 Q 220 40 226 36" />
        <path d="M 230 66 Q 238 46 248 44" />
      </g>
    );
  };

  // Articulated arms matching all 10 emotions
  const renderArms = () => {
    const overallTop = bodyTop + bodyH * 0.56;
    const leftShoulderX = bodyX + 6;
    const rightShoulderX = bodyX + bodyW - 6;
    const shoulderY = overallTop + 8;

    let leftArmAngle = 18;
    let rightArmAngle = -18;
    if (emotion === 'excited') {
      leftArmAngle = clapPhase ? 136 : 98;
      rightArmAngle = clapPhase ? -136 : -98;
    } else if (emotion === 'happy') {
      leftArmAngle = clapPhase ? 124 : 102;
      rightArmAngle = clapPhase ? -124 : -102;
    } else if (emotion === 'funny') {
      leftArmAngle = clapPhase ? 68 : 42;
      rightArmAngle = clapPhase ? -125 : -100;
    } else if (emotion === 'surprised' || emotion === 'scared') {
      leftArmAngle = 144;
      rightArmAngle = -144;
    } else if (emotion === 'confused' || isThinking) {
      leftArmAngle = 22;
      rightArmAngle = -115;
    } else if (emotion === 'curious') {
      leftArmAngle = 36;
      rightArmAngle = -24;
    } else if (emotion === 'sad') {
      leftArmAngle = 6;
      rightArmAngle = -6;
    } else if (emotion === 'angry') {
      leftArmAngle = 52;
      rightArmAngle = -52;
    }

    return (
      <g>
        <g transform={`translate(${leftShoulderX}, ${shoulderY}) rotate(${leftArmAngle})`}>
          <path
            d="M 0 0 Q -26 24 -22 54"
            fill="none"
            stroke="#FFD900"
            strokeWidth="18"
            strokeLinecap="round"
          />
          <path
            d="M 0 0 Q -26 24 -22 54"
            fill="none"
            stroke="#171717"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="-22" cy="58" r="11" fill="#171717" />
          <circle cx="-26" cy="54" r="4" fill="#334155" opacity="0.45" />
        </g>

        <g transform={`translate(${rightShoulderX}, ${shoulderY}) rotate(${rightArmAngle})`}>
          <path
            d="M 0 0 Q 26 24 22 54"
            fill="none"
            stroke="#FFD900"
            strokeWidth="18"
            strokeLinecap="round"
          />
          <path
            d="M 0 0 Q 26 24 22 54"
            fill="none"
            stroke="#171717"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="22" cy="58" r="11" fill="#171717" />
          <circle cx="26" cy="54" r="4" fill="#334155" opacity="0.45" />
        </g>
      </g>
    );
  };

  const overallTop = bodyTop + bodyH * 0.56;
  const feetY = bodyTop + bodyH - 4;

  return (
    <div
      data-emotion={emotion}
      data-animation={expression.animation}
      className={`relative flex items-center justify-center select-none ${animationCssClass}`}
      style={{ willChange: 'transform' }}
    >
      <div style={tiltStyle}>
        <svg
          viewBox="0 0 400 390"
          className="w-60 h-60 sm:w-72 sm:h-72 drop-shadow-[0_14px_18px_rgba(23,23,23,0.28)]"
          role="img"
          aria-label={`${minionName} Minion character (${emotion})`}
        >
          <defs>
            <radialGradient id="minionBodyGrad" cx="38%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FFF066" />
              <stop offset="55%" stopColor="#FFD900" />
              <stop offset="100%" stopColor="#D99B00" />
            </radialGradient>

            <linearGradient id="minionDenimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2B7EC1" />
              <stop offset="65%" stopColor="#1769AA" />
              <stop offset="100%" stopColor="#0F4878" />
            </linearGradient>

            <linearGradient id="goggleSilverGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="35%" stopColor="#CBD5E1" />
              <stop offset="70%" stopColor="#64748B" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>

            <clipPath id="minionBodyClip">
              <rect
                x={bodyX}
                y={bodyTop}
                width={bodyW}
                height={bodyH}
                rx={bodyRx}
                ry={bodyRx}
              />
            </clipPath>
          </defs>

          {/* Ground Shadow */}
          <ellipse cx="200" cy="364" rx="86" ry="12" fill="#171717" opacity="0.18" />

          {/* Short Legs & Black Boots */}
          <g>
            <rect x="164" y={feetY - 6} width="22" height="32" rx="6" fill="#1769AA" stroke="#171717" strokeWidth="3.5" />
            <rect x="214" y={feetY - 6} width="22" height="32" rx="6" fill="#1769AA" stroke="#171717" strokeWidth="3.5" />
            <ellipse cx="170" cy={feetY + 28} rx="22" ry="11" fill="#171717" />
            <ellipse cx="230" cy={feetY + 28} rx="22" ry="11" fill="#171717" />
          </g>

          {/* Articulated Arms */}
          {renderArms()}

          {/* Hair crown */}
          {renderHair()}

          {/* Main 3D-Shaded Yellow Pill Body */}
          <rect
            x={bodyX}
            y={bodyTop}
            width={bodyW}
            height={bodyH}
            rx={bodyRx}
            ry={bodyRx}
            fill="url(#minionBodyGrad)"
            stroke="#171717"
            strokeWidth="4.2"
          />

          {/* Denim Overalls */}
          <g clipPath="url(#minionBodyClip)">
            <path
              d={`M ${bodyX - 2} ${overallTop} L ${bodyX + 28} ${overallTop} L ${bodyX + 28} ${overallTop - 22} L ${bodyX + bodyW - 28} ${overallTop - 22} L ${bodyX + bodyW - 28} ${overallTop} L ${bodyX + bodyW + 2} ${overallTop} L ${bodyX + bodyW + 2} ${bodyTop + bodyH + 10} L ${bodyX - 2} ${bodyTop + bodyH + 10} Z`}
              fill="url(#minionDenimGrad)"
              stroke="#171717"
              strokeWidth="3.6"
            />
            <path
              d={`M ${bodyX + 4} ${overallTop - 36} L ${bodyX + 34} ${overallTop - 10} L ${bodyX + 24} ${overallTop - 2} L ${bodyX - 4} ${overallTop - 24} Z`}
              fill="url(#minionDenimGrad)"
              stroke="#171717"
              strokeWidth="3"
            />
            <path
              d={`M ${bodyX + bodyW - 4} ${overallTop - 36} L ${bodyX + bodyW - 34} ${overallTop - 10} L ${bodyX + bodyW - 24} ${overallTop - 2} L ${bodyX + bodyW + 4} ${overallTop - 24} Z`}
              fill="url(#minionDenimGrad)"
              stroke="#171717"
              strokeWidth="3"
            />
            <circle cx={bodyX + 31} cy={overallTop - 12} r="5.5" fill="#171717" />
            <circle cx={bodyX + bodyW - 31} cy={overallTop - 12} r="5.5" fill="#171717" />

            <path
              d={`M 170 ${overallTop + 6} L 230 ${overallTop + 6} L 230 ${overallTop + 42} Q 200 ${overallTop + 56} 170 ${overallTop + 42} Z`}
              fill="#1D5D96"
              stroke="#171717"
              strokeWidth="2.8"
            />
            <circle cx="200" cy={overallTop + 26} r="10" fill="#171717" />
            <circle cx="200" cy={overallTop + 26} r="5.5" fill="none" stroke="#CBD5E1" strokeWidth="2.2" />
            <line x1="200" y1={overallTop + 26} x2="207" y2={overallTop + 26} stroke="#CBD5E1" strokeWidth="2.2" />
          </g>

          {/* Body outer crisp outline redraw */}
          <rect
            x={bodyX}
            y={bodyTop}
            width={bodyW}
            height={bodyH}
            rx={bodyRx}
            ry={bodyRx}
            fill="none"
            stroke="#171717"
            strokeWidth="4.2"
          />

          {/* Subtle Cheek Blush on happy / excited / funny */}
          {facialRig.showBlush && (
            <g fill="#FB7185" opacity="0.34">
              <ellipse cx={bodyX + 28} cy={mouthCenterY - 4} rx="12" ry="7" />
              <ellipse cx={bodyX + bodyW - 28} cy={mouthCenterY - 4} rx="12" ry="7" />
            </g>
          )}

          {/* Bob's tiny Tim Teddy icon */}
          {minionName === 'Bob' && (
            <g transform={`translate(${bodyX + 18}, ${overallTop + 42}) rotate(-10)`}>
              <circle cx="-7" cy="-8" r="5" fill="#78350F" stroke="#171717" strokeWidth="2" />
              <circle cx="7" cy="-8" r="5" fill="#78350F" stroke="#171717" strokeWidth="2" />
              <circle cx="0" cy="0" r="10" fill="#92400E" stroke="#171717" strokeWidth="2.2" />
              <circle cx="-3.5" cy="-2" r="2" fill="#171717" />
              <circle cx="3.5" cy="-2" r="2" fill="#171717" />
              <ellipse cx="0" cy="3" rx="4" ry="3" fill="#FDE68A" />
            </g>
          )}

          {/* Animated Goggles, Pupils, Brows, Tears, Sweat, & Blinking */}
          {renderGogglesAndEyes()}

          {/* Audio-Synced Expressive Mouth */}
          {renderMouth()}
        </svg>
      </div>
    </div>
  );
};
