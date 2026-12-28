export interface QualityMeasurementScore {
  /** Measure ID */
  name: string;
  value: number | boolean;
  metadata: {
    submissionMethod: string;
    submitterId?: string;
    measurementId: string;
    measurementSetId: string;
  };
}

/** Whether the scoring engine used a measurement set to calculate the quality category score. */
export type ProcessingStatus = 'PICKED' | 'SKIPPED';

export interface QualityMeasurementSetScore {
  parts: QualityMeasurementScore[];
  metadata?: {
    processingStatus?: ProcessingStatus;
  };
}

export interface QualityCategoryScore {
  parts: QualityMeasurementSetScore[];
}

export interface WeightedCategoryScore {
  name: string;
  original: QualityCategoryScore;
}

export interface SubmissionScore {
  parts: WeightedCategoryScore[];
}

export interface ScoresByProgram {
  mips?: SubmissionScore;
  appPlus?: SubmissionScore;
  app1?: SubmissionScore;
}
