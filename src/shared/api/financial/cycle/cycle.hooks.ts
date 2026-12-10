import { cycleKeys } from './cycle.keys'
import type { IFinance_CycleRange } from './cycle.type'
import type { ApiBaseResponse } from '@/shared/types/base-response'
import { useQueryGet } from '@/shared/lib/api/mutation/useQueryGet'
import {
  useMutationDelete,
  useMutationPost,
  useMutationPut,
} from '@/shared/lib/api/mutation/useMutation'
import { dashboardKeys } from '@/shared/api/financial/dashboard/dashboard.keys'
import { categoryKeys } from '@/shared/api/financial/category/category.keys'

/** Kỳ đang diễn ra (theo giờ VN trên server). */
export const useGetFinance_Cycle_Current = (enabled = true) =>
  useQueryGet<ApiBaseResponse<IFinance_CycleRange>, '/financial-cycle/current'>(
    {
      endPoint: '/financial-cycle/current',
      queryKey: cycleKeys.current(),
      options: { enabled },
    },
  )

/** Khoảng ngày của kỳ tháng `month` (YYYY-MM). */
export const useGetFinance_Cycle_Range = (month: string | undefined) =>
  useQueryGet<
    ApiBaseResponse<IFinance_CycleRange>,
    '/financial-cycle/range/:month',
    { month: string }
  >({
    endPoint: '/financial-cycle/range/:month',
    pathParams: { month: month ?? '' },
    queryKey: cycleKeys.range(month ?? ''),
    options: { enabled: !!month },
  })

/** Các kỳ gần đây, mới nhất trước. */
export const useGetFinance_Cycle_List = () =>
  useQueryGet<
    ApiBaseResponse<Array<IFinance_CycleRange>>,
    '/financial-cycle/list'
  >({
    endPoint: '/financial-cycle/list',
    queryKey: cycleKeys.list(),
  })

// Đổi ngày bắt đầu kỳ → dashboard & budget danh mục (tính trên server) cũng đổi
const affectedKeys = [cycleKeys.all, dashboardKeys.all, categoryKeys.all]

export const useMutationFinance_Cycle = () => {
  const mCycle_Upsert = useMutationPut<
    IFinance_CycleRange,
    { startDate: string },
    'financial-cycle/:month',
    { month: string }
  >({
    endPoint: 'financial-cycle/:month',
    queryKey: affectedKeys,
  })

  const mCycle_Reset = useMutationDelete<
    IFinance_CycleRange,
    void,
    'financial-cycle/:month',
    { month: string }
  >({
    endPoint: 'financial-cycle/:month',
    queryKey: affectedKeys,
  })

  const mCycle_StartToday = useMutationPost<
    IFinance_CycleRange,
    void,
    'financial-cycle/start-today'
  >({
    endPoint: 'financial-cycle/start-today',
    queryKey: affectedKeys,
  })

  return { mCycle_Upsert, mCycle_Reset, mCycle_StartToday }
}
