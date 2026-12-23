import {
  QualityCategoryScore,
  QualityMeasurementSetScore,
} from './types/scoring-engine';
import { MvpReportDraft, QualityMeasureData } from './types/report';
import { convertToMeasureReport, updateMeasureStatus } from './utils';

export const prepareMeasurementSetScore = (
  measurementSet: QualityMeasurementSetScore,
  qualityMeasures: QualityMeasureData[],
  mvpReport: MvpReportDraft,
): MvpReportDraft => {
  (measurementSet.parts ?? []).forEach((measurement) => {
    const qualityMeasure = qualityMeasures.find(
      (measure) => measure.measureId === measurement.name,
    );
    if (!qualityMeasure) return;
    (qualityMeasure.allowedPrograms ?? []).forEach((programName) => {
      const mvpReportEntry = mvpReport[programName];
      if (!mvpReportEntry) return;

      const measureReport = convertToMeasureReport(measurement, measurementSet);
      updateMeasureStatus(mvpReportEntry.measureIdStatuses, measureReport);
      updateMeasureStatus(mvpReportEntry.coreMeasureIdStatuses, measureReport);
    });
  });

  return mvpReport;
};

export const prepareQualityScore = (
  qualityScore: QualityCategoryScore,
  qualityMeasures: QualityMeasureData[],
  mvpReport: MvpReportDraft,
): MvpReportDraft => {
  qualityScore.parts.forEach((measurementSet) =>
    prepareMeasurementSetScore(measurementSet, qualityMeasures, mvpReport),
  );

  return mvpReport;
};
