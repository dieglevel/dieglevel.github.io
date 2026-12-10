import React from 'react'
import { useTranslation } from 'react-i18next'
import { Popconfirm } from 'antd'
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons'

interface TransactionHeaderProps {
  isMobile: boolean
  filteredCount: number
  totalCount: number
  selectedCount: number
  isDeleting?: boolean
  onDeleteSelected: () => void
  onOpenAddModal: () => void
}

export const TransactionHeader: React.FC<TransactionHeaderProps> = ({
  isMobile,
  filteredCount,
  totalCount,
  selectedCount,
  isDeleting = false,
  onDeleteSelected,
  onOpenAddModal,
}) => {
  const { t } = useTranslation('finance')

  return (
    <header className="tx-header">
      <div>
        <h1>{t('transaction.title')}</h1>
        <p>
          {t('transaction.shownCount', {
            shown: filteredCount,
            total: totalCount,
          })}
        </p>
      </div>
      <div className="tx-header-actions">
        {selectedCount > 0 && (
          <Popconfirm
            title={t('transaction.deleteSelectedTitle', {
              count: selectedCount,
            })}
            description={t('transaction.deleteSelectedDescription')}
            onConfirm={onDeleteSelected}
            okText={t('common.delete')}
            cancelText={t('common.cancel')}
            okButtonProps={{ danger: true, loading: isDeleting }}
          >
            <button
              type="button"
              className="tx-btn danger"
              disabled={isDeleting}
            >
              <DeleteOutlined /> {t('common.delete')} ({selectedCount})
            </button>
          </Popconfirm>
        )}
        {!isMobile && (
          <button type="button" className="tx-btn" onClick={onOpenAddModal}>
            <PlusOutlined /> {t('transaction.create')}
          </button>
        )}
      </div>
    </header>
  )
}
