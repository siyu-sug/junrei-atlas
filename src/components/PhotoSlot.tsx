import { useEffect, useId, useState } from 'react';
import type { ImageAsset } from '../data/types';

interface PhotoSlotProps {
  image?: ImageAsset | null;
  /** 例如：PHOTO SLOT · 实景影像位 */
  eyebrow: string;
  title: string;
  subtitle: string;
  /** 虚构地点使用「概念图位」的色调与说法 */
  concept?: boolean;
}

/**
 * 详情页的图片位。
 * - 数据里还没有图片：展示专门设计的占位画面，而不是破图或空白矩形。
 * - 填入 image.src 后：自动变为正常图片，并在有 credit 时展示署名。
 */
export function PhotoSlot({ image, eyebrow, title, subtitle, concept = false }: PhotoSlotProps) {
  const id = useId().replace(/:/g, '');
  const imageSrc = image?.src;
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [imageSrc]);

  if (image?.src && !imageFailed) {
    const isIllustration = image.kind === 'illustration';
    return (
      <figure className={`photo-slot photo-slot--filled${isIllustration ? ' photo-slot--illustration' : ''}`}>
        <img
          src={image.src}
          alt={image.alt || title}
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
        <span className="photo-slot__eyebrow photo-slot__eyebrow--filled" aria-hidden="true">
          {isIllustration ? 'AI ILLUSTRATION · 场景插画' : 'PHOTO · 实景影像'}
        </span>
        {image.credit ? (
          <figcaption>
            {image.credit}
            {image.license ? ` · ${image.license}` : ''}
          </figcaption>
        ) : null}
      </figure>
    );
  }

  return (
    <div
      className={`photo-slot photo-slot--empty${concept ? ' photo-slot--concept' : ''}`}
      role="img"
      aria-label={`${eyebrow}，${title}。${subtitle}`}
    >
      <svg className="photo-slot__art" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={`sun-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e07961" />
            <stop offset="100%" stopColor="#b9382f" />
          </linearGradient>
          <linearGradient id={`hill-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(255,255,255,0.10)" />
            <stop offset="100%" stopColor="rgba(6,22,21,0.34)" />
          </linearGradient>
          <radialGradient id={`halo-${id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(230,125,100,0.29)" />
            <stop offset="100%" stopColor="rgba(230,125,100,0)" />
          </radialGradient>
        </defs>

        <circle cx="310" cy="66" r="102" fill={`url(#halo-${id})`} />
        <circle cx="310" cy="66" r="54" fill={concept ? 'none' : `url(#sun-${id})`} stroke={concept ? 'rgba(231,138,113,0.64)' : 'none'} strokeWidth="1.2" />
        {concept ? <circle cx="310" cy="66" r="38" fill="none" stroke="rgba(255,255,255,0.16)" strokeDasharray="2.5 5" /> : null}

        <g fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="0.9">
          <path d="M -24 173 C 44 143, 89 189, 153 170 S 255 139, 324 157 S 397 164, 436 147" />
          <path d="M -24 183 C 48 154, 92 200, 159 180 S 258 149, 330 168 S 400 175, 436 160" />
          <path d="M -24 193 C 48 166, 95 211, 164 191 S 262 161, 336 179 S 401 186, 436 173" />
          <path d="M -24 204 C 52 177, 100 223, 170 202 S 266 173, 341 190 S 404 198, 436 186" />
          <path d="M -24 216 C 54 190, 106 236, 178 214 S 271 186, 346 203 S 407 211, 436 200" />
          <path d="M -24 229 C 58 203, 111 247, 184 226 S 278 199, 352 215 S 410 224, 436 214" />
        </g>

        <g fill="none" stroke="rgba(255,255,255,0.11)" strokeWidth="0.8">
          <path d="M 26 106 C 65 81, 113 98, 145 74" />
          <path d="M 31 119 C 76 90, 128 108, 168 80" />
          <path d="M 39 132 C 87 102, 139 118, 188 88" />
          <circle cx="56" cy="59" r="21" strokeDasharray="2.5 4" />
          <path d="M 56 28 V 38 M 56 80 V 90 M 25 59 H 35 M 77 59 H 87" />
        </g>

        <path d="M -20 244 C 38 211, 90 225, 151 214 C 208 204, 224 183, 262 195 C 292 204, 304 218, 336 211 C 369 203, 398 208, 424 223 L 424 264 L -20 264 Z" fill={`url(#hill-${id})`} />
        <path d="M -20 250 C 60 230, 120 244, 190 232 C 253 221, 288 234, 350 224 C 384 219, 410 222, 430 232 L 430 270 L -20 270 Z" fill="rgba(6,22,21,0.3)" />
      </svg>

      <span className="photo-slot__eyebrow">{eyebrow}</span>
      <span className="photo-slot__corner">16 : 10</span>
      <div className="photo-slot__footer">
        <strong>{title}</strong>
        <em>{subtitle}</em>
      </div>
    </div>
  );
}
