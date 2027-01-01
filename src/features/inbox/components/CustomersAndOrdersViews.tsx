/**
 * @file src/features/inbox/components/CustomersAndOrdersViews.tsx
 * @description Customers Directory (screenshot 09) and Unified Orders Management (screenshot 12).
 */

import { useMemo, useState } from 'react';
import {
  Download,
  Plus,
  Search,
  ShoppingBag,
  Store,
  Trash2,
} from 'lucide-react';
import { cn } from '../../../utils/cn';
import { useWorkspaceStore } from '../../../store/useWorkspaceStore';
import { resolveEffectiveLocale } from '../../onboarding/onboardingLogic';
import {
  computeCustomerCompletionPercent,
  filterInboxCustomers,
  filterInboxOrders,
  formatCurrency,
  formatInboxTime,
  ORDER_STATUS_META,
  resolveCustomerAvatar,
} from '../inboxLogic';
import type {
  ConnectedStore,
  InboxCustomer,
  InboxOrder,
  OrderStatus,
} from '../types';
import { CustomerAvatar } from './InboxPrimitives';

/** Locale-aware strings: the inbox module is bilingual, so every label follows the workspace. */
function useIsAr(): boolean {
  return (
    useWorkspaceStore((state) =>
      resolveEffectiveLocale(
        state.preferredLanguage,
        typeof navigator !== 'undefined' ? navigator.language : 'ar'
      )
    ) === 'ar'
  );
}

/* =========================================================================
 * 1. Customers Directory View (screenshot 09)
 * ========================================================================= */
