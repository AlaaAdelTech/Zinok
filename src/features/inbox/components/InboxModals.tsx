/**
 * @file src/features/inbox/components/InboxModals.tsx
 * @description All interactive modals for the Omnichannel Inbox module:
 * TransferConversationModal (screenshots 04 & 05), AddCustomerModal (10),
 * NewConversationModal, PlaceOrderModal (connected store selector + customer autofill),
 * DelegateAgentModal (assign agent mission to customer or segment),
 * and InboxSettingsModal (11: agents, keys, folders, team, connected stores).
 */

import { useEffect, useState } from 'react';
import {
  Bot,
  Check,
  FolderPlus,
  KeyRound,
  Plus,
  Send,
  ShoppingBag,
  Store,
  Target,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import type { Agent } from '../../../types/workspace';
import { cn } from '../../../utils/cn';
import { autofillOrderFromCustomer, INBOX_CHANNELS } from '../inboxLogic';
import type {
  ConnectedStore,
  InboxAgentConfig,
  InboxChannelId,
  InboxConversation,
  InboxCustomer,
  InboxFolder,
  InboxTeamMember,
} from '../types';
import { CustomerAvatar, InboxModalShell } from './InboxPrimitives';
import { useInboxIsArabic } from '../useInboxLocale';

/* =========================================================================
 * 1. Transfer Conversation Modal (screenshots 04 & 05)
 * ========================================================================= */
export function TransferConversationModal({
  open,
  teamMembers,
  onClose,
  onAddTeamMember,
  onTransfer,
}: {
  open: boolean;
  teamMembers: InboxTeamMember[];
  onClose: () => void;
  onAddTeamMember: (payload: { name: string; role: string; handle: string }) => InboxTeamMember;
  onTransfer: (memberId: string, comment: string) => void;
}) {
  const isAr = useInboxIsArabic();
  const [selectedMemberId, setSelectedMemberId] = useState<string>(teamMembers[0]?.id ?? '');
  const [comment, setComment] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newHandle, setNewHandle] = useState('');

  useEffect(() => {
    if (open && !selectedMemberId && teamMembers[0]) {
      setSelectedMemberId(teamMembers[0].id);
    }
  }, [open, selectedMemberId, teamMembers]);

  const handleAddMember = () => {
    if (!newName.trim() || !newHandle.trim()) return;
    const created = onAddTeamMember({
      name: newName.trim(),
      role: newRole.trim() || (isAr ? 'عضو فريق' : 'Team member'),
      handle: newHandle.trim(),
    });
    setSelectedMemberId(created.id);
    setNewName('');
    setNewRole('');
    setNewHandle('');
    setShowAddForm(false);
  };

  return (
    <InboxModalShell
      open={open}
      title={isAr ? 'تحويل المحادثة إلى عضو في الفريق' : 'Transfer the conversation to a team member'}
      description={
        isAr
          ? 'يعتمد على بنية الفريق المتصلة بالمنصة. سيتم حفظ تعليقك كملاحظة داخلية مع إشارة للزميل.'
          : 'Depends on the team structure connected to the platform. Your comment is saved as an internal note with a mention for the colleague.'
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-md font-semibold text-[var(--ink-primary)]">{isAr ? 'اختر الزميل' : 'Choose a colleague'}</span>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--theme-accent)]/40 bg-[var(--theme-accent)]/8 px-3 text-sm font-medium text-[var(--theme-accent)] hover:bg-[var(--theme-accent)]/14"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>{isAr ? 'إضافة عضو للفريق' : 'Add a team member'}</span>
          </button>
        </div>

        {/* Inline Add Team Member form (screenshot 05) */}
        {showAddForm && (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3 space-y-2.5">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={isAr ? 'اسم الزميل' : 'Colleague name'}
                className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-sm focus:border-[var(--theme-accent)] focus:outline-none"
              />
              <input
                type="text"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                placeholder={isAr ? 'الدور الوظيفي' : 'Job title'}
                className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-sm focus:border-[var(--theme-accent)] focus:outline-none"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                dir="ltr"
                value={newHandle}
                onChange={(e) => setNewHandle(e.target.value)}
                placeholder={isAr ? 'المعرّف (@handle)' : 'Handle (@handle)'}
                className="h-9 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-sm focus:border-[var(--theme-accent)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddMember}
                disabled={!newName.trim() || !newHandle.trim()}
                className="inline-flex h-9 items-center gap-1 rounded-lg bg-[var(--theme-accent)] px-4 text-sm font-medium text-white hover:bg-[var(--theme-accent-hover)] disabled:opacity-45"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isAr ? 'إضافة' : 'Add'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Team Member Picker */}
        {teamMembers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-5 text-center text-sm text-[var(--ink-muted)]">
            {isAr
              ? 'لم يتم استلام أعضاء فريق من المنصة بعد. يمكنك إضافة عضو يدوياً أعلاه.'
              : 'No team members received from the platform yet. You can add one manually above.'}
          </div>
        ) : (
          <div className="space-y-1.5">
            {teamMembers.map((member) => {
              const selected = member.id === selectedMemberId;
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => setSelectedMemberId(member.id)}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 rounded-xl border p-2.5 text-start transition',
                    selected
                      ? 'border-[var(--theme-accent)] bg-[var(--theme-accent)]/6'
                      : 'border-[var(--border-hairline)] bg-[var(--surface-card)] hover:bg-[var(--surface-hover)]'
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CustomerAvatar name={member.name} color={member.color} size="sm" />
                    <div className="min-w-0">
                      <div className="truncate text-md font-semibold text-[var(--ink-primary)]">
                        {member.name}
                      </div>
                      <div className="truncate text-xs text-[var(--ink-muted)]">
                        {member.role} · <span dir="ltr">{member.handle}</span>
                      </div>
                    </div>
                  </div>
                  {selected && <Check className="h-4 w-4 shrink-0 text-[var(--theme-accent)]" />}
                </button>
              );
            })}
          </div>
        )}

        {/* Internal comment */}
        <div>
          <label className="mb-1.5 block text-md font-semibold text-[var(--ink-primary)]">
            {isAr ? 'تعليق للزميل (داخلي)' : 'Comment for the colleague (internal)'}
          </label>
          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={
              isAr
                ? 'اشرح السياق أو المطلوب من الزميل عند الرد على العميل...'
                : 'Explain the context or what the colleague should do when replying to the customer...'
            }
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 text-sm text-[var(--ink-primary)] focus:border-[var(--theme-accent)] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-[var(--border-hairline)] px-4 text-sm font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
          >
            {isAr ? 'إلغاء' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={!selectedMemberId}
            onClick={() => {
              if (!selectedMemberId) return;
              onTransfer(selectedMemberId, comment);
              setComment('');
              onClose();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-4 text-sm font-medium text-white hover:bg-[var(--theme-accent-hover)] disabled:opacity-45"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{isAr ? 'تحويل وإرسال الإشارة' : 'Transfer and mention'}</span>
          </button>
        </div>
      </div>
    </InboxModalShell>
  );
}

/* =========================================================================
 * 2. Add Customer Modal (screenshot 10)
 * ========================================================================= */
export function AddCustomerModal({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    name: string;
    phone: string;
    email: string;
    city: string;
    country: string;
    tags: string[];
  }) => void;
}) {
  const isAr = useInboxIsArabic();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');

  const handleSave = () => {
    if (!name.trim()) return;
    onSubmit({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      city: city.trim(),
      country: country.trim(),
      tags: tagsRaw
        .split(/[,،]/)
        .map((t) => t.trim())
        .filter(Boolean),
    });
    setName('');
    setPhone('');
    setEmail('');
    setCity('');
    setCountry('');
    setTagsRaw('');
    onClose();
  };

  return (
    <InboxModalShell open={open} title={isAr ? 'إضافة عميل جديد' : 'Add a new customer'} onClose={onClose} maxWidth="max-w-md">
      <div className="space-y-3">
        <div>
          <label className="mb-1 block text-sm font-medium text-[var(--ink-secondary)]">
            {isAr ? 'الاسم الكامل *' : 'Full name *'}
          </label>
          <input
            type="text"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-md focus:border-[var(--theme-accent)] focus:outline-none"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--ink-secondary)]">
              {isAr ? 'الهاتف' : 'Phone'}
            </label>
            <input
              type="text"
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-md focus:border-[var(--theme-accent)] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--ink-secondary)]">
              {isAr ? 'البريد الإلكتروني' : 'Email address'}
            </label>
            <input
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-md focus:border-[var(--theme-accent)] focus:outline-none"
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--ink-secondary)]">
              {isAr ? 'المدينة' : 'City'}
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-md focus:border-[var(--theme-accent)] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--ink-secondary)]">
              {isAr ? 'الدولة' : 'Country'}
            </label>
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-md focus:border-[var(--theme-accent)] focus:outline-none"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-[var(--ink-secondary)]">
            {isAr ? 'الوسوم (مفصولة بفاصلة)' : 'Tags (comma separated)'}
          </label>
          <input
            type="text"
            value={tagsRaw}
            onChange={(e) => setTagsRaw(e.target.value)}
            placeholder={isAr ? 'VIP, جملة' : 'VIP, wholesale'}
            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-md focus:border-[var(--theme-accent)] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-[var(--border-hairline)] px-4 text-sm font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
          >
            {isAr ? 'إلغاء' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={!name.trim()}
            onClick={handleSave}
            className="h-9 rounded-lg bg-[var(--theme-accent)] px-5 text-sm font-medium text-white hover:bg-[var(--theme-accent-hover)] disabled:opacity-45"
          >
            {isAr ? 'إنشاء' : 'Create'}
          </button>
        </div>
      </div>
    </InboxModalShell>
  );
}

