import { useMemo } from 'react'
import dayjs from 'dayjs'
import {
  useGetFinance_Cycle_Current,
  useGetFinance_Cycle_Range,
} from './cycle.hooks'
import type { Dayjs } from 'dayjs'

/**
 * Kỳ chi tiêu đang xem: `pickedMonth` nếu người dùng chọn, không thì kỳ hiện tại.
 * Ngày bắt đầu/kết thúc luôn lấy từ server (ngày nhập tay / dò lương / suy ra từ kỳ gần nhất).
 */
export function useCycleRange(pickedMonth: Dayjs | null) {
  const pickedKey = pickedMonth?.format('YYYY-MM')

  const { data: currentRes } = useGetFinance_Cycle_Current()
  const current = currentRes?.data
  const month = pickedKey ?? current?.month

  const { data: rangeRes } = useGetFinance_Cycle_Range(
    pickedKey && pickedKey !== current?.month ? pickedKey : undefined,
  )
  const range =
    pickedKey && pickedKey !== current?.month ? rangeRes?.data : current

  return useMemo(
    () => ({
      /** Tháng của kỳ (đầu tháng) — dùng cho DatePicker picker="month" */
      cycleMonth: month ? dayjs(`${month}-01`) : dayjs().startOf('month'),
      /** YYYY-MM */
      month,
      startDate: range?.startDate,
      endDate: range?.endDate,
      source: range?.source,
      isReady: !!range,
      label: range
        ? `${dayjs(range.startDate).format('DD/MM')} – ${dayjs(range.endDate).format('DD/MM/YYYY')}`
        : '',
    }),
    [month, range],
  )
}
