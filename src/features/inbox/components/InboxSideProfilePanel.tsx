/**
 * @file src/features/inbox/components/InboxSideProfilePanel.tsx
 * @description Full-featured Customer Profile rendered inside the resizable side drawer beside the
 * active chat so employees can place & manage orders, edit identity, manage saved addresses,
 * link channels, toggle preferences, add custom fields, and edit internal notes without leaving chat.
 */

import { useState } from 'react';
import {
  Check,
  Clock,
  ExternalLink,
  Link2,
  MapPin,
  MessageSquare,
  Package,
  Pencil,
  Plus,
  SlidersHorizontal,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { cn } from '../../../utils/cn';
import { useInboxIsArabic } from '../useInboxLocale';
import {
  computeCustomerCompletionPercent,
  formatCurrency,
  formatInboxTime,
  getChannelMeta,
  INBOX_CHANNELS,
  ORDER_STATUS_META,
  resolveCustomerAvatar,
} from '../inboxLogic';
import type {
  InboxChannelId,
  InboxConversation,
  InboxCustomer,
  InboxOrder,
  OrderStatus,
} from '../types';
import { ChannelBadge, CustomerAvatar } from './InboxPrimitives';

type SideProfileSection = 'all' | 'orders' | 'identity' | 'addresses' | 'notes';

interface InboxSideProfilePanelProps {
  customer: InboxCustomer;
  orders: InboxOrder[];
  conversations: InboxConversation[];
  activeConversationId?: string | null;
  onOpenFullProfile: () => void;
  onOpenPlaceOrder: () => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onDeleteOrder: (orderId: string) => void;
  onUpdateCustomer: (partial: Partial<InboxCustomer>) => void;
  onAddNote: (content: string) => void;
  onUpdateNote: (noteId: string, content: string) => void;
  onDeleteNote: (noteId: string) => void;
  onAddCustomField: (field: { label: string; type: 'text' | 'number' | 'date'; value: string }) => void;
  onDeleteCustomField: (fieldId: string) => void;
  onLinkChannel: (channel: InboxChannelId, handle: string) => void;
  onAddAddress: (addr: { label: string; street: string; city: string; isDefault: boolean }) => void;
  onDeleteAddress: (addrId: string) => void;
  onTogglePreference: (key: keyof InboxCustomer['preferences']) => void;
  onOpenConversation: (conversationId: string) => void;
}

export function InboxSideProfilePanel({
  customer,
  orders,
  conversations,
  activeConversationId,
  onOpenFullProfile,
  onOpenPlaceOrder,
  onUpdateOrderStatus,
  onDeleteOrder,
  onUpdateCustomer,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onAddCustomField,
  onDeleteCustomField,
  onLinkChannel,
  onAddAddress,
  onDeleteAddress,
  onTogglePreference,
  onOpenConversation,
}: InboxSideProfilePanelProps) {
  const isAr = useInboxIsArabic();
  const [sectionTab, setSectionTab] = useState<SideProfileSection>('all');

  // Notes state
  const [noteDraft, setNoteDraft] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');

  // Identity editing state
  const [editingIdentity, setEditingIdentity] = useState(false);
  const [name, setName] = useState(customer.name);
  const [phone, setPhone] = useState(customer.phone);
  const [email, setEmail] = useState(customer.email);
  const [city, setCity] = useState(customer.city);
  const [country, setCountry] = useState(customer.country);

  // Addresses state
  const [addingAddress, setAddingAddress] = useState(false);
  const [addrLabel, setAddrLabel] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');

  // Channels state
  const [linkingChannel, setLinkingChannel] = useState(false);
  const [chType, setChType] = useState<InboxChannelId>('whatsapp');
  const [chHandle, setChHandle] = useState('');

  // Custom fields state
  const [addingField, setAddingField] = useState(false);
  const [cfLabel, setCfLabel] = useState('');
  const [cfType, setCfType] = useState<'text' | 'number' | 'date'>('text');
  const [cfValue, setCfValue] = useState('');

  const customerOrders = orders.filter((o) => o.customerId === customer.id);
  const openOrdersCount = customerOrders.filter(
    (o) => o.status === 'pending' || o.status === 'processing' || o.status === 'shipped'
  ).length;
  const totalValue = customerOrders.reduce((s, o) => s + o.totalAmount, 0);
  const linkedConvs = conversations.filter((c) => c.customerId === customer.id);
  const completion = computeCustomerCompletionPercent(customer);
  const avatarMeta = resolveCustomerAvatar(customer);
  const avatarSourceMeta = avatarMeta.sourceChannel
    ? getChannelMeta(avatarMeta.sourceChannel)
    : null;

  const startEditNote = (noteId: string, currentText: string) => {
    setEditingNoteId(noteId);
    setEditingNoteText(currentText);
  };

  const saveEditNote = () => {
    if (!editingNoteId || !editingNoteText.trim()) return;
    onUpdateNote(editingNoteId, editingNoteText.trim());
    setEditingNoteId(null);
    setEditingNoteText('');
  };

  const startEditIdentity = () => {
    setName(customer.name);
    setPhone(customer.phone);
    setEmail(customer.email);
    setCity(customer.city);
    setCountry(customer.country);
    setEditingIdentity(true);
  };

  const saveIdentity = () => {
    onUpdateCustomer({
      name: name.trim() || customer.name,
      phone: phone.trim(),
      email: email.trim(),
      city: city.trim(),
      country: country.trim(),
    });
    setEditingIdentity(false);
  };

  const showSection = (id: Exclude<SideProfileSection, 'all'>) =>
    sectionTab === 'all' || sectionTab === id;

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[var(--surface-sidebar)]/40 text-[var(--ink-primary)]">
      {/* Compact Sticky Sub-Tabs so employees can jump straight to Orders, Identity, Addresses, or Notes */}
      <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-[var(--border-hairline)] bg-[var(--surface-card)]/85 px-2.5 py-1.5">
        {(
          [
            ['all', isAr ? 'الكل' : 'All'],
            ['orders', `${isAr ? 'الطلبات' : 'Orders'} (${customerOrders.length})`],
            ['identity', isAr ? 'البيانات' : 'Details'],
            ['addresses', `${isAr ? 'العناوين' : 'Addresses'} (${customer.addresses.length})`],
            ['notes', `${isAr ? 'الملاحظات' : 'Notes'} (${customer.notes.length})`],
          ] as Array<[SideProfileSection, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSectionTab(id)}
            className={cn(
              'shrink-0 rounded-md px-2 py-1 text-xs font-medium transition whitespace-nowrap',
              sectionTab === id
                ? 'bg-[var(--theme-accent)]/12 text-[var(--theme-accent)]'
                : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Scrollable Full Profile Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Customer Header + Full KPI Strip */}
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <CustomerAvatar
                name={customer.name}
                color={customer.avatarColor}
                size="md"
                avatarUrl={avatarMeta.avatarUrl}
                sourceChannel={avatarMeta.sourceChannel}
                showChannelBadge
              />
              <div className="min-w-0">
                <div className="truncate text-md font-bold text-[var(--ink-primary)]">
                  {customer.name}
                </div>
                {customer.phone && (
                  <div dir="ltr" className="truncate text-xs text-[var(--ink-muted)] font-mono">
                    {customer.phone}
                  </div>
                )}
                {avatarSourceMeta && (
                  <div className="mt-0.5 text-2xs text-[var(--ink-muted)]">
                    {isAr ? 'صورة من' : 'Image from'}{' '}
                    {isAr ? avatarSourceMeta.labelAr : avatarSourceMeta.labelEn}{' '}
                    {isAr ? '(تلقائي)' : '(automatic)'}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenFullProfile}
              title={isAr ? 'فتح الملف في الشاشة الكاملة' : 'Open the profile full screen'}
              className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 text-2xs font-medium text-[var(--ink-secondary)] hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)]"
            >
              <ExternalLink className="h-3 w-3" />
              <span>{isAr ? 'ملء الشاشة' : 'Full screen'}</span>
            </button>
          </div>

          {/* 4-cell KPI row */}
          <div className="grid grid-cols-4 gap-1 text-center">
            <div className="rounded-lg bg-[var(--surface-sidebar)]/70 py-1.5 px-1">
              <div className="text-2xs text-[var(--ink-muted)]">{isAr ? 'الطلبات' : 'Orders'}</div>
              <div className="text-sm font-bold tabular-nums">{customerOrders.length}</div>
            </div>
            <div className="rounded-lg bg-[var(--surface-sidebar)]/70 py-1.5 px-1">
              <div className="text-2xs text-[var(--ink-muted)]">{isAr ? 'مفتوحة' : 'Open'}</div>
              <div className="text-sm font-bold tabular-nums">{openOrdersCount}</div>
            </div>
            <div className="rounded-lg bg-[var(--surface-sidebar)]/70 py-1.5 px-1">
              <div className="text-2xs text-[var(--ink-muted)]">{isAr ? 'القيمة' : 'Value'}</div>
              <div className="truncate text-2xs font-bold tabular-nums">
                {formatCurrency(totalValue)}
              </div>
            </div>
            <div className="rounded-lg bg-[var(--surface-sidebar)]/70 py-1.5 px-1">
              <div className="text-2xs text-[var(--ink-muted)]">{isAr ? 'الاكتمال' : 'Completion'}</div>
              <div className="text-sm font-bold text-[var(--theme-accent)] tabular-nums">
                <span dir="ltr">{completion}%</span>
              </div>
            </div>
          </div>

          <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--surface-active)]">
            <div
              className="h-full rounded-full bg-[var(--theme-accent)] transition-all duration-300"
              style={{ width: `${completion}%` }}
            />
          </div>

          {customer.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {customer.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-[var(--surface-sidebar)] px-1.5 py-0.5 text-2xs font-medium text-[var(--ink-secondary)]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Orders Section — Always high priority beside chat */}
        {showSection('orders') && (
          <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--ink-primary)]">
                <Package className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                <span>
                  {isAr ? 'سجل الطلبات' : 'Order history'} ({customerOrders.length})
                </span>
              </h3>
              <button
                type="button"
                onClick={onOpenPlaceOrder}
                className="inline-flex h-7 items-center gap-1 rounded-lg bg-[var(--theme-accent)] px-2.5 text-xs font-semibold text-white hover:bg-[var(--theme-accent-hover)]"
              >
                <Plus className="h-3 w-3" />
                <span>{isAr ? 'إضافة طلب' : 'Add order'}</span>
              </button>
            </div>

            {customerOrders.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--border-hairline)] py-4 px-2 text-center text-xs text-[var(--ink-muted)]">
                {isAr
                  ? 'لا توجد طلبات مسجلة بعد. اضغط «إضافة طلب» لاختيار المتجر والملء التلقائي من بيانات العميل.'
                  : 'No orders recorded yet. Use “Add order” to pick a store and autofill from the customer details.'}
              </div>
            ) : (
              <div className="space-y-2">
                {customerOrders.map((ord) => {
                  const meta = ORDER_STATUS_META[ord.status];
                  return (
                    <div
                      key={ord.id}
                      className="rounded-lg border border-[var(--border-hairline)] p-2.5 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span dir="ltr" className="font-mono font-semibold text-[var(--ink-primary)]">
                          {ord.orderNumber}
                        </span>
                        <div className="flex items-center gap-1">
                          <span className={cn('rounded px-1.5 py-0.5 text-2xs font-medium', meta.badgeClass)}>
                            {meta.labelAr}
                          </span>
                          <button
                            type="button"
                            onClick={() => onDeleteOrder(ord.id)}
                            title={isAr ? 'حذف الطلب' : 'Delete order'}
                            aria-label={isAr ? 'حذف الطلب' : 'Delete order'}
                            className="inline-flex h-5 w-5 items-center justify-center rounded text-[var(--ink-muted)] hover:bg-rose-500/12 hover:text-rose-600"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                      <div className="text-[var(--ink-secondary)]">
                        {ord.productName}{' '}
                        {ord.variant ? `· ${ord.variant} ` : ''}
                        <span dir="ltr" className="inline-block tabular-nums">
                          ×{ord.quantity}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-2xs text-[var(--ink-muted)]">
                        <span className="truncate">
                          {ord.storeName}
                          {ord.shippingCity ? ` · ${ord.shippingCity}` : ''}
                        </span>
                        <span className="shrink-0 font-semibold text-[var(--ink-primary)] tabular-nums">
                          {formatCurrency(ord.totalAmount, ord.currency)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)]/45 pt-1.5">
                        <span className="text-2xs text-[var(--ink-muted)]">{isAr ? 'تحديث الحالة:' : 'Update status:'}</span>
                        <select
                          value={ord.status}
                          onChange={(e) => onUpdateOrderStatus(ord.id, e.target.value as OrderStatus)}
                          aria-label={isAr ? 'تحديث حالة الطلب' : 'Update order status'}
                          className="h-6 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 text-2xs font-medium text-[var(--ink-primary)] focus:border-[var(--theme-accent)] focus:outline-none"
                        >
                          {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((st) => (
                            <option key={st} value={st}>
                              {ORDER_STATUS_META[st].labelAr}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Full Identity + Custom Fields + Channels + Preferences */}
        {showSection('identity') && (
          <>
            <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[var(--ink-primary)]">{isAr ? 'بيانات الهوية' : 'Identity'}</h3>
                {!editingIdentity ? (
                  <button
                    type="button"
                    onClick={startEditIdentity}
                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-2xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--theme-accent)]"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>{isAr ? 'تعديل' : 'Edit'}</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditingIdentity(false)}
                      className="rounded-md px-1.5 py-0.5 text-2xs text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button
                      type="button"
                      onClick={saveIdentity}
                      className="rounded-md bg-[var(--theme-accent)] px-2 py-0.5 text-2xs font-semibold text-white"
                    >
                      {isAr ? 'حفظ' : 'Save'}
                    </button>
                  </div>
                )}
              </div>

              {editingIdentity ? (
                <div className="space-y-1.5 text-xs">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isAr ? 'الاسم' : 'Name'}
                    className="h-8 w-full rounded-lg border border-[var(--border-hairline)] px-2.5 focus:border-[var(--theme-accent)] focus:outline-none"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={isAr ? 'الهاتف' : 'Phone'}
                    className="h-8 w-full rounded-lg border border-[var(--border-hairline)] px-2.5 focus:border-[var(--theme-accent)] focus:outline-none"
                  />
                  <input
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={isAr ? 'البريد الإلكتروني' : 'Email address'}
                    className="h-8 w-full rounded-lg border border-[var(--border-hairline)] px-2.5 focus:border-[var(--theme-accent)] focus:outline-none"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder={isAr ? 'المدينة' : 'City'}
                      className="h-8 w-full rounded-lg border border-[var(--border-hairline)] px-2.5 focus:border-[var(--theme-accent)] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder={isAr ? 'الدولة' : 'Country'}
                      className="h-8 w-full rounded-lg border border-[var(--border-hairline)] px-2.5 focus:border-[var(--theme-accent)] focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <dl className="divide-y divide-[var(--border-hairline)]/50 text-xs">
                  {(
                    [
                      [isAr ? 'الهاتف' : 'Phone', customer.phone || '—', true],
                      [isAr ? 'البريد' : 'Email', customer.email || '—', true],
                      [isAr ? 'المدينة' : 'City', customer.city || '—', false],
                      [isAr ? 'الدولة' : 'Country', customer.country || '—', false],
                      [isAr ? 'الفئة' : 'Tier', customer.tier, true],
                      [isAr ? 'تاريخ الانضمام' : 'Joined', customer.joinedAt, true],
                    ] as const
                  ).map(([label, val, ltr]) => (
                    <div key={label} className="flex items-center justify-between gap-2 py-1.5">
                      <dt className="text-[var(--ink-muted)]">{label}</dt>
                      <dd
                        dir={ltr ? 'ltr' : undefined}
                        className="truncate font-medium text-[var(--ink-primary)] tabular-nums"
                      >
                        {val}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>

            {/* Linked Channels */}
            <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--ink-primary)]">
                  <Link2 className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                  <span>{isAr ? 'القنوات المرتبطة' : 'Linked channels'}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setLinkingChannel((v) => !v)}
                  className="text-2xs font-medium text-[var(--theme-accent)] hover:underline"
                >
                  {linkingChannel ? (isAr ? 'إغلاق' : 'Close') : isAr ? '+ ربط قناة' : '+ Link channel'}
                </button>
              </div>
              {customer.linkedChannels.length === 0 ? (
                <p className="text-xs text-[var(--ink-muted)]">{isAr ? 'لا توجد قنوات مرتبطة.' : 'No linked channels.'}</p>
              ) : (
                <div className="space-y-1">
                  {customer.linkedChannels.map((ch) => (
                    <div
                      key={ch.id}
                      className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] px-2 py-1.5 text-xs"
                    >
                      <ChannelBadge channel={ch.channel} subtle />
                      <span dir="ltr" className="truncate font-mono text-2xs text-[var(--ink-secondary)]">
                        {ch.handle}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {linkingChannel && (
                <div className="space-y-1.5 border-t border-[var(--border-hairline)]/50 pt-2">
                  <div className="flex gap-1.5">
                    <select
                      value={chType}
                      onChange={(e) => setChType(e.target.value as InboxChannelId)}
                      className="h-7.5 rounded-lg border border-[var(--border-hairline)] px-2 text-xs"
                    >
                      {INBOX_CHANNELS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.labelAr}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      dir="ltr"
                      value={chHandle}
                      onChange={(e) => setChHandle(e.target.value)}
                      placeholder="@handle / +20..."
                      className="h-7.5 min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] px-2 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!chHandle.trim()}
                    onClick={() => {
                      onLinkChannel(chType, chHandle.trim());
                      setChHandle('');
                      setLinkingChannel(false);
                    }}
                    className="h-7 w-full rounded-lg bg-[var(--theme-accent)] text-xs font-semibold text-white disabled:opacity-40"
                  >
                    {isAr ? 'حفظ الربط' : 'Save link'}
                  </button>
                </div>
              )}
            </section>

            {/* Communication Preferences */}
            <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 space-y-2">
              <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--ink-primary)]">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                <span>{isAr ? 'تفضيلات التواصل' : 'Communication preferences'}</span>
              </h3>
              {(
                [
                  ['marketing', isAr ? 'رسائل تسويقية' : 'Marketing messages'],
                  ['whatsappNotifications', isAr ? 'إشعارات واتساب' : 'WhatsApp notifications'],
                  ['emailUpdates', isAr ? 'تحديثات البريد الإلكتروني' : 'Email updates'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center justify-between text-xs text-[var(--ink-secondary)]"
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={customer.preferences[key]}
                    onChange={() => onTogglePreference(key)}
                    className="h-3.5 w-3.5 rounded accent-[var(--theme-accent)]"
                  />
                </label>
              ))}
            </section>

            {/* Custom Fields */}
            <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[var(--ink-primary)]">{isAr ? 'الحقول المخصصة' : 'Custom fields'}</h3>
                <button
                  type="button"
                  onClick={() => setAddingField((v) => !v)}
                  className="text-2xs font-medium text-[var(--theme-accent)] hover:underline"
                >
                  {addingField ? (isAr ? 'إغلاق' : 'Close') : isAr ? '+ إضافة حقل' : '+ Add field'}
                </button>
              </div>
              {customer.customFields.length === 0 ? (
                <p className="text-xs text-[var(--ink-muted)]">{isAr ? 'لا توجد حقول مخصصة بعد.' : 'No custom fields yet.'}</p>
              ) : (
                <div className="space-y-1">
                  {customer.customFields.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-[var(--surface-subtle)] px-2 py-1.5 text-xs"
                    >
                      <span className="truncate text-[var(--ink-muted)]">{f.label}</span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="font-medium text-[var(--ink-primary)]">{f.value}</span>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomField(f.id)}
                          aria-label={isAr ? 'حذف الحقل' : 'Delete field'}
                          className="text-[var(--ink-muted)] hover:text-rose-600"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {addingField && (
                <div className="space-y-1.5 border-t border-[var(--border-hairline)]/50 pt-2">
                  <input
                    type="text"
                    value={cfLabel}
                    onChange={(e) => setCfLabel(e.target.value)}
                    placeholder={isAr ? 'اسم الحقل' : 'Field name'}
                    className="h-7.5 w-full rounded-lg border border-[var(--border-hairline)] px-2 text-xs"
                  />
                  <div className="flex gap-1.5">
                    <select
                      value={cfType}
                      onChange={(e) => setCfType(e.target.value as 'text' | 'number' | 'date')}
                      className="h-7.5 rounded-lg border border-[var(--border-hairline)] px-1.5 text-xs"
                    >
                      <option value="text">{isAr ? 'نص' : 'Text'}</option>
                      <option value="number">{isAr ? 'رقم' : 'Number'}</option>
                      <option value="date">{isAr ? 'تاريخ' : 'Date'}</option>
                    </select>
                    <input
                      type="text"
                      value={cfValue}
                      onChange={(e) => setCfValue(e.target.value)}
                      placeholder={isAr ? 'القيمة' : 'Value'}
                      className="h-7.5 min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] px-2 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!cfLabel.trim() || !cfValue.trim()}
                    onClick={() => {
                      onAddCustomField({ label: cfLabel.trim(), type: cfType, value: cfValue.trim() });
                      setCfLabel('');
                      setCfValue('');
                      setAddingField(false);
                    }}
                    className="h-7 w-full rounded-lg bg-[var(--theme-accent)] text-xs font-semibold text-white disabled:opacity-40"
                  >
                    {isAr ? 'حفظ الحقل' : 'Save field'}
                  </button>
                </div>
              )}
            </section>
          </>
        )}

        {/* Saved Addresses (add/delete for autofill in Place Order) */}
        {showSection('addresses') && (
          <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--ink-primary)]">
                <MapPin className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                <span>
                  {isAr ? 'العناوين المحفوظة' : 'Saved addresses'} ({customer.addresses.length})
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setAddingAddress((v) => !v)}
                className="text-2xs font-medium text-[var(--theme-accent)] hover:underline"
              >
                {addingAddress ? (isAr ? 'إغلاق' : 'Close') : isAr ? '+ إضافة عنوان' : '+ Add address'}
              </button>
            </div>

            {customer.addresses.length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)]">{isAr ? 'لا توجد عناوين محفوظة.' : 'No saved addresses.'}</p>
            ) : (
              <div className="space-y-1.5">
                {customer.addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="flex items-start justify-between gap-2 rounded-lg bg-[var(--surface-sidebar)]/60 p-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--ink-primary)]">
                        {addr.label}{' '}
                        {addr.isDefault && (
                          <span className="ms-1 rounded bg-[var(--theme-accent)]/10 px-1.5 py-0.5 text-2xs text-[var(--theme-accent)]">
                            {isAr ? 'افتراضي' : 'Default'}
                          </span>
                        )}
                      </div>
                      <div className="text-[var(--ink-muted)]">
                        {addr.street} — {addr.city}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteAddress(addr.id)}
                      aria-label={isAr ? 'حذف العنوان' : 'Delete address'}
                      className="shrink-0 text-[var(--ink-muted)] hover:text-rose-600"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {addingAddress && (
              <div className="space-y-1.5 border-t border-[var(--border-hairline)]/50 pt-2">
                <input
                  type="text"
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder={isAr ? 'التسمية (المنزل / العمل)' : 'Label (Home / Work)'}
                  className="h-7.5 w-full rounded-lg border border-[var(--border-hairline)] px-2 text-xs"
                />
                <input
                  type="text"
                  value={addrStreet}
                  onChange={(e) => setAddrStreet(e.target.value)}
                  placeholder={isAr ? 'العنوان التفصيلي' : 'Street address'}
                  className="h-7.5 w-full rounded-lg border border-[var(--border-hairline)] px-2 text-xs"
                />
                <input
                  type="text"
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  placeholder={isAr ? 'المدينة' : 'City'}
                  className="h-7.5 w-full rounded-lg border border-[var(--border-hairline)] px-2 text-xs"
                />
                <button
                  type="button"
                  disabled={!addrStreet.trim()}
                  onClick={() => {
                    onAddAddress({
                      label: addrLabel.trim() || (isAr ? 'عنوان محفوظ' : 'Saved address'),
                      street: addrStreet.trim(),
                      city: addrCity.trim() || customer.city,
                      isDefault: customer.addresses.length === 0,
                    });
                    setAddrLabel('');
                    setAddrStreet('');
                    setAddrCity('');
                    setAddingAddress(false);
                  }}
                  className="h-7 w-full rounded-lg bg-[var(--theme-accent)] text-xs font-semibold text-white disabled:opacity-40"
                >
                  {isAr ? 'حفظ العنوان' : 'Save address'}
                </button>
              </div>
            )}
          </section>
        )}

        {/* Editable Internal Notes */}
        {showSection('notes') && (
          <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 space-y-2">
            <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--ink-primary)]">
              <StickyNote className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
              <span>{isAr ? 'الملاحظات الداخلية' : 'Internal notes'}</span>
            </h3>

            <div className="flex gap-1.5">
              <input
                type="text"
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && noteDraft.trim()) {
                    onAddNote(noteDraft.trim());
                    setNoteDraft('');
                  }
                }}
                placeholder={isAr ? 'أضف ملاحظة...' : 'Add a note...'}
                className="h-8 min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 text-xs focus:border-[var(--theme-accent)] focus:bg-[var(--surface-card)] focus:outline-none"
              />
              <button
                type="button"
                disabled={!noteDraft.trim()}
                onClick={() => {
                  onAddNote(noteDraft.trim());
                  setNoteDraft('');
                }}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--theme-accent)] text-white hover:bg-[var(--theme-accent-hover)] disabled:opacity-40"
                aria-label={isAr ? 'إضافة ملاحظة' : 'Add note'}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            {customer.notes.length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)]">{isAr ? 'لا توجد ملاحظات بعد.' : 'No notes yet.'}</p>
            ) : (
              <div className="space-y-1.5">
                {customer.notes.map((n) => {
                  const isEditing = editingNoteId === n.id;
                  return (
                    <div
                      key={n.id}
                      className="rounded-lg border border-amber-400/35 bg-amber-50/45 p-2.5 text-xs dark:bg-amber-500/8"
                    >
                      {isEditing ? (
                        <div className="space-y-1.5">
                          <textarea
                            rows={2}
                            value={editingNoteText}
                            autoFocus
                            onChange={(e) => setEditingNoteText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') setEditingNoteId(null);
                              if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                saveEditNote();
                              }
                            }}
                            className="w-full resize-none rounded-md border border-[var(--theme-accent)]/60 bg-[var(--surface-card)] p-2 text-xs focus:outline-none"
                          />
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setEditingNoteId(null)}
                              className="inline-flex h-6 items-center gap-0.5 rounded px-2 text-2xs text-[var(--ink-muted)] hover:bg-[var(--surface-hover)]"
                            >
                              <X className="h-3 w-3" />
                              <span>{isAr ? 'إلغاء' : 'Cancel'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={!editingNoteText.trim()}
                              onClick={saveEditNote}
                              className="inline-flex h-6 items-center gap-0.5 rounded bg-[var(--theme-accent)] px-2 text-2xs font-semibold text-white disabled:opacity-40"
                            >
                              <Check className="h-3 w-3" />
                              <span>{isAr ? 'حفظ' : 'Save'}</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="leading-relaxed text-[var(--ink-primary)] whitespace-pre-wrap">
                            {n.content}
                          </p>
                          <div className="mt-1.5 flex items-center justify-between gap-2 text-2xs text-[var(--ink-muted)]">
                            <span className="truncate">
                              {n.authorName} · {formatInboxTime(n.updatedAt ?? n.createdAt)}
                              {n.updatedAt ? (isAr ? ' (معدلة)' : ' (edited)') : ''}
                            </span>
                            <div className="flex shrink-0 items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => startEditNote(n.id, n.content)}
                                title={isAr ? 'تعديل الملاحظة' : 'Edit note'}
                                aria-label={isAr ? 'تعديل الملاحظة' : 'Edit note'}
                                className="inline-flex h-5 w-5 items-center justify-center rounded text-[var(--ink-muted)] hover:bg-amber-500/15 hover:text-[var(--theme-accent)]"
                              >
                                <Pencil className="h-2.5 w-2.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteNote(n.id)}
                                title={isAr ? 'حذف الملاحظة' : 'Delete note'}
                                aria-label={isAr ? 'حذف الملاحظة' : 'Delete note'}
                                className="inline-flex h-5 w-5 items-center justify-center rounded text-[var(--ink-muted)] hover:bg-rose-500/15 hover:text-rose-600"
                              >
                                <Trash2 className="h-2.5 w-2.5" />
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Linked Conversations & Activity Timeline (shown in 'all' view) */}
        {sectionTab === 'all' && linkedConvs.length > 0 && (
          <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 space-y-1.5">
            <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--ink-primary)]">
              <MessageSquare className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
              <span>
                {isAr ? 'المحادثات المرتبطة' : 'Linked conversations'} ({linkedConvs.length})
              </span>
            </h3>
            {linkedConvs.map((conv) => {
              const last = conv.messages[conv.messages.length - 1];
              const isCurrent = conv.id === activeConversationId;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => onOpenConversation(conv.id)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-start text-xs transition',
                    isCurrent
                      ? 'border-[var(--theme-accent)]/40 bg-[var(--theme-accent)]/6'
                      : 'border-[var(--border-hairline)] hover:bg-[var(--surface-hover)]'
                  )}
                >
                  <div className="min-w-0">
                    <ChannelBadge channel={conv.channel} subtle />
                    <div className="mt-0.5 truncate text-[var(--ink-primary)]">
                      {last?.content ?? (isAr ? 'لا توجد رسائل بعد' : 'No messages yet')}
                    </div>
                  </div>
                  <span className="shrink-0 text-2xs text-[var(--ink-muted)] tabular-nums">
                    {formatInboxTime(conv.updatedAt)}
                  </span>
                </button>
              );
            })}
          </section>
        )}

        {sectionTab === 'all' && customer.activities.length > 0 && (
          <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 space-y-1.5">
            <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--ink-primary)]">
              <Clock className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
              <span>{isAr ? 'الخط الزمني للنشاط' : 'Activity timeline'}</span>
            </h3>
            <div className="space-y-1.5">
              {customer.activities.slice(0, 6).map((act) => (
                <div
                  key={act.id}
                  className="flex items-start justify-between gap-2 border-b border-[var(--border-hairline)]/45 pb-1.5 text-xs last:border-b-0 last:pb-0"
                >
                  <span className="text-[var(--ink-secondary)] leading-snug">{act.text}</span>
                  <span className="shrink-0 text-2xs text-[var(--ink-muted)] tabular-nums">
                    {formatInboxTime(act.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
