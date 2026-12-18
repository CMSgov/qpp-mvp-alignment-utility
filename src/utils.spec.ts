import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MVPData, Measure } from 'qpp-measures-data';
import {
  QualityMeasurementScore,
  SubmissionScore,
} from './types/scoring-engine';
import {
  MeasureIdStatuses,
  MeasureReport,
  MvpReportDraft,
} from './types/report';
import { loadMeasuresData, loadMvpData } from './load-data';
import {
  calculateReportStats,
  collectFoundMeasures,
  collectMissingMeasures,
  convertToMeasureReport,
  finalizeMvpReport,
  getQualityScore,
  initializeMvpReportDraft,
  initializeMvpReportEntry,
  PROGRAM_PRIORITY,
  selectProgram,
  sortByFoundMeasures,
  updateMeasureStatus,
  validateReferenceData,
} from './utils';

vi.mock('./load-data', () => ({
  loadMvpData: vi.fn(),
  loadMeasuresData: vi.fn(),
}));

const mockedLoadMvpData = vi.mocked(loadMvpData);
const mockedLoadMeasuresData = vi.mocked(loadMeasuresData);

const buildMeasureReport = (
  overrides: Partial<MeasureReport> = {},
): MeasureReport => ({
  measureId: '001',
  score: 1,
  submissionMethod: 'registry',
  measurementId: 'measure-001',
  measurementSetId: 'set-1',
  ...overrides,
});

describe('getQualityScore', () => {
  it('returns the quality score when a non-empty quality part exists', () => {
    const programScore: SubmissionScore = {
      parts: [
        {
          name: 'quality',
          original: { parts: [{ parts: [] }] },
        },
      ],
    };

    expect(getQualityScore(programScore)).toEqual({ parts: [{ parts: [] }] });
  });

  it('returns undefined when no quality part is found', () => {
    const programScore: SubmissionScore = {
      parts: [{ name: 'cost', original: { parts: [] } }],
    };

    expect(getQualityScore(programScore)).toBeUndefined();
  });

  it('returns undefined when the quality score has no parts', () => {
    const programScore: SubmissionScore = {
      parts: [{ name: 'quality', original: { parts: [] } }],
    };

    expect(getQualityScore(programScore)).toBeUndefined();
  });

  it('returns undefined when programScore is undefined', () => {
    expect(
      getQualityScore(undefined as unknown as SubmissionScore),
    ).toBeUndefined();
  });
});

describe('initializeMvpReportEntry', () => {
  it('splits measures into core and non-core status maps, both initialized to false', () => {
    const mvp = {
      mvpId: 'M1000',
      qualityMeasures: [
        { measureId: '001', isCoreMeasure: true },
        { measureId: '002', isCoreMeasure: false },
        { measureId: '003' },
      ],
    } as unknown as MVPData;

    expect(initializeMvpReportEntry(mvp)).toEqual({
      mvpId: 'M1000',
      measureIdStatuses: { '002': false, '003': false },
      coreMeasureIdStatuses: { '001': false },
    });
  });

  it('handles MVPs with no quality measures', () => {
    const mvp = {
      mvpId: 'M1000',
      qualityMeasures: undefined,
    } as unknown as MVPData;

    expect(initializeMvpReportEntry(mvp)).toEqual({
      mvpId: 'M1000',
      measureIdStatuses: {},
      coreMeasureIdStatuses: {},
    });
  });
});

describe('initializeMvpReportDraft', () => {
  it('creates an entry for each MVP, keyed by MVP ID', () => {
    const mvpData = [
      { mvpId: 'M1000', qualityMeasures: [{ measureId: '001' }] },
      { mvpId: 'M2000', qualityMeasures: [] },
    ] as unknown as MVPData[];

    expect(initializeMvpReportDraft(mvpData)).toEqual({
      M1000: {
        mvpId: 'M1000',
        measureIdStatuses: { '001': false },
        coreMeasureIdStatuses: {},
      },
      M2000: {
        mvpId: 'M2000',
        measureIdStatuses: {},
        coreMeasureIdStatuses: {},
      },
    });
  });
});

