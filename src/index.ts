import {
  QualityCategoryScore,
  QualityMeasurementSetScore,
  ScoresByProgram,
  SubmissionScore,
} from './types/scoring-engine';
import { MvpReportOutput } from './types/report';
import { prepareMeasurementSetScore, prepareQualityScore } from './evaluation';
import {
  finalizeMvpReport,
  getQualityScore,
  initializeMvpReportDraft,
  QUALITY_SCORE_UNAVAILABLE_WARNING,
  sortByFoundMeasures,
  validateReferenceData,
} from './utils';

export type {
  MeasureReport,
  MvpReportEntry,
  MvpReportOutput,
  ReportStats,
} from './types/report';

export const evaluateMeasurementSetScore = (
  measurementSet: QualityMeasurementSetScore,
  performanceYear: number,
  mvpId?: string,
): MvpReportOutput => {
  const validation = validateReferenceData(performanceYear, mvpId);
  if ('warnings' in validation)
    return { warnings: validation.warnings, reports: [] };
  if (!measurementSet?.parts?.length)
    return { warnings: [QUALITY_SCORE_UNAVAILABLE_WARNING], reports: [] };

  const { mvpData, qualityMeasures } = validation;

  const mvpReportDraft = initializeMvpReportDraft(mvpData);
  prepareMeasurementSetScore(measurementSet, qualityMeasures, mvpReportDraft);

  return {
    warnings: [],
    reports: sortByFoundMeasures(finalizeMvpReport(mvpReportDraft, mvpData)),
  };
};

export const evaluateQualityScore = (
  qualityScore: QualityCategoryScore,
  performanceYear: number,
  mvpId?: string,
): MvpReportOutput => {
  const validation = validateReferenceData(performanceYear, mvpId);
  if ('warnings' in validation)
    return { warnings: validation.warnings, reports: [] };
  if (!qualityScore?.parts?.length)
    return { warnings: [QUALITY_SCORE_UNAVAILABLE_WARNING], reports: [] };

  const { mvpData, qualityMeasures } = validation;

  const mvpReportDraft = initializeMvpReportDraft(mvpData);
  prepareQualityScore(qualityScore, qualityMeasures, mvpReportDraft);

  return {
    warnings: [],
    reports: sortByFoundMeasures(finalizeMvpReport(mvpReportDraft, mvpData)),
  };
};

export const evaluateProgramScore = (
  programScore: SubmissionScore,
  performanceYear: number,
  mvpId?: string,
): MvpReportOutput =>
  // An empty quality score lets evaluateQualityScore report missing quality data after its reference data checks.
  evaluateQualityScore(
    getQualityScore(programScore) ?? { parts: [] },
    performanceYear,
    mvpId,
  );

export const evaluateSubmissionScore = (
  submissionScore: ScoresByProgram,
  performanceYear: number,
  mvpId?: string,
): MvpReportOutput => {
  const programScore = submissionScore?.mips;
  if (!programScore)
    return {
      warnings: [
        'No eligible program score found: expected a mips score. Non-mips program scores should be evaluated directly using evaluateProgramScore.',
      ],
      reports: [],
    };

  return evaluateProgramScore(programScore, performanceYear, mvpId);
};
