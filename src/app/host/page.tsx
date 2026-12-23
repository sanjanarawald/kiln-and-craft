'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Users,
  DollarSign,
  TrendingUp,
  Repeat,
  CalendarDays,
  Copy,
  Check,
  Plus,
  Trash2,
  Download,
  Camera,
  X,
  Pencil,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { toCsv } from '@/lib/csv';
import { formatCurrency } from '@/lib/format';
import { resizePhotos } from '@/lib/images';
import { Footer } from '@/components/layout/Footer';
import type { Expense, WorkshopEvent } from '@/lib/types';

type HostTab = 'overview' | 'events' | 'attendees' | 'customers' | 'expenses';
const HOST_TABS: HostTab[] = ['overview', 'events', 'attendees', 'customers', 'expenses'];
const MAX_RECAP_PHOTOS = 10;

export default function HostPanelPage() {
  const {
    events,
    bookings,
    expenses,
    currentUser,
    isLiveFirebase,
    updateEvent,
    deleteEvent,
    addPostEventRecap,
    addExpense,
    deleteExpense,
  } = useAppStore();

  const [tab, setTab] = useState<HostTab>('overview');
  const [toast, setToast] = useState<string | null>(null);

  // The open tab is kept in the address, so going back returns to it.
  useEffect(() => {
    const saved = new URLSearchParams(window.location.search).get('tab') as HostTab | null;
    if (saved && HOST_TABS.includes(saved)) setTab(saved);
  }, []);

  function openTab(next: HostTab) {
    setTab(next);
    window.history.replaceState(window.history.state, '', `/host?tab=${next}`);
  }

  const [deleteTarget, setDeleteTarget] = useState<WorkshopEvent | null>(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');

  // Expense form state
  const [expLabel, setExpLabel] = useState('');
  const [expCategory, setExpCategory] = useState<Expense['category']>('Materials');
  const [expAmount, setExpAmount] = useState('');
  const [expEventId, setExpEventId] = useState('');

  // Recap modal state
  const [recapEvent, setRecapEvent] = useState<WorkshopEvent | null>(null);
  const [recapSummary, setRecapSummary] = useState('');
  const [recapPhotos, setRecapPhotos] = useState<string[]>([]);
  const [recapCaption, setRecapCaption] = useState('');

  // Scope to host-maya by default so demo data is rich out of the box
  const activeHostId =
    isLiveFirebase
      ? currentUser?.id ?? ''
      : currentUser && events.some((e) => e.hostId === currentUser.id)
        ? currentUser.id
        : 'host-maya';

  const hostEvents = useMemo(
    () => events.filter((e) => e.hostId === activeHostId),
    [events, activeHostId]
  );

  const hostBookings = useMemo(
    () => bookings.filter((b) => b.hostId === activeHostId),
    [bookings, activeHostId]
  );

  const activeBookings = useMemo(
    () => hostBookings.filter((b) => b.status !== 'cancelled'),
    [hostBookings]
  );

  const hostExpenses = useMemo(
    () => expenses.filter((e) => e.hostId === activeHostId),
    [expenses, activeHostId]
  );

  const analytics = useMemo(() => {
    const totalPeopleBooked = activeBookings.reduce((sum, b) => sum + b.seats, 0);
    const grossRevenue = activeBookings.reduce((sum, b) => sum + b.totalAmount, 0);
    const platformFees = activeBookings.reduce((sum, b) => sum + b.platformFee, 0);
    const loggedExpensesTotal = hostExpenses.reduce((sum, e) => sum + e.amount, 0);
    const netProfit = grossRevenue - platformFees - loggedExpensesTotal;

    const totalCapacity = hostEvents.reduce((sum, e) => sum + e.capacity, 0);
    const totalEventBooked = hostEvents.reduce((sum, e) => sum + e.bookedCount, 0);
    const occupancyRate =
      totalCapacity > 0 ? Math.round((totalEventBooked / totalCapacity) * 100) : 0;

    // Group unique customers by email
    const customerMap = new Map<
      string,
      {
        email: string;
        name: string;
        bookingsCount: number;
        totalSeats: number;
        totalSpent: number;
        lastEvent: string;
        lastDate: string;
      }
    >();

    for (const b of activeBookings) {
      const key = b.attendeeEmail.toLowerCase();
      const existing = customerMap.get(key);
      if (existing) {
        existing.bookingsCount += 1;
        existing.totalSeats += b.seats;
        existing.totalSpent += b.totalAmount;
        if (b.createdAt > existing.lastDate) {
          existing.lastDate = b.createdAt;
          existing.lastEvent = b.eventTitle;
        }
      } else {
        customerMap.set(key, {
          email: b.attendeeEmail,
          name: b.attendeeName,
          bookingsCount: 1,
          totalSeats: b.seats,
          totalSpent: b.totalAmount,
          lastEvent: b.eventTitle,
          lastDate: b.createdAt,
        });
      }
    }

    const customers = Array.from(customerMap.values()).sort(
      (a, b) => b.bookingsCount - a.bookingsCount || b.totalSpent - a.totalSpent
    );
    const returningCustomers = customers.filter((c) => c.bookingsCount >= 2);
    const returningRate =
      customers.length > 0
        ? Math.round((returningCustomers.length / customers.length) * 100)
        : 0;

    // Per-event chart data
    const eventChartData = hostEvents.map((ev) => {
      const evBookings = activeBookings.filter((b) => b.eventId === ev.id);
      const rev = evBookings.reduce((s, b) => s + b.totalAmount, 0);
      const fees = evBookings.reduce((s, b) => s + b.platformFee, 0);
      const exp = hostExpenses
        .filter((x) => x.eventId === ev.id)
        .reduce((s, x) => s + x.amount, 0);
      return {
        name: ev.title.length > 18 ? `${ev.title.slice(0, 17)}…` : ev.title,
        revenue: rev,
        profit: Math.max(0, rev - fees - exp),
        booked: ev.bookedCount,
      };
    });

    const repeatPieData = [
      { name: 'Returning', value: returningCustomers.length },
      { name: 'New', value: Math.max(0, customers.length - returningCustomers.length) },
    ];

    return {
      totalPeopleBooked,
      grossRevenue,
      platformFees,
      loggedExpensesTotal,
      netProfit,
      occupancyRate,
      customers,
      returningCustomersCount: returningCustomers.length,
      returningRate,
      eventChartData,
      repeatPieData,
    };
  }, [activeBookings, hostEvents, hostExpenses]);

  const emailBookingCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const b of activeBookings) {
      const key = b.attendeeEmail.toLowerCase();
      map[key] = (map[key] || 0) + 1;
    }
    return map;
  }, [activeBookings]);

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    setModalError('');
    try {
      await deleteEvent(deleteTarget.id);
      flash(`Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
    } catch (err) {
      console.error(err);
      setModalError('Could not delete. Check your connection and try again.');
    }
    setSaving(false);
  }

  function openRecap(ev: WorkshopEvent) {
    setRecapEvent(ev);
    setRecapSummary(ev.postEventRecap?.summary || '');
    setRecapPhotos([]);
    setRecapCaption('');
    setModalError('');
  }

  async function handleRecapFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    const room = MAX_RECAP_PHOTOS - recapPhotos.length;
    const tried = files.slice(0, room);
    const urls = await resizePhotos(tried);
    setRecapPhotos((prev) => [...prev, ...urls].slice(0, MAX_RECAP_PHOTOS));
    setModalError(
      urls.length < tried.length
        ? 'Some files could not be read. Use JPG, PNG or WebP images.'
        : files.length > room
          ? `You can add up to ${MAX_RECAP_PHOTOS} photos at a time.`
          : ''
    );
  }

  function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number(expAmount);
    if (!expLabel.trim() || !amt || amt <= 0) return;
    const targetEv = hostEvents.find((ev) => ev.id === expEventId) || hostEvents[0];
    if (!targetEv) return;

    addExpense({
      hostId: activeHostId,
      eventId: targetEv.id,
      eventTitle: targetEv.title,
      label: expLabel.trim(),
      category: expCategory,
      amount: amt,
    });
    setExpLabel('');
    setExpAmount('');
    flash('Expense logged — net profit updated.');
  }

  async function handleSaveRecap(e: React.FormEvent) {
    e.preventDefault();
    if (!recapEvent) return;
    setSaving(true);
    setModalError('');
    const caption = recapCaption.trim();
    try {
      await addPostEventRecap(
        recapEvent.id,
        recapSummary.trim(),
        recapPhotos.map((url) => ({ url, alt: caption || recapEvent.title, caption }))
      );
      setRecapEvent(null);
      flash('Post-event recap added to Past Events Showcase.');
    } catch (err) {
      console.error(err);
      const message = (err as Error).message ?? '';
      setModalError(
        message.includes('browser storage')
          ? message
          : 'Could not save the recap. Check your connection and try again.'
      );
    }
    setSaving(false);
  }

  function exportAttendeesCsv() {
    const header = ['Ticket Code', 'Workshop', 'Attendee', 'Email', 'Seats', 'Total', 'Status'];
    const rows = hostBookings.map((b) => [
      b.ticketCode,
      b.eventTitle,
      b.attendeeName,
      b.attendeeEmail,
      b.seats,
      b.totalAmount,
      b.status,
    ]);
    const csv = toCsv([header, ...rows]);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kiln-and-craft-attendees.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  const tabs: Array<{ id: HostTab; label: string }> = [
    { id: 'overview', label: 'Analytics' },
    { id: 'events', label: `Your Events (${hostEvents.length})` },
    { id: 'attendees', label: `Attendees (${activeBookings.length})` },
    { id: 'customers', label: `Returning Customers (${analytics.returningCustomersCount})` },
    { id: 'expenses', label: 'Expenses & Profit' },
  ];

  return (
    <div className="min-h-screen bg-blush/45">
      <div className="mx-auto max-w-[1060px] px-5 pb-20 pt-10 sm:px-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-muted">
              Host Studio Dashboard · Hearthstone Clay Studio
            </p>
            <h1 className="mt-1 font-serif text-[34px] font-semibold tracking-tight text-ink sm:text-[38px]">
              Your studio performance
            </h1>
          </div>
          <Link href="/create" className="kc-btn-primary gap-1.5 self-start sm:self-auto">
            <Plus className="h-4 w-4" />
            Host new workshop
          </Link>
        </div>

        {toast && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-sage/25 bg-sage-tint px-4 py-2.5 text-[13px] font-medium text-sage">
            <Check className="h-4 w-4" />
            {toast}
          </div>
        )}

        {/* KPI Cards */}
        <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-blush-border bg-white p-5">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="font-mono text-[10.5px] uppercase tracking-wider">
                People Booked
              </span>
              <Users className="h-4 w-4 text-kiln" />
            </div>
            <p className="mt-2 font-serif text-[30px] font-semibold text-ink">
              {analytics.totalPeopleBooked}
            </p>
            <p className="mt-0.5 text-[12px] text-ink-muted">
              {analytics.occupancyRate}% occupancy across {hostEvents.length} events
            </p>
          </div>

          <div className="rounded-2xl border border-blush-border bg-white p-5">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="font-mono text-[10.5px] uppercase tracking-wider">
                Gross Revenue
              </span>
              <DollarSign className="h-4 w-4 text-kiln" />
            </div>
            <p className="mt-2 font-serif text-[30px] font-semibold text-ink">
              {formatCurrency(analytics.grossRevenue)}
            </p>
            <p className="mt-0.5 text-[12px] text-ink-muted">
              Fees: {formatCurrency(analytics.platformFees)} (8%)
            </p>
          </div>

          <div className="rounded-2xl border border-blush-border bg-white p-5">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="font-mono text-[10.5px] uppercase tracking-wider">
                Net Profit
              </span>
              <TrendingUp className="h-4 w-4 text-sage" />
            </div>
            <p className="mt-2 font-serif text-[30px] font-semibold text-sage">
              {formatCurrency(analytics.netProfit)}
            </p>
            <p className="mt-0.5 text-[12px] text-ink-muted">
              After fees &amp; {formatCurrency(analytics.loggedExpensesTotal)} expenses
            </p>
          </div>

          <div className="rounded-2xl border border-blush-border bg-white p-5">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="font-mono text-[10.5px] uppercase tracking-wider">
                Returning Guests
              </span>
              <Repeat className="h-4 w-4 text-kiln" />
            </div>
            <p className="mt-2 font-serif text-[30px] font-semibold text-ink">
              {analytics.returningCustomersCount}
            </p>
            <p className="mt-0.5 text-[12px] text-ink-muted">
              {analytics.returningRate}% repeat customer rate
            </p>
          </div>
        </div>

        {/* Sub Navigation Tabs */}
        <div className="mt-8 flex flex-wrap gap-2 border-b border-blush-border pb-4">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => openTab(t.id)}
              className={`rounded-full px-4 py-1.5 text-[12.5px] font-medium transition-colors ${
                tab === t.id
                  ? 'bg-kiln text-white'
                  : 'border border-blush-border bg-white text-ink-body hover:border-kiln/40 hover:text-kiln'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB 1: ANALYTICS OVERVIEW */}
        {tab === 'overview' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-blush-border bg-white p-6 lg:col-span-8">
              <h2 className="font-serif text-[20px] font-medium text-ink">
                Revenue vs. Net Profit by Workshop
              </h2>
              <p className="mt-0.5 text-[12.5px] text-ink-muted">
                Calculated from confirmed bookings minus platform fees and logged expenses.
              </p>
              <div className="mt-6 h-[270px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.eventChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EEDBD3" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: '#857770' }}
                      axisLine={{ stroke: '#EEDBD3' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#857770' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `$${v}`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #EEDBD3',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="revenue" name="Revenue ($)" fill="#822914" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="profit" name="Net Profit ($)" fill="#31573B" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-blush-border bg-white p-6 lg:col-span-4">
              <h2 className="font-serif text-[20px] font-medium text-ink">
                New vs. Returning
              </h2>
              <p className="mt-0.5 text-[12.5px] text-ink-muted">
                Unique makers who booked 2+ sessions with your studio.
              </p>
              <div className="mt-4 h-[210px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.repeatPieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      <Cell fill="#822914" />
                      <Cell fill="#EEDBD3" />
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #EEDBD3',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex justify-center gap-6 text-[12px]">
                <span className="inline-flex items-center gap-1.5 text-ink-body">
                  <span className="h-2.5 w-2.5 rounded-full bg-kiln" />
                  Returning ({analytics.returningCustomersCount})
                </span>
                <span className="inline-flex items-center gap-1.5 text-ink-body">
                  <span className="h-2.5 w-2.5 rounded-full bg-blush-border" />
                  New ({analytics.customers.length - analytics.returningCustomersCount})
                </span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: YOUR EVENTS */}
        {tab === 'events' && (
          <div className="mt-6 space-y-4">
            {hostEvents.map((ev) => {
              const rev = activeBookings
                .filter((b) => b.eventId === ev.id)
                .reduce((s, b) => s + b.totalAmount, 0);
              const exp = hostExpenses
                .filter((x) => x.eventId === ev.id)
                .reduce((s, x) => s + x.amount, 0);
              const isPast = ev.status === 'expired';

              return (
                <div
                  key={ev.id}
                  className="flex flex-col gap-4 rounded-2xl border border-blush-border bg-white p-5 sm:flex-row sm:flex-wrap sm:items-center"
                >
                  <img
                    src={ev.coverImage}
                    alt={ev.coverAlt}
                    className="h-20 w-24 shrink-0 rounded-xl object-cover bg-blush"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10.5px] uppercase tracking-wider text-ink-muted">
                        {ev.dateDisplay}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                          isPast
                            ? 'bg-ink text-white'
                            : ev.status === 'sold_out'
                              ? 'bg-kiln-tint text-kiln'
                              : 'bg-sage-tint text-sage'
                        }`}
                      >
                        {ev.status.replace('_', ' ')}
                      </span>
                    </div>
                    <Link
                      href={`/events/${ev.slug}?from=host`}
                      className="mt-1 block font-serif text-[20px] font-medium text-ink hover:text-kiln"
                    >
                      {ev.title}
                    </Link>
                    <p className="mt-1 font-mono text-[11px] text-ink-muted">
                      {ev.bookedCount}/{ev.capacity} booked · Revenue {formatCurrency(rev)} ·
                      Expenses {formatCurrency(exp)}
                    </p>
                  </div>

                  <div className="flex w-full flex-wrap gap-2 sm:justify-end">
                    <Link
                      href={`/create?edit=${ev.id}`}
                      className="kc-btn-outline gap-1.5 px-3.5 py-1.5 text-[12px]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Link>
                    <Link
                      href={`/create?next=${ev.id}`}
                      className="kc-btn-outline gap-1.5 px-3.5 py-1.5 text-[12px]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Run next edition
                    </Link>
                    <button
                      type="button"
                      onClick={() => openRecap(ev)}
                      className="kc-btn-outline gap-1.5 px-3.5 py-1.5 text-[12px]"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      Add recap
                    </button>
                    {!isPast && (
                      <button
                        type="button"
                        onClick={() => {
                          updateEvent(ev.id, {
                            status: 'expired',
                            showInPastShowcase: true,
                          });
                          flash(`Marked "${ev.title}" as expired — now visible in Past Showcase.`);
                        }}
                        className="rounded-full border border-blush-border px-3.5 py-1.5 text-[12px] text-ink-muted hover:border-ink hover:text-ink"
                      >
                        <CalendarDays className="mr-1 inline h-3.5 w-3.5" />
                        Mark ended
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteTarget(ev);
                        setModalError('');
                      }}
                      className="rounded-full border border-blush-border px-3.5 py-1.5 text-[12px] text-kiln hover:border-kiln"
                    >
                      <Trash2 className="mr-1 inline h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 3: ATTENDEES & CHECK-IN */}
        {tab === 'attendees' && (
          <div className="mt-6 overflow-hidden rounded-2xl border border-blush-border bg-white">
            <div className="flex items-center justify-between border-b border-blush-border px-5 py-4">
              <h2 className="font-serif text-[20px] font-medium text-ink">
                Attendee Roster
              </h2>
              <button
                type="button"
                onClick={exportAttendeesCsv}
                className="kc-btn-outline gap-1.5 px-3.5 py-1.5 text-[12px]"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-[13px]">
                <thead className="border-b border-blush-border bg-blush/50 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  <tr>
                    <th className="px-5 py-3">Guest</th>
                    <th className="px-4 py-3">Workshop</th>
                    <th className="px-4 py-3">Ticket</th>
                    <th className="px-4 py-3">Seats</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blush-border/70">
                  {hostBookings.map((b) => {
                    const count = emailBookingCounts[b.attendeeEmail.toLowerCase()] || 1;
                    return (
                      <tr key={b.id} className="hover:bg-blush/25">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-ink">{b.attendeeName}</span>
                            {count >= 2 && (
                              <span className="rounded-full bg-sage-tint px-2 py-0.5 text-[10px] font-medium text-sage">
                                Returning ({count}×)
                              </span>
                            )}
                          </div>
                          <span className="text-[11.5px] text-ink-muted">
                            {b.attendeeEmail}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-ink-body">{b.eventTitle}</td>
                        <td className="px-4 py-3.5 font-mono text-[11.5px] text-ink-muted">
                          {b.ticketCode}
                        </td>
                        <td className="px-4 py-3.5 font-mono">{b.seats}</td>
                        <td className="px-4 py-3.5 font-medium text-ink">
                          {formatCurrency(b.totalAmount)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                              b.status === 'checked_in'
                                ? 'bg-sage-tint text-sage'
                                : b.status === 'cancelled'
                                  ? 'bg-kiln-tint text-kiln'
                                  : 'bg-blush text-ink-body'
                            }`}
                          >
                            {b.status.replace('_', ' ')}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: RETURNING CUSTOMERS CRM */}
        {tab === 'customers' && (
          <div className="mt-6 overflow-hidden rounded-2xl border border-blush-border bg-white">
            <div className="border-b border-blush-border px-5 py-4">
              <h2 className="font-serif text-[20px] font-medium text-ink">
                Customer Directory &amp; Repeat Makers
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-[13px]">
                <thead className="border-b border-blush-border bg-blush/50 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  <tr>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-4 py-3">Bookings</th>
                    <th className="px-4 py-3">Total Seats</th>
                    <th className="px-4 py-3">Total Spend</th>
                    <th className="px-4 py-3">Latest Workshop</th>
                    <th className="px-5 py-3">Loyalty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blush-border/70">
                  {analytics.customers.map((c) => (
                    <tr key={c.email} className="hover:bg-blush/25">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-ink">{c.name}</p>
                        <p className="text-[11.5px] text-ink-muted">{c.email}</p>
                      </td>
                      <td className="px-4 py-3.5 font-mono">{c.bookingsCount}</td>
                      <td className="px-4 py-3.5 font-mono">{c.totalSeats}</td>
                      <td className="px-4 py-3.5 font-medium text-kiln">
                        {formatCurrency(c.totalSpent)}
                      </td>
                      <td className="px-4 py-3.5 text-ink-body">{c.lastEvent}</td>
                      <td className="px-5 py-3.5">
                        {c.bookingsCount >= 2 ? (
                          <span className="rounded-full bg-sage-tint px-2.5 py-0.5 text-[11px] font-medium text-sage">
                            Returning
                          </span>
                        ) : (
                          <span className="rounded-full bg-blush px-2.5 py-0.5 text-[11px] text-ink-muted">
                            First visit
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: EXPENSES & PROFIT */}
        {tab === 'expenses' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleAddExpense}
              className="rounded-2xl border border-blush-border bg-white p-6 lg:col-span-5"
            >
              <h2 className="font-serif text-[20px] font-medium text-ink">
                Log workshop expense
              </h2>
              <p className="mt-0.5 text-[12.5px] text-ink-muted">
                Track clay, glazes, kiln firing, and venue costs to see true net profit.
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-ink">
                    Workshop
                  </label>
                  <select
                    value={expEventId}
                    onChange={(e) => setExpEventId(e.target.value)}
                    className="kc-input"
                  >
                    {hostEvents.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-ink">
                    Expense description
                  </label>
                  <input
                    type="text"
                    required
                    value={expLabel}
                    onChange={(e) => setExpLabel(e.target.value)}
                    placeholder="Speckled clay bags & glaze oxides"
                    className="kc-input"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[12px] font-semibold text-ink">
                      Category
                    </label>
                    <select
                      value={expCategory}
                      onChange={(e) =>
                        setExpCategory(e.target.value as Expense['category'])
                      }
                      className="kc-input"
                    >
                      <option value="Materials">Materials</option>
                      <option value="Kiln Firing">Kiln Firing</option>
                      <option value="Venue">Venue</option>
                      <option value="Tools">Tools</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[12px] font-semibold text-ink">
                      Amount ($)
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={expAmount}
                      onChange={(e) => setExpAmount(e.target.value)}
                      placeholder="120"
                      className="kc-input"
                    />
                  </div>
                </div>
                <button type="submit" className="kc-btn-primary w-full">
                  Add expense
                </button>
              </div>
            </form>

            <div className="rounded-2xl border border-blush-border bg-white p-6 lg:col-span-7">
              <div className="flex items-baseline justify-between">
                <h2 className="font-serif text-[20px] font-medium text-ink">
                  Recorded expenses
                </h2>
                <span className="font-mono text-[12px] font-medium text-kiln">
                  Total: {formatCurrency(analytics.loggedExpensesTotal)}
                </span>
              </div>
              <div className="mt-4 divide-y divide-blush-border/70">
                {hostExpenses.length === 0 ? (
                  <p className="py-8 text-center text-[13px] text-ink-muted">
                    No expenses logged yet.
                  </p>
                ) : (
                  hostExpenses.map((exp) => (
                    <div
                      key={exp.id}
                      className="flex items-center justify-between gap-4 py-3.5"
                    >
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-medium text-ink">
                          {exp.label}
                        </p>
                        <p className="text-[12px] text-ink-muted">
                          {exp.eventTitle} · {exp.category}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-[13px] font-medium text-ink">
                          {formatCurrency(exp.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteExpense(exp.id)}
                          aria-label="Delete expense"
                          className="rounded-full p-1 text-ink-subtle hover:bg-blush hover:text-kiln"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Delete confirmation */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm"
          onClick={() => !saving && setDeleteTarget(null)}
        >
          <div
            role="dialog"
            aria-label="Delete workshop"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-blush-border bg-white p-6 shadow-2xl"
          >
            <h3 className="font-serif text-[22px] font-medium text-ink">Delete this workshop?</h3>
            <p className="mt-2 text-[13px] leading-relaxed text-ink-body">
              &ldquo;{deleteTarget.title}&rdquo; and its photos will be removed for good.
              {activeBookings.some((b) => b.eventId === deleteTarget.id) &&
                ` ${activeBookings.filter((b) => b.eventId === deleteTarget.id).length} booking(s) will be cancelled. Guests are not emailed, so let them know.`}
            </p>
            {modalError && (
              <p role="alert" className="mt-2 text-[12.5px] text-kiln">
                {modalError}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setDeleteTarget(null)}
                className="kc-btn-outline px-4 py-2 text-[12.5px]"
              >
                Keep it
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleDelete}
                className="kc-btn-primary px-4 py-2 text-[12.5px]"
              >
                {saving ? 'Deleting…' : 'Delete workshop'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Post-Event Recap Modal */}
      {recapEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm"
          onClick={() => setRecapEvent(null)}
        >
          <form
            onSubmit={handleSaveRecap}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-blush-border bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-[22px] font-medium text-ink">
                Add post-event recap
              </h3>
              <button
                type="button"
                onClick={() => setRecapEvent(null)}
                className="rounded-full p-1 text-ink-muted hover:bg-blush"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-[12.5px] text-ink-muted">
              {recapEvent.title} — photos appear in the Past Events Showcase and future
              editions.
            </p>
            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-ink">
                  Recap summary
                </label>
                <textarea
                  rows={3}
                  required
                  aria-label="Recap summary"
                  value={recapSummary}
                  onChange={(e) => setRecapSummary(e.target.value)}
                  placeholder="Share highlights and finished piece notes from the group..."
                  className="kc-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-ink">
                  Upload photos (up to {MAX_RECAP_PHOTOS})
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  aria-label="Upload recap photos"
                  onChange={handleRecapFiles}
                  disabled={recapPhotos.length >= MAX_RECAP_PHOTOS}
                  className="block w-full text-[12.5px] text-ink-body file:mr-3 file:cursor-pointer file:rounded-full file:border file:border-blush-border file:bg-white file:px-4 file:py-1.5 file:text-[12px] file:font-medium file:text-kiln disabled:opacity-50"
                />
                {recapPhotos.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {recapPhotos.map((url, i) => (
                      <li key={i} className="relative h-16 w-16">
                        <img
                          src={url}
                          alt={`Recap photo ${i + 1}`}
                          className="h-full w-full rounded-lg border border-blush-border object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setRecapPhotos((prev) => prev.filter((_, j) => j !== i))}
                          aria-label={`Remove recap photo ${i + 1}`}
                          className="absolute right-0.5 top-0.5 rounded-full bg-white/90 p-0.5 text-ink hover:text-kiln"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-ink">
                  Photo caption
                </label>
                <input
                  type="text"
                  value={recapCaption}
                  onChange={(e) => setRecapCaption(e.target.value)}
                  placeholder="Finished stoneware unloaded after glaze firing"
                  className="kc-input"
                />
              </div>
              {modalError && (
                <p role="alert" className="text-[12.5px] text-kiln">
                  {modalError}
                </p>
              )}
              <button type="submit" disabled={saving} className="kc-btn-primary w-full">
                {saving ? 'Saving…' : 'Save recap & showcase'}
              </button>
            </div>
          </form>
        </div>
      )}

      <Footer />
    </div>
  );
}
