import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MVPData } from 'qpp-measures-data';
import {
  QualityCategoryScore,
  QualityMeasurementSetScore,
  ScoresByProgram,
} from './types/scoring-engine';
import { ReferenceData } from './types/report';
import { validateReferenceData } from './utils';
import {
  evaluateMeasurementSetScore,
  evaluateProgramScore,
  evaluateQualityScore,
  evaluateSubmissionScore,
} from './index';

vi.mock('./utils', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./utils')>();
  return {
    ...actual,
    validateReferenceData: vi.fn(),
  };
});

const mockedValidateReferenceData = vi.mocked(validateReferenceData);

const mvp = (
  mvpId: string,
  measureIds: string[],
  coreMeasureIds: string[] = [],
) =>
  ({
    mvpId,
    qualityMeasures: [
      ...measureIds.map((measureId) => ({ measureId, isCoreMeasure: false })),
      ...coreMeasureIds.map((measureId) => ({
        measureId,
        isCoreMeasure: true,
      })),
    ],
  }) as unknown as MVPData;

const measurementSet: QualityMeasurementSetScore = {
  parts: [
    {
      name: '001',
      value: 80,
      metadata: {
        submissionMethod: 'registry',
        measurementId: 'm-001',
        measurementSetId: 'set-1',
      },
    },
  ],
};

const expectedMeasureReport = {
  measureId: '001',
  score: 80,
  submissionMethod: 'registry',
  submitterId: undefined,
  measurementId: 'm-001',
  measurementSetId: 'set-1',
};

const referenceData = (): ReferenceData => ({
  mvpData: [mvp('M1000', ['002']), mvp('M2000', ['001'], ['002'])],
  qualityMeasures: [
    { measureId: '001', allowedPrograms: ['M1000', 'M2000'] },
    { measureId: '002', allowedPrograms: ['M1000', 'M2000'] },
  ],
});

describe('evaluateMeasurementSetScore', () => {
  beforeEach(() => {
    mockedValidateReferenceData.mockReset();
  });

  it('returns the validation warnings when reference data is invalid', () => {
    mockedValidateReferenceData.mockReturnValue({
      warnings: ['Invalid MVP ID: no MVP data found for NOPE in 2024.'],
    });

    expect(evaluateMeasurementSetScore(measurementSet, 2024, 'NOPE')).toEqual({
      warnings: ['Invalid MVP ID: no MVP data found for NOPE in 2024.'],
      reports: [],
    });
    expect(mockedValidateReferenceData).toHaveBeenCalledWith(2024, 'NOPE');
  });

  it('returns a warning when the measurement set has no measurements', () => {
    mockedValidateReferenceData.mockReturnValue(referenceData());

    expect(evaluateMeasurementSetScore({ parts: [] }, 2024)).toEqual({
      warnings: ['Quality submission data is unavailable.'],
      reports: [],
    });
  });

  it('builds a sorted MVP report from the measurement set', () => {
    mockedValidateReferenceData.mockReturnValue(referenceData());

    const result = evaluateMeasurementSetScore(measurementSet, 2024);

    expect(result.warnings).toEqual([]);
    const entries = result.reports;
    expect(entries.map((entry) => entry.mvpId)).toEqual(['M2000', 'M1000']);
    expect(entries[0]?.foundMeasures).toEqual([expectedMeasureReport]);
    expect(entries[0]?.missingCoreMeasureIds).toEqual(['002']);
    expect(entries[1]?.missingMeasureIds).toEqual(['002']);
  });
});