/* =========================================================================
 * 3. New Conversation Modal
 * ========================================================================= */
export function NewConversationModal({
  open,
  customers,
  folders,
  onClose,
  onCreate,
  onQuickAddCustomer,
}: {
  open: boolean;
  customers: InboxCustomer[];
  folders: InboxFolder[];
  onClose: () => void;
  onCreate: (payload: {
    customerId: string;
    channel: InboxChannelId;
    folderId: string | null;
    initialMessage: string;
  }) => void;
  onQuickAddCustomer: (name: string, phone: string) => string;
}) {
  const isAr = useInboxIsArabic();
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? '');
  const [newCustomerMode, setNewCustomerMode] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [channel, setChannel] = useState<InboxChannelId>('whatsapp');
  const [folderId, setFolderId] = useState<string>('');
  const [initialMessage, setInitialMessage] = useState('');

  useEffect(() => {
    if (open && !customerId && customers[0]) setCustomerId(customers[0].id);
  }, [open, customerId, customers]);

  const handleSubmit = () => {
    let targetId = customerId;
    if (newCustomerMode) {
      if (!newName.trim()) return;
      targetId = onQuickAddCustomer(newName.trim(), newPhone.trim());
    }
    if (!targetId) return;
    onCreate({
      customerId: targetId,
      channel,
      folderId: folderId || null,
      initialMessage: initialMessage.trim(),
    });
    setInitialMessage('');
    setNewName('');
    setNewPhone('');
    setNewCustomerMode(false);
    onClose();
  };

  return (
    <InboxModalShell open={open} title={isAr ? 'بدء محادثة جديدة' : 'Start a new conversation'} onClose={onClose} maxWidth="max-w-md">
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <label className="text-sm font-semibold text-[var(--ink-primary)]">{isAr ? 'العميل' : 'Customer'}</label>
          <button
            type="button"
            onClick={() => setNewCustomerMode((v) => !v)}
            className="text-xs font-medium text-[var(--theme-accent)] hover:underline"
          >
            {newCustomerMode
              ? isAr
                ? 'اختيار عميل حالي'
                : 'Pick an existing customer'
              : isAr
                ? '+ إنشاء عميل جديد'
                : '+ Create a new customer'}
          </button>
        </div>

        {newCustomerMode ? (
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={isAr ? 'اسم العميل *' : 'Customer name *'}
              className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-sm focus:border-[var(--theme-accent)] focus:outline-none"
            />
            <input
              type="text"
              dir="ltr"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="+20..."
              className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-sm focus:border-[var(--theme-accent)] focus:outline-none"
            />
          </div>
        ) : (
          <select
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-md focus:border-[var(--theme-accent)] focus:outline-none"
          >
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.phone ? `(\u202A${c.phone}\u202C)` : ''}
              </option>
            ))}
          </select>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--ink-secondary)]">
              {isAr ? 'القناة' : 'Channel'}
            </label>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as InboxChannelId)}
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-sm focus:border-[var(--theme-accent)] focus:outline-none"
            >
              {INBOX_CHANNELS.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.labelAr}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--ink-secondary)]">
              {isAr ? 'المجلد (اختياري)' : 'Folder (optional)'}
            </label>
            <select
              value={folderId}
              onChange={(e) => setFolderId(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-sm focus:border-[var(--theme-accent)] focus:outline-none"
            >
              <option value="">{isAr ? 'بدون مجلد' : 'No folder'}</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-[var(--ink-secondary)]">
            {isAr ? 'أول رسالة من العميل (اختياري)' : 'First message from the customer (optional)'}
          </label>
          <textarea
            rows={2}
            value={initialMessage}
            onChange={(e) => setInitialMessage(e.target.value)}
            placeholder={
              isAr
                ? 'مثال: أريد الاستفسار عن أسعار الجملة...'
                : 'e.g. I would like to ask about wholesale prices...'
            }
            className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-2.5 text-sm focus:border-[var(--theme-accent)] focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-[var(--border-hairline)] px-4 text-sm text-[var(--ink-secondary)]"
          >
            {isAr ? 'إلغاء' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="h-9 rounded-lg bg-[var(--theme-accent)] px-5 text-sm font-medium text-white hover:bg-[var(--theme-accent-hover)]"
          >
            {isAr ? 'بدء المحادثة' : 'Start conversation'}
          </button>
        </div>
      </div>
    </InboxModalShell>
  );
}

/* =========================================================================
 * 4. Place Order Modal (Store Picker + Customer Autofill + Save-for-Future)
 * ========================================================================= */
export function PlaceOrderModal({
  open,
  customers,
  stores,
  defaultCustomerId,
  onClose,
  onOpenStoreSettings,
  onSubmit,
}: {
  open: boolean;
  customers: InboxCustomer[];
  stores: ConnectedStore[];
  defaultCustomerId?: string | null;
  onClose: () => void;
  onOpenStoreSettings: () => void;
  onSubmit: (payload: {
    customerId: string;
    storeId: string | null;
    productName: string;
    variant: string;
    quantity: number;
    totalAmount: number;
    trackingNumber?: string;
    shippingAddress: string;
    shippingCity: string;
    phone?: string;
    email?: string;
    country?: string;
    notes?: string;
    saveCustomerForAutofill: boolean;
  }) => void;
}) {
  const connectedStores = stores.filter((s) => s.connected);
  const isAr = useInboxIsArabic();
  const [customerId, setCustomerId] = useState(defaultCustomerId ?? customers[0]?.id ?? '');
  const [storeId, setStoreId] = useState<string>(connectedStores[0]?.id ?? '');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [country, setCountry] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [productName, setProductName] = useState('');
  const [variant, setVariant] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [totalAmount, setTotalAmount] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [saveForAutofill, setSaveForAutofill] = useState(true);

  const applyAutofill = (custId: string) => {
    const cust = customers.find((c) => c.id === custId);
    if (!cust) return;
    const fill = autofillOrderFromCustomer(cust);
    setPhone(fill.phone);
    setEmail(fill.email);
    setShippingCity(fill.shippingCity);
    setCountry(fill.country);
    setShippingAddress(fill.shippingAddress);
  };

  useEffect(() => {
    if (!open) return;
    const cid = defaultCustomerId || customers[0]?.id || '';
    setCustomerId(cid);
    if (cid) applyAutofill(cid);
    setStoreId(connectedStores[0]?.id ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultCustomerId]);

  const handleSave = () => {
    if (!customerId || !productName.trim()) return;
    onSubmit({
      customerId,
      storeId: storeId || null,
      productName: productName.trim(),
      variant: variant.trim(),
      quantity: Math.max(1, Number(quantity) || 1),
      totalAmount: Math.max(0, Number(totalAmount) || 0),
      trackingNumber: trackingNumber.trim() || undefined,
      shippingAddress: shippingAddress.trim(),
      shippingCity: shippingCity.trim(),
      phone: phone.trim(),
      email: email.trim(),
      country: country.trim(),
      notes: notes.trim() || undefined,
      saveCustomerForAutofill: saveForAutofill,
    });
    setProductName('');
    setVariant('');
    setQuantity(1);
    setTotalAmount('');
    setTrackingNumber('');
    setNotes('');
    onClose();
  };

  return (
    <InboxModalShell
      open={open}
      title={isAr ? 'تسجيل طلب جديد من متجر مربوط' : 'Record a new order from a connected store'}
      description={
        isAr
          ? 'اختر المتجر المربوط أو اطلب مباشرة، مع ملء بيانات العميل تلقائياً وحفظها للاستخدام المستقبلي.'
          : 'Pick a connected store or place a direct order, with customer details autofilled and saved for future use.'
      }
      onClose={onClose}
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        {/* Connected Store Selector */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-sm font-semibold text-[var(--ink-primary)]">
              {isAr ? 'اختر المتجر' : 'Choose a store'}
            </label>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenStoreSettings();
              }}
              className="text-xs font-medium text-[var(--theme-accent)] hover:underline"
            >
              {isAr ? 'إدارة ربط المتاجر' : 'Manage store connections'}
            </button>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {connectedStores.map((st) => {
              const active = storeId === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStoreId(st.id)}
                  className={cn(
                    'flex items-center gap-2.5 rounded-xl border p-2.5 text-start transition',
                    active
                      ? 'border-[var(--theme-accent)] bg-[var(--theme-accent)]/6'
                      : 'border-[var(--border-hairline)] bg-[var(--surface-card)] hover:bg-[var(--surface-hover)]'
                  )}
                >
                  <span
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: st.accentColor }}
                  >
                    <Store className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                      {st.name}
                    </div>
                    <div dir="ltr" className="truncate text-xs text-[var(--ink-muted)]">
                      {st.domain}
                    </div>
                  </div>
                  {active && <Check className="h-4 w-4 shrink-0 text-[var(--theme-accent)]" />}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setStoreId('')}
              className={cn(
                'flex items-center gap-2.5 rounded-xl border p-2.5 text-start transition sm:col-span-2',
                storeId === ''
                  ? 'border-[var(--theme-accent)] bg-[var(--theme-accent)]/6'
                  : 'border-[var(--border-hairline)] bg-[var(--surface-card)] hover:bg-[var(--surface-hover)]'
              )}
            >
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-active)] text-[var(--ink-secondary)]">
                <ShoppingBag className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[var(--ink-primary)]">
                  {isAr ? 'طلب مباشر (بدون متجر)' : 'Direct order (no store)'}
                </div>
                <div className="text-xs text-[var(--ink-muted)]">{isAr ? 'تسجيل يدوي في السجل' : 'Manual entry in the log'}</div>
              </div>
              {storeId === '' && <Check className="h-4 w-4 shrink-0 text-[var(--theme-accent)]" />}
            </button>
          </div>
        </div>

        {/* Customer Selector with Autofill */}
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-sm font-semibold text-[var(--ink-primary)]">
              {isAr ? 'بيانات العميل (ملء تلقائي)' : 'Customer details (autofill)'}
            </label>
            <button
              type="button"
              onClick={() => applyAutofill(customerId)}
              className="text-xs font-medium text-[var(--theme-accent)] hover:underline"
            >
              {isAr ? 'إعادة الملء من الملف المحفوظ' : 'Refill from the saved profile'}
            </button>
          </div>
          <select
            value={customerId}
            onChange={(e) => {
              setCustomerId(e.target.value);
              applyAutofill(e.target.value);
            }}
            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-sm focus:border-[var(--theme-accent)] focus:outline-none"
          >
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.phone ? `— \u202A${c.phone}\u202C` : ''}
              </option>
            ))}
          </select>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={isAr ? 'رقم الهاتف' : 'Phone number'}
              className="h-8.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-end text-sm tabular-nums focus:border-[var(--theme-accent)] focus:outline-none"
            />
            <input
              type="text"
              value={shippingCity}
              onChange={(e) => setShippingCity(e.target.value)}
              placeholder={isAr ? 'المدينة' : 'City'}
              className="h-8.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-sm focus:border-[var(--theme-accent)] focus:outline-none"
            />
          </div>
          <input
            type="text"
            value={shippingAddress}
            onChange={(e) => setShippingAddress(e.target.value)}
            placeholder={isAr ? 'عنوان التوصيل التفصيلي' : 'Detailed delivery address'}
            className="h-8.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-sm focus:border-[var(--theme-accent)] focus:outline-none"
          />

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[var(--ink-secondary)]">
            <input
              type="checkbox"
              checked={saveForAutofill}
              onChange={(e) => setSaveForAutofill(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--theme-accent)]"
            />
            <span>
              {isAr
                ? 'حفظ/تحديث بيانات العميل والعنوان للملء التلقائي مستقبلاً'
                : 'Save/update the customer details and address for future autofill'}
            </span>
          </label>
        </div>

        {/* Product Details */}
        <div className="grid gap-2.5 sm:grid-cols-2">
          <input
            type="text"
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder={isAr ? 'اسم المنتج *' : 'Product name *'}
            className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-sm focus:border-[var(--theme-accent)] focus:outline-none"
          />
          <input
            type="text"
            value={variant}
            onChange={(e) => setVariant(e.target.value)}
            placeholder={isAr ? 'المقاس / اللون' : 'Size / colour'}
            className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-sm focus:border-[var(--theme-accent)] focus:outline-none"
          />
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          <input
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
            placeholder={isAr ? 'الكمية' : 'Quantity'}
            className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-sm focus:border-[var(--theme-accent)] focus:outline-none"
          />
          <input
            type="number"
            min={0}
            value={totalAmount}
            onChange={(e) => setTotalAmount(e.target.value)}
            placeholder={isAr ? 'الإجمالي' : 'Total'}
            className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-sm focus:border-[var(--theme-accent)] focus:outline-none"
          />
          <input
            type="text"
            dir="ltr"
            value={trackingNumber}
            onChange={(e) => setTrackingNumber(e.target.value)}
            placeholder={isAr ? 'رقم التتبع (اختياري)' : 'Tracking number (optional)'}
            className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-sm focus:border-[var(--theme-accent)] focus:outline-none"
          />
        </div>

        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={isAr ? 'ملاحظات على الطلب (اختياري)' : 'Order notes (optional)'}
          className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-sm focus:border-[var(--theme-accent)] focus:outline-none"
        />

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-[var(--border-hairline)] px-4 text-sm text-[var(--ink-secondary)]"
          >
            {isAr ? 'إلغاء' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={!customerId || !productName.trim()}
            onClick={handleSave}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-5 text-sm font-medium text-white hover:bg-[var(--theme-accent-hover)] disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{isAr ? 'تأكيد وتسجيل الطلب' : 'Confirm and record the order'}</span>
          </button>
        </div>
      </div>
    </InboxModalShell>
  );
}