export function CustomersDirectoryView({
  customers,
  orders,
  onSelectCustomer,
  onOpenAddCustomer,
}: {
  customers: InboxCustomer[];
  orders: InboxOrder[];
  onSelectCustomer: (customerId: string) => void;
  onOpenAddCustomer: () => void;
}) {
  const [query, setQuery] = useState('');
  const isAr = useIsAr();

  const filtered = useMemo(
    () => filterInboxCustomers(customers, query),
    [customers, query]
  );

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(customers, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'zinok-customers.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1040px] space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-[var(--ink-primary)]">
              {isAr ? 'دليل العملاء' : 'Customers directory'}
            </h1>
            <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
              {isAr
                ? 'ملف موحد لكل عميل يجمع القنوات والطلبات والعناوين والملاحظات.'
                : 'One profile per customer, gathering channels, orders, addresses and notes.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exportJson}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isAr ? 'تصدير JSON' : 'Export JSON'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenAddCustomer}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-4 text-sm font-medium text-white hover:bg-[var(--theme-accent-hover)]"
            >
              <Plus className="h-4 w-4" />
              <span>{isAr ? 'إضافة عميل' : 'Add customer'}</span>
            </button>
          </div>
        </header>

        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isAr
                ? 'ابحث بالاسم أو الهاتف أو البريد أو الوسوم...'
                : 'Search by name, phone, email or tag...'
            }
            className="h-9.5 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] ps-9 pe-3 text-md focus:border-[var(--theme-accent)] focus:outline-none"
          />
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
          <table className="w-full min-w-[640px] text-md">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--surface-sidebar)]/65 text-sm text-[var(--ink-muted)]">
                <th className="px-4 py-3 text-start font-medium">{isAr ? 'العميل' : 'Customer'}</th>
                <th className="px-4 py-3 text-start font-medium">{isAr ? 'التواصل' : 'Contact'}</th>
                <th className="px-4 py-3 text-start font-medium">{isAr ? 'المدينة' : 'City'}</th>
                <th className="px-4 py-3 text-start font-medium">{isAr ? 'الطلبات' : 'Orders'}</th>
                <th className="px-4 py-3 text-start font-medium">{isAr ? 'القيمة' : 'Value'}</th>
                <th className="px-4 py-3 text-end font-medium">
                  {isAr ? 'الاكتمال' : 'Completion'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]/70">
              {filtered.map((customer) => {
                const cOrders = orders.filter((o) => o.customerId === customer.id);
                const cVal = cOrders.reduce((s, o) => s + o.totalAmount, 0);
                const completion = computeCustomerCompletionPercent(customer);
                const resolvedAvatar = resolveCustomerAvatar(customer);
                return (
                  <tr
                    key={customer.id}
                    onClick={() => onSelectCustomer(customer.id)}
                    className="cursor-pointer transition hover:bg-[var(--surface-hover)]"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <CustomerAvatar
                          name={customer.name}
                          color={customer.avatarColor}
                          size="sm"
                          avatarUrl={resolvedAvatar.avatarUrl}
                          sourceChannel={resolvedAvatar.sourceChannel}
                          showChannelBadge
                        />
                        <div className="font-semibold text-[var(--ink-primary)]">{customer.name}</div>
                      </div>
                    </td>
                    <td dir="ltr" className="px-4 py-3 text-start text-[var(--ink-secondary)] tabular-nums">
                      {customer.phone || customer.email || '—'}
                    </td>
                    <td className="px-4 py-3 text-[var(--ink-secondary)]">{customer.city || '—'}</td>
                    <td className="px-4 py-3 font-medium tabular-nums">{cOrders.length}</td>
                    <td className="px-4 py-3 text-start font-medium tabular-nums">
                      {formatCurrency(cVal)}
                    </td>
                    <td dir="ltr" className="px-4 py-3 text-end font-semibold text-[var(--theme-accent)] tabular-nums">
                      {completion}%
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[var(--ink-muted)]">
                    {isAr ? 'لا توجد نتائج مطابقة للبحث.' : 'No results match your search.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
 * 2. Unified Orders Management View (screenshots 08 & 12)
 * ========================================================================= */
export function OrdersManagementView({
  orders,
  customers,
  stores,
  scopedCustomerId,
  onClearCustomerScope,
  onOpenPlaceOrder,
  onUpdateStatus,
  onDeleteOrder,
}: {
  orders: InboxOrder[];
  customers: InboxCustomer[];
  stores: ConnectedStore[];
  scopedCustomerId: string | null;
  onClearCustomerScope: () => void;
  onOpenPlaceOrder: () => void;
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
  onDeleteOrder: (orderId: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [storeFilter, setStoreFilter] = useState<'all' | 'direct' | string>('all');
  const isAr = useIsAr();

  const scopedCustomer = scopedCustomerId
    ? customers.find((c) => c.id === scopedCustomerId) ?? null
    : null;

  const filtered = useMemo(
    () =>
      filterInboxOrders(orders, customers, {
        status: statusFilter,
        customerId: scopedCustomerId,
        storeId: storeFilter,
      }),
    [orders, customers, statusFilter, scopedCustomerId, storeFilter]
  );

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1040px] space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-[var(--ink-primary)]">
              {isAr ? 'إدارة الطلبات' : 'Orders management'}
            </h1>
            <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
              {isAr ? 'عرض موحد لجميع طلبات العملاء مع إمكانية اختيار المتجر المربوط وتحديث الحالة فوراً.' : 'One view of every customer order, with store filtering and instant status updates.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={storeFilter}
              onChange={(e) => setStoreFilter(e.target.value)}
              aria-label={isAr ? 'تصفية حسب المتجر' : 'Filter by store'}
              className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-sm"
            >
              <option value="all">{isAr ? 'كل المتاجر' : 'All stores'}</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
              <option value="direct">{isAr ? 'طلبات مباشرة' : 'Direct orders'}</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
              aria-label={isAr ? 'تصفية حسب الحالة' : 'Filter by status'}
              className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-sm"
            >
              <option value="all">{isAr ? 'الكل' : 'All'}</option>
              {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((st) => (
                <option key={st} value={st}>
                  {isAr ? ORDER_STATUS_META[st].labelAr : ORDER_STATUS_META[st].labelEn}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onOpenPlaceOrder}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-4 text-sm font-medium text-white hover:bg-[var(--theme-accent-hover)]"
            >
              <Plus className="h-4 w-4" />
              <span>{isAr ? 'طلب جديد' : 'New order'}</span>
            </button>
          </div>
        </header>

        {/* Scoped banner matching screenshot 08 */}
        {scopedCustomer && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--theme-accent)]/25 bg-[var(--theme-accent)]/6 px-4 py-2.5 text-sm">
            <span className="font-medium text-[#c24d00] dark:text-orange-300">
              {isAr ? 'طلبات العميل الحالي فقط' : 'Orders for the current customer only'} ({scopedCustomer.name})
            </span>
            <button
              type="button"
              onClick={onClearCustomerScope}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-1 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]"
            >
              {isAr ? 'عرض كل الطلبات' : 'Show all orders'}
            </button>
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="flex min-h-[45vh] flex-col items-center justify-center text-center">
            <ShoppingBag className="mb-3 h-10 w-10 text-[var(--ink-muted)]/60" strokeWidth={1.6} />
            <h2 className="text-xl font-bold text-[var(--ink-primary)]">{isAr ? 'لا توجد طلبات مسجلة' : 'No orders yet'}</h2>
            <p className="mt-1 text-md text-[var(--ink-muted)]">
              {isAr ? 'أضف الطلبات من داخل الملف الموحد لأي عميل أو عبر زر «طلب جديد» أعلاه.' : 'Add orders from any customer profile, or with the New order button above.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((ord) => {
              const cust = customers.find((c) => c.id === ord.customerId);
              const meta = ORDER_STATUS_META[ord.status];
              return (
                <div
                  key={ord.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span dir="ltr" className="font-mono text-md font-bold text-[var(--ink-primary)]">
                        {ord.orderNumber}
                      </span>
                      <span className={cn('rounded-md px-2 py-0.5 text-xs font-medium', meta.badgeClass)}>
                        {meta.labelAr}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-[var(--surface-active)] px-2 py-0.5 text-xs text-[var(--ink-secondary)]">
                        <Store className="h-3 w-3" />
                        <span>{ord.storeName}</span>
                      </span>
                    </div>
                    <div className="text-md font-medium text-[var(--ink-primary)]">
                      {ord.productName}{' '}
                      {ord.variant && (
                        <span className="text-sm text-[var(--ink-muted)]">· {ord.variant}</span>
                      )}{' '}
                      <span className="text-sm text-[var(--ink-muted)]">× {ord.quantity}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ink-muted)]">
                      <span>{isAr ? 'العميل' : 'Customer'}: {cust?.name ?? '—'}</span>
                      {ord.shippingCity && <span>{isAr ? 'المدينة' : 'City'}: {ord.shippingCity}</span>}
                      {ord.trackingNumber && (
                        <span dir="ltr" className="font-mono">
                          #{ord.trackingNumber}
                        </span>
                      )}
                      <span>{formatInboxTime(ord.createdAt)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="font-display text-lg font-bold text-[var(--ink-primary)] tabular-nums">
                      {formatCurrency(ord.totalAmount, ord.currency)}
                    </div>
                    <select
                      value={ord.status}
                      onChange={(e) => onUpdateStatus(ord.id, e.target.value as OrderStatus)}
                      aria-label={isAr ? 'تحديث حالة الطلب' : 'Update order status'}
                      className="h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 text-sm"
                    >
                      {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((st) => (
                        <option key={st} value={st}>
                          {isAr ? ORDER_STATUS_META[st].labelAr : ORDER_STATUS_META[st].labelEn}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => onDeleteOrder(ord.id)}
                      aria-label={isAr ? 'حذف الطلب' : 'Delete order'}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/25 bg-rose-500/5 text-rose-600 hover:bg-rose-500/12"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
