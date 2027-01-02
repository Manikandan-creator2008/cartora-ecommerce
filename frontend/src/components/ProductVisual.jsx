import React, { useEffect, useState } from 'react';
import { safeImageUrl } from '../utils/format.js';

const STUDIO_THEMES = {
  milk: { bg: '#F4F1FC', accent: '#6D28D9', item: '#FFFFFF', label: 'Dairy' },
  butter: { bg: '#FEF9EC', accent: '#D97706', item: '#FDE68A', label: 'Dairy' },
  flour: { bg: '#F8F4EE', accent: '#92400E', item: '#EDE0CF', label: 'Pantry' },
  rice: { bg: '#F3F1FA', accent: '#5B21B6', item: '#DDD6FE', label: 'Pantry' },
  apples: { bg: '#FEF2F2', accent: '#DC2626', item: '#FCA5A5', label: 'Fruits' },
  bananas: { bg: '#FEFCE8', accent: '#CA8A04', item: '#FDE047', label: 'Fruits' },
  oranges: { bg: '#FFF7ED', accent: '#EA580C', item: '#FDBA74', label: 'Fruits' },
  grapes: { bg: '#F0FDF4', accent: '#16A34A', item: '#86EFAC', label: 'Fruits' },
  mango: { bg: '#FFFBEB', accent: '#D97706', item: '#FCD34D', label: 'Beverages' },
  lemonade: { bg: '#F7FEE7', accent: '#65A30D', item: '#D9F99D', label: 'Beverages' },
  coffee: { bg: '#F5EFEA', accent: '#78350F', item: '#D6BFA9', label: 'Beverages' },
  tea: { bg: '#ECFDF5', accent: '#047857', item: '#6EE7B7', label: 'Beverages' },
  tshirt: { bg: '#F3F1FA', accent: '#6D28D9', item: '#DDD6FE', label: 'Clothing' },
  shirt: { bg: '#EFF6FF', accent: '#2563EB', item: '#BFDBFE', label: 'Clothing' },
  chinos: { bg: '#F6F3EC', accent: '#78716C', item: '#D6CFC0', label: 'Clothing' },
  hoodie: { bg: '#F1EEFA', accent: '#5B21B6', item: '#C4B5FD', label: 'Clothing' },
  sneakers: { bg: '#F4F3F8', accent: '#4C1D95', item: '#DDD6FE', label: 'Footwear' },
  running: { bg: '#EEF2FF', accent: '#4338CA', item: '#C7D2FE', label: 'Footwear' },
  slides: { bg: '#F5F3FF', accent: '#7C3AED', item: '#DDD6FE', label: 'Footwear' },
  loafers: { bg: '#F5F1EC', accent: '#78350F', item: '#D7C4B2', label: 'Footwear' },
  book_web: { bg: '#F1ECFF', accent: '#6D28D9', item: '#C4B5FD', label: 'Books' },
  notebook: { bg: '#F8F7FC', accent: '#4C1D95', item: '#DDD6FE', label: 'Books' },
  book_focus: { bg: '#ECFDF5', accent: '#059669', item: '#A7F3D0', label: 'Books' },
  journal: { bg: '#FFF7ED', accent: '#C2410C', item: '#FED7AA', label: 'Books' },
};