describe('evaluateQualityScore', () => {
  beforeEach(() => {
    mockedValidateReferenceData.mockReset();
  });

  it('returns the validation warnings when reference data is invalid', () => {
    mockedValidateReferenceData.mockReturnValue({
      warnings: ['Invalid performance year: no MVP data found for 2099.'],
    });

    expect(evaluateQualityScore({ parts: [measurementSet] }, 2099)).toEqual({
      warnings: ['Invalid performance year: no MVP data found for 2099.'],
      reports: [],
    });
    expect(mockedValidateReferenceData).toHaveBeenCalledWith(2099, undefined);
  });

  it('returns a warning when the quality score has no measurement sets', () => {
    mockedValidateReferenceData.mockReturnValue(referenceData());

    expect(evaluateQualityScore({ parts: [] }, 2024)).toEqual({
      warnings: ['Quality submission data is unavailable.'],
      reports: [],
    });
  });

  it('builds a sorted MVP report from every measurement set', () => {
    mockedValidateReferenceData.mockReturnValue(referenceData());
    const qualityScore: QualityCategoryScore = {
      parts: [
        measurementSet,
        {
          parts: [
            {
              name: '002',
              value: 90,
              metadata: {
                submissionMethod: 'claims',
                measurementId: 'm-002',
                measurementSetId: 'set-2',
              },
            },
          ],
        },
      ],
    };

    const result = evaluateQualityScore(qualityScore, 2024, 'M');

    expect(result.warnings).toEqual([]);
    const entries = result.reports;
    expect(entries.map((entry) => entry.mvpId)).toEqual(['M2000', 'M1000']);
    expect(entries[0]?.stats.foundMeasureCount).toBe(2);
    expect(entries[0]?.foundMeasures).toEqual([expectedMeasureReport]);
    expect(entries[1]?.stats.foundMeasureCount).toBe(1);
  });
});

describe('evaluateProgramScore', () => {
  const programScoreWith = (qualityScore: QualityCategoryScore) => ({
    parts: [{ name: 'quality', original: qualityScore }],
  });

  beforeEach(() => {
    mockedValidateReferenceData.mockReset();
  });

  it('returns reference data warnings before checking for quality data', () => {
    mockedValidateReferenceData.mockReturnValue({
      warnings: ['Invalid performance year: no MVP data found for 2099.'],
    });

    expect(evaluateProgramScore({ parts: [] }, 2099)).toEqual({
      warnings: ['Invalid performance year: no MVP data found for 2099.'],
      reports: [],
    });
    expect(mockedValidateReferenceData).toHaveBeenCalledWith(2099, undefined);
  });

  it('returns a warning when the program score has no quality data', () => {
    mockedValidateReferenceData.mockReturnValue(referenceData());

    expect(evaluateProgramScore({ parts: [] }, 2024)).toEqual({
      warnings: ['Quality submission data is unavailable.'],
      reports: [],
    });
  });

  it('builds a sorted MVP report from the quality score', () => {
    mockedValidateReferenceData.mockReturnValue(referenceData());

    const result = evaluateProgramScore(
      programScoreWith({ parts: [measurementSet] }),
      2024,
      'M',
    );

    expect(result.warnings).toEqual([]);
    const entries = result.reports;
    expect(entries.map((entry) => entry.mvpId)).toEqual(['M2000', 'M1000']);
    expect(entries[0]?.foundMeasures).toEqual([expectedMeasureReport]);
    expect(mockedValidateReferenceData).toHaveBeenCalledWith(2024, 'M');
  });
});

describe('evaluateSubmissionScore', () => {
  beforeEach(() => {
    mockedValidateReferenceData.mockReset();
  });

  it('returns a warning when no mips program score is present', () => {
    const submissionScore: ScoresByProgram = {};

    expect(evaluateSubmissionScore(submissionScore, 2024)).toEqual({
      warnings: [
        'No eligible program score found: expected a mips score. Non-mips program scores should be evaluated directly using evaluateProgramScore.',
      ],
      reports: [],
    });
    expect(mockedValidateReferenceData).not.toHaveBeenCalled();
  });

  it('returns a warning when only non-mips program scores are present', () => {
    const submissionScore: ScoresByProgram = {
      app1: { parts: [] },
      appPlus: { parts: [] },
    };

    expect(evaluateSubmissionScore(submissionScore, 2024)).toEqual({
      warnings: [
        'No eligible program score found: expected a mips score. Non-mips program scores should be evaluated directly using evaluateProgramScore.',
      ],
      reports: [],
    });
    expect(mockedValidateReferenceData).not.toHaveBeenCalled();
  });

  it('evaluates the mips program score when present', () => {
    mockedValidateReferenceData.mockReturnValue(referenceData());
    const submissionScore: ScoresByProgram = {
      appPlus: { parts: [] },
      mips: {
        parts: [{ name: 'quality', original: { parts: [measurementSet] } }],
      },
    };

    const result = evaluateSubmissionScore(submissionScore, 2024, 'M');

    expect(result.warnings).toEqual([]);
    const entries = result.reports;
    expect(entries[0]?.foundMeasures).toEqual([expectedMeasureReport]);
    expect(mockedValidateReferenceData).toHaveBeenCalledWith(2024, 'M');
  });
});