describe('convertToMeasureReport', () => {
  it('maps a measurement score, including metadata, to a measure report', () => {
    const measurement: QualityMeasurementScore = {
      name: '001',
      value: 85,
      metadata: {
        submissionMethod: 'registry',
        submitterId: 'sub-1',
        measurementId: 'measure-001',
        measurementSetId: 'set-1',
      },
    };

    expect(convertToMeasureReport(measurement)).toEqual({
      measureId: '001',
      score: 85,
      submissionMethod: 'registry',
      submitterId: 'sub-1',
      measurementId: 'measure-001',
      measurementSetId: 'set-1',
    });
  });

  it('includes the processing status of the measurement set', () => {
    const measurement: QualityMeasurementScore = {
      name: '001',
      value: 85,
      metadata: {
        submissionMethod: 'registry',
        measurementId: 'measure-001',
        measurementSetId: 'set-1',
      },
    };

    expect(
      convertToMeasureReport(measurement, {
        parts: [measurement],
        metadata: { processingStatus: 'PICKED' },
      }).measurementSetProcessingStatus,
    ).toBe('PICKED');
  });

  it('leaves metadata fields undefined when metadata is missing', () => {
    const measurement = {
      name: '002',
      value: true,
    } as unknown as QualityMeasurementScore;

    expect(convertToMeasureReport(measurement)).toEqual({
      measureId: '002',
      score: true,
      submissionMethod: undefined,
      submitterId: undefined,
      measurementId: undefined,
      measurementSetId: undefined,
    });
  });
});

describe('updateMeasureStatus', () => {
  it('ignores measures that are not present in the status map', () => {
    const measureIdStatuses: MeasureIdStatuses = {};
    updateMeasureStatus(
      measureIdStatuses,
      buildMeasureReport({ measureId: '999' }),
    );

    expect(measureIdStatuses).toEqual({});
  });

  it('sets the status when the measure was previously missing', () => {
    const measureIdStatuses: MeasureIdStatuses = { '001': false };
    const report = buildMeasureReport({ score: 50 });

    updateMeasureStatus(measureIdStatuses, report);

    expect(measureIdStatuses['001']).toEqual(report);
  });

  it('replaces the status when the new score is higher', () => {
    const existing = buildMeasureReport({ score: 50 });
    const measureIdStatuses: MeasureIdStatuses = { '001': existing };
    const better = buildMeasureReport({ score: 75 });

    updateMeasureStatus(measureIdStatuses, better);

    expect(measureIdStatuses['001']).toEqual(better);
  });

  it('keeps the existing status when the new score is not higher', () => {
    const existing = buildMeasureReport({ score: 75 });
    const measureIdStatuses: MeasureIdStatuses = { '001': existing };
    const worse = buildMeasureReport({ score: 50 });

    updateMeasureStatus(measureIdStatuses, worse);

    expect(measureIdStatuses['001']).toEqual(existing);
  });

  it('compares boolean scores numerically', () => {
    const measureIdStatuses: MeasureIdStatuses = {
      '001': buildMeasureReport({ score: false }),
    };
    const report = buildMeasureReport({ score: true });

    updateMeasureStatus(measureIdStatuses, report);

    expect(measureIdStatuses['001']).toEqual(report);
  });

  it('replaces a higher-scoring status with one from the PICKED measurement set', () => {
    const measureIdStatuses: MeasureIdStatuses = {
      '001': buildMeasureReport({
        score: 90,
        measurementSetProcessingStatus: 'SKIPPED',
      }),
    };
    const picked = buildMeasureReport({
      score: 50,
      measurementSetProcessingStatus: 'PICKED',
    });

    updateMeasureStatus(measureIdStatuses, picked);

    expect(measureIdStatuses['001']).toEqual(picked);
  });

  it('keeps a status from the PICKED measurement set over a higher-scoring one', () => {
    const picked = buildMeasureReport({
      score: 50,
      measurementSetProcessingStatus: 'PICKED',
    });
    const measureIdStatuses: MeasureIdStatuses = { '001': picked };

    updateMeasureStatus(measureIdStatuses, buildMeasureReport({ score: 90 }));

    expect(measureIdStatuses['001']).toEqual(picked);
  });

  it('keeps the higher score when both statuses are from PICKED measurement sets', () => {
    const measureIdStatuses: MeasureIdStatuses = {
      '001': buildMeasureReport({
        score: 50,
        measurementSetProcessingStatus: 'PICKED',
      }),
    };
    const better = buildMeasureReport({
      score: 75,
      measurementSetProcessingStatus: 'PICKED',
    });

    updateMeasureStatus(measureIdStatuses, better);

    expect(measureIdStatuses['001']).toEqual(better);
  });
});

