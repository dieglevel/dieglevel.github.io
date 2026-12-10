export type FinanceCycleSource = 'MANUAL' | 'DETECTED' | 'DEFAULT'

/** Kỳ chi tiêu tháng `month` (YYYY-MM): startDate..endDate (YYYY-MM-DD). */
export interface IFinance_CycleRange {
  month: string
  startDate: string
  endDate: string
  source: FinanceCycleSource
}
