import {
  getMeasuresData,
  getMVPData,
  getValidPerformanceYears,
  Measure,
  MVPData,
} from 'qpp-measures-data';

export const loadMvpData = (performanceYear: number): MVPData[] => {
  if (!getValidPerformanceYears().includes(performanceYear)) return [];

  try {
    return getMVPData(performanceYear) ?? [];
  } catch {
    return [];
  }
};

export const loadMeasuresData = (performanceYear: number): Measure[] => {
  if (!getValidPerformanceYears().includes(performanceYear)) return [];

  try {
    return getMeasuresData(performanceYear) ?? [];
  } catch {
    return [];
  }
};
