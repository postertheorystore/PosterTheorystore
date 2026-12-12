import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  User,
  MapPin,
  Plus,
  Star,
  Pencil,
  Trash2,
  Check,
  X,
  Crosshair,
  Phone,
  Mail,
  Home,
  Briefcase,
  Tag,
  Loader2,
} from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';

/* =========================================================
   BRAND COLOURS
========================================================= */
export const YELLOW = '#ffd230';
export const MINT = '#cffae5';
export const LAVENDER = '#f3e8ff';

/* =========================================================
   TYPES / CONSTANTS
========================================================= */
interface Address {
  id: number;
  label: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
}

type AddressForm = Omit<Address, 'id'>;

const EMPTY_FORM: AddressForm = {
  label: 'Home',
  line1: '',
  line2: '',
  city: '',
  state: '',
  pincode: '',
  is_default: false,
};

const LABEL_CHIPS = [
  { key: 'Home', icon: Home },
  { key: 'Work', icon: Briefcase },
  { key: 'Other', icon: Tag },
] as const;

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat',
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan',
  'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
];

/* =========================================================
   COMIC / BRUTALIST BUILDING BLOCKS
========================================================= */
export const HALFTONE: React.CSSProperties = {
  backgroundImage: 'radial-gradient(rgba(0,0,0,0.13) 1.3px, transparent 1.5px)',
  backgroundSize: '9px 9px',
};

const inputCls =
  'w-full border-[3px] border-black bg-white px-3 py-3 text-sm font-bold text-black ' +
  'placeholder:font-medium placeholder:text-black/30 focus:outline-none focus:bg-[#fffbe6] ' +
  'focus:-translate-x-[2px] focus:-translate-y-[2px] focus:shadow-[4px_4px_0px_0px_#000] transition-all';

export const btnBase =
  'inline-flex items-center justify-center gap-2 border-[3px] border-black px-5 py-3 ' +
  'font-display font-black uppercase tracking-tight text-black text-sm ' +
  'shadow-[4px_4px_0px_0px_#000] transition-all ' +
  'hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[6px_6px_0px_0px_#000] ' +
  'active:translate-x-[3px] active:translate-y-[3px] active:shadow-none ' +
  'disabled:opacity-40 disabled:pointer-events-none';

/** 12-point comic starburst, drawn as a black star with a coloured star on top. */
const burstPoints = (n = 12, outer = 50, inner = 38) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (Math.PI * i) / n - Math.PI / 2;
    const r = i % 2 ? inner : outer;
    return `${50 + r * Math.cos(a)}% ${50 + r * Math.sin(a)}%`;
  }).join(',');
export const BURST = `polygon(${burstPoints()})`;

export const Burst: React.FC<{ color: string; className?: string; children: React.ReactNode }> = ({
  color,
  className = '',
  children,
}) => (
  <div className={`relative shrink-0 ${className}`}>
    <div className="absolute inset-0 bg-black" style={{ clipPath: BURST }} />
    <div
      className="absolute inset-[4px] flex items-center justify-center text-center"
      style={{ clipPath: BURST, background: color }}
    >
      {children}
    </div>
  </div>
);

const Field: React.FC<{ label: string; hint?: React.ReactNode; children: React.ReactNode }> = ({
  label,
  hint,
  children,
}) => (
  <label className="block">
    <span className="mb-1.5 inline-block bg-black px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-widest text-white">
      {label}
    </span>
    {children}
    {hint && <div className="mt-1.5 font-mono text-[10px] font-bold uppercase text-black/60">{hint}</div>}
  </label>
);

const StepBadge: React.FC<{ n: number; color: string }> = ({ n, color }) => (
  <span
    className="flex h-10 w-10 shrink-0 items-center justify-center border-[3px] border-black font-display text-xl font-black text-black shadow-[3px_3px_0px_0px_#000]"
    style={{ background: color, transform: 'rotate(-6deg)' }}
  >
    {n}
  </span>
);

