import React from 'react'
import {
  App,
  Button,
  Card,
  DatePicker,
  List,
  Popconfirm,
  Space,
  Tag,
  Tooltip,
  Typography,
} from 'antd'
import { useTranslation } from 'react-i18next'
import {
  CalendarOutlined,
  PlayCircleOutlined,
  UndoOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { isAxiosError } from 'axios'
import type {
  FinanceCycleSource,
  IFinance_CycleRange,
} from '@/shared/api/financial/cycle/cycle.type'
import {
  useGetFinance_Cycle_List,
  useMutationFinance_Cycle,
} from '@/shared/api/financial/cycle/cycle.hooks'

const { Text } = Typography

const SOURCE_COLOR: Record<FinanceCycleSource, string> = {
  MANUAL: 'blue',
  DETECTED: 'gold',
  DEFAULT: 'default',
}

const errorMessage = (error: unknown, fallback: string) => {
  if (isAxiosError<{ message?: string | Array<string> }>(error)) {
    const msg = error.response?.data.message
    if (Array.isArray(msg)) return msg.join(', ')
    if (msg) return msg
  }
  return fallback
}

/**
 * Ngày bắt đầu của từng kỳ chi tiêu. Kỳ kết thúc vào ngày trước khi kỳ sau
 * bắt đầu; kỳ chưa nhập tay dùng "Ngày bắt đầu chu kỳ" mặc định ở trên.
 */
export const SettingsCycles: React.FC = () => {
  const { t } = useTranslation('settings')
  const { message } = App.useApp()
  const { data, isFetching } = useGetFinance_Cycle_List()
  const { mCycle_Upsert, mCycle_Reset, mCycle_StartToday } =
    useMutationFinance_Cycle()
  const cycles = data?.data ?? []
  const today = dayjs().format('YYYY-MM-DD')
  const current = cycles.find((c) => c.startDate <= today && today <= c.endDate)

  const onError = (error: unknown) =>
    message.error(errorMessage(error, t('cycles.saveError')))

  const handleStartToday = () =>
    mCycle_StartToday.mutate(
      {},
      {
        onSuccess: () => message.success(t('cycles.startTodaySuccess')),
        onError,
      },
    )

  const handleChange = (cycle: IFinance_CycleRange, value: dayjs.Dayjs) =>
    mCycle_Upsert.mutate(
      {
        pathParams: { month: cycle.month },
        body: { startDate: value.format('YYYY-MM-DD') },
      },
      { onError },
    )

  const handleReset = (cycle: IFinance_CycleRange) =>
    mCycle_Reset.mutate({ pathParams: { month: cycle.month } }, { onError })

  return (
    <Card
      title={
        <Space>
          <CalendarOutlined style={{ color: '#fa8c16' }} />
          <span>{t('cycles.title')}</span>
        </Space>
      }
      extra={
        <Popconfirm
          title={t('cycles.startTodayConfirm', {
            date: dayjs().format('DD/MM/YYYY'),
          })}
          description={t('cycles.startTodayDescription')}
          onConfirm={handleStartToday}
          okButtonProps={{ loading: mCycle_StartToday.isPending }}
        >
          <Button type="primary" icon={<PlayCircleOutlined />}>
            {t('cycles.startToday')}
          </Button>
        </Popconfirm>
      }
    >
      <Text type="secondary">{t('cycles.description')}</Text>
      <List
        loading={isFetching}
        dataSource={cycles}
        rowKey="month"
        renderItem={(cycle) => {
          const isCurrent = cycle.month === current?.month
          return (
            <List.Item
              extra={
                <Space>
                  <DatePicker
                    value={dayjs(cycle.startDate)}
                    format="DD/MM/YYYY"
                    allowClear={false}
                    // Kỳ tháng M chỉ bắt đầu trong khoảng tháng M-1 .. M+1
                    minDate={dayjs(`${cycle.month}-01`).subtract(1, 'month')}
                    maxDate={dayjs(`${cycle.month}-01`)
                      .add(1, 'month')
                      .endOf('month')}
                    onChange={(value) => value && handleChange(cycle, value)}
                    style={{ width: 140 }}
                  />
                  <Tooltip title={t('cycles.reset')}>
                    <Button
                      icon={<UndoOutlined />}
                      disabled={cycle.source === 'DEFAULT'}
                      aria-label={t('cycles.reset')}
                      onClick={() => handleReset(cycle)}
                    />
                  </Tooltip>
                </Space>
              }
            >
              <List.Item.Meta
                title={
                  <Space size={8}>
                    <span>
                      {t('cycles.monthLabel', {
                        month: dayjs(`${cycle.month}-01`).format('MM/YYYY'),
                      })}
                    </span>
                    {isCurrent && (
                      <Tag color="green">{t('cycles.current')}</Tag>
                    )}
                    <Tag color={SOURCE_COLOR[cycle.source]}>
                      {t(`cycles.source.${cycle.source}`)}
                    </Tag>
                  </Space>
                }
                description={
                  <Text type="secondary">
                    {dayjs(cycle.startDate).format('DD/MM/YYYY')} –{' '}
                    {dayjs(cycle.endDate).format('DD/MM/YYYY')} (
                    {t('cycles.days', {
                      count:
                        dayjs(cycle.endDate).diff(cycle.startDate, 'day') + 1,
                    })}
                    )
                  </Text>
                }
              />
            </List.Item>
          )
        }}
      />
    </Card>
  )
}