describe('collectMissingMeasures', () => {
  it('returns the measure IDs whose status is still false, preserving order', () => {
    const measureIdStatuses: MeasureIdStatuses = {
      '001': false,
      '002': buildMeasureReport({ measureId: '002' }),
      '003': false,
    };

    expect(
      collectMissingMeasures(['003', '001', '002'], measureIdStatuses),
    ).toEqual(['003', '001']);
  });

  it('returns an empty array when every measure was found', () => {
    const measureIdStatuses: MeasureIdStatuses = {
      '001': buildMeasureReport({ measureId: '001' }),
    };

    expect(collectMissingMeasures(['001'], measureIdStatuses)).toEqual([]);
  });
});

describe('collectFoundMeasures', () => {
  it('returns found measure reports in the given order, skipping missing ones', () => {
    const report002 = buildMeasureReport({ measureId: '002' });
    const measureIdStatuses: MeasureIdStatuses = {
      '001': false,
      '002': report002,
    };

    expect(collectFoundMeasures(['002', '001'], measureIdStatuses)).toEqual([
      report002,
    ]);
  });

  it('returns an empty array when no measures were found', () => {
    const measureIdStatuses: MeasureIdStatuses = { '001': false };

    expect(collectFoundMeasures(['001'], measureIdStatuses)).toEqual([]);
  });
});

describe('calculateReportStats', () => {
  it('computes selectable and found counts for core and non-core measures', () => {
    const measureIdStatuses: MeasureIdStatuses = { '001': false, '002': false };
    const coreMeasureIdStatuses: MeasureIdStatuses = { '003': false };
    const foundMeasures = [buildMeasureReport({ measureId: '001' })];
    const foundCoreMeasures = [buildMeasureReport({ measureId: '003' })];

    expect(
      calculateReportStats(
        measureIdStatuses,
        coreMeasureIdStatuses,
        foundMeasures,
        foundCoreMeasures,
      ),
    ).toEqual({
      selectableMeasureCount: 3,
      selectableCoreMeasureCount: 1,
      foundMeasureCount: 2,
      foundCoreMeasureCount: 1,
      foundNonCoreMeasureCount: 1,
    });
  });
});

describe('finalizeMvpReport', () => {
  it('builds the final report from the draft, ordering measures by the MVP definition', () => {
    const foundCoreReport = buildMeasureReport({ measureId: '010' });
    const mvpReportDraft: MvpReportDraft = {
      M1000: {
        mvpId: 'M1000',
        measureIdStatuses: {
          '001': false,
          '002': buildMeasureReport({ measureId: '002' }),
        },
        coreMeasureIdStatuses: { '010': foundCoreReport },
      },
    };
    const mvpData = [
      {
        mvpId: 'M1000',
        qualityMeasures: [
          { measureId: '010', isCoreMeasure: true },
          { measureId: '001' },
          { measureId: '002' },
        ],
      } as unknown as MVPData,
    ];

    const result = finalizeMvpReport(mvpReportDraft, mvpData);

    expect(result['M1000']).toEqual({
      mvpId: 'M1000',
      stats: {
        selectableMeasureCount: 3,
        selectableCoreMeasureCount: 1,
        foundMeasureCount: 2,
        foundCoreMeasureCount: 1,
        foundNonCoreMeasureCount: 1,
      },
      foundMeasures: [buildMeasureReport({ measureId: '002' })],
      foundCoreMeasures: [foundCoreReport],
      missingMeasureIds: ['001'],
      missingCoreMeasureIds: [],
    });
  });

  it('skips MVPs that have no corresponding draft entry', () => {
    const mvpData = [
      { mvpId: 'UNKNOWN', qualityMeasures: [] } as unknown as MVPData,
    ];

    expect(finalizeMvpReport({}, mvpData)).toEqual({});
  });

  it('treats a missing qualityMeasures list as empty', () => {
    const mvpReportDraft: MvpReportDraft = {
      M1000: {
        mvpId: 'M1000',
        measureIdStatuses: {},
        coreMeasureIdStatuses: {},
      },
    };
    const mvpData = [
      { mvpId: 'M1000', qualityMeasures: undefined } as unknown as MVPData,
    ];

    const result = finalizeMvpReport(mvpReportDraft, mvpData);

    expect(result['M1000']).toEqual({
      mvpId: 'M1000',
      stats: {
        selectableMeasureCount: 0,
        selectableCoreMeasureCount: 0,
        foundMeasureCount: 0,
        foundCoreMeasureCount: 0,
        foundNonCoreMeasureCount: 0,
      },
      foundMeasures: [],
      foundCoreMeasures: [],
      missingMeasureIds: [],
      missingCoreMeasureIds: [],
    });
  });
});

