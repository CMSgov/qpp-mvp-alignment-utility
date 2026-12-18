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
  selectProgram,
  sortByFoundMeasures,
  validateReferenceData,
} from './utils';

export type {
  MeasureReport,
  MvpReportEntry,
  MvpReportOutput as MvpReportResponse,
  ReportStats,
} from './types/report';

export const evaluateMeasurementSetScore = (
  measurementSet: QualityMeasurementSetScore,
  performanceYear: number,
  mvpId?: string,
): MvpReportOutput => {
  const validation = validateReferenceData(performanceYear, mvpId);
  if ('warnings' in validation) return validation.warnings;
  if (!measurementSet?.parts?.length)
    return [QUALITY_SCORE_UNAVAILABLE_WARNING];

  const { mvpData, qualityMeasures } = validation;

  const mvpReportDraft = initializeMvpReportDraft(mvpData);
  prepareMeasurementSetScore(measurementSet, qualityMeasures, mvpReportDraft);

  return sortByFoundMeasures(finalizeMvpReport(mvpReportDraft, mvpData));
};

export const evaluateQualityScore = (
  qualityScore: QualityCategoryScore,
  performanceYear: number,
  mvpId?: string,
): MvpReportOutput => {
  const validation = validateReferenceData(performanceYear, mvpId);
  if ('warnings' in validation) return validation.warnings;
  if (!qualityScore?.parts?.length) return [QUALITY_SCORE_UNAVAILABLE_WARNING];

  const { mvpData, qualityMeasures } = validation;

  const mvpReportDraft = initializeMvpReportDraft(mvpData);
  prepareQualityScore(qualityScore, qualityMeasures, mvpReportDraft);

  return sortByFoundMeasures(finalizeMvpReport(mvpReportDraft, mvpData));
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
  const program = selectProgram(submissionScore);
  const programScore = program && submissionScore[program];
  if (!programScore)
    return [
      'No eligible program score found: expected a mips, appPlus, or app1 score.',
    ];

  return evaluateProgramScore(programScore, performanceYear, mvpId);
};
