import { MVPData } from 'qpp-measures-data';
import {
  QualityCategoryScore,
  QualityMeasurementScore,
  QualityMeasurementSetScore,
  ScoresByProgram,
  SubmissionScore,
} from './types/scoring-engine';
import { loadMeasuresData, loadMvpData } from './load-data';
import {
  MeasureIdStatuses,
  MeasureReport,
  MvpReport,
  MvpReportDraft,
  MvpReportDraftEntry,
  MvpReportEntry,
  ReferenceDataValidation,
  ReportStats,
} from './types/report';

export const PROGRAM_PRIORITY: Array<keyof ScoresByProgram> = [
  'mips',
  'appPlus',
  'app1',
];

export const selectProgram = (
  submissionScore: ScoresByProgram,
): keyof ScoresByProgram | undefined =>
  PROGRAM_PRIORITY.find((program) => submissionScore?.[program]);

export const QUALITY_SCORE_UNAVAILABLE_WARNING =
  'Quality submission data is unavailable.';

export const validateReferenceData = (
  performanceYear: number,
  mvpId?: string,
): ReferenceDataValidation => {
  let mvpData = loadMvpData(performanceYear);
  if (!mvpData.length) {
    return {
      warnings: [
        `Invalid performance year: no MVP data found for ${performanceYear}.`,
      ],
    };
  }

  const measuresData = loadMeasuresData(performanceYear);
  if (!measuresData.length) {
    return {
      warnings: [
        `Invalid performance year: no measures data found for ${performanceYear}.`,
      ],
    };
  }
  const qualityMeasures = measuresData
    .filter((measure) => measure.category === 'quality')
    .map((measure) => ({
      measureId: measure.measureId,
      allowedPrograms: measure.allowedPrograms,
    }));
  if (!qualityMeasures.length) {
    return { warnings: [`No quality measures found for ${performanceYear}.`] };
  }

  if (mvpId) {
    mvpData = mvpData.filter((mvp) =>
      mvp.mvpId?.toLowerCase().includes(mvpId.toLowerCase()),
    );
    if (!mvpData.length) {
      return {
        warnings: [
          `Invalid MVP ID: no MVP data found for ${mvpId} in ${performanceYear}.`,
        ],
      };
    }
  }

  return { mvpData, qualityMeasures };
};

export const getQualityScore = (
  programScore: SubmissionScore,
): QualityCategoryScore | undefined => {
  const qualityPart = programScore?.parts?.find(
    (part) => part.name === 'quality',
  );
  const qualityScore = qualityPart?.original;

  return qualityScore?.parts?.length ? qualityScore : undefined;
};

export const initializeMvpReportEntry = (mvp: MVPData): MvpReportDraftEntry => {
  const entry: MvpReportDraftEntry = {
    mvpId: mvp.mvpId,
    measureIdStatuses: {},
    coreMeasureIdStatuses: {},
  };

  (mvp.qualityMeasures ?? []).forEach((measure) => {
    if (measure.isCoreMeasure) {
      entry.coreMeasureIdStatuses[measure.measureId] = false;
    } else {
      entry.measureIdStatuses[measure.measureId] = false;
    }
  });

  return entry;
};

export const initializeMvpReportDraft = (
  mvpData: MVPData[],
): MvpReportDraft => {
  const mvpReportDraft: MvpReportDraft = {};
  mvpData.forEach((mvp) => {
    mvpReportDraft[mvp.mvpId] = initializeMvpReportEntry(mvp);
  });

  return mvpReportDraft;
};

export const convertToMeasureReport = (
  measurement: QualityMeasurementScore,
  measurementSet?: QualityMeasurementSetScore,
): MeasureReport => ({
  measureId: measurement.name,
  score: measurement.value,
  submissionMethod: measurement.metadata?.submissionMethod,
  submitterId: measurement.metadata?.submitterId,
  measurementId: measurement.metadata?.measurementId,
  measurementSetId: measurement.metadata?.measurementSetId,
  measurementSetProcessingStatus: measurementSet?.metadata?.processingStatus,
});