describe('selectProgram', () => {
  it('prioritizes mips over appPlus and app1', () => {
    expect(
      selectProgram({
        app1: { parts: [] },
        appPlus: { parts: [] },
        mips: { parts: [] },
      }),
    ).toBe('mips');
  });

  it('falls back to appPlus when mips is absent', () => {
    expect(selectProgram({ app1: { parts: [] }, appPlus: { parts: [] } })).toBe(
      'appPlus',
    );
  });

  it('falls back to app1 when only app1 is present', () => {
    expect(selectProgram({ app1: { parts: [] } })).toBe('app1');
  });

  it('returns undefined when no program score is present', () => {
    expect(selectProgram({})).toBeUndefined();
  });

  it('exposes the expected priority order', () => {
    expect(PROGRAM_PRIORITY).toEqual(['mips', 'appPlus', 'app1']);
  });
});

describe('sortByFoundMeasures', () => {
  it('sorts report entries by descending found measure count', () => {
    const low = {
      mvpId: 'LOW',
      stats: { foundMeasureCount: 1 },
    } as unknown as ReturnType<typeof sortByFoundMeasures>[number];
    const high = {
      mvpId: 'HIGH',
      stats: { foundMeasureCount: 5 },
    } as unknown as ReturnType<typeof sortByFoundMeasures>[number];

    const result = sortByFoundMeasures({ LOW: low, HIGH: high });

    expect(result.map((entry) => entry.mvpId)).toEqual(['HIGH', 'LOW']);
  });
});

describe('validateReferenceData', () => {
  const qualityMeasure = (measureId: string, allowedPrograms: string[] = []) =>
    ({
      measureId,
      category: 'quality',
      allowedPrograms,
    }) as unknown as Measure;

  const otherCategoryMeasure = {
    measureId: '999',
    category: 'cost',
    allowedPrograms: [],
  } as unknown as Measure;

  const mvp = (mvpId: string) =>
    ({ mvpId, qualityMeasures: [] }) as unknown as MVPData;

  beforeEach(() => {
    mockedLoadMvpData.mockReset();
    mockedLoadMeasuresData.mockReset();
  });

  it('warns when no MVP data is found for the performance year', () => {
    mockedLoadMvpData.mockReturnValue([]);

    expect(validateReferenceData(2099)).toEqual({
      warnings: ['Invalid performance year: no MVP data found for 2099.'],
    });
    expect(mockedLoadMeasuresData).not.toHaveBeenCalled();
  });

  it('warns when no measures data is found for the performance year', () => {
    mockedLoadMvpData.mockReturnValue([mvp('M1000')]);
    mockedLoadMeasuresData.mockReturnValue([]);

    expect(validateReferenceData(2024)).toEqual({
      warnings: ['Invalid performance year: no measures data found for 2024.'],
    });
  });

  it('warns when no quality measures are found for the performance year', () => {
    mockedLoadMvpData.mockReturnValue([mvp('M1000')]);
    mockedLoadMeasuresData.mockReturnValue([otherCategoryMeasure]);

    expect(validateReferenceData(2024)).toEqual({
      warnings: ['No quality measures found for 2024.'],
    });
  });

  it('warns when the provided MVP ID matches no MVP data', () => {
    mockedLoadMvpData.mockReturnValue([mvp('M1000')]);
    mockedLoadMeasuresData.mockReturnValue([qualityMeasure('001')]);

    expect(validateReferenceData(2024, 'NOPE')).toEqual({
      warnings: ['Invalid MVP ID: no MVP data found for NOPE in 2024.'],
    });
  });

  it('returns the MVP data filtered by MVP ID and the quality measures', () => {
    const mvp1000 = mvp('M1000');
    mockedLoadMvpData.mockReturnValue([mvp1000, mvp('M2000')]);
    mockedLoadMeasuresData.mockReturnValue([
      qualityMeasure('001', ['mips']),
      otherCategoryMeasure,
    ]);

    expect(validateReferenceData(2024, 'm100')).toEqual({
      mvpData: [mvp1000],
      qualityMeasures: [{ measureId: '001', allowedPrograms: ['mips'] }],
    });
  });

  it('returns all MVP data when no MVP ID is provided', () => {
    const mvpData = [mvp('M1000'), mvp('M2000')];
    mockedLoadMvpData.mockReturnValue(mvpData);
    mockedLoadMeasuresData.mockReturnValue([qualityMeasure('001')]);

    expect(validateReferenceData(2024)).toEqual({
      mvpData,
      qualityMeasures: [{ measureId: '001', allowedPrograms: [] }],
    });
  });
});
