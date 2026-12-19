jest.mock('./firebase', () => ({ db: {} }));
import type { ReviewCard } from '@/shared/models/learning';

import { radarSummary } from './parent';

const card = (over: Partial<ReviewCard>): ReviewCard => ({
  questionId: 'q',
  categoryId: 'c',
  subject: 'Matematik',
  outcomeCode: null,
  box: 1,
  dueAt: 0,
  wrongCount: 1,
  updatedAt: 0,
  ...over,
});

describe('radarSummary', () => {
  it('counts "hâlâ anlamadım" and picks the most frequent root', () => {
    const r = radarSummary([
      card({ status: 'notYet', rootText: 'Kesirler' }),
      card({ status: 'notYet', rootText: 'Kesirler' }),
      card({ root: 'M.4.1.2' }),
      card({ status: 'understood', rootText: 'Çarpma' }),
    ]);
    expect(r).toEqual({ notYet: 2, root: 'Kesirler' });
  });
  it('is empty for no cards', () => {
    expect(radarSummary([])).toEqual({ notYet: 0, root: null });
  });
});
