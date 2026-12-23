import { describe, it, expect } from 'vitest';
import {
  QualityCategoryScore,
  QualityMeasurementSetScore,
} from './types/scoring-engine';
import { MvpReportDraft, QualityMeasureData } from './types/report';
import { prepareMeasurementSetScore, prepareQualityScore } from './evaluation';

describe('prepareMeasurementSetScore', () => {
  it('updates the measure status for every MVP allowed to use the measure', () => {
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
    const qualityMeasures: QualityMeasureData[] = [
      { measureId: '001', allowedPrograms: ['M1000', 'M2000'] },
    ];
    const mvpReport: MvpReportDraft = {
      M1000: {
        mvpId: 'M1000',
        measureIdStatuses: { '001': false },
        coreMeasureIdStatuses: {},
      },
    };

    const result = prepareMeasurementSetScore(
      measurementSet,
      qualityMeasures,
      mvpReport,
    );

    expect(result['M1000']?.measureIdStatuses['001']).toEqual({
      measureId: '001',
      score: 80,
      submissionMethod: 'registry',
      submitterId: undefined,
      measurementId: 'm-001',
      measurementSetId: 'set-1',
    });
  });

  it('ignores measurements that do not match any known quality measure', () => {
    const measurementSet: QualityMeasurementSetScore = {
      parts: [{ name: 'unknown', value: 1, metadata: {} as never }],
    };
    const mvpReport: MvpReportDraft = {
      M1000: {
        mvpId: 'M1000',
        measureIdStatuses: {},
        coreMeasureIdStatuses: {},
      },
    };

    const result = prepareMeasurementSetScore(measurementSet, [], mvpReport);

    expect(result).toEqual(mvpReport);
  });

  it('ignores MVPs that are not present in the report', () => {
    const measurementSet: QualityMeasurementSetScore = {
      parts: [
        {
          name: '001',
          value: 1,
          metadata: {
            submissionMethod: 'registry',
            measurementId: 'm-001',
            measurementSetId: 'set-1',
          },
        },
      ],
    };
    const qualityMeasures: QualityMeasureData[] = [
      { measureId: '001', allowedPrograms: ['UNKNOWN'] },
    ];

    const result = prepareMeasurementSetScore(
      measurementSet,
      qualityMeasures,
      {},
    );

    expect(result).toEqual({});
  });

  it('treats a missing parts list as empty', () => {
    const measurementSet = {} as QualityMeasurementSetScore;

    expect(prepareMeasurementSetScore(measurementSet, [], {})).toEqual({});
  });

  it('treats a missing allowedPrograms list as empty', () => {
    const measurementSet: QualityMeasurementSetScore = {
      parts: [{ name: '001', value: 1, metadata: {} as never }],
    };
    const qualityMeasures = [
      { measureId: '001', allowedPrograms: undefined },
    ] as unknown as QualityMeasureData[];
    const mvpReport: MvpReportDraft = {
      M1000: {
        mvpId: 'M1000',
        measureIdStatuses: {},
        coreMeasureIdStatuses: {},
      },
    };

    const result = prepareMeasurementSetScore(
      measurementSet,
      qualityMeasures,
      mvpReport,
    );

    expect(result).toEqual(mvpReport);
  });
});

describe('prepareQualityScore', () => {
  it('prepares every measurement set in the quality score', () => {
    const qualityScore: QualityCategoryScore = {
      parts: [
        {
          parts: [
            {
              name: '001',
              value: true,
              metadata: {
                submissionMethod: 'registry',
                measurementId: 'm-001',
                measurementSetId: 'set-1',
              },
            },
          ],
        },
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
    const qualityMeasures: QualityMeasureData[] = [
      { measureId: '001', allowedPrograms: ['M1000'] },
      { measureId: '002', allowedPrograms: ['M1000'] },
    ];
    const mvpReport: MvpReportDraft = {
      M1000: {
        mvpId: 'M1000',
        measureIdStatuses: { '001': false, '002': false },
        coreMeasureIdStatuses: {},
      },
    };

    const result = prepareQualityScore(
      qualityScore,
      qualityMeasures,
      mvpReport,
    );

    expect(result['M1000']?.measureIdStatuses['001']).not.toBe(false);
    expect(result['M1000']?.measureIdStatuses['002']).not.toBe(false);
  });

  it('keeps the measurement from the PICKED measurement set over a higher-scoring one', () => {
    const measurement = (value: number, measurementSetId: string) => ({
      name: '001',
      value,
      metadata: {
        submissionMethod: 'registry',
        measurementId: `m-${measurementSetId}`,
        measurementSetId,
      },
    });
    const qualityScore: QualityCategoryScore = {
      parts: [
        {
          parts: [measurement(90, 'skipped-set')],
          metadata: { processingStatus: 'SKIPPED' },
        },
        {
          parts: [measurement(60, 'picked-set')],
          metadata: { processingStatus: 'PICKED' },
        },
        {
          parts: [measurement(95, 'other-skipped-set')],
          metadata: { processingStatus: 'SKIPPED' },
        },
      ],
    };
    const mvpReport: MvpReportDraft = {
      M1000: {
        mvpId: 'M1000',
        measureIdStatuses: { '001': false },
        coreMeasureIdStatuses: {},
      },
    };

    prepareQualityScore(
      qualityScore,
      [{ measureId: '001', allowedPrograms: ['M1000'] }],
      mvpReport,
    );

    expect(mvpReport['M1000']?.measureIdStatuses['001']).toMatchObject({
      score: 60,
      measurementSetId: 'picked-set',
      measurementSetProcessingStatus: 'PICKED',
    });
  });
});