function renderGlyph(key, theme) {
  const { accent, item } = theme;
  switch (key) {
    case 'milk':
      return (
        <g>
          <rect x="130" y="56" width="60" height="128" rx="14" fill="#FFFFFF" stroke={accent} strokeWidth="3" />
          <rect x="142" y="38" width="36" height="22" rx="6" fill={accent} />
          <rect x="136" y="102" width="48" height="44" rx="6" fill={item} stroke="#E4DFF3" strokeWidth="2" />
          <line x1="146" y1="118" x2="174" y2="118" stroke={accent} strokeWidth="3" strokeLinecap="round" />
          <line x1="148" y1="130" x2="172" y2="130" stroke={accent} strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
        </g>
      );
    case 'butter':
      return (
        <g>
          <rect x="86" y="114" width="148" height="58" rx="12" fill="#FFFFFF" stroke={accent} strokeWidth="3" />
          <rect x="108" y="88" width="104" height="42" rx="8" fill={item} stroke={accent} strokeWidth="3" />
          <rect x="138" y="88" width="44" height="42" fill="#FFFFFF" opacity="0.45" />
          <path d="M98 172 H222" stroke={accent} strokeWidth="4" strokeLinecap="round" opacity="0.2" />
        </g>
      );
    case 'flour':
    case 'rice':
      return (
        <g>
          <path d="M112 62 H208 L216 178 C216 184 210 188 204 188 H116 C110 188 104 184 104 178 Z" fill="#FFFFFF" stroke={accent} strokeWidth="3" />
          <path d="M118 62 L126 42 H194 L202 62" fill={item} stroke={accent} strokeWidth="3" strokeLinejoin="round" />
          <circle cx="160" cy="122" r="26" fill={item} stroke={accent} strokeWidth="2.5" />
          <path d="M160 105 C166 116 166 128 160 139 C154 128 154 116 160 105 Z" fill={accent} />
        </g>
      );
    case 'apples':
      return (
        <g>
          <circle cx="144" cy="126" r="42" fill={accent} />
          <circle cx="186" cy="134" r="34" fill={item} stroke={accent} strokeWidth="3" />
          <path d="M144 82 C144 68 154 62 162 60" stroke="#78350F" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M150 72 C164 60 180 62 184 74 C172 80 158 80 150 72 Z" fill="#16A34A" />
        </g>
      );
    case 'bananas':
      return (
        <g>
          <path d="M104 148 C134 166 196 150 218 82 C202 92 166 118 112 132 Z" fill={item} stroke={accent} strokeWidth="3" strokeLinejoin="round" />
          <path d="M96 132 C126 146 184 126 206 66 C190 76 156 104 102 118 Z" fill="#FEF08A" stroke={accent} strokeWidth="3" strokeLinejoin="round" />
        </g>
      );
    case 'oranges':
      return (
        <g>
          <circle cx="146" cy="124" r="44" fill={item} stroke={accent} strokeWidth="3" />
          <circle cx="192" cy="138" r="28" fill="#FFFFFF" stroke={accent} strokeWidth="3" />
          <circle cx="192" cy="138" r="21" fill={item} />
          <path d="M146 78 C158 64 172 64 178 76 C166 84 152 84 146 78 Z" fill="#15803D" />
        </g>
      );
    case 'grapes':
      return (
        <g>
          {[
            [140, 96], [164, 96], [188, 96],
            [128, 118], [152, 118], [176, 118], [200, 118],
            [140, 140], [164, 140], [188, 140],
            [152, 162], [176, 162],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="13" fill={i % 2 === 0 ? item : '#FFFFFF'} stroke={accent} strokeWidth="2.5" />
          ))}
          <path d="M164 82 C164 62 178 56 190 56" stroke="#78350F" strokeWidth="4" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'mango':
    case 'lemonade':
      return (
        <g>
          <rect x="132" y="64" width="56" height="122" rx="18" fill="#FFFFFF" stroke={accent} strokeWidth="3" />
          <rect x="144" y="42" width="32" height="24" rx="5" fill={accent} />
          <rect x="139" y="96" width="42" height="82" rx="11" fill={item} />
          <circle cx="198" cy="162" r="22" fill={item} stroke={accent} strokeWidth="3" />
        </g>
      );
    case 'coffee':
    case 'tea':
      return (
        <g>
          <rect x="114" y="68" width="92" height="118" rx="12" fill="#FFFFFF" stroke={accent} strokeWidth="3" />
          <rect x="114" y="98" width="92" height="46" fill={item} />
          <circle cx="160" cy="121" r="14" fill="#FFFFFF" stroke={accent} strokeWidth="2.5" />
          <rect x="128" y="50" width="64" height="18" rx="6" fill={accent} />
        </g>
      );
    case 'tshirt':
    case 'shirt':
    case 'hoodie':
      return (
        <g>
          <path
            d="M118 58 L142 52 C150 66 170 66 178 52 L202 58 L234 86 L212 110 L196 96 V184 H124 V96 L108 110 L86 86 Z"
            fill={item}
            stroke={accent}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {key === 'shirt' && <line x1="160" y1="68" x2="160" y2="184" stroke={accent} strokeWidth="2.5" />}
          {key === 'hoodie' && <rect x="136" y="138" width="48" height="26" rx="6" fill="#FFFFFF" stroke={accent} strokeWidth="2.5" />}
        </g>
      );
    case 'chinos':
      return (
        <g>
          <path
            d="M118 50 H202 L212 186 H174 L160 108 L146 186 H108 Z"
            fill={item}
            stroke={accent}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <line x1="120" y1="68" x2="200" y2="68" stroke={accent} strokeWidth="2.5" />
        </g>
      );
    case 'sneakers':
    case 'running':
    case 'slides':
    case 'loafers':
      return (
        <g>
          <path
            d="M78 144 C78 124 94 112 114 112 L134 90 L160 112 C188 118 222 122 240 136 C246 142 246 154 240 160 H84 C80 160 78 154 78 144 Z"
            fill="#FFFFFF"
            stroke={accent}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M80 146 H244" stroke={accent} strokeWidth="6" strokeLinecap="round" opacity="0.22" />
          <path d="M132 104 L154 122" stroke={item} strokeWidth="10" strokeLinecap="round" />
        </g>
      );
    default:
      // Books, notebooks, journals
      return (
        <g>
          <rect x="104" y="44" width="112" height="150" rx="8" fill={item} stroke={accent} strokeWidth="3" />
          <rect x="104" y="44" width="22" height="150" rx="4" fill={accent} />
          <rect x="140" y="76" width="60" height="40" rx="4" fill="#FFFFFF" stroke={accent} strokeWidth="2" />
          <line x1="142" y1="138" x2="196" y2="138" stroke={accent} strokeWidth="3" strokeLinecap="round" />
          <line x1="142" y1="152" x2="184" y2="152" stroke={accent} strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
        </g>
      );
  }
}

