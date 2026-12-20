import { cellWidth, layoutFor } from './layout';

describe('layoutFor', () => {
  it('telefonda dikey: dar, 2 sütun, alt sekmeler', () => {
    expect(layoutFor(390, 844)).toMatchObject({ tablet: false, wide: false, side: false, cols: 2 });
  });
  it('tablet dikey: geniş, 3 sütun, alt sekmeler', () => {
    expect(layoutFor(820, 1180)).toMatchObject({ tablet: true, wide: true, side: false, cols: 3 });
  });
  it('tablet yatay: yan menü, 4 sütun', () => {
    expect(layoutFor(1180, 820)).toMatchObject({ tablet: true, wide: true, side: true, cols: 4 });
  });
  it('hücre genişliği', () => {
    expect(cellWidth(4)).toBe('25%');
  });
});
