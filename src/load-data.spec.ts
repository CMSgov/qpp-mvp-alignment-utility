import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getMeasuresData,
  getMVPData,
  getValidPerformanceYears,
  Measure,
  MVPData,
} from 'qpp-measures-data';
import { loadMeasuresData, loadMvpData } from './load-data';

vi.mock('qpp-measures-data', () => ({
  getValidPerformanceYears: vi.fn(),
  getMVPData: vi.fn(),
  getMeasuresData: vi.fn(),
}));

const mockedGetValidPerformanceYears = vi.mocked(getValidPerformanceYears);
const mockedGetMVPData = vi.mocked(getMVPData);
const mockedGetMeasuresData = vi.mocked(getMeasuresData);

beforeEach(() => {
  mockedGetValidPerformanceYears.mockReset();
  mockedGetMVPData.mockReset();
  mockedGetMeasuresData.mockReset();
});

describe('loadMvpData', () => {
  it('returns an empty array for an invalid performance year without calling getMVPData', () => {
    mockedGetValidPerformanceYears.mockReturnValue([2023, 2024]);

    expect(loadMvpData(2099)).toEqual([]);
    expect(mockedGetMVPData).not.toHaveBeenCalled();
  });

  it('returns the MVP data for a valid performance year', () => {
    const mvpData = [{ mvpId: 'M1000' } as unknown as MVPData];
    mockedGetValidPerformanceYears.mockReturnValue([2024]);
    mockedGetMVPData.mockReturnValue(mvpData);

    expect(loadMvpData(2024)).toBe(mvpData);
    expect(mockedGetMVPData).toHaveBeenCalledWith(2024);
  });

  it('returns an empty array when getMVPData returns a nullish value', () => {
    mockedGetValidPerformanceYears.mockReturnValue([2024]);
    mockedGetMVPData.mockReturnValue(undefined as unknown as MVPData[]);

    expect(loadMvpData(2024)).toEqual([]);
  });

  it('returns an empty array when getMVPData throws', () => {
    mockedGetValidPerformanceYears.mockReturnValue([2024]);
    mockedGetMVPData.mockImplementation(() => {
      throw new Error('boom');
    });

    expect(loadMvpData(2024)).toEqual([]);
  });
});

describe('loadMeasuresData', () => {
  it('returns an empty array for an invalid performance year without calling getMeasuresData', () => {
    mockedGetValidPerformanceYears.mockReturnValue([2023, 2024]);

    expect(loadMeasuresData(2099)).toEqual([]);
    expect(mockedGetMeasuresData).not.toHaveBeenCalled();
  });

  it('returns the measures data for a valid performance year', () => {
    const measuresData = [{ measureId: '001' } as unknown as Measure];
    mockedGetValidPerformanceYears.mockReturnValue([2024]);
    mockedGetMeasuresData.mockReturnValue(measuresData);

    expect(loadMeasuresData(2024)).toBe(measuresData);
    expect(mockedGetMeasuresData).toHaveBeenCalledWith(2024);
  });

  it('returns an empty array when getMeasuresData returns a nullish value', () => {
    mockedGetValidPerformanceYears.mockReturnValue([2024]);
    mockedGetMeasuresData.mockReturnValue(undefined as unknown as Measure[]);

    expect(loadMeasuresData(2024)).toEqual([]);
  });

  it('returns an empty array when getMeasuresData throws', () => {
    mockedGetValidPerformanceYears.mockReturnValue([2024]);
    mockedGetMeasuresData.mockImplementation(() => {
      throw new Error('boom');
    });

    expect(loadMeasuresData(2024)).toEqual([]);
  });
});
