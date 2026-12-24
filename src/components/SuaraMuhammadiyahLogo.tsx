import React, { useState } from 'react';
import {
  DEFAULT_LOGO_HIMPAUDI_ASPECT_RATIO,
  DEFAULT_LOGO_HIMPAUDI_DATA_URL,
} from '../assets/logoHimpaudiDataUrl';
import {
  DEFAULT_LOGO_IGABA_ASPECT_RATIO,
  DEFAULT_LOGO_IGABA_DATA_URL,
} from '../assets/logoIgabaDataUrl';
import {
  DEFAULT_LOGO_SM_ASPECT_RATIO,
  DEFAULT_LOGO_SM_DATA_URL,
} from '../assets/logoSmDataUrl';
import {
  DEFAULT_LOGO_SJU_ASPECT_RATIO,
  DEFAULT_LOGO_SJU_DATA_URL,
} from '../assets/logoSjuDataUrl';
import { SenderPresetId } from '../types';

interface SuaraMuhammadiyahLogoProps {
  presetId?: SenderPresetId;
  logoDataUrl?: string | null;
  height?: number;
  maxWidth?: number;
}

function getDefaultLogoInfo(presetId: SenderPresetId): {
  src: string;
  aspectRatio: number;
  alt: string;
  defaultMaxWidth: number;
} {
  switch (presetId) {
    case 'sju':
      return {
        src: DEFAULT_LOGO_SJU_DATA_URL,
        aspectRatio: DEFAULT_LOGO_SJU_ASPECT_RATIO,
        alt: 'Logo Penerbit Surya Jaya Utomo',
        defaultMaxWidth: 195,
      };
    case 'himpaudi':
      return {
        src: DEFAULT_LOGO_HIMPAUDI_DATA_URL,
        aspectRatio: DEFAULT_LOGO_HIMPAUDI_ASPECT_RATIO,
        alt: 'Logo HIMPAUDI',
        defaultMaxWidth: 120,
      };
    case 'igaba':
      return {
        src: DEFAULT_LOGO_IGABA_DATA_URL,
        aspectRatio: DEFAULT_LOGO_IGABA_ASPECT_RATIO,
        alt: 'Logo IGABA',
        defaultMaxWidth: 120,
      };
    case 'sm':
    default:
      return {
        src: DEFAULT_LOGO_SM_DATA_URL,
        aspectRatio: DEFAULT_LOGO_SM_ASPECT_RATIO,
        alt: 'Logo Suara Muhammadiyah',
        defaultMaxWidth: 155,
      };
  }
}

export const SuaraMuhammadiyahLogo: React.FC<SuaraMuhammadiyahLogoProps> = ({
  presetId = 'sm',
  logoDataUrl,
  height = 46,
  maxWidth,
}) => {
  const [customRatio, setCustomRatio] = useState<number | null>(null);

  const isCustom = Boolean(logoDataUrl);
  const defaults = getDefaultLogoInfo(presetId);
  const src = logoDataUrl || defaults.src;
  const effectiveMaxWidth = maxWidth ?? defaults.defaultMaxWidth;
  const ratio = isCustom ? customRatio : defaults.aspectRatio;

  const computedWidth = ratio
    ? Math.min(Math.round(height * ratio), effectiveMaxWidth)
    : undefined;
  const computedHeight =
    ratio && Math.round(height * ratio) > effectiveMaxWidth
      ? Math.round(effectiveMaxWidth / ratio)
      : height;

  return (
    <img
      src={src}
      alt={defaults.alt}
      width={computedWidth}
      height={computedHeight}
      onLoad={(e) => {
        if (isCustom) {
          const img = e.currentTarget;
          if (img.naturalWidth > 0 && img.naturalHeight > 0) {
            setCustomRatio(img.naturalWidth / img.naturalHeight);
          }
        }
      }}
      style={{
        height: `${computedHeight}px`,
        width: computedWidth ? `${computedWidth}px` : 'auto',
        maxWidth: `${effectiveMaxWidth}px`,
        objectFit: 'contain',
        display: 'block',
        flexShrink: 0,
      }}
    />
  );
};