const isFromPickedSet = (measureReport: MeasureReport): boolean =>
  measureReport.measurementSetProcessingStatus === 'PICKED';

// Measurements from the PICKED measurement set take priority; otherwise the highest score wins.
export const updateMeasureStatus = (
  measureIdStatuses: MeasureIdStatuses,
  measureReport: MeasureReport,
) => {
  const current = measureIdStatuses[measureReport.measureId];
  if (current === undefined) return;

  if (current === false) {
    measureIdStatuses[measureReport.measureId] = measureReport;
    return;
  }

  const isPicked = isFromPickedSet(measureReport);
  const currentIsPicked = isFromPickedSet(current);
  if (
    (isPicked && !currentIsPicked) ||
    (isPicked === currentIsPicked &&
      Number(measureReport.score) > Number(current.score))
  ) {
    measureIdStatuses[measureReport.measureId] = measureReport;
  }
};

export const finalizeMvpReport = (
  mvpReportDraft: MvpReportDraft,
  mvpData: MVPData[],
): MvpReport => {
  const mvpReport: MvpReport = {};

  mvpData.forEach((mvp) => {
    const draftEntry = mvpReportDraft[mvp.mvpId];
    if (!draftEntry) return;

    const { measureIdStatuses, coreMeasureIdStatuses, ...entry } = draftEntry;
    const orderedMeasureIds = (mvp.qualityMeasures ?? []).map(
      (measure) => measure.measureId,
    );

    const foundMeasures = collectFoundMeasures(
      orderedMeasureIds,
      measureIdStatuses,
    );
    const foundCoreMeasures = collectFoundMeasures(
      orderedMeasureIds,
      coreMeasureIdStatuses,
    );

    mvpReport[mvp.mvpId] = {
      ...entry,
      stats: calculateReportStats(
        measureIdStatuses,
        coreMeasureIdStatuses,
        foundMeasures,
        foundCoreMeasures,
      ),
      foundMeasures,
      foundCoreMeasures,
      missingMeasureIds: collectMissingMeasures(
        orderedMeasureIds,
        measureIdStatuses,
      ),
      missingCoreMeasureIds: collectMissingMeasures(
        orderedMeasureIds,
        coreMeasureIdStatuses,
      ),
    };
  });

  return mvpReport;
};

export const collectFoundMeasures = (
  orderedMeasureIds: string[],
  measureIdStatuses: MeasureIdStatuses,
): MeasureReport[] =>
  orderedMeasureIds
    .map((measureId) => measureIdStatuses[measureId])
    .filter((status): status is MeasureReport => typeof status === 'object');

export const calculateReportStats = (
  measureIdStatuses: MeasureIdStatuses,
  coreMeasureIdStatuses: MeasureIdStatuses,
  foundMeasures: MeasureReport[],
  foundCoreMeasures: MeasureReport[],
): ReportStats => {
  const selectableCoreMeasureCount = Object.keys(coreMeasureIdStatuses).length;

  return {
    selectableMeasureCount:
      Object.keys(measureIdStatuses).length + selectableCoreMeasureCount,
    selectableCoreMeasureCount,
    foundMeasureCount: foundMeasures.length + foundCoreMeasures.length,
    foundCoreMeasureCount: foundCoreMeasures.length,
    foundNonCoreMeasureCount: foundMeasures.length,
  };
};

// Uses the MVP's measure order, since objects list integer-like keys (e.g. '134') before others (e.g. '039').
export const collectMissingMeasures = (
  orderedMeasureIds: string[],
  measureIdStatuses: MeasureIdStatuses,
): string[] =>
  orderedMeasureIds.filter(
    (measureId) => measureIdStatuses[measureId] === false,
  );

export const sortByFoundMeasures = (mvpReport: MvpReport): MvpReportEntry[] =>
  Object.values(mvpReport).sort(
    (a, b) => b.stats.foundMeasureCount - a.stats.foundMeasureCount,
  );
