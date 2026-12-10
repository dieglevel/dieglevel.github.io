import React, { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { App, FloatButton, Grid } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import { useRouter } from '@tanstack/react-router'
import dayjs from 'dayjs'
import { useSettingStore } from '../_store/setting.store'
import { TransactionModal } from './_components/TransactionModal'
import { TransactionDetail } from './_components/TransactionDetail'
import { TransactionList, isUncategorized } from './_components/TransactionList'
import { TransactionHeader } from './_components/TransactionHeader'
import { TransactionTotals } from './_components/TransactionTotals'
import { TransactionToolbar } from './_components/TransactionToolbar'
import { TransactionFilterModal } from './_components/TransactionFilterModal'
import { TransactionUpsertDrawer } from './_components/TransactionUpsertDrawer'
import type { TransactionUpsertTarget } from './_components/TransactionUpsertDrawer'
import type { TabsProps } from 'antd'
import './transaction-page.css'
import type { Dayjs } from 'dayjs'
import type { IFinance_Category } from '@/shared/api/financial/category/category.type'
import type { IFinance_Wallet } from '@/shared/api/financial/wallet/wallet.type'
import { getCycleMonth, getCycleRange } from '@/shared/utils/helper/cycle'

import {
  FINANCIAL_TRANSACTION_TYPE,
  FinancialTransactionTypeHelper,
} from '@/shared/api/financial/transaction/transaction.enum'
import {
  FINANCIAL_TRANSACTION_STATUS,
  FinancialTransactionStatusHelper,
} from '@/shared/api/financial/wallet/wallet.enum'
import { useGetFinance_Transaction_List } from '@/shared/api/financial/transaction/useGetFinance_Transaction_List'
import { useMutationTransaction } from '@/shared/api/financial/transaction/transaction.mutation'
import { generateIdempotencyKey } from '@/shared/lib/idempotency/idempotencyKey'

const { useBreakpoint } = Grid

type ActiveTab =
  | 'all'
  | FINANCIAL_TRANSACTION_TYPE
  | FINANCIAL_TRANSACTION_STATUS

export function Transactions() {
  const { t } = useTranslation('finance')
  const screens = useBreakpoint()
  const router = useRouter()
  const isMobile = !screens.md
  const { message } = App.useApp()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const { mTransaction_Delete, mTransaction_DeleteMany } =
    useMutationTransaction()

  const [activeTab, setActiveTab] = useState<ActiveTab>('all')

  // State Bộ lọc & Tìm kiếm
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<
    'all' | FINANCIAL_TRANSACTION_TYPE
  >('all')
  const [walletFilter, setWalletFilter] = useState<number | 'all'>('all')
  const [catFilter, setCatFilter] = useState<number | 'all'>('all')
  const [statusFilter, setStatusFilter] = useState('all')

  // State UI Controls
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [upsertTarget, setUpsertTarget] =
    useState<TransactionUpsertTarget | null>(null)
  const [selectedKeys, setSelectedKeys] = useState<Array<React.Key>>([])
  const [viewTransactionId, setViewTransactionId] = useState<number | null>(
    null,
  )

  const tabsData: TabsProps['items'] = [
    { key: 'all', label: t('transaction.all') },
    ...FinancialTransactionTypeHelper.getOptions().map((option) => ({
      key: option.value,
      label:
        option.value === FINANCIAL_TRANSACTION_TYPE.INCOME
          ? t('transaction.income')
          : option.value === FINANCIAL_TRANSACTION_TYPE.EXPENSE
            ? t('transaction.expense')
            : option.value === FINANCIAL_TRANSACTION_TYPE.REFUND
              ? t('transaction.refund')
              : option.value === FINANCIAL_TRANSACTION_TYPE.ADJUSTMENT
                ? t('transaction.adjustment')
                : t('transaction.transfer'),
    })),
    ...FinancialTransactionStatusHelper.getOptions().map((option) => ({
      key: option.value,
      label:
        option.value === FINANCIAL_TRANSACTION_STATUS.COMPLETED
          ? t('transaction.completed')
          : option.value === FINANCIAL_TRANSACTION_STATUS.PENDING
            ? t('transaction.pending')
            : t('transaction.failed'),
    })),
  ]

  const isType = (value: ActiveTab): value is FINANCIAL_TRANSACTION_TYPE =>
    Object.values(FINANCIAL_TRANSACTION_TYPE).includes(
      value as FINANCIAL_TRANSACTION_TYPE,
    )

  const isStatus = (value: ActiveTab): value is FINANCIAL_TRANSACTION_STATUS =>
    Object.values(FINANCIAL_TRANSACTION_STATUS).includes(
      value as FINANCIAL_TRANSACTION_STATUS,
    )

  // Kỳ chi tiêu (theo cycleStartDate): danh sách và tổng Thu/Chi đều theo kỳ
  const cycleStartDate = useSettingStore(
    (state) => state.setting?.cycleStartDate ?? 1,
  )
  const [pickedMonth, setPickedMonth] = useState<Dayjs | null>(null)
  const cycleMonth = useMemo(
    () => pickedMonth ?? getCycleMonth(cycleStartDate),
    [pickedMonth, cycleStartDate],
  )
  const cycleRange = useMemo(
    () => getCycleRange(cycleMonth, cycleStartDate),
    [cycleMonth, cycleStartDate],
  )
  const cycleLabel = `${dayjs(cycleRange.startDate).format('DD/MM')} – ${dayjs(
    cycleRange.endDate,
  ).format('DD/MM/YYYY')}`

  const { data: dataTransaction, isFetching } = useGetFinance_Transaction_List({
    queryParams: {
      fromDate: cycleRange.startDate,
      toDate: cycleRange.endDate,
      page,
      limit: pageSize,
      type: isType(activeTab) ? activeTab : undefined,
      status: isStatus(activeTab) ? activeTab : undefined,
      walletId: walletFilter === 'all' ? undefined : walletFilter,
    },
  })

  const transactions = dataTransaction?.data.data || []
  const totalCount = dataTransaction?.data.meta.total || 0

  // Đổi bộ lọc / kỳ → về trang 1 và bỏ chọn
  useEffect(() => {
    setPage(1)
    setSelectedKeys([])
  }, [activeTab, walletFilter, cycleRange.startDate, cycleRange.endDate])

  // Xóa hết giao dịch ở trang cuối → lùi về trang hợp lệ cuối cùng
  useEffect(() => {
    if (!dataTransaction || isFetching) return
    const lastPage = Math.max(1, Math.ceil(totalCount / pageSize))
    if (page > lastPage) setPage(lastPage)
  }, [dataTransaction, isFetching, totalCount, pageSize, page])
  const uncategorizedCount = transactions.filter(isUncategorized).length

  // Options Select
  const walletOptions = useMemo(() => {
    const map = new Map<number, IFinance_Wallet>()
    transactions.forEach((transaction) => {
      if (transaction.wallet?.id)
        map.set(transaction.wallet.id, transaction.wallet)
    })
    return Array.from(map.values()).map((w) => ({ value: w.id, label: w.name }))
  }, [transactions])

  const categoryOptions = useMemo(() => {
    const map = new Map<number, IFinance_Category>()
    transactions.forEach((transaction) => {
      transaction.financialTransactionItems?.forEach((item) => {
        if (item.category?.id) map.set(item.category.id, item.category)
      })
    })
    return Array.from(map.values()).map((c) => ({ value: c.id, label: c.name }))
  }, [transactions])

  // Count active filter
  const activeFilterCount = useMemo(() => {
    let count = 0
    if (typeFilter !== 'all') count++
    if (walletFilter !== 'all') count++
    if (catFilter !== 'all') count++
    if (statusFilter !== 'all') count++
    return count
  }, [typeFilter, walletFilter, catFilter, statusFilter])

  const handleResetFilter = () => {
    setTypeFilter('all')
    setWalletFilter('all')
    setCatFilter('all')
    setStatusFilter('all')
  }

  const handleViewDetail = (transaction: { id: number }) => {
    setViewTransactionId(transaction.id)
  }

  const handleDeleteTransaction = (transactionId: number) => {
    // Each delete is a distinct action → needs its own key. Reusing one key
    // makes the BE replay the cached response of the first delete.
    const idempotencyKey = generateIdempotencyKey()

    mTransaction_Delete.mutate(
      { pathParams: { id: transactionId }, idempotencyKey: idempotencyKey },
      {
        onSuccess: () => {
          // Refetch the transaction list after deletion
          router.navigate({ to: '/financial/transaction' })
        },
      },
    )
  }

  const handleDeleteSelected = () => {
    const ids = selectedKeys.map(Number)
    if (ids.length === 0) return

    mTransaction_DeleteMany.mutate(
      { body: { ids }, idempotencyKey: generateIdempotencyKey() },
      {
        onSuccess: () => {
          message.success(
            t('transaction.deleteSelectedSuccess', { count: ids.length }),
          )
          setSelectedKeys([])
        },
      },
    )
  }

  const openCreateDrawer = () => {
    setUpsertTarget({ mode: 'create' })
  }

  const handleEditTransaction = (transaction: { id: number }) => {
    setUpsertTarget({ mode: 'update', transactionId: transaction.id })
  }

  return (
    <div className="transaction-page">
      {/* 1. Header Section */}
      <TransactionHeader
        isMobile={isMobile}
        filteredCount={transactions.length}
        totalCount={totalCount}
        selectedCount={selectedKeys.length}
        isDeleting={mTransaction_DeleteMany.isPending}
        onDeleteSelected={handleDeleteSelected}
        onOpenAddModal={openCreateDrawer}
      />

      {/* 2. Totals */}
      <TransactionTotals
        totalExpense={dataTransaction?.data.totalExpense}
        totalIncome={dataTransaction?.data.totalIncome}
        uncategorizedCount={uncategorizedCount}
      />

      {/* 3. Tabs, Search & Active Filters */}
      <TransactionToolbar
        tabs={tabsData.map((tab) => ({
          key: String(tab.key),
          label: tab.label,
        }))}
        activeTab={activeTab}
        onTabChange={(activeKey) => {
          setActiveTab(
            activeKey as
              | 'all'
              | FINANCIAL_TRANSACTION_TYPE
              | FINANCIAL_TRANSACTION_STATUS,
          )
        }}
        search={search}
        onSearchChange={setSearch}
        activeFilterCount={activeFilterCount}
        onOpenFilterModal={() => setIsFilterModalOpen(true)}
        typeFilter={typeFilter}
        walletFilter={walletFilter}
        setWalletFilter={setWalletFilter}
        catFilter={catFilter}
        statusFilter={statusFilter}
        walletOptions={walletOptions}
        categoryOptions={categoryOptions}
        onClearType={() => setTypeFilter('all')}
        onClearCat={() => setCatFilter('all')}
        onClearStatus={() => setStatusFilter('all')}
        onResetAll={handleResetFilter}
        cycleMonth={cycleMonth}
        onCycleMonthChange={setPickedMonth}
        cycleLabel={cycleLabel}
      />

      {/* 4. Transactions grouped by day */}
      <TransactionList
        isFetching={isFetching}
        dataSource={transactions}
        isMobile={isMobile}
        selectedKeys={selectedKeys}
        onSelectChange={setSelectedKeys}
        onViewDetail={handleViewDetail}
        pagination={{ current: page, pageSize, total: totalCount }}
        onPageChange={(newPage, newPageSize) => {
          if (newPageSize !== pageSize) {
            setPageSize(newPageSize)
            setPage(1)
          } else {
            setPage(newPage)
          }
          setSelectedKeys([])
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        onDelete={handleDeleteTransaction}
        onEdit={handleEditTransaction}
      />

      {/* Create / Update Drawer */}
      <TransactionUpsertDrawer
        target={upsertTarget}
        onClose={() => setUpsertTarget(null)}
      />

      {/* 5. Filter Modal */}
      <TransactionFilterModal
        open={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        activeFilterCount={activeFilterCount}
        typeFilter={typeFilter}
        setTypeFilter={setTypeFilter}
        walletFilter={walletFilter}
        setWalletFilter={setWalletFilter}
        catFilter={catFilter}
        setCatFilter={setCatFilter}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        walletOptions={walletOptions}
        categoryOptions={categoryOptions}
        onResetFilter={handleResetFilter}
      />

      {/* 6. View Detail Modal */}
      <TransactionDetail
        viewTransaction={viewTransactionId}
        setViewTransaction={setViewTransactionId}
      />

      {/* 7. Add Modal */}
      {showAdd && (
        <TransactionModal open={showAdd} onClose={() => setShowAdd(false)} />
      )}

      {/* 8. Floating Action Button (Mobile) */}
      {isMobile && (
        <FloatButton
          type="primary"
          icon={<PlusOutlined />}
          onClick={openCreateDrawer}
          style={{ right: 24, bottom: 24 }}
        />
      )}
    </div>
  )
}
