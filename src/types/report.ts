import { MVPData } from 'qpp-measures-data';
import { ProcessingStatus } from './scoring-engine';

export interface MeasureReport {
  measureId: string;
  score: number | boolean;
  submissionMethod: string;
  submitterId?: string | undefined;
  measurementId: string;
  measurementSetId: string;
  measurementSetProcessingStatus?: ProcessingStatus | undefined;
}

export interface MvpReportEntry {
  mvpId: string;
  stats: ReportStats;
  foundMeasures: MeasureReport[];
  foundCoreMeasures: MeasureReport[];
  missingMeasureIds: string[];
  missingCoreMeasureIds: string[];
}

export type MvpReport = Record<string, MvpReportEntry>;

/** Measure IDs mapped to false while missing, or to the highest-scoring measurement once found. */
export type MeasureIdStatuses = Record<string, false | MeasureReport>;

export interface MvpReportDraftEntry {
  mvpId: string;
  measureIdStatuses: MeasureIdStatuses;
  coreMeasureIdStatuses: MeasureIdStatuses;
}

export type MvpReportDraft = Record<string, MvpReportDraftEntry>;

/** Warnings that stopped the evaluation (if any), and the MVP report sorted by found measures. */
export interface MvpReportOutput {
  warnings: string[];
  reports: MvpReportEntry[];
}

export interface QualityMeasureData {
  measureId: string;
  allowedPrograms: string[];
}

export interface ReportStats {
  selectableMeasureCount: number;
  selectableCoreMeasureCount: number;
  foundMeasureCount: number;
  foundCoreMeasureCount: number;
  foundNonCoreMeasureCount: number;
}

export interface ReferenceData {
  mvpData: MVPData[];
  qualityMeasures: QualityMeasureData[];
}

export type ReferenceDataValidation = { warnings: string[] } | ReferenceData;
