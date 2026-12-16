# qpp-mvp-alignment-utility

## Quality Payments Program MVP Alignment Utility

This repository contains the development code for the CMS QPP MVP Alignment Utility.

In order to facilitate participants in the program shifting from traditional Merit-based Incentive Payment System (MIPS) towards MIPS Value Pathways (MVP) in their submissions to QPP, this utility provides a function that accepts a QPP Submission Score, evaluates it against the available MVP programs for the specified performance year, and returns a collection of report objects which specifies how closely the submission score aligns with each MVP.

Information about core measurement alignment is supplied, but information about how an MVP would score cannot be accurately determined without more information than the submission score can supply.

[Click here](https://qpp.cms.gov/reporting-requirements/ways-to-report/mvp) to learn more about MVPs.

[Click here](https://qpp.cms.gov/reporting-requirements/measures-activities/mvp-registration) for more information about registering for an MVP.

Stability in the API contract for qpp-mvp-alignment-utility is prioritized but not guaranteed.

## Using This Package (WIP)

To install this package in a Node.js environment, run `npm install --save qpp-mvp-alignment-utility`.

<!-- TODO: For whoever does the first pass on building out this utility, please include in this section the main interfaces that are exposed, and how to interact with them. -->

## Contributing

Before creating pull requests, please make sure to review [CONTRIBUTING.md](CONTRIBUTING.md).
