import { describe, expect, it } from 'vitest';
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
});
