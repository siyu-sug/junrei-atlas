// @vitest-environment jsdom

import { describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { PhotoSlot } from './PhotoSlot';

describe('PhotoSlot image reservation', () => {
  it('renders an intentional placeholder when no image is configured', () => {
    const html = renderToStaticMarkup(
      <PhotoSlot eyebrow="PHOTO SLOT · 实景影像位" title="梅津寺站" subtitle="留一格，给亲眼所见的风景。" />,
    );
    expect(html).toContain('photo-slot--empty');
    expect(html).toContain('实景影像位');
    expect(html).toContain('梅津寺站');
    expect(html).not.toContain('<img');
  });

  it('uses the concept-art wording for fictional places', () => {
    const html = renderToStaticMarkup(
      <PhotoSlot eyebrow="CONCEPT ART SLOT · 场景概念图位" title="红井" subtitle="留一格，给想象中的那座城。" concept />,
    );
    expect(html).toContain('photo-slot--concept');
    expect(html).toContain('CONCEPT ART SLOT');
  });

  it('renders a supplied image and its attribution without changing the component API', () => {
    const html = renderToStaticMarkup(
      <PhotoSlot
        eyebrow="PHOTO SLOT · 实景影像位"
        title="梅津寺站"
        subtitle="留一格，给亲眼所见的风景。"
        image={{
          src: './images/baishinji.jpg',
          alt: '夕阳下的梅津寺站站台',
          credit: '摄影：示例作者',
          license: 'CC BY-SA 4.0',
        }}
      />,
    );
    expect(html).toContain('<img');
    expect(html).toContain('src="./images/baishinji.jpg"');
    expect(html).toContain('夕阳下的梅津寺站站台');
    expect(html).toContain('摄影：示例作者 · CC BY-SA 4.0');
    expect(html).not.toContain('photo-slot--empty');
  });

  it('discloses AI-generated illustrations as non-photographic art', () => {
    const html = renderToStaticMarkup(
      <PhotoSlot
        eyebrow="PHOTO SLOT · 实景影像位"
        title="东京塔"
        subtitle="留一格，给亲眼所见的风景。"
        image={{
          src: './images/places/tokyotower.webp',
          alt: 'AI 生成的艺术场景插画：东京塔。非实景照片。',
          credit: 'AI 生成场景插画（非实景照片）',
          license: 'gpt-image-2.6-flare',
          kind: 'illustration',
        }}
      />,
    );
    expect(html).toContain('photo-slot--illustration');
    expect(html).toContain('AI ILLUSTRATION · 场景插画');
    expect(html).toContain('AI 生成场景插画（非实景照片） · gpt-image-2.6-flare');
    expect(html).not.toContain('photo-slot--empty');
  });

  it('falls back to the designed placeholder when a configured image fails to load', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

    try {
      await act(async () => {
        root.render(
          <PhotoSlot
            eyebrow="PHOTO SLOT · 实景影像位"
            title="梅津寺站"
            subtitle="留一格，给亲眼所见的风景。"
            image={{
              src: './images/not-found.jpg',
              alt: '无法载入的测试图片',
              credit: '摄影：示例作者',
            }}
          />,
        );
      });
      const image = container.querySelector('img');
      expect(image).not.toBeNull();

      await act(async () => {
        image?.dispatchEvent(new Event('error', { bubbles: true }));
      });

      expect(container.querySelector('img')).toBeNull();
      expect(container.querySelector('.photo-slot--empty')).not.toBeNull();
      expect(container.textContent).toContain('梅津寺站');
      expect(container.textContent).not.toContain('摄影：示例作者');
    } finally {
      await act(async () => root.unmount());
      container.remove();
    }
  });
});
