# qpp-mvp-alignment-utility

## Quality Payments Program MVP Alignment Utility

This repository contains the development code for the CMS QPP MVP Alignment Utility.

In order to facilitate participants in the program shifting from traditional Merit-based Incentive Payment System (MIPS) towards MIPS Value Pathways (MVP) in their submissions to QPP, this utility provides a function that accepts a QPP Submission Score, evaluates it against the available MVP programs for the specified performance year, and returns a collection of report objects which specifies how closely the submission score aligns with each MVP.

Information about core measurement alignment is supplied, but information about how an MVP would score cannot be accurately determined without more information than the submission score can supply.

[Click here](https://qpp.cms.gov/reporting-requirements/ways-to-report/mvp) to learn more about MVPs.

[Click here](https://qpp.cms.gov/reporting-requirements/measures-activities/mvp-registration) for more information about registering for an MVP.

Stability in the API contract for qpp-mvp-alignment-utility is prioritized but not guaranteed.

## Using This Package (WIP)

To install this package in a Node.js environment, run `npm install --save @cmsgov/qpp-mvp-alignment-utility`.

### Exposed functions

#### `evaluateSubmissionScore(submissionScore, performanceYear, mvpId?)`

The primary entry point. Accepts the full Submission Score output, keyed by program, and evaluates the highest-priority program score present, in the order `mips`, `appPlus`, `app1`.

| Parameter         | Type                         | Description                                                                                    |
| ----------------- | ---------------------------- | ---------------------------------------------------------------------------------------------- |
| `submissionScore` | `{ mips?, appPlus?, app1? }` | Submission Score JSON, with one score object per program.                                      |
| `performanceYear` | `number`                     | The performance year whose MVP and measures data should be used (e.g. `2024`).                 |
| `mvpId`           | `string` (optional)          | Limits the evaluation to MVPs whose ID contains this value (case-insensitive), e.g. `'M0001'`. |

#### `evaluateProgramScore(programScore, performanceYear, mvpId?)`

Same as `evaluateSubmissionScore`, but accepts a single program's score (e.g. `submissionScore.mips`) directly, skipping program selection.

#### `evaluateQualityScore(qualityScore, performanceYear, mvpId?)`

Same as `evaluateProgramScore`, but accepts the quality category score directly (the `original` value of a program score's `quality` part).

#### `evaluateMeasurementSetScore(measurementSet, performanceYear, mvpId?)`

Same as `evaluateQualityScore`, but evaluates a single measurement set from a quality score.

### Return value

All four functions return either:

- **An array of warning strings** (`string[]`) when the evaluation could not be performed. Examples include an unsupported performance year, an `mvpId` matching no MVP, or a submission with no quality data.
- **An array of MVP report entries** (`MvpReportEntry[]`), sorted by the number of measures found in the submission (most aligned first).

The combined return type is exported as `MvpReportResponse` (`string[] | MvpReportEntry[]`).

Each `MvpReportEntry` has the following shape (`stats` is exported as `ReportStats`):

```ts
{
  mvpId: string;
  stats: {
    selectableMeasureCount: number; // Quality measures available in the MVP (core + non-core)
    selectableCoreMeasureCount: number; // Core quality measures available in the MVP
    foundMeasureCount: number; // Measures in the submission that apply to the MVP (core + non-core)
    foundCoreMeasureCount: number; // Core measures in the submission that apply to the MVP
    foundNonCoreMeasureCount: number; // Non-core measures in the submission that apply to the MVP
  };
  foundMeasures: MeasureReport[]; // Non-core measures found in the submission
  foundCoreMeasures: MeasureReport[]; // Core measures found in the submission
  missingMeasureIds: string[]; // Non-core measure IDs not found in the submission
  missingCoreMeasureIds: string[]; // Core measure IDs not found in the submission
}
```

Each `MeasureReport` describes one submission of that measure. When a measure was submitted more than once, the submission from the measurement set the scoring engine used for the quality category score (`processingStatus: 'PICKED'`) is preferred. Otherwise, the highest-scoring submission is used:

```ts
{
  measureId: string;
  score: number | boolean;
  submissionMethod: string;
  submitterId?: string;
  measurementId: string;
  measurementSetId: string;
  measurementSetProcessingStatus?: 'PICKED' | 'SKIPPED'; // Processing status of the measurement set, if provided
}
```

Found and missing measures are listed in the order the MVP defines them.

### Example

```ts
import {
  evaluateSubmissionScore,
  MvpReportEntry,
  MvpReportResponse,
} from '@cmsgov/qpp-mvp-alignment-utility';

const isMvpReport = (result: MvpReportResponse): result is MvpReportEntry[] =>
  typeof result[0] !== 'string';

const result = evaluateSubmissionScore(submissionScore, 2024);

if (isMvpReport(result)) {
  result.forEach(({ mvpId, stats }) =>
    console.log(
      `${mvpId}: ${stats.foundMeasureCount}/${stats.selectableMeasureCount} measures found`,
    ),
  );
} else {
  // The evaluation could not be performed.
  console.warn(result);
}
```

## Contributing

Before creating pull requests, please make sure to review [CONTRIBUTING.md](CONTRIBUTING.md).
