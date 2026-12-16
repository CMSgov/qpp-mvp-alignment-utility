# Contribution Guidelines

## Getting Started

This package is written in [TypeScript](https://www.typescriptlang.org/) as an [NPM](https://www.npmjs.com/) module. In order to develop against it, you will need to install the appropriate version of Node.js and NPM (see [.nvmrc](./.nvmrc)). It is recommended to use an IDE with a test runner such as [Microsoft Visual Studio Code](https://code.visualstudio.com/), but not strictly required.

It is also recommended, though not strictly required, to use [nvm](https://github.com/nvm-sh/nvm) to configure which version of Node.js is installed and active.

It is required that developers working in this codebase use the git CLI interface in order to track the changes they are making to the code. Please refer to the [git documentation](https://git-scm.com/docs) for more information.

## How to Complete a Coding Task

Prior to development, ensure that you have the correct version of Node.js installed and active. If you are using nvm, you can run:

```
nvm use
npm install
```

This will ensure that, for this session, nvm will have the correct version of Node.js active during development.

This repository utilizes a simplified gitflow strategy for branch naming. It is not required to install the gitflow CLI interface, but developers are expected to name their branches appropriately. Branches are named accordingly:

- `main` holds the latest version of the code
- `develop` holds code that is being tested for release
- `release/*` holds the code associated with the listed version
- `feature/*` holds the code associated with the feature that is in development.

The `bugfix` and `hotfix` labels are not used.

To develop against this codebase once it has been cloned locally, developers should create a new branch from `develop` as `feature/*`, where the asterisk is replaced with the ticket number (if applicable) and a simple description of the feature itself. Example:

```
git checkout develop
git pull
git checkout -b feature/qppse-0000-give-every-doctor-a-pony
```

Commits should be made as often as necessary. Some rules are in place to prevent developers from including sensitive information in their commits, in order to avoid security incidents.

## Test Coverage

All code that is produced must accomplish 95% code coverate in automated tests. Tests are located in companion "spec" files that are adjacent to the files they are testing, e.g. [src/index.ts](./src/index.ts) and [src/index.spec.ts](./src/index.spec.ts). This rule is configured on the development branch in GitHub, and code will not be merged without achieving that goal.

This package utilizes the vitest test runner. Once the dependencies are installed, run with:

```
npm run test
```

Tests should be thorough and precise, targeting specific functionality and realistic test cases, rather than focusing on imaginary edge cases or simply running the code as part of a test. Testing every possible iteration isn't always necessary, so long as the logical flow of the code is fully represented in the test cases. Each test should focus on validating one specific behavior of the code in question, and should be compartmentalized such that no state persists between tests.

## Code Formatting Guidelines

There are myriad ways to solve problems in code. The main guideline to follow is that the code should be legible and fairly performant. Any engineer with sufficient domain knowledge should be able to enter the codebase and be able to make meaningful changes quickly. A good guideline for this is the [clean code standard](https://gist.github.com/wojteklu/73c6914cc446146b8b533c0988cf8d29). While there is no perfect standard, attempting to keep our code clean, readable, and precise will go a long way towards ensuring that the code will be maintainable for a long time to come, whether by humans or coding agents.