const ILLUSTRATION_PHOTOS = {
  milk: '/src/assets/images/prod_dairy_groceries_1798727526199.jpg',
  butter: '/src/assets/images/prod_unsalted_butter_1798894193373.jpg',
  flour: '/src/assets/images/prod_wheat_flour_1798894193907.jpg',
  rice: '/src/assets/images/prod_basmati_rice_1798894194007.jpg',
  apples: '/src/assets/images/prod_fruits_fresh_1798727525264.jpg',
  bananas: '/src/assets/images/prod_fresh_bananas_1798894194785.jpg',
  oranges: '/src/assets/images/prod_sweet_oranges_1798894193585.jpg',
  grapes: '/src/assets/images/prod_green_grapes_1798894193976.jpg',
  mango: '/src/assets/images/prod_beverages_juice_1798727525211.jpg',
  lemonade: '/src/assets/images/prod_sparkling_lemonade_1798894217073.jpg',
  coffee: '/src/assets/images/prod_filter_coffee_1798894216715.jpg',
  tea: '/src/assets/images/prod_assam_tea_1798894217422.jpg',
  tshirt: '/src/assets/images/prod_clothing_shirt_1798727525407.jpg',
  shirt: '/src/assets/images/prod_button_shirt_1798894218739.jpg',
  chinos: '/src/assets/images/prod_chino_trousers_1798894218498.jpg',
  hoodie: '/src/assets/images/prod_fleece_hoodie_1798894218789.jpg',
  sneakers: '/src/assets/images/prod_footwear_sneakers_1798727527484.jpg',
  running: '/src/assets/images/prod_running_shoes_1798894261383.jpg',
  slides: '/src/assets/images/prod_slide_sandals_1798894262386.jpg',
  loafers: '/src/assets/images/prod_slipon_loafers_1798894262648.jpg',
  book_web: '/src/assets/images/prod_web_handbook_1798894262814.jpg',
  notebook: '/src/assets/images/prod_ruled_notebook_1798894262571.jpg',
  book_focus: '/src/assets/images/prod_focus_guide_1798894263159.jpg',
  journal: '/src/assets/images/prod_recipe_journal_1798894263244.jpg',
};

export function ProductVisual({ imageUrl, alt, illustrationKey = 'book_web', className = '' }) {
  const [imgFailed, setImgFailed] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);
  const safeUrl = safeImageUrl(imageUrl);
  const fallbackPhoto = ILLUSTRATION_PHOTOS[illustrationKey] || '';

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  useEffect(() => {
    setFallbackFailed(false);
  }, [illustrationKey]);

  if (safeUrl && !imgFailed) {
    return (
      <div className={`product-visual ${className}`}>
        <img
          src={safeUrl}
          alt={alt || 'Cartora product'}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }

  if (fallbackPhoto && !fallbackFailed) {
    return (
      <div className={`product-visual ${className}`}>
        <img
          src={fallbackPhoto}
          alt={alt || 'Cartora product'}
          loading="lazy"
          onError={() => setFallbackFailed(true)}
        />
      </div>
    );
  }

  const theme = STUDIO_THEMES[illustrationKey] || STUDIO_THEMES.book_web;

  return (
    <div className={`product-visual ${className}`} style={{ background: theme.bg }}>
      <svg viewBox="0 0 320 240" role="img" aria-label={alt || 'Product illustration'} xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="240" fill={theme.bg} />
        <ellipse cx="160" cy="188" rx="74" ry="12" fill={theme.accent} opacity="0.08" />
        {renderGlyph(illustrationKey, theme)}
      </svg>
    </div>
  );
}
