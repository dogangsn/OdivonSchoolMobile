// OTOMATIK KOPYA: OdivonSchool/src/app/core/ottoman-history.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import {
  filterSultans,
  generateOttomanQuiz,
  getEraById,
  getSultanBySlug,
  OTTOMAN_CULTURE_TOPICS,
  OTTOMAN_ERAS,
  OTTOMAN_MILESTONES,
  OTTOMAN_SULTANS,
} from './ottoman-history';
import {
  buildDynamicOttomanQuestions,
  mapDbDocToQuestion,
  OttomanQuizDbDoc,
  selectQuizQuestions,
} from './ottoman-quiz';

describe('ottoman-history', () => {
  it('5 tarihî dönem ve 36 padişahı eksiksiz ve sıralı içerir', () => {
    expect(OTTOMAN_ERAS.length).toBe(5);
    expect(OTTOMAN_SULTANS.length).toBe(36);

    OTTOMAN_SULTANS.forEach((s, idx) => {
      expect(s.order).toBe(idx + 1);
      expect(s.keyEvents.length).toBeGreaterThanOrEqual(2);
      expect(s.examTip.length).toBeGreaterThan(10);
      expect(getEraById(s.eraId).id).toBe(s.eraId);
      expect(getSultanBySlug(s.slug)?.order).toBe(s.order);
    });

    const slugs = new Set(OTTOMAN_SULTANS.map((s) => s.slug));
    expect(slugs.size).toBe(36);
    expect(getSultanBySlug('olmayan-padisah')).toBeNull();
  });

  it('her dönemin en az bir padişahı vardır ve ilk/son padişah doğrudur', () => {
    for (const era of OTTOMAN_ERAS) {
      const count = OTTOMAN_SULTANS.filter((s) => s.eraId === era.id).length;
      expect(count).toBeGreaterThan(0);
    }
    expect(OTTOMAN_SULTANS[0].name).toBe('Osman Gazi');
    expect(OTTOMAN_SULTANS[35].name).toBe('VI. Mehmed');
  });

  it('dönem ve Türkçe metin aramasıyla padişahları doğru filtreler', () => {
    const yukselme = filterSultans('yukselme', '');
    expect(yukselme.length).toBe(5);

    const byEvent = filterSultans('all', 'Mohaç');
    expect(byEvent.some((s) => s.slug === 'kanuni-sultan-suleyman')).toBeTrue();

    const byMahlas = filterSultans('all', 'Avnî');
    expect(byMahlas.some((s) => s.slug === 'fatih-sultan-mehmed')).toBeTrue();
  });

  it('savaşlar, antlaşmalar ve kültür-teşkilat başlıkları geçerli bağlantılara sahiptir', () => {
    expect(OTTOMAN_MILESTONES.length).toBeGreaterThanOrEqual(20);
    for (const m of OTTOMAN_MILESTONES) {
      expect(getSultanBySlug(m.sultanSlug)).not.toBeNull();
      expect(getEraById(m.eraId).id).toBe(m.eraId);
    }

    expect(OTTOMAN_CULTURE_TOPICS.length).toBeGreaterThanOrEqual(8);
    for (const t of OTTOMAN_CULTURE_TOPICS) {
      expect(t.keyPoints.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('geçerli 4 şıklı bilgi yarışması soruları üretir', () => {
    const quiz = generateOttomanQuiz(10);
    expect(quiz.length).toBe(10);
    for (const q of quiz) {
      expect(q.options.length).toBe(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.explanation.length).toBeGreaterThan(10);
    }
  });

  it('Firestore belgelerini dönüştürür ve DB sorularına öncelik vererek havuz seçer', () => {
    const rawDoc: OttomanQuizDbDoc = {
      id: 'ot_test1',
      topic: 'kultur',
      prompt: 'Mimar Sinan’ın ustalık eseri hangisidir?',
      options: ['Selimiye Camii', 'Şehzade Camii', 'Süleymaniye Camii', 'Fatih Camii'],
      correctIndex: 0,
      explanation: 'Edirne Selimiye Camii Mimar Sinan’ın ustalık eseridir.',
      active: true,
    };

    const mapped = mapDbDocToQuestion(rawDoc);
    expect(mapped).not.toBeNull();
    expect(mapped!.fromDb).toBeTrue();
    expect(mapped!.options[mapped!.correctIndex]).toBe('Selimiye Camii');

    const dynamicPool = buildDynamicOttomanQuestions();
    expect(dynamicPool.length).toBeGreaterThanOrEqual(200);

    const selected = selectQuizQuestions([mapped!], 10, 'all');
    expect(selected.length).toBe(10);
    expect(selected[0].id).toBe('ot_test1');
  });
});