export const comicTitle: React.CSSProperties = { textShadow: `3px 3px 0 ${YELLOW}, 3px 3px 0 ${YELLOW}` };

/* =========================================================
   COMPONENT
========================================================= */
interface ProfilePanelProps {
  /** open the address form straight away (e.g. coming from checkout) */
  autoOpenAddresses?: boolean;
}

export default function ProfilePanel({ autoOpenAddresses = false }: ProfilePanelProps) {
  const { user, token, refreshUser } = useAuth();
  const authHeaders = useMemo(() => ({ headers: { Authorization: `Bearer ${token}` } }), [token]);

  /* ---------- toast ---------- */
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const say = useCallback((type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);
  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);

  /* ---------- profile ---------- */
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
    }
  }, [user]);

  const phoneValid = phone.length === 10 && /^[6-9]/.test(phone);
  const phoneError = phone.length > 0 && !phoneValid;
  const profileDirty = name !== (user?.name || '') || phone !== (user?.phone || '');

  const saveProfile = async () => {
    if (phone && !phoneValid) return say('err', 'Mobile must be 10 digits, starting 6-9');
    setSaving(true);
    try {
      await api.put('/api/profile', { name, phone }, authHeaders);
      await refreshUser();
      say('ok', 'DETAILS SAVED!');
    } catch (err: any) {
      say('err', err.response?.data?.error || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  /* ---------- addresses ---------- */
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addrLoading, setAddrLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);
  const [form, setForm] = useState<AddressForm>(EMPTY_FORM);
  const [otherLabel, setOtherLabel] = useState(false);
  const [addrSaving, setAddrSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  const [locating, setLocating] = useState(false);
  const [pinLoading, setPinLoading] = useState(false);
  const [pinHint, setPinHint] = useState('');

  const sectionRef = useRef<HTMLDivElement>(null);
  const autoOpened = useRef(false);

  const loadAddresses = useCallback(async () => {
    try {
      const res = await api.get('/api/profile/addresses', authHeaders);
      const list: Address[] = Array.isArray(res.data) ? res.data : [];
      setAddresses(list);
      return list;
    } catch (err) {
      console.error(err);
      return [];
    } finally {
      setAddrLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    if (!token) return;
    loadAddresses().then((list) => {
      // nothing saved yet -> make adding the very first address one less click
      if ((autoOpenAddresses || list.length === 0) && !autoOpened.current) {
        autoOpened.current = true;
        setShowForm(true);
        if (autoOpenAddresses) sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }, [token, autoOpenAddresses, loadAddresses]);

  const patch = (p: Partial<AddressForm>) => setForm((f) => ({ ...f, ...p }));

  const openNew = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, is_default: addresses.length === 0 });
    setOtherLabel(false);
    setPinHint('');
    setShowForm(true);
  };

  const openEdit = (a: Address) => {
    setEditing(a);
    setForm({
      label: a.label, line1: a.line1, line2: a.line2 || '', city: a.city,
      state: a.state, pincode: a.pincode, is_default: a.is_default,
    });
    setOtherLabel(!['Home', 'Work'].includes(a.label));
    setShowForm(true);
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
    setForm(EMPTY_FORM);
    setOtherLabel(false);
    setPinHint('');
  };

  /* pincode -> auto-fill city & state (only fills empty fields) */
  useEffect(() => {
    if (!showForm || form.pincode.length !== 6) {
      setPinHint('');
      return;
    }
    const ctrl = new AbortController();
    (async () => {
      try {
        setPinLoading(true);
        const r = await fetch(`https://api.postalpincode.in/pincode/${form.pincode}`, { signal: ctrl.signal });
        const d = await r.json();
        const po = d?.[0]?.PostOffice?.[0];
        if (d?.[0]?.Status === 'Success' && po) {
          setForm((p) => ({ ...p, city: p.city || po.District, state: p.state || po.State }));
          setPinHint(`${po.District}, ${po.State}`);
        } else {
          setPinHint('PIN not found - fill city & state yourself');
        }
      } catch {
        if (!ctrl.signal.aborted) setPinHint('');
      } finally {
        if (!ctrl.signal.aborted) setPinLoading(false);
      }
    })();
    return () => ctrl.abort();
  }, [form.pincode, showForm]);

  /* current location */
  const useMyLocation = () => {
    if (!navigator.geolocation) return say('err', 'Your browser has no location access');
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const r = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${coords.latitude}&lon=${coords.longitude}&addressdetails=1&accept-language=en`
          );
          if (!r.ok) throw new Error('lookup failed');
          const data = await r.json();
          const a = data.address ?? {};
          const road = a.road || a.residential || a.pedestrian || a.street || '';
          const line1 = [a.house_number || '', road].filter(Boolean).join(', ');
          const line2 = [a.neighbourhood || a.suburb || a.quarter || a.hamlet || '', a.village || a.town || '']
            .filter(Boolean)
            .filter((v, i, arr) => arr.indexOf(v) === i)
            .join(', ');
          const pincode = (a.postcode || '').replace(/\D/g, '').slice(0, 6);
          patch({
            line1: line1 || data.name || '',
            line2,
            city: a.city || a.town || a.village || a.municipality || a.county || '',
            state: a.state || '',
            pincode,
          });
          say('ok', 'LOCATION FOUND! CHECK THE DETAILS.');
        } catch {
          say('err', 'Could not read your address. Type it in instead.');
        } finally {
          setLocating(false);
        }
      },
      (e) => {
        say('err', e.code === e.PERMISSION_DENIED ? 'Allow location access in your browser' : 'Could not detect location');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  /* validation + progress meter */
  const checks = useMemo(
    () => [
      { key: 'Street', ok: form.line1.trim().length > 0 },
      { key: 'PIN', ok: form.pincode.length === 6 },
      { key: 'City', ok: form.city.trim().length > 0 },
      { key: 'State', ok: form.state.trim().length > 0 },
    ],
    [form]
  );
  const missing = checks.filter((c) => !c.ok).map((c) => c.key);
  const canSave = missing.length === 0 && form.label.trim().length > 0;

  const saveAddress = async () => {
    if (!canSave) return;
    setAddrSaving(true);
    try {
      if (editing) await api.put(`/api/profile/addresses/${editing.id}`, form, authHeaders);
      else await api.post('/api/profile/addresses', form, authHeaders);
      await loadAddresses();
      closeForm();
      say('ok', editing ? 'ADDRESS UPDATED!' : 'ADDRESS SAVED!');
    } catch (err: any) {
      say('err', err.response?.data?.error || 'Failed to save address');
    } finally {
      setAddrSaving(false);
    }
  };

  const removeAddress = async (id: number) => {
    try {
      await api.delete(`/api/profile/addresses/${id}`, authHeaders);
      await loadAddresses();
      say('ok', 'ADDRESS REMOVED');
    } catch {
      say('err', 'Could not delete address');
    } finally {
      setConfirmDelete(null);
    }
  };

  const makeDefault = async (a: Address) => {
    try {
      await api.put(`/api/profile/addresses/${a.id}`, { ...a, is_default: true }, authHeaders);
      await loadAddresses();
      say('ok', `"${a.label}" IS NOW DEFAULT`);
    } catch {
      say('err', 'Could not change default');
    }
  };

  /* =========================================================
     RENDER
  ========================================================= */
  return (
    <section ref={sectionRef} className="relative scroll-mt-32">
      {/* ---------- HEADER ---------- */}
      <div className="mb-10 flex flex-wrap items-center gap-5">
        <Burst color={YELLOW} className="h-20 w-20">
          <span className="font-display text-sm font-black uppercase leading-none text-black">
            QUICK<br />SETUP!
          </span>
        </Burst>
        <div>
          <h2
            className="font-display text-5xl font-black uppercase leading-none tracking-tighter text-black sm:text-6xl"
            style={{ ...comicTitle, WebkitTextStroke: '0px' }}
          >
            YOUR DETAILS
          </h2>
          <p className="mt-3 inline-block -rotate-1 border-[3px] border-black bg-white px-3 py-1 font-mono text-[11px] font-black uppercase tracking-widest text-black shadow-[3px_3px_0px_0px_#000]">
            Save once. Order faster.
          </p>
        </div>
      </div>

      {/* ---------- TOAST (speech bubble) ---------- */}
      <div className="pointer-events-none fixed bottom-6 left-1/2 z-[400] -translate-x-1/2 px-4">
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 30, scale: 0.7, rotate: -4 }}
              animate={{ opacity: 1, y: 0, scale: 1, rotate: -1 }}
              exit={{ opacity: 0, y: 20, scale: 0.8 }}
              transition={{ type: 'spring', stiffness: 420, damping: 18 }}
              className="relative border-4 border-black px-6 py-3 font-display text-base font-black uppercase tracking-tight text-black shadow-[6px_6px_0px_0px_#000]"
              style={{ background: toast.type === 'ok' ? MINT : '#ffb4a8' }}
            >
              {toast.type === 'ok' ? 'POW! ' : 'OOPS! '}
              {toast.text}
              <span
                className="absolute -bottom-[14px] left-8 h-4 w-4 rotate-45 border-b-4 border-r-4 border-black"
                style={{ background: toast.type === 'ok' ? MINT : '#ffb4a8' }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="space-y-12">
        {/* =====================================================
            CARD 1 - ABOUT YOU
        ===================================================== */}
        <div
          className="relative border-4 border-black p-6 shadow-[10px_10px_0px_0px_#000] sm:p-8"
          style={{ background: LAVENDER, ...HALFTONE }}
        >
          <div className="mb-7 flex items-center gap-4">
            <StepBadge n={1} color={YELLOW} />
            <h3 className="font-display text-2xl font-black uppercase tracking-tighter text-black">ABOUT YOU</h3>
            <User className="ml-auto h-6 w-6 text-black" />
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Field label="Name">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className={inputCls}
              />
            </Field>

            <Field
              label="Mobile (10 digits)"
              hint={phoneError ? <span className="text-red-700">Starts with 6-9, exactly 10 digits</span> : phoneValid ? 'Looks good' : 'Used for delivery updates'}
            >
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black/50" />
                <input
                  value={phone}
                  inputMode="numeric"
                  maxLength={10}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                  className={`${inputCls} pl-10 pr-10`}
                />
                {phoneValid && (
                  <span className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center border-2 border-black" style={{ background: MINT }}>
                    <Check className="h-4 w-4 text-black" strokeWidth={4} />
                  </span>
                )}
              </div>
            </Field>

            <div className="md:col-span-2">
              <Field label="Email (locked)">
                <div className="flex items-center gap-3 border-[3px] border-dashed border-black bg-white/60 px-3 py-3 text-sm font-bold text-black/70">
                  <Mail className="h-4 w-4 shrink-0" />
                  <span className="truncate">{user?.email}</span>
                </div>
              </Field>
            </div>
          </div>

          <div className="mt-8 flex items-center gap-4">
            <button onClick={saveProfile} disabled={saving || !profileDirty || phoneError} className={btnBase} style={{ background: YELLOW }}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" strokeWidth={4} />}
              {saving ? 'SAVING...' : 'SAVE DETAILS'}
            </button>
            {!profileDirty && (
              <span className="font-mono text-[10px] font-black uppercase tracking-widest text-black/50">Nothing to save yet</span>
            )}
          </div>
        </div>

        {/* =====================================================
            CARD 2 - ADDRESSES
        ===================================================== */}
        <div
          className="relative border-4 border-black p-6 shadow-[10px_10px_0px_0px_#000] sm:p-8"
          style={{ background: MINT, ...HALFTONE }}
        >
          <div className="mb-7 flex flex-wrap items-center gap-4">
            <StepBadge n={2} color={LAVENDER} />
            <h3 className="font-display text-2xl font-black uppercase tracking-tighter text-black">WHERE TO SHIP</h3>
            {!showForm && (
              <button onClick={openNew} className={`${btnBase} ml-auto`} style={{ background: YELLOW }}>
                <Plus className="h-4 w-4" strokeWidth={4} />
                ADD ADDRESS
              </button>
            )}
          </div>

          {/* ---------- FORM ---------- */}
          <AnimatePresence initial={false}>
            {showForm && (
              <motion.div
                key="form"
                initial={{ opacity: 0, scale: 0.92, y: -16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -10 }}
                transition={{ type: 'spring', stiffness: 380, damping: 24 }}
                className="relative mb-8 border-4 border-black p-5 shadow-[8px_8px_0px_0px_#000] sm:p-6"
                style={{ background: YELLOW }}
              >
                <div className="mb-5 flex items-center justify-between gap-3">
                  <p className="inline-block -rotate-1 border-[3px] border-black bg-white px-3 py-1 font-display text-lg font-black uppercase tracking-tight text-black">
                    {editing ? 'EDIT ADDRESS' : 'NEW ADDRESS'}
                  </p>
                  <button onClick={closeForm} aria-label="Close form" className="flex h-9 w-9 items-center justify-center border-[3px] border-black bg-white text-black shadow-[3px_3px_0px_0px_#000] transition-all hover:bg-black hover:text-white active:translate-x-0.5 active:translate-y-0.5 active:shadow-none">
                    <X className="h-4 w-4" strokeWidth={4} />
                  </button>
                </div>

                {/* shortcut: location */}
                <button
                  type="button"
                  onClick={useMyLocation}
                  disabled={locating}
                  className={`${btnBase} w-full bg-white`}
                >
                  {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crosshair className="h-4 w-4" />}
                  {locating ? 'FINDING YOU...' : 'FILL IT FOR ME - USE MY LOCATION'}
                </button>

                <div className="my-5 flex items-center gap-3">
                  <span className="h-[3px] flex-1 bg-black" />
                  <span className="font-mono text-[10px] font-black uppercase tracking-widest text-black">or type it</span>
                  <span className="h-[3px] flex-1 bg-black" />
                </div>

                {/* label chips */}
                <div className="mb-5">
                  <span className="mb-1.5 inline-block bg-black px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-widest text-white">Save as</span>
                  <div className="flex flex-wrap gap-3">
                    {LABEL_CHIPS.map(({ key, icon: Icon }) => {
                      const active = key === 'Other' ? otherLabel : !otherLabel && form.label === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            if (key === 'Other') {
                              setOtherLabel(true);
                              if (['Home', 'Work'].includes(form.label)) patch({ label: '' });
                            } else {
                              setOtherLabel(false);
                              patch({ label: key });
                            }
                          }}
                          className="flex items-center gap-2 border-[3px] border-black px-4 py-2 font-display text-sm font-black uppercase text-black transition-all hover:-translate-y-0.5"
                          style={{
                            background: active ? LAVENDER : '#fff',
                            boxShadow: active ? '4px 4px 0 #000' : '2px 2px 0 #000',
                            transform: active ? 'rotate(-2deg) translateY(-2px)' : undefined,
                          }}
                        >
                          <Icon className="h-4 w-4" />
                          {key}
                        </button>
                      );
                    })}
                  </div>
                  {otherLabel && (
                    <input
                      value={form.label}
                      onChange={(e) => patch({ label: e.target.value })}
                      placeholder="e.g. Grandma's house"
                      className={`${inputCls} mt-3 max-w-xs`}
                      autoFocus
                    />
                  )}
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Field label="Flat / house no. & street">
                      <input value={form.line1} onChange={(e) => patch({ line1: e.target.value })} placeholder="12, Gandhi Street" className={inputCls} />
                    </Field>
                  </div>

                  <div className="sm:col-span-2">
                    <Field label="Area / landmark (optional)">
                      <input value={form.line2} onChange={(e) => patch({ line2: e.target.value })} placeholder="Near the temple, Tambaram" className={inputCls} />
                    </Field>
                  </div>

                  <Field
                    label="PIN code"
                    hint={
                      pinLoading ? (
                        <span className="inline-flex items-center gap-1"><Loader2 className="h-3 w-3 animate-spin" />Checking...</span>
                      ) : pinHint ? (
                        <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{pinHint}</span>
                      ) : (
                        'City & state fill in automatically'
                      )
                    }
                  >
                    <input
                      value={form.pincode}
                      inputMode="numeric"
                      maxLength={6}
                      onChange={(e) => patch({ pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                      placeholder="600045"
                      className={inputCls}
                    />
                  </Field>

                  <Field label="City">
                    <input value={form.city} onChange={(e) => patch({ city: e.target.value })} placeholder="Chennai" className={inputCls} />
                  </Field>

                  <div className="sm:col-span-2">
                    <Field label="State">
                      <input list="india-states" value={form.state} onChange={(e) => patch({ state: e.target.value })} placeholder="Start typing..." className={inputCls} />
                      <datalist id="india-states">
                        {INDIAN_STATES.map((s) => <option key={s} value={s} />)}
                      </datalist>
                    </Field>
                  </div>
                </div>

                {/* default toggle */}
                <button
                  type="button"
                  onClick={() => patch({ is_default: !form.is_default })}
                  className="mt-6 flex items-center gap-3 text-left"
                  aria-pressed={form.is_default}
                >
                  <span
                    className="flex h-8 w-8 items-center justify-center border-[3px] border-black shadow-[3px_3px_0px_0px_#000] transition-all"
                    style={{ background: form.is_default ? MINT : '#fff' }}
                  >
                    {form.is_default && <Check className="h-5 w-5 text-black" strokeWidth={4} />}
                  </span>
                  <span className="font-display text-sm font-black uppercase tracking-tight text-black">Make this my default address</span>
                </button>

                {/* progress meter */}
                <div className="mt-6">
                  <div className="flex gap-2">
                    {checks.map((c) => (
                      <div
                        key={c.key}
                        className="flex h-7 flex-1 items-center justify-center border-[3px] border-black font-mono text-[9px] font-black uppercase text-black transition-colors"
                        style={{ background: c.ok ? MINT : '#fff' }}
                      >
                        {c.ok ? <Check className="h-3.5 w-3.5" strokeWidth={4} /> : c.key}
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 font-mono text-[10px] font-black uppercase tracking-widest text-black">
                    {canSave ? 'All set - hit save!' : `Still needed: ${missing.join(', ')}`}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap gap-4">
                  <button onClick={saveAddress} disabled={!canSave || addrSaving} className={btnBase} style={{ background: MINT }}>
                    {addrSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" strokeWidth={4} />}
                    {addrSaving ? 'SAVING...' : editing ? 'UPDATE ADDRESS' : 'SAVE ADDRESS'}
                  </button>
                  <button onClick={closeForm} className={`${btnBase} bg-white`}>CANCEL</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ---------- LIST ---------- */}
          {addrLoading ? (
            <div className="border-4 border-dashed border-black bg-white p-10 text-center font-display text-xl font-black uppercase text-black">
              LOADING...
            </div>
          ) : addresses.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2">
              {addresses.map((a, i) => (
                <motion.div
                  key={a.id}
                  layout
                  initial={{ opacity: 0, scale: 0.85, rotate: 0 }}
                  animate={{ opacity: 1, scale: 1, rotate: i % 2 ? 0.6 : -0.6 }}
                  whileHover={{ rotate: 0, y: -3 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                  className="relative flex flex-col border-4 border-black bg-white p-5 shadow-[6px_6px_0px_0px_#000]"
                >
                  {a.is_default && (
                    <Burst color={YELLOW} className="absolute -right-5 -top-6 z-10 h-16 w-16">
                      <span className="flex flex-col items-center font-display text-[9px] font-black uppercase leading-none text-black">
                        <Star className="mb-0.5 h-3.5 w-3.5 fill-black" />
                        DEFAULT
                      </span>
                    </Burst>
                  )}

                  <span
                    className="mb-3 inline-flex w-fit items-center gap-1.5 border-[3px] border-black px-3 py-0.5 font-display text-sm font-black uppercase text-black"
                    style={{ background: [LAVENDER, YELLOW, MINT][i % 3] }}
                  >
                    {a.label === 'Home' ? <Home className="h-3.5 w-3.5" /> : a.label === 'Work' ? <Briefcase className="h-3.5 w-3.5" /> : <Tag className="h-3.5 w-3.5" />}
                    {a.label}
                  </span>

                  <p className="font-display text-base font-black leading-snug text-black">
                    {a.line1}{a.line2 ? `, ${a.line2}` : ''}
                  </p>
                  <p className="mt-1 font-mono text-[11px] font-bold uppercase text-black/70">
                    {a.city}, {a.state} - {a.pincode}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t-[3px] border-dashed border-black pt-4">
                    {confirmDelete === a.id ? (
                      <>
                        <span className="font-display text-sm font-black uppercase text-black">Delete this?</span>
                        <button onClick={() => removeAddress(a.id)} className="border-[3px] border-black bg-red-500 px-3 py-1 font-display text-xs font-black uppercase text-white shadow-[3px_3px_0px_0px_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none">YES</button>
                        <button onClick={() => setConfirmDelete(null)} className="border-[3px] border-black bg-white px-3 py-1 font-display text-xs font-black uppercase text-black shadow-[3px_3px_0px_0px_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none">NO</button>
                      </>
                    ) : (
                      <>
                        <button onClick={() => openEdit(a)} className="flex items-center gap-1.5 border-[3px] border-black px-3 py-1 font-display text-xs font-black uppercase text-black shadow-[3px_3px_0px_0px_#000] transition-all hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none" style={{ background: LAVENDER }}>
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </button>
                        {!a.is_default && (
                          <button onClick={() => makeDefault(a)} className="flex items-center gap-1.5 border-[3px] border-black px-3 py-1 font-display text-xs font-black uppercase text-black shadow-[3px_3px_0px_0px_#000] transition-all hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none" style={{ background: YELLOW }}>
                            <Star className="h-3.5 w-3.5" /> Make default
                          </button>
                        )}
                        <button onClick={() => setConfirmDelete(a.id)} aria-label={`Delete ${a.label}`} className="ml-auto flex h-8 w-8 items-center justify-center border-[3px] border-black bg-white text-black shadow-[3px_3px_0px_0px_#000] transition-all hover:bg-red-500 hover:text-white active:translate-x-0.5 active:translate-y-0.5 active:shadow-none">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          ) : !showForm ? (
            <div className="border-4 border-dashed border-black bg-white p-10 text-center">
              <p className="font-display text-3xl font-black uppercase tracking-tighter text-black" style={comicTitle}>NO ADDRESS YET!</p>
              <p className="mx-auto mt-3 max-w-xs font-mono text-[11px] font-bold uppercase text-black/60">
                Add one so we know where to send your posters.
              </p>
              <button onClick={openNew} className={`${btnBase} mt-6`} style={{ background: YELLOW }}>
                <Plus className="h-4 w-4" strokeWidth={4} />
                ADD YOUR FIRST ADDRESS
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}