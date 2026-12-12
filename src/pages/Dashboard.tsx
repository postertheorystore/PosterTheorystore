import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import { Package, ChevronRight, AlertTriangle, XCircle, Truck, Check, X, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Link, useLocation } from 'react-router-dom';
import ProfilePanel, {
  YELLOW,
  MINT,
  LAVENDER,
  HALFTONE,
  Burst,
  btnBase,
  comicTitle,
} from '../components/ProfilePanel';

/* =========================================================
   CONSTANTS
========================================================= */
const RED = '#f4b8b0';
const PAPER = '#ffffff';
const SOFT_ACCENT = '#e9e7ff';

// White background with small black grid lines.
const GRID_BACKGROUND = {
  backgroundColor: '#ffffff',
  backgroundImage: `
    linear-gradient(rgba(0,0,0,0.18) 1px, transparent 1px),
    linear-gradient(90deg, rgba(0,0,0,0.18) 1px, transparent 1px)
  `,
  backgroundSize: '20px 20px',
};

const ORDER_STEPS = ['order_placed', 'verified', 'in_production', 'printed', 'ready_to_ship', 'out_for_delivery'];
const STEP_LABELS: Record<string, string> = {
  order_placed: 'Order Placed',
  verified: 'Verified',
  in_production: 'In Production',
  printed: 'Printed',
  ready_to_ship: 'Ready to Ship',
  out_for_delivery: 'Out for Delivery',
};
const STATUS_LABELS: Record<string, string> = {
  ...STEP_LABELS,
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const statusColor = (status: string) =>
  status === 'delivered' ? MINT : status === 'cancelled' ? RED : status === 'order_placed' ? LAVENDER : YELLOW;

const parseItems = (raw: any): any[] => {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

const panel = 'border-4 border-black shadow-[8px_8px_0px_0px_#000]';

/* =========================================================
   ORDER PROGRESS ROADMAP
========================================================= */
const Roadmap: React.FC<{ currentIdx: number; allDone: boolean }> = ({ currentIdx, allDone }) => (
  <div className="flex items-start overflow-x-auto pb-3 pt-2">
    {ORDER_STEPS.map((step, idx) => {
      const done = allDone || idx < currentIdx;
      const current = !allDone && idx === currentIdx;
      return (
        <React.Fragment key={step}>
          <div className="flex min-w-[84px] flex-col items-center">
            <motion.div
              animate={current ? { scale: [1, 1.15, 1], rotate: [-4, 4, -4] } : {}}
              transition={current ? { repeat: Infinity, duration: 1.6 } : {}}
              className="flex h-10 w-10 items-center justify-center border-[3px] border-black font-display text-sm font-black text-black"
              style={{
                background: done ? MINT : current ? YELLOW : '#fff',
                boxShadow: done || current ? '3px 3px 0 #000' : 'none',
                opacity: !done && !current ? 0.5 : 1,
                borderRadius: current ? '50%' : 0,
              }}
            >
              {done ? <Check className="h-5 w-5" strokeWidth={4} /> : idx + 1}
            </motion.div>
            <p
              className={`mt-2 text-center font-mono text-[9px] font-black uppercase leading-tight text-black ${
                !done && !current ? 'opacity-40' : ''
              }`}
            >
              {STEP_LABELS[step]}
            </p>
          </div>
          {idx < ORDER_STEPS.length - 1 && (
            <div
              className="mt-[18px] h-[6px] min-w-[18px] flex-1 border-y-[2px] border-black"
              style={{ background: allDone || idx < currentIdx ? MINT : '#fff', opacity: allDone || idx < currentIdx ? 1 : 0.4 }}
            />
          )}
        </React.Fragment>
      );
    })}
  </div>
);

/* =========================================================
   PAGE
========================================================= */
export default function Dashboard() {
  const { user, token } = useAuth();
  const location = useLocation();

  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);
  const [cancelModal, setCancelModal] = useState<number | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get('/api/orders/user', { headers: { Authorization: `Bearer ${token}` } });
        if (!cancelled) setOrders(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, token]);

  const stats = useMemo(() => {
    const active = orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled').length;
    const delivered = orders.filter((o) => o.status === 'delivered').length;
    return { total: orders.length, active, delivered };
  }, [orders]);

  const confirmCancel = async () => {
    if (!cancelModal) return;
    setCancelling(true);
    setCancelError('');
    try {
      await api.put(`/api/orders/${cancelModal}/cancel`, {}, { headers: { Authorization: `Bearer ${token}` } });
      setOrders((prev) => prev.map((o) => (o.id === cancelModal ? { ...o, status: 'cancelled' } : o)));
      setCancelModal(null);
    } catch (err: any) {
      setCancelError(err.response?.data?.error || 'Could not cancel this order. Please contact support.');
    } finally {
      setCancelling(false);
    }
  };

  const displayName = user?.name || user?.email?.split('@')[0] || 'FRIEND';

  /* ---------- loading ---------- */
  if (loading)
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-8" style={GRID_BACKGROUND}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
        >
          <Burst color={YELLOW} className="h-24 w-24">
            <span className="font-display text-xs font-black text-black">WAIT!</span>
          </Burst>
        </motion.div>
        <p className="border-[3px] border-black bg-white px-4 py-2 font-display text-lg font-black uppercase tracking-tight text-black shadow-[4px_4px_0px_0px_#000]">
          LOADING YOUR STUFF...
        </p>
      </div>
    );

  return (
    <div className="relative min-h-screen overflow-hidden pb-32 pt-24 sm:pt-36" style={GRID_BACKGROUND}>
      {/* floating comic sound-effects in the background */}
      <div className="pointer-events-none absolute inset-0 hidden lg:block" aria-hidden>
        <motion.div animate={{ y: [0, -10, 0], rotate: [-12, -8, -12] }} transition={{ repeat: Infinity, duration: 5 }} className="absolute right-[4%] top-40">
          <Burst color={LAVENDER} className="h-28 w-28">
            <span className="font-display text-lg font-black text-black">BAM!</span>
          </Burst>
        </motion.div>
        <motion.div animate={{ y: [0, 12, 0], rotate: [8, 12, 8] }} transition={{ repeat: Infinity, duration: 6 }} className="absolute bottom-24 left-[2%]">
          <Burst color={MINT} className="h-24 w-24">
            <span className="font-display text-base font-black text-black">ZAP!</span>
          </Burst>
        </motion.div>
      </div>

      <div className="relative mx-auto max-w-7xl px-6">
        {/* ====================== HEADER ====================== */}
        <motion.header
          initial={{ opacity: 0, y: -30, rotate: -2 }}
          animate={{ opacity: 1, y: 0, rotate: -0.6 }}
          transition={{ type: 'spring', stiffness: 220, damping: 16 }}
          className={`${panel} relative mb-12 flex flex-col items-start justify-between gap-8 p-8 sm:p-10 md:flex-row md:items-center`}
          style={{ background: '#ffffff', boxShadow: '12px 12px 0 #000' }}
        >
          <div>
            <span className="mb-4 inline-block rotate-2 border-[3px] border-black bg-white px-3 py-1 font-mono text-[11px] font-black uppercase tracking-widest text-black shadow-[3px_3px_0px_0px_#000]">
              Welcome back
            </span>
            <h1 className="font-display text-5xl font-black uppercase leading-none tracking-tighter text-black sm:text-7xl">
              HELLO,<br />
              {displayName}!
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {user?.is_admin && (
              <Link to="/admin" className={btnBase} style={{ background: LAVENDER }}>
                ADMIN TERMINAL
              </Link>
            )}
            <Link to="/collection" className={btnBase} style={{ background: MINT }}>
              <Sparkles className="h-4 w-4" />
              SHOP POSTERS
            </Link>
          </div>
        </motion.header>

        {/* ====================== STATS ====================== */}
        <div className="mb-16 grid grid-cols-3 gap-4 sm:gap-8">
          {[
            { label: 'Orders', value: stats.total, color: LAVENDER, rot: -1.5 },
            { label: 'On the way', value: stats.active, color: YELLOW, rot: 1 },
            { label: 'Delivered', value: stats.delivered, color: MINT, rot: -1 },
          ].map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, scale: 0.7, rotate: 0 }}
              animate={{ opacity: 1, scale: 1, rotate: s.rot }}
              whileHover={{ rotate: 0, y: -4 }}
              transition={{ type: 'spring', stiffness: 300, damping: 16, delay: 0.1 + i * 0.08 }}
              className={`${panel} p-4 text-center sm:p-6`}
              style={{ background: s.color, ...HALFTONE }}
            >
              <p className="font-display text-4xl font-black leading-none text-black sm:text-6xl" style={{ textShadow: '3px 3px 0 #fff' }}>
                {s.value}
              </p>
              <p className="mt-2 font-mono text-[9px] font-black uppercase tracking-widest text-black sm:text-[11px]">{s.label}</p>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-14 lg:grid-cols-12">
          {/* ====================== MAIN ====================== */}
          <div className="space-y-20 lg:col-span-8">
            {/* ---------- ORDERS ---------- */}
            <section>
              <div className="mb-8 flex flex-wrap items-center gap-5">
                <span
                  className="flex h-14 w-14 items-center justify-center border-4 border-black shadow-[4px_4px_0px_0px_#000]"
                  style={{ background: MINT, transform: 'rotate(-6deg)' }}
                >
                  <Package className="h-7 w-7 text-black" />
                </span>
                <h2 className="font-display text-4xl font-black uppercase leading-none tracking-tighter text-black sm:text-5xl" style={comicTitle}>
                  YOUR ORDERS
                </h2>
              </div>

              {orders.length > 0 ? (
                <div className="space-y-8">
                  {orders.map((order: any, oi: number) => {
                    const isExpanded = expandedOrderId === order.id;
                    const items = parseItems(order.items);
                    const currentStepIdx = ORDER_STEPS.indexOf(order.status);
                    const isCancelled = order.status === 'cancelled';
                    const isDelivered = order.status === 'delivered';
                    const canCancel = !isCancelled && !isDelivered && currentStepIdx >= 0 && currentStepIdx < 2;
                    const total = Number(order.total) || 0;

                    return (
                      <motion.div
                        key={order.id}
                        initial={{ opacity: 0, y: 30, rotate: 0 }}
                        animate={{ opacity: 1, y: 0, rotate: isExpanded ? 0 : oi % 2 ? 0.4 : -0.4 }}
                        transition={{ type: 'spring', stiffness: 240, damping: 20, delay: Math.min(oi * 0.06, 0.4) }}
                        className={`${panel} relative bg-white`}
                        style={isExpanded ? { boxShadow: '4px 4px 0 #000', transform: 'translate(4px,4px)' } : undefined}
                      >
                        {/* collapsed row */}
                        <button
                          onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                          aria-expanded={isExpanded}
                          className="group flex w-full flex-col gap-5 p-6 text-left sm:flex-row sm:items-center sm:justify-between sm:p-8"
                        >
                          <div>
                            <span className="mb-2 inline-block border-[3px] border-black bg-black px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-widest text-white">
                              ORDER #{order.id}
                            </span>
                            <p className="font-display text-4xl font-black leading-none tracking-tighter text-black sm:text-5xl">
                              &#8377;{total.toLocaleString()}
                            </p>

                            {items.length > 0 && (
                              <div className="mt-4 flex items-center -space-x-3">
                                {items.slice(0, 4).map((it: any, i: number) => (
                                  <div key={i} className="h-14 w-10 overflow-hidden border-[3px] border-black bg-white shadow-[2px_2px_0px_0px_#000]" style={{ transform: `rotate(${(i - 1.5) * 4}deg)` }}>
                                    {it.image && <img src={it.image} alt="" className="h-full w-full object-cover" />}
                                  </div>
                                ))}
                                {items.length > 4 && (
                                  <span className="z-10 ml-5 border-[3px] border-black bg-white px-2 py-1 font-display text-xs font-black text-black">+{items.length - 4}</span>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="flex w-full items-center justify-between gap-5 sm:w-auto sm:justify-end">
                            <span
                              className="-rotate-2 border-[3px] border-black px-4 py-2 font-display text-sm font-black uppercase tracking-tight text-black shadow-[4px_4px_0px_0px_#000]"
                              style={{ background: statusColor(order.status) }}
                            >
                              {STATUS_LABELS[order.status as string] || order.status?.replace(/_/g, ' ')}
                            </span>
                            <span
                              className="flex h-12 w-12 items-center justify-center border-[3px] border-black text-black shadow-[3px_3px_0px_0px_#000] transition-all group-hover:bg-black group-hover:text-white"
                              style={{ background: isExpanded ? YELLOW : '#fff', transform: isExpanded ? 'rotate(90deg)' : undefined }}
                            >
                              <ChevronRight className="h-6 w-6" strokeWidth={3} />
                            </span>
                          </div>
                        </button>

                        {/* expanded details */}
                        <AnimatePresence initial={false}>
                          {isExpanded && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.25 }}
                              className="overflow-hidden"
                            >
                              <div className="space-y-8 border-t-4 border-dashed border-black p-6 sm:p-8" style={{ background: LAVENDER, ...HALFTONE }}>
                                {!isCancelled && (
                                  <div>
                                    <h4 className="mb-3 inline-block -rotate-1 border-[3px] border-black bg-white px-3 py-1 font-display text-base font-black uppercase text-black">
                                      WHERE'S MY ORDER?
                                    </h4>
                                    <Roadmap currentIdx={currentStepIdx} allDone={isDelivered} />
                                  </div>
                                )}

                                {order.courier_name && order.tracking_id && isDelivered && (
                                  <div className="border-4 border-black bg-white p-5 shadow-[6px_6px_0px_0px_#000]">
                                    <p className="mb-1 flex items-center gap-2 font-display text-sm font-black uppercase text-black">
                                      <Truck className="h-4 w-4" /> Shipped via {order.courier_name}
                                    </p>
                                    <p className="font-mono text-xs font-black text-black">Tracking #: {order.tracking_id}</p>
                                    <a
                                      href={
                                        order.courier_tracking_url
                                          ? order.courier_tracking_url.replace('{tracking_id}', order.tracking_id)
                                          : `https://www.google.com/search?q=${encodeURIComponent(order.courier_name)}+tracking+${encodeURIComponent(order.tracking_id)}`
                                      }
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className={`${btnBase} mt-4 !py-2 text-xs`}
                                      style={{ background: YELLOW }}
                                    >
                                      TRACK PACKAGE &rarr;
                                    </a>
                                  </div>
                                )}

                                {isCancelled && (
                                  <div className="border-4 border-black p-4 shadow-[4px_4px_0px_0px_#000]" style={{ background: RED }}>
                                    <p className="font-display text-sm font-black uppercase text-black">This order has been cancelled.</p>
                                  </div>
                                )}

                                {canCancel && (
                                  <div>
                                    <button
                                      onClick={() => {
                                        setCancelError('');
                                        setCancelModal(order.id);
                                      }}
                                      className={btnBase}
                                      style={{ background: RED }}
                                    >
                                      <X className="h-4 w-4" strokeWidth={4} /> CANCEL ORDER
                                    </button>
                                    <p className="mt-3 font-mono text-[10px] font-black uppercase text-black/70">Only possible before production starts.</p>
                                  </div>
                                )}

                                {!canCancel && !isCancelled && !isDelivered && (
                                  <div className="flex items-start gap-3 border-4 border-black p-4 shadow-[4px_4px_0px_0px_#000]" style={{ background: YELLOW }}>
                                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-black" />
                                    <p className="font-mono text-[11px] font-black uppercase text-black">
                                      Too late to cancel - your posters are in the works! Contact support if you need help.
                                    </p>
                                  </div>
                                )}

                                <div>
                                  <h4 className="mb-4 inline-block rotate-1 border-[3px] border-black bg-white px-3 py-1 font-display text-base font-black uppercase text-black">
                                    IN THE BOX
                                  </h4>
                                  <div className="space-y-4">
                                    {items.length > 0 ? (
                                      items.map((item: any, idx: number) => (
                                        <div key={idx} className="flex items-center justify-between gap-4 border-[3px] border-black bg-white p-3 shadow-[4px_4px_0px_0px_#000]">
                                          <div className="flex min-w-0 items-center gap-4">
                                            <div className="h-16 w-12 shrink-0 overflow-hidden border-[3px] border-black bg-white">
                                              {item.image && <img src={item.image} alt={item.title || item.name} className="h-full w-full object-cover" />}
                                            </div>
                                            <div className="min-w-0">
                                              <p className="truncate font-display text-sm font-black uppercase tracking-tight text-black">{item.title || item.name}</p>
                                              <p className="mt-1 font-mono text-[10px] font-black uppercase text-black/60">
                                                QTY {item.quantity || 1} // {item.collection || 'N/A'}
                                              </p>
                                            </div>
                                          </div>
                                          <p className="shrink-0 border-[3px] border-black px-2 py-1 font-display text-sm font-black text-black" style={{ background: MINT }}>
                                            &#8377;{Number(item.price || 0).toLocaleString()}
                                          </p>
                                        </div>
                                      ))
                                    ) : (
                                      <p className="border-[3px] border-dashed border-black bg-white p-4 font-mono text-[11px] font-black uppercase text-black/60">
                                        No item details saved for this order.
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </div>
              ) : (
                <div className={`${panel} bg-white p-12 text-center`} style={{ borderStyle: 'dashed' }}>
                  <p className="font-display text-4xl font-black uppercase tracking-tighter text-black" style={comicTitle}>
                    NO ORDERS YET!
                  </p>
                  <p className="mx-auto mt-4 max-w-xs font-mono text-[11px] font-black uppercase text-black/60">
                    Your first poster is waiting for you.
                  </p>
                  <Link to="/collection" className={`${btnBase} mt-8`} style={{ background: YELLOW }}>
                    EXPLORE THE COLLECTION
                  </Link>
                </div>
              )}
            </section>

            {/* ---------- PROFILE + ADDRESSES ---------- */}
            <ProfilePanel autoOpenAddresses={location.state?.activeTab === 'addresses'} />
          </div>

          {/* ====================== SIDEBAR ====================== */}
          <aside className="space-y-12 lg:col-span-4">
            <div className="space-y-12 lg:sticky lg:top-32">
              {/* ID card */}
              <motion.div
                initial={{ opacity: 0, rotate: 4, y: 20 }}
                animate={{ opacity: 1, rotate: 1.5, y: 0 }}
                whileHover={{ rotate: 0 }}
                transition={{ type: 'spring', stiffness: 240, damping: 18 }}
                className={`${panel} relative overflow-hidden p-8`}
                style={{ background: LAVENDER, ...HALFTONE, boxShadow: '10px 10px 0 #000' }}
              >
                <span className="mb-8 inline-block -rotate-2 border-[3px] border-black bg-black px-3 py-1 font-display text-sm font-black uppercase tracking-widest text-white">
                  MEMBER CARD
                </span>
                <div className="flex items-center gap-5">
                  <div
                    className="flex h-20 w-20 shrink-0 items-center justify-center border-4 border-black font-display text-4xl font-black text-black shadow-[5px_5px_0px_0px_#000]"
                    style={{ background: YELLOW, transform: 'rotate(-5deg)' }}
                  >
                    {(user?.name || user?.email)?.[0]?.toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-display text-2xl font-black uppercase leading-tight tracking-tighter text-black">{displayName}</p>
                    <p className="mt-1 truncate font-mono text-[10px] font-black uppercase text-black/60">{user?.email}</p>
                  </div>
                </div>
                <div className="mt-8 grid grid-cols-2 gap-4">
                  <div className="border-[3px] border-black bg-white p-3 text-center shadow-[3px_3px_0px_0px_#000]">
                    <p className="font-display text-2xl font-black text-black">{stats.total}</p>
                    <p className="font-mono text-[9px] font-black uppercase text-black/60">Orders</p>
                  </div>
                  <div className="border-[3px] border-black p-3 text-center shadow-[3px_3px_0px_0px_#000]" style={{ background: MINT }}>
                    <p className="font-display text-2xl font-black text-black">{stats.delivered}</p>
                    <p className="font-mono text-[9px] font-black uppercase text-black/60">Delivered</p>
                  </div>
                </div>
              </motion.div>

              {/* Referral ad panel */}
              <motion.div
                initial={{ opacity: 0, rotate: -4, y: 20 }}
                animate={{ opacity: 1, rotate: -1.5, y: 0 }}
                whileHover={{ rotate: 0 }}
                transition={{ type: 'spring', stiffness: 240, damping: 18, delay: 0.1 }}
                className={`${panel} relative p-8`}
                style={{ background: MINT, ...HALFTONE, boxShadow: '10px 10px 0 #000' }}
              >
                <Burst color={YELLOW} className="absolute -right-6 -top-8 z-10 h-24 w-24 rotate-12">
                  <span className="font-display text-lg font-black leading-none text-black">
                    20%<br />OFF
                  </span>
                </Burst>
                <h3 className="mb-5 font-display text-4xl font-black uppercase leading-[0.9] tracking-tighter text-black" style={{ textShadow: '3px 3px 0 #fff' }}>
                  JOIN THE<br />COLLECTIVE
                </h3>
                <p className="mb-7 border-[3px] border-black bg-white p-3 font-mono text-[10px] font-black uppercase leading-relaxed text-black shadow-[3px_3px_0px_0px_#000]">
                  Share the vision. Your referral gives 20% off and adds credits to your archive.
                </p>
                <button className={`${btnBase} w-full`} style={{ background: YELLOW }}>
                  GENERATE INVITE
                </button>
              </motion.div>
            </div>
          </aside>
        </div>
      </div>

      {/* ====================== CANCEL MODAL ====================== */}
      <AnimatePresence>
        {cancelModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[300] flex items-center justify-center p-4"
            onClick={() => setCancelModal(null)}
          >
            <div className="absolute inset-0 bg-black/60" style={HALFTONE} />
            <motion.div
              initial={{ scale: 0.6, rotate: -6, y: 40 }}
              animate={{ scale: 1, rotate: -1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 360, damping: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md border-4 border-black bg-white p-8 shadow-[12px_12px_0px_0px_#000]"
            >
              <button
                onClick={() => setCancelModal(null)}
                aria-label="Close"
                className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center border-[3px] border-black bg-white text-black shadow-[3px_3px_0px_0px_#000] transition-all hover:bg-black hover:text-white active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
              >
                <X className="h-4 w-4" strokeWidth={4} />
              </button>

              <div className="flex flex-col items-center text-center">
                <Burst color={RED} className="mb-5 h-24 w-24">
                  <XCircle className="h-9 w-9 text-black" />
                </Burst>
                <h3 className="mb-3 font-display text-4xl font-black uppercase tracking-tighter text-black" style={comicTitle}>
                  WAIT, WHAT?!
                </h3>
                <p className="mb-6 font-mono text-[11px] font-black uppercase leading-relaxed text-black/70">
                  Cancel this order? This can't be undone.
                </p>

                <div className="mb-6 w-full border-4 border-black p-4 text-left shadow-[4px_4px_0px_0px_#000]" style={{ background: YELLOW }}>
                  <p className="mb-2 font-display text-sm font-black uppercase text-black">Refund policy</p>
                  <ul className="list-disc space-y-1 pl-4 font-mono text-[10px] font-bold leading-relaxed text-black">
                    <li>Full refund within <span className="font-black">5-7 business days</span>.</li>
                    <li>Credited to your original payment method.</li>
                    <li>Questions? <span className="font-black">support@postertheory.com</span></li>
                  </ul>
                </div>

                {cancelError && (
                  <p className="mb-5 w-full border-[3px] border-black p-3 font-mono text-[11px] font-black uppercase text-black" style={{ background: RED }}>
                    {cancelError}
                  </p>
                )}

                <div className="flex w-full gap-4">
                  <button onClick={() => setCancelModal(null)} className={`${btnBase} flex-1`} style={{ background: MINT }}>
                    KEEP ORDER
                  </button>
                  <button onClick={confirmCancel} disabled={cancelling} className={`${btnBase} flex-1`} style={{ background: RED }}>
                    {cancelling ? 'CANCELLING...' : 'YES, CANCEL'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}