/* =========================================================================
 * 5. Delegate Agent Mission Modal (per-user scoped + import external workspace agents)
 * ========================================================================= */
export function DelegateAgentModal({
  open,
  agents,
  workspaceAgents,
  currentMember,
  folders,
  activeConversation,
  activeCustomer,
  onClose,
  onHostWorkspaceAgent,
  onDelegate,
}: {
  open: boolean;
  agents: InboxAgentConfig[];
  workspaceAgents: Agent[];
  currentMember: InboxTeamMember | null;
  folders: InboxFolder[];
  activeConversation: InboxConversation | null;
  activeCustomer: InboxCustomer | null;
  onClose: () => void;
  onHostWorkspaceAgent: (wsAgent: Agent, responsibleMemberId: string) => void;
  onDelegate: (payload: {
    agentId: string;
    responsibleMemberId: string;
    targetType: 'conversation' | 'segment';
    targetId: string;
    targetLabel: string;
    goal: string;
    autoReply: boolean;
    insertOpeningDraft: boolean;
  }) => void;
}) {
  const myAgents = agents.filter(
    (a) =>
      a.isDefault ||
      !a.responsibleMemberId ||
      !currentMember ||
      a.responsibleMemberId === currentMember.id
  );
  const hostedWorkspaceIds = new Set(
    agents.map((a) => a.workspaceAgentId).filter((v): v is string => Boolean(v))
  );
  const importableWorkspaceAgents = workspaceAgents.filter(
    (wa) => !hostedWorkspaceIds.has(wa.id)
  );

  const isAr = useInboxIsArabic();
  const [agentId, setAgentId] = useState(myAgents[0]?.id ?? '');
  const [targetType, setTargetType] = useState<'conversation' | 'segment'>('conversation');
  const [segmentId, setSegmentId] = useState(folders[0]?.id ?? 'all-vip');
  const [goal, setGoal] = useState('');
  const [autoReply, setAutoReply] = useState(true);
  const [insertOpeningDraft, setInsertOpeningDraft] = useState(true);
  const [showImport, setShowImport] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (myAgents[0] && !myAgents.some((a) => a.id === agentId)) {
      setAgentId(myAgents[0].id);
    } else if (!agentId && myAgents[0]) {
      setAgentId(myAgents[0].id);
    }
    setTargetType(activeConversation ? 'conversation' : 'segment');
    setShowImport(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeConversation, agents.length]);

  const ownerName = currentMember?.name ?? 'Team';
  const ownerId = currentMember?.id ?? 'unassigned';

  const handleConfirm = () => {
    const chosenId = agentId || myAgents[0]?.id;
    if (!chosenId || !goal.trim()) return;
    const isConv = targetType === 'conversation' && activeConversation && activeCustomer;
    const folder = folders.find((f) => f.id === segmentId);
    onDelegate({
      agentId: chosenId,
      responsibleMemberId: ownerId,
      targetType: isConv ? 'conversation' : 'segment',
      targetId: isConv ? activeConversation.id : segmentId,
      targetLabel: isConv
        ? activeCustomer.name
        : folder?.name ?? (isAr ? 'مجموعة العملاء' : 'Customers group'),
      goal: goal.trim(),
      autoReply,
      insertOpeningDraft: Boolean(isConv && insertOpeningDraft),
    });
    setGoal('');
    onClose();
  };

  return (
    <InboxModalShell
      open={open}
      title={isAr ? 'توكيل وكيلك بمهمة محددة' : 'Delegate a specific task to your agent'}
      description={
        isAr
          ? 'التوكيل خاص بحسابك فقط؛ لا يمكن توكيل وكيل خاص بموظف آخر. تظهر اقتراحات وكيلك في صندوق الرد لتراجعها وترسلها بنفسك.'
          : 'Delegation is scoped to your account only; you cannot delegate another employee\u2019s agent. Your agent\u2019s suggestions appear in the reply box for you to review and send yourself.'
      }
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <div className="space-y-3.5">
        {/* Current owner read-only badge (no employee picker) */}
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--theme-accent)]/25 bg-[var(--theme-accent)]/5 px-3 py-2 text-sm">
          <span className="text-[var(--ink-secondary)]">{isAr ? 'الوكلاء الخاصة بك — يظهر ردك في الشات باسم:' : 'Your own agents — your reply appears in chat as:'}</span>
          <bdi
            dir="ltr"
            className="shrink-0 rounded-md bg-[var(--theme-accent)]/12 px-2 py-0.5 font-semibold text-[var(--theme-accent)]"
          >
            Agent - {ownerName}
          </bdi>
        </div>

        {/* Agent picker + inline import external workspace agents */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-sm font-medium text-[var(--ink-secondary)]">
              {isAr ? 'اختر وكيلك' : 'Choose your agent'}
            </label>
            <button
              type="button"
              onClick={() => setShowImport((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--theme-accent)]/35 bg-[var(--theme-accent)]/8 px-2.5 py-1 text-xs font-semibold text-[var(--theme-accent)] transition hover:bg-[var(--theme-accent)]/15"
            >
              <Plus className="h-3 w-3" />
              <span>{isAr ? 'استيراد وكلاء من مساحتي الخارجية' : 'Import agents from my workspace'}</span>
            </button>
          </div>

          <select
            value={agentId}
            onChange={(e) => setAgentId(e.target.value)}
            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 text-sm focus:border-[var(--theme-accent)] focus:outline-none"
          >
            {myAgents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}{' '}
                {a.isDefault
                  ? isAr
                    ? '(افتراضي)'
                    : '(default)'
                  : a.source === 'workspace'
                    ? isAr
                      ? '(مستورد من مساحتك)'
                      : '(imported from your workspace)'
                    : ''}
              </option>
            ))}
          </select>

          {showImport && (
            <div className="rounded-xl border border-dashed border-[var(--theme-accent)]/40 bg-[var(--surface-sidebar)]/50 p-2.5 space-y-2">
              <div className="text-xs font-semibold text-[var(--ink-secondary)]">
                {isAr ? 'وكلاؤك المتاحون خارج خدمة العملاء' : 'Your agents available outside customer service'}{' '}
                ({importableWorkspaceAgents.length})
              </div>
              {importableWorkspaceAgents.length === 0 ? (
                <p className="text-xs text-[var(--ink-muted)]">
                  {isAr
                    ? 'تم استيراد جميع وكلاء مساحتك الخارجية بالفعل، أو يمكنك إنشاء وكيل جديد من الصفحة الرئيسية.'
                    : 'All of your workspace agents have already been imported, or you can create a new one from the home page.'}
                </p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {importableWorkspaceAgents.map((wa) => (
                    <div
                      key={wa.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 py-1.5"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-white"
                          style={{ backgroundColor: wa.color || 'var(--theme-accent)' }}
                        >
                          <Bot className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                            {wa.name}
                          </div>
                          {wa.role && (
                            <div className="truncate text-2xs text-[var(--ink-muted)]">
                              {wa.role}
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onHostWorkspaceAgent(wa, ownerId);
                          setShowImport(false);
                        }}
                        className="shrink-0 rounded-md bg-[var(--theme-accent)] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[var(--theme-accent-hover)]"
                      >
                        {isAr ? 'استيراد' : 'Import'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Target scope */}
        <div className="flex rounded-xl bg-[var(--surface-sidebar)] p-1">
          <button
            type="button"
            disabled={!activeConversation}
            onClick={() => setTargetType('conversation')}
            className={cn(
              'flex-1 rounded-lg py-1.5 text-sm font-medium transition disabled:opacity-45',
              targetType === 'conversation'
                ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-secondary)]'
            )}
          >
            {isAr ? 'عميل المحادثة الحالية' : 'Current conversation customer'}
          </button>
          <button
            type="button"
            onClick={() => setTargetType('segment')}
            className={cn(
              'flex-1 rounded-lg py-1.5 text-sm font-medium transition',
              targetType === 'segment'
                ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-secondary)]'
            )}
          >
            {isAr ? 'مجموعة / مجلد عملاء' : 'Customers group / folder'}
          </button>
        </div>

        {targetType === 'segment' && (
          <select
            value={segmentId}
            onChange={(e) => setSegmentId(e.target.value)}
            className="h-9 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-sm"
          >
            {folders.map((f) => (
              <option key={f.id} value={f.id}>
                {isAr ? 'مجلد' : 'Folder'}: {f.name}
              </option>
            ))}
          </select>
        )}

        <div>
          <label className="mb-1 block text-sm font-medium text-[var(--ink-secondary)]">
            {isAr ? 'وصف المهمة / الهدف' : 'Task / goal description'}
          </label>
          <textarea
            rows={3}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder={
              isAr
                ? 'مثال: اقفل صفقة باقة المتجر السنوية مع خصم 10% وتأكيد عنوان الشحن...'
                : 'e.g. Close the annual store bundle deal with a 10% discount and confirm the shipping address...'
            }
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3 text-sm focus:border-[var(--theme-accent)] focus:outline-none"
          />
        </div>

        <div className="space-y-2 text-sm text-[var(--ink-secondary)]">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={autoReply}
              onChange={(e) => setAutoReply(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--theme-accent)]"
            />
            <span>
              {isAr
                ? 'اقتراح ردود ذكية تلقائياً في المسودة للمراجعة قبل الإرسال'
                : 'Suggest smart replies in the draft for review before sending'}
            </span>
          </label>
          {targetType === 'conversation' && activeConversation && (
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={insertOpeningDraft}
                onChange={(e) => setInsertOpeningDraft(e.target.checked)}
                className="h-4 w-4 rounded accent-[var(--theme-accent)]"
              />
              <span>
                {isAr
                  ? 'إدراج مسودة افتتاحية في صندوق الرد (لا تُرسل تلقائياً)'
                  : 'Insert an opening draft into the reply box (not sent automatically)'}
              </span>
            </label>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-[var(--border-hairline)] px-4 text-sm text-[var(--ink-secondary)]"
          >
            {isAr ? 'إلغاء' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={!goal.trim()}
            onClick={handleConfirm}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-5 text-sm font-medium text-white hover:bg-[var(--theme-accent-hover)] disabled:opacity-45"
          >
            <Target className="h-3.5 w-3.5" />
            <span>{isAr ? 'تفعيل التوكيل' : 'Enable delegation'}</span>
          </button>
        </div>
      </div>
    </InboxModalShell>
  );
}

/* =========================================================================
 * 6. Inbox Settings Modal (screenshot 11 sections + Connected Stores)
 * ========================================================================= */
export type InboxSettingsTab = 'agents' | 'keys' | 'folders' | 'team' | 'stores';

export function InboxSettingsModal({
  open,
  initialTab,
  agents,
  workspaceAgents = [],
  teamMembers,
  folders,
  stores,
  onClose,
  onAddAgent,
  onHostWorkspaceAgent,
  onUpdateAgent,
  onDeleteAgent,
  onOpenWorkspaceAgents,
  onAddMember,
  onDeleteMember,
  onAddFolder,
  onDeleteFolder,
  onToggleStore,
}: {
  open: boolean;
  initialTab: InboxSettingsTab;
  agents: InboxAgentConfig[];
  workspaceAgents?: Agent[];
  teamMembers: InboxTeamMember[];
  folders: InboxFolder[];
  stores: ConnectedStore[];
  onClose: () => void;
  onAddAgent: (payload: { name: string; responsibleMemberId: string | null }) => void;
  onHostWorkspaceAgent?: (wsAgent: Agent, responsibleMemberId: string | null) => void;
  onUpdateAgent: (agentId: string, partial: Partial<InboxAgentConfig>) => void;
  onDeleteAgent?: (agentId: string) => void;
  onOpenWorkspaceAgents?: () => void;
  onAddMember: (payload: { name: string; role: string; handle: string }) => void;
  onDeleteMember: (memberId: string) => void;
  onAddFolder: (name: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onToggleStore: (storeId: string) => void;
}) {
  const isAr = useInboxIsArabic();
  const [tab, setTab] = useState<InboxSettingsTab>(initialTab);
  const [newAgentName, setNewAgentName] = useState('');
  const [newAgentOwner, setNewAgentOwner] = useState(teamMembers[0]?.id ?? '');
  const [newFolderName, setNewFolderName] = useState('');
  const [mName, setMName] = useState('');
  const [mRole, setMRole] = useState('');
  const [mHandle, setMHandle] = useState('');

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  const tabs: Array<{ id: InboxSettingsTab; label: string; icon: typeof Bot }> = [
    { id: 'agents', label: isAr ? 'الوكلاء والإيجنت' : 'Agents', icon: Bot },
    { id: 'keys', label: isAr ? 'مفاتيح الوكلاء' : 'Agent keys', icon: KeyRound },
    { id: 'folders', label: isAr ? 'المجلدات والشارات' : 'Folders and tags', icon: FolderPlus },
    { id: 'team', label: isAr ? 'فريق العمل' : 'Team', icon: Users },
    { id: 'stores', label: isAr ? 'المتاجر المربوطة' : 'Connected stores', icon: Store },
  ];

  const hostedWsIds = new Set(
    agents.map((a) => a.workspaceAgentId).filter(Boolean) as string[]
  );

  return (
    <InboxModalShell open={open} title={isAr ? 'إعدادات مركز خدمة العملاء' : 'Customer service centre settings'} onClose={onClose} maxWidth="max-w-2xl">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1 rounded-xl bg-[var(--surface-sidebar)] p-1">
          {tabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition',
                  tab === item.id
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {tab === 'agents' && (
          <div className="space-y-4">
            {/* Onboarding Guide */}
            <div className="rounded-xl border border-[var(--theme-accent)]/25 bg-[var(--theme-accent)]/6 p-3.5 space-y-2">
              <div className="text-md font-bold text-[var(--ink-primary)]">
                {isAr
                  ? 'كيف تضيف أو تستضيف وكلاء في خدمة العملاء؟'
                  : 'How do you add or host agents in customer service?'}
              </div>
              <ol className="list-decimal list-inside space-y-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                <li>
                  {isAr ? 'الوكيل الافتراضي' : 'The default agent'}{' '}
                  <strong className="text-[var(--ink-primary)]">Zinok Customer</strong>{' '}
                  {isAr
                    ? 'مخصص لخدمة العملاء وجاهز للعمل فوراً.'
                    : 'is dedicated to customer service and ready to work right away.'}
                </li>
                <li>
                  {isAr ? 'يمكنك' : 'You can'}{' '}
                  <strong>{isAr ? 'استضافة أي وكيل' : 'host any agent'}</strong>{' '}
                  {isAr
                    ? 'أنشأته بالفعل في مساحة عمل Zinok من القائمة أدناه بنقرة واحدة، أو'
                    : 'you have already created in your Zinok workspace from the list below in one click, or'}{' '}
                  <strong>{isAr ? 'إنشاء وكيل جديد' : 'create a new agent'}</strong>{' '}
                  {isAr ? 'مباشرة هنا.' : 'right here.'}
                </li>
                <li>
                  {isAr
                    ? 'عند رد أي وكيل داخل المحادثة، يظهر للعميل وللفريق فقط باسم'
                    : 'When an agent replies inside a conversation, it appears to the customer and the team only as'}{' '}
                  <span dir="ltr" className="font-semibold text-[var(--theme-accent)]">
                    Agent - {isAr ? 'اسم الموظف' : 'Employee name'}
                  </span>{' '}
                  {isAr
                    ? 'دون إظهار اسم الوكيل الداخلي.'
                    : 'without exposing the internal agent name.'}
                </li>
              </ol>
              {onOpenWorkspaceAgents && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWorkspaceAgents();
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--theme-accent)]/40 bg-[var(--surface-card)] px-3 text-sm font-medium text-[var(--theme-accent)] hover:bg-[var(--theme-accent)]/10"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>
                    {isAr
                      ? 'إنشاء وكيل جديد في مساحة العمل الرئيسية'
                      : 'Create a new agent in the main workspace'}
                  </span>
                </button>
              )}
            </div>

            {/* Active Agents in Customer Service */}
            <div className="space-y-2">
              <div className="text-sm font-semibold text-[var(--ink-muted)]">
                {isAr ? 'الوكلاء المفعّلون في خدمة العملاء' : 'Agents enabled in customer service'}{' '}
                ({agents.length})
              </div>
              {agents.map((ag) => (
                <div
                  key={ag.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] p-3"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white"
                      style={{ backgroundColor: ag.color }}
                    >
                      <Bot className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-md font-semibold text-[var(--ink-primary)]">
                          {ag.name}
                        </span>
                        {ag.isDefault && (
                          <span className="rounded bg-[var(--theme-accent)]/12 px-1.5 py-0.5 text-2xs font-semibold text-[var(--theme-accent)]">
                            {isAr ? 'افتراضي' : 'Default'}
                          </span>
                        )}
                        {ag.source === 'workspace' && (
                          <span className="rounded bg-sky-500/12 px-1.5 py-0.5 text-2xs font-semibold text-sky-700 dark:text-sky-300">
                            {isAr ? 'مستضاف من مساحتك' : 'Hosted from your workspace'}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[var(--ink-muted)]">
                        {isAr ? 'يظهر في الشات بصيغة' : 'Appears in chat as'}{' '}
                        <span dir="ltr">Agent - {isAr ? 'اسم الموظف' : 'Employee name'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={ag.responsibleMemberId ?? ''}
                      onChange={(e) =>
                        onUpdateAgent(ag.id, { responsibleMemberId: e.target.value || null })
                      }
                      className="h-8 rounded-lg border border-[var(--border-hairline)] px-2 text-sm"
                    >
                      {teamMembers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateAgent(ag.id, { autoReplyEnabled: !ag.autoReplyEnabled })
                      }
                      className={cn(
                        'h-8 rounded-lg px-2.5 text-xs font-medium',
                        ag.autoReplyEnabled
                          ? 'bg-emerald-500/12 text-emerald-700'
                          : 'bg-[var(--surface-active)] text-[var(--ink-muted)]'
                      )}
                    >
                      {ag.autoReplyEnabled
                        ? isAr
                          ? 'رد تلقائي: مفعّل'
                          : 'Auto-reply: on'
                        : isAr
                          ? 'رد يدوي'
                          : 'Manual reply'}
                    </button>
                    {!ag.isDefault && onDeleteAgent && (
                      <button
                        type="button"
                        onClick={() => onDeleteAgent(ag.id)}
                        aria-label={isAr ? 'إزالة الوكيل' : 'Remove agent'}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-rose-500/10 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Host Existing Workspace Agents */}
            {workspaceAgents.length > 0 && onHostWorkspaceAgent && (
              <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3">
                <div className="text-sm font-semibold text-[var(--ink-muted)]">
                  {isAr ? 'استضافة وكلاء موجودين في مساحتك' : 'Host agents that exist in your workspace'}{' '}
                  ({workspaceAgents.length})
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {workspaceAgents.map((wa) => {
                    const isHosted = hostedWsIds.has(wa.id);
                    return (
                      <div
                        key={wa.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60 p-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white"
                            style={{ backgroundColor: wa.color || 'var(--theme-accent)' }}
                          >
                            <Bot className="h-3.5 w-3.5" />
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                              {wa.name}
                            </div>
                            <div className="truncate text-2xs text-[var(--ink-muted)]">
                              {wa.role || (isAr ? 'وكيل مساحة العمل' : 'Workspace agent')}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isHosted}
                          onClick={() => onHostWorkspaceAgent(wa, newAgentOwner || null)}
                          className={cn(
                            'h-7 shrink-0 rounded-lg px-2.5 text-xs font-semibold transition',
                            isHosted
                              ? 'bg-emerald-500/10 text-emerald-700 cursor-default'
                              : 'bg-[var(--theme-accent)] text-white hover:bg-[var(--theme-accent-hover)]'
                          )}
                        >
                          {isHosted ? (isAr ? 'مستضاف ✓' : 'Hosted ✓') : isAr ? 'استضافة' : 'Host'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quick Create Custom Agent */}
            <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3">
              <div className="text-sm font-semibold text-[var(--ink-muted)]">
                {isAr
                  ? 'أو أنشئ وكيلاً مخصصاً لخدمة العملاء مباشرة'
                  : 'Or create a dedicated customer-service agent right here'}
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={newAgentName}
                  onChange={(e) => setNewAgentName(e.target.value)}
                  placeholder={isAr ? 'اسم الوكيل الجديد...' : 'New agent name...'}
                  className="h-9 flex-1 min-w-[160px] rounded-lg border border-[var(--border-hairline)] px-3 text-sm"
                />
                <select
                  value={newAgentOwner}
                  onChange={(e) => setNewAgentOwner(e.target.value)}
                  className="h-9 rounded-lg border border-[var(--border-hairline)] px-2.5 text-sm"
                >
                  {teamMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {isAr ? 'المسؤول' : 'Owner'}: {m.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!newAgentName.trim()}
                  onClick={() => {
                    onAddAgent({
                      name: newAgentName.trim(),
                      responsibleMemberId: newAgentOwner || null,
                    });
                    setNewAgentName('');
                  }}
                  className="h-9 rounded-lg bg-[var(--theme-accent)] px-4 text-sm font-medium text-white disabled:opacity-45"
                >
                  {isAr ? 'إنشاء' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'keys' && (
          <div className="space-y-2">
            {agents.map((ag) => (
              <div
                key={ag.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] p-3"
              >
                <div>
                  <div className="text-md font-semibold text-[var(--ink-primary)]">{ag.name}</div>
                  <div dir="ltr" className="font-mono text-xs text-[var(--ink-muted)]">
                    {ag.apiKeyLabel}
                  </div>
                </div>
                <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700">
                  {isAr ? 'معرّف جاهز' : 'Ready handle'}
                </span>
              </div>
            ))}
          </div>
        )}

        {tab === 'folders' && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder={isAr ? 'اسم المجلد أو الشارة...' : 'Folder or tag name...'}
                className="h-9 flex-1 rounded-lg border border-[var(--border-hairline)] px-3 text-sm"
              />
              <button
                type="button"
                disabled={!newFolderName.trim()}
                onClick={() => {
                  onAddFolder(newFolderName.trim());
                  setNewFolderName('');
                }}
                className="h-9 rounded-lg bg-[var(--theme-accent)] px-4 text-sm font-medium text-white disabled:opacity-45"
              >
                {isAr ? 'إضافة مجلد' : 'Add folder'}
              </button>
            </div>
            <div className="space-y-1.5">
              {folders.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] px-3 py-2"
                >
                  <div className="flex items-center gap-2 text-md">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: f.color }} />
                    <span>{f.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteFolder(f.id)}
                    aria-label={isAr ? 'حذف المجلد' : 'Delete folder'}
                    className="rounded-md p-1 text-[var(--ink-muted)] hover:bg-rose-500/10 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'team' && (
          <div className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-4">
              <input
                type="text"
                value={mName}
                onChange={(e) => setMName(e.target.value)}
                placeholder={isAr ? 'الاسم' : 'Name'}
                className="h-9 rounded-lg border border-[var(--border-hairline)] px-2.5 text-sm"
              />
              <input
                type="text"
                value={mRole}
                onChange={(e) => setMRole(e.target.value)}
                placeholder={isAr ? 'الدور' : 'Role'}
                className="h-9 rounded-lg border border-[var(--border-hairline)] px-2.5 text-sm"
              />
              <input
                type="text"
                dir="ltr"
                value={mHandle}
                onChange={(e) => setMHandle(e.target.value)}
                placeholder="@handle"
                className="h-9 rounded-lg border border-[var(--border-hairline)] px-2.5 text-sm"
              />
              <button
                type="button"
                disabled={!mName.trim() || !mHandle.trim()}
                onClick={() => {
                  onAddMember({ name: mName.trim(), role: mRole.trim(), handle: mHandle.trim() });
                  setMName('');
                  setMRole('');
                  setMHandle('');
                }}
                className="h-9 rounded-lg bg-[var(--theme-accent)] px-3 text-sm font-medium text-white disabled:opacity-45"
              >
                + {isAr ? 'عضو' : 'Member'}
              </button>
            </div>
            <div className="space-y-1.5">
              {teamMembers.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] px-3 py-2"
                >
                  <div className="flex items-center gap-2.5">
                    <CustomerAvatar name={m.name} color={m.color} size="sm" />
                    <div>
                      <div className="text-md font-semibold">{m.name}</div>
                      <div className="text-xs text-[var(--ink-muted)]">
                        {m.role} · <span dir="ltr">{m.handle}</span>
                      </div>
                    </div>
                  </div>
                  {teamMembers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteMember(m.id)}
                      aria-label={isAr ? 'حذف العضو' : 'Delete member'}
                      className="rounded-md p-1 text-[var(--ink-muted)] hover:bg-rose-500/10 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'stores' && (
          <div className="space-y-2.5">
            {stores.map((st) => (
              <div
                key={st.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] p-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: st.accentColor }}
                  >
                    <Store className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-md font-semibold text-[var(--ink-primary)]">
                      {st.name}
                    </div>
                    <div dir="ltr" className="truncate text-xs text-[var(--ink-muted)]">
                      {st.domain}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleStore(st.id)}
                  className={cn(
                    'h-8 shrink-0 rounded-lg px-3.5 text-sm font-medium transition',
                    st.connected
                      ? 'bg-emerald-500/12 text-emerald-700 hover:bg-rose-500/12 hover:text-rose-600'
                      : 'bg-[var(--theme-accent)] text-white hover:bg-[var(--theme-accent-hover)]'
                  )}
                >
                  {st.connected ? (isAr ? 'مربوط' : 'Connected') : isAr ? 'ربط المتجر' : 'Connect store'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </InboxModalShell>
  );
}
