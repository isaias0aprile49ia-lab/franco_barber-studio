'use client';
import { useState, useMemo, useEffect } from 'react';
import Image from 'next/image';
import { Lock, Check, CreditCard, ChevronDown, ChevronLeft, ChevronRight, X, ArrowLeft, ArrowRight, MapPin, User, Phone, Mail, Users } from 'lucide-react';
import { shopAddress as formatShopAddress, shopCity } from '../lib/shopInfo';
import {
  getCurrentUser, createBooking, onAuthChange, userToAuthShape, getShopServices, getShopBarbers, getBusySlots,
  getShop, getPublicBrand, getSelectedShopSlug, setSelectedShopSlug, SHOP_EVENT,
} from '../lib/store';

// Prezzo visualizzato: il SaaS salva price (numero) + eventuale price_label
const servicePriceLabel = (s) => (s ? (s.price_label || (s.price != null ? `${s.price}€` : '')) : '');
import styles from './Booking.module.css';

const MONTHS = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
const WEEKDAYS = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];

const STEPS = [
  { id: 'service', label: 'Servizio' },
  { id: 'datetime', label: 'Data e ora' },
  { id: 'barber', label: 'Barbiere' },
  { id: 'data', label: 'I tuoi dati' },
];

function buildMonthGrid(year, month) {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const offset = (first.getDay() + 6) % 7;
  const cells = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= last.getDate(); d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

const CLOSE_MIN = 20 * 60; // 20:00

// Calcola gli orari disponibili confrontando ogni slot con le prenotazioni
// REALI del salone (busy) tenendo conto della durata del servizio scelto e
// del numero di barbieri (capienza). Uno slot è occupato solo se non resta
// nessun barbiere libero, o se il salone è chiuso (blocco senza barbiere).
function buildSlots(date, busy, barberCount, serviceDuration) {
  if (!date) return [];
  const dur = serviceDuration || 30;
  const capacity = Math.max(barberCount, 1);
  const now = new Date();
  const isToday = isSameDay(date, now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const result = [];
  for (let h = 9; h < 20; h++) {
    for (let m = 0; m < 60; m += 30) {
      const time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      const startMin = h * 60 + m;
      const endMin = startMin + dur;
      let available = true;
      // L'appuntamento deve terminare entro la chiusura
      if (endMin > CLOSE_MIN) available = false;
      // Niente slot già passati per la giornata di oggi
      if (available && isToday && startMin <= nowMin) available = false;
      if (available) {
        const overlapping = busy.filter((b) => b.startMin < endMin && b.endMin > startMin);
        const shopClosed = overlapping.some((b) => b.isBlock && b.barberId == null);
        // Conta quanti barbieri sono occupati in questo intervallo
        const takenBarbers = new Set();
        let anyBarberTaken = 0;
        overlapping.forEach((b) => {
          if (b.barberId) takenBarbers.add(b.barberId);
          else anyBarberTaken += 1;
        });
        const occupied = takenBarbers.size + anyBarberTaken;
        if (shopClosed || occupied >= capacity) available = false;
      }
      result.push({ time, available });
    }
  }
  return result;
}

const isSameDay = (a, b) => a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const startOfToday = () => { const t = new Date(); t.setHours(0, 0, 0, 0); return t; };

export default function Booking() {
  const today = useMemo(startOfToday, []);
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState(today);
  const [services, setServices] = useState([]);
  const [barbers, setBarbers] = useState([]);
  const [serviceId, setServiceId] = useState(null);
  const [barberId, setBarberId] = useState(''); // '' = Qualsiasi disponibile
  const [payment, setPayment] = useState('In Salone');
  const [confirmed, setConfirmed] = useState(false);
  const [time, setTime] = useState(null);
  const [step, setStep] = useState('service');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');

  const [currentUser, setCurrentUser] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [busy, setBusy] = useState([]); // franjas ocupadas del día seleccionado
  const [shopSlug, setShopSlug] = useState(getSelectedShopSlug);
  const [shop, setShop] = useState(null);
  const [brand, setBrand] = useState(null);
  const [consentWhatsapp, setConsentWhatsapp] = useState(false);
  const [consentEmail, setConsentEmail] = useState(false);
  const locations = brand?.locations || [];
  const offerConsent = !!brand?.marketing_ready;

  // Track auth state and prefill fields
  useEffect(() => {
    let mounted = true;
    getCurrentUser().then((u) => {
      if (!mounted) return;
      const a = userToAuthShape(u);
      setCurrentUser(a);
      if (a) {
        setClientName((n) => n || a.name || '');
        setClientEmail((e) => e || a.email || '');
      }
    });
    const unsub = onAuthChange((u) => {
      const a = userToAuthShape(u);
      setCurrentUser(a);
      if (a) {
        setClientName((n) => n || a.name || '');
        setClientEmail((e) => e || a.email || '');
      }
    });
    return () => { mounted = false; unsub(); };
  }, []);

  // Marca e sedi (per il selettore di sede e i consensi promozionali)
  useEffect(() => {
    getPublicBrand().then(setBrand);
    const onShop = (e) => setShopSlug(e.detail?.slug || getSelectedShopSlug());
    window.addEventListener(SHOP_EVENT, onShop);
    return () => window.removeEventListener(SHOP_EVENT, onShop);
  }, []);

  // Carica servizi e barbieri REALI della sede scelta dal SaaS (stessa base dati)
  useEffect(() => {
    let mounted = true;
    getShop(shopSlug).then((s) => { if (mounted) setShop(s); });
    getShopServices(shopSlug).then((s) => {
      if (!mounted) return;
      setServices(s);
      setServiceId((cur) => (s.some((x) => x.id === cur) ? cur : s[0]?.id || null));
    });
    getShopBarbers(shopSlug).then((b) => {
      if (!mounted) return;
      setBarbers(b);
      setBarberId((cur) => (b.some((x) => x.id === cur) ? cur : ''));
    });
    return () => { mounted = false; };
  }, [shopSlug]);

  // Professionisti aggiunti o modificati nel SaaS mentre la pagina è aperta:
  // si ricaricano quando il cliente arriva al passo «Barbiere» o torna sulla pagina.
  useEffect(() => {
    const refresh = () => getShopBarbers(shopSlug).then((b) => {
      setBarbers(b);
      setBarberId((cur) => (b.some((x) => x.id === cur) ? cur : ''));
    });
    if (step === 'barber') refresh();
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [step, shopSlug]);

  const chooseShop = (slug) => {
    if (slug === shopSlug) return;
    setBusy([]);
    setTime(null);
    setSelectedShopSlug(slug);
  };

  // Open the booking modal on link clicks / hash
  useEffect(() => {
    const openBooking = () => {
      setOpen(true);
      if (window.location.hash === '#reservar') {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    };

    const onClick = (e) => {
      const a = e.target.closest('a[href="#reservar"]');
      if (a) { e.preventDefault(); openBooking(); }
    };

    const onHash = () => {
      if (window.location.hash === '#reservar') openBooking();
    };

    // Apertura da una card servizio: preseleziona il servizio e va al primo step
    const onPrenotaServizio = (e) => {
      const id = e.detail?.serviceId;
      if (id) setServiceId(id);
      setStep('service');
      openBooking();
    };

    if (window.location.hash === '#reservar') openBooking();

    document.addEventListener('click', onClick);
    window.addEventListener('hashchange', onHash);
    window.addEventListener('franco:prenota-servizio', onPrenotaServizio);
    return () => {
      document.removeEventListener('click', onClick);
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('franco:prenota-servizio', onPrenotaServizio);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Carica le prenotazioni reali del giorno scelto (mentre il modale è aperto)
  useEffect(() => {
    if (!open || !selectedDate) return;
    let active = true;
    getBusySlots(selectedDate, shopSlug).then((b) => { if (active) setBusy(b); });
    return () => { active = false; };
  }, [open, selectedDate, shopSlug]);

  const cells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);
  const serviceDuration = services.find((s) => s.id === serviceId)?.duration_minutes;
  const slots = useMemo(
    () => buildSlots(selectedDate, busy, barbers.length, serviceDuration),
    [selectedDate, busy, barbers.length, serviceDuration]
  );
  const firstAvailable = slots.find((s) => s.available)?.time ?? null;
  const activeTime = slots.some((s) => s.available && s.time === time) ? time : firstAvailable;
  const service = services.find((s) => s.id === serviceId);
  const barber = barbers.find((b) => b.id === barberId);
  const barberLabel = barber ? barber.name : 'Qualsiasi disponibile';
  const stepIndex = STEPS.findIndex((s) => s.id === step);

  const prevMonth = () => {
    const d = new Date(viewYear, viewMonth - 1, 1);
    if (d.getFullYear() < today.getFullYear() || (d.getFullYear() === today.getFullYear() && d.getMonth() < today.getMonth())) return;
    setViewYear(d.getFullYear()); setViewMonth(d.getMonth());
  };
  const nextMonth = () => {
    const d = new Date(viewYear, viewMonth + 1, 1);
    setViewYear(d.getFullYear()); setViewMonth(d.getMonth());
  };
  const canGoPrev = !(viewYear === today.getFullYear() && viewMonth === today.getMonth());

  const selectDay = (date) => {
    if (!date || date < today) return;
    setSelectedDate(date);
    setTime(null);
  };

  const closeAll = () => {
    setOpen(false);
    setConfirmed(false);
    setStep('service');
    setClientName('');
    setClientPhone('');
    setClientEmail('');
    setConsentWhatsapp(false);
    setConsentEmail(false);
  };

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail);
  const validPhone = clientPhone.replace(/\D/g, '').length >= 7;
  const validName = clientName.trim().length >= 2;
  const formValid = validName && validPhone && validEmail;

  // Mappa solo se la sede ha un indirizzo nel gestionale
  const shopAddress = shop?.address ? formatShopAddress(shop) : '';
  const mapsSrc = `https://www.google.com/maps?q=${encodeURIComponent(shopAddress)}&output=embed`;

  const submitBooking = async (e) => {
    e.preventDefault();
    if (!formValid || saving || !service) return;
    setSaveError(''); setSaving(true);
    const { error } = await createBooking({
      shopSlug,
      clientName, clientPhone, clientEmail,
      serviceId: service.id,
      serviceName: service.name,
      price: service.price,
      duration: service.duration_minutes,
      when: selectedDate,
      time: activeTime,
      barberId: barber ? barber.id : null,
      barberName: barber ? barber.name : null,
      payment,
      marketingWhatsapp: offerConsent && consentWhatsapp,
      marketingEmail: offerConsent && consentEmail,
    });
    setSaving(false);
    if (error) { setSaveError(error.message || 'Errore nel salvataggio'); return; }
    setConfirmed(true);
  };

  if (!open) return null;

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="booking-title" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
      <div className={styles.dialog}>
        <header className={styles.dialogHeader}>
          <div>
            <p className={styles.dialogLabel}>Prenotazione online</p>
            <h2 id="booking-title" className={styles.dialogTitle}>Prenota il tuo Appuntamento</h2>
          </div>
          <button type="button" className={styles.closeBtnX} onClick={() => setOpen(false)} aria-label="Chiudi">
            <X size={22} />
          </button>
        </header>

        {/* ── Indicatore di avanzamento ── */}
        <div className={styles.stepper}>
          {STEPS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className={`${styles.stepItem} ${i === stepIndex ? styles.stepActive : ''} ${i < stepIndex ? styles.stepDone : ''}`}
              onClick={() => { if (i < stepIndex) setStep(s.id); }}
              disabled={i > stepIndex}
              aria-current={i === stepIndex ? 'step' : undefined}
            >
              <span className={styles.stepNum}>{i < stepIndex ? <Check size={14} /> : i + 1}</span>
              <span className={styles.stepLabel}>{s.label}</span>
            </button>
          ))}
        </div>

        {/* ── STEP 1: Servizio ── */}
        {step === 'service' && (
          <div className={styles.stepPanel}>
            {locations.length > 1 && (
              <>
                <span className={styles.colLabel}>Scegli la sede</span>
                <div className={styles.serviceList}>
                  {locations.map((l) => (
                    <button
                      key={l.slug}
                      type="button"
                      className={`${styles.serviceItem} ${shopSlug === l.slug ? styles.serviceActive : ''}`}
                      onClick={() => chooseShop(l.slug)}
                      aria-pressed={shopSlug === l.slug}
                    >
                      <span className={styles.serviceName}>{l.name}</span>
                      <span className={styles.servicePrice}>{shopCity(l)}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
            <span className={styles.colLabel}>Scegli il servizio</span>
            <div className={styles.serviceList}>
              {services.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`${styles.serviceItem} ${serviceId === s.id ? styles.serviceActive : ''}`}
                  onClick={() => setServiceId(s.id)}
                >
                  <span className={styles.serviceName}>{s.name}</span>
                  <span className={styles.servicePrice}>{servicePriceLabel(s)}</span>
                </button>
              ))}
            </div>
            <div className={styles.stepNav}>
              <span />
              <button type="button" className={`btn btn-gold ${styles.nextBtn}`} disabled={!service} onClick={() => setStep('datetime')}>
                Continua <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 2: Data e ora ── */}
        {step === 'datetime' && (
          <div className={styles.stepPanel}>
            <span className={styles.colLabel}>Scegli giorno e orario</span>
            <div className={styles.dateTimeWrap}>
              <div className={styles.calendar}>
                <div className={styles.monthHeader}>
                  <button type="button" className={styles.navBtn} onClick={prevMonth} disabled={!canGoPrev} aria-label="Mese precedente">
                    <ChevronLeft size={18} />
                  </button>
                  <span className={styles.monthLabel}>{MONTHS[viewMonth]} {viewYear}</span>
                  <button type="button" className={styles.navBtn} onClick={nextMonth} aria-label="Mese successivo">
                    <ChevronRight size={18} />
                  </button>
                </div>
                <div className={styles.weekdays}>
                  {WEEKDAYS.map((d, i) => <span key={i}>{d}</span>)}
                </div>
                <div className={styles.days}>
                  {cells.map((date, i) => {
                    if (!date) return <span key={i} className={styles.dayEmpty} />;
                    const isPast = date < today;
                    const isActive = isSameDay(date, selectedDate);
                    const isToday = isSameDay(date, today);
                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={isPast}
                        className={`${styles.dayNum} ${isActive ? styles.dayActive : ''} ${isPast ? styles.dayPast : ''} ${isToday && !isActive ? styles.dayToday : ''}`}
                        onClick={() => selectDay(date)}
                        aria-label={`${date.getDate()} di ${MONTHS[date.getMonth()]}`}
                        aria-pressed={isActive}
                      >
                        {date.getDate()}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={styles.slotsColumn}>
                <div className={styles.slotsHeader}>
                  <span className={styles.slotsService}>{selectedDate.getDate()} {MONTHS[selectedDate.getMonth()]}</span>
                  <span className={styles.statusBadge}>Ogni 30 min</span>
                </div>
                <div className={styles.slotsGrid}>
                  {slots.map((slot) => (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={!slot.available}
                      className={`${styles.slot} ${activeTime === slot.time ? styles.slotActive : ''} ${!slot.available ? styles.slotDisabled : ''}`}
                      onClick={() => slot.available && setTime(slot.time)}
                    >
                      {slot.time}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className={styles.stepNav}>
              <button type="button" className={styles.backBtn} onClick={() => setStep('service')}>
                <ArrowLeft size={16} aria-hidden="true" /> Indietro
              </button>
              <button type="button" className={`btn btn-gold ${styles.nextBtn}`} disabled={!activeTime} onClick={() => setStep('barber')}>
                Continua <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 3: Barbiere ── */}
        {step === 'barber' && (
          <div className={styles.stepPanel}>
            <span className={styles.colLabel}>Scegli il barbiere</span>
            <div className={styles.barberGrid}>
              <button
                type="button"
                className={`${styles.barberOption} ${barberId === '' ? styles.barberOptionActive : ''}`}
                onClick={() => setBarberId('')}
              >
                <span className={styles.barberPhoto}>
                  <span className={styles.barberPhotoFallback} aria-hidden="true">
                    <Users size={28} />
                  </span>
                </span>
                <span className={styles.barberOptName}>Qualsiasi disponibile</span>
                <span className={styles.barberOptRole}>Prima disponibilità</span>
              </button>
              {barbers.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`${styles.barberOption} ${barberId === m.id ? styles.barberOptionActive : ''}`}
                  onClick={() => setBarberId(m.id)}
                >
                  <span className={styles.barberPhoto} style={{ background: m.color ? `${m.color}22` : undefined }}>
                    {m.image
                      ? <img src={m.image} alt={m.name} className={styles.barberPhotoImg} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      : <span className={styles.barberPhotoFallback} aria-hidden="true" style={{ color: m.color || undefined }}><Users size={28} /></span>}
                  </span>
                  <span className={styles.barberOptName}>{m.name}</span>
                  {m.role && <span className={styles.barberOptRole}>{m.role}</span>}
                </button>
              ))}
            </div>
            <div className={styles.stepNav}>
              <button type="button" className={styles.backBtn} onClick={() => setStep('datetime')}>
                <ArrowLeft size={16} aria-hidden="true" /> Indietro
              </button>
              <button type="button" className={`btn btn-gold ${styles.nextBtn}`} onClick={() => setStep('data')}>
                Continua <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 4: I tuoi dati ── */}
        {step === 'data' && (
          <div className={styles.stepPanel}>
            <div className={styles.contactGrid}>
              <form className={styles.contactForm} onSubmit={submitBooking}>
                <span className={styles.colLabel}>I tuoi dati</span>
                <p className={styles.contactHint}>Ti invieremo la conferma via email e un promemoria via SMS.</p>

                <label className={styles.field}>
                  <span className={styles.fieldLabel}>Nome completo</span>
                  <span className={styles.inputWrap}>
                    <User size={15} className={styles.inputIcon} aria-hidden="true" />
                    <input type="text" value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Il tuo nome e cognome" autoComplete="name" required />
                  </span>
                </label>

                <label className={styles.field}>
                  <span className={styles.fieldLabel}>Telefono</span>
                  <span className={styles.inputWrap}>
                    <Phone size={15} className={styles.inputIcon} aria-hidden="true" />
                    <input type="tel" value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} placeholder="+39 333 123 4567" autoComplete="tel" required />
                  </span>
                </label>

                <label className={styles.field}>
                  <span className={styles.fieldLabel}>Email</span>
                  <span className={styles.inputWrap}>
                    <Mail size={15} className={styles.inputIcon} aria-hidden="true" />
                    <input type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} placeholder="tu@email.it" autoComplete="email" required />
                  </span>
                </label>

                <div className={styles.paymentDropdown}>
                  <CreditCard size={16} className={styles.payIcon} aria-hidden="true" />
                  <select value={payment} onChange={(e) => setPayment(e.target.value)} aria-label="Metodo di pagamento">
                    <option value="In Salone">Pagamento: In Salone</option>
                    <option value="Carta">Carta di Credito / Debito</option>
                    <option value="ApplePay">Apple Pay / Google Pay</option>
                  </select>
                  <ChevronDown size={16} className={styles.arrowIcon} aria-hidden="true" />
                </div>

                {offerConsent && (
                  <fieldset className={styles.consent}>
                    <legend className={styles.consentLegend}>Promozioni (facoltativo)</legend>
                    <label className={styles.consentRow}>
                      <input type="checkbox" checked={consentWhatsapp} onChange={(e) => setConsentWhatsapp(e.target.checked)} />
                      <span>Voglio ricevere offerte e novità di {brand.name} su WhatsApp.</span>
                    </label>
                    <label className={styles.consentRow}>
                      <input type="checkbox" checked={consentEmail} onChange={(e) => setConsentEmail(e.target.checked)} />
                      <span>Voglio ricevere offerte e novità di {brand.name} via email.</span>
                    </label>
                    <p className={styles.consentNote}>
                      Puoi prenotare anche senza. Titolare: {brand.legal_name}. Puoi revocare il consenso
                      in qualsiasi momento scrivendo a {brand.privacy_email}.{' '}
                      <a href="/privacy" target="_blank" rel="noopener noreferrer">Informativa privacy</a>
                    </p>
                  </fieldset>
                )}

                {saveError && <p className={styles.saveError}>{saveError}</p>}

                <div className={styles.stepNav}>
                  <button type="button" className={styles.backBtn} onClick={() => setStep('barber')}>
                    <ArrowLeft size={16} aria-hidden="true" /> Indietro
                  </button>
                  <button type="submit" className={`btn btn-gold ${styles.confirmBtn}`} disabled={!formValid || saving}>
                    <Lock size={15} aria-hidden="true" />
                    {saving ? 'Salvataggio…' : 'Conferma Appuntamento'}
                  </button>
                </div>
              </form>

              <aside className={styles.contactSummary}>
                <span className={styles.colLabel}>Riepilogo</span>
                <div className={styles.summaryCard}>
                  {shop && (
                    <div className={styles.detailRow}>
                      <span className={styles.detailLabel}>Sede</span>
                      <span className={styles.detailVal}>{shop.name}</span>
                    </div>
                  )}
                  <div className={styles.detailRow}>
                    <span className={styles.detailLabel}>Servizio</span>
                    <span className={styles.detailVal}>{service?.name}</span>
                  </div>
                  <div className={styles.detailRow}>
                    <span className={styles.detailLabel}>Data</span>
                    <span className={styles.detailVal}>{selectedDate.getDate()} {MONTHS[selectedDate.getMonth()]}</span>
                  </div>
                  <div className={styles.detailRow}>
                    <span className={styles.detailLabel}>Ora</span>
                    <span className={styles.detailVal}>{activeTime}</span>
                  </div>
                  <div className={styles.detailRow}>
                    <span className={styles.detailLabel}>Barbiere</span>
                    <span className={styles.detailVal}>{barberLabel}</span>
                  </div>
                  <div className={styles.detailRow}>
                    <span className={styles.detailLabel}>Pagamento</span>
                    <span className={styles.detailVal}>{payment}</span>
                  </div>
                  <div className={styles.detailRow}>
                    <span className={styles.detailLabel}>Prezzo</span>
                    <span className={`${styles.detailVal} ${styles.priceHighlight}`}>{servicePriceLabel(service)}</span>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        )}
      </div>

      {confirmed && (
        <div className={styles.successOverlay} role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <div className={styles.successCard}>
            <div className={styles.successHeader}>
              <div className={styles.successIcon}><Check size={28} aria-hidden="true" /></div>
              <h3 id="confirm-title" className={styles.modalTitle}>Prenotazione Confermata!</h3>
              <p className={styles.modalSub}>
                {clientName.split(' ')[0]}, il tuo appuntamento con <strong className={styles.barberHighlight}>{barberLabel}</strong> è prenotato.
              </p>
            </div>

            <div className={styles.successBody}>
              <div className={styles.receipt}>
                <div className={styles.receiptRow}><span>Cliente</span><strong>{clientName}</strong></div>
                <div className={styles.receiptRow}><span>Telefono</span><strong>{clientPhone}</strong></div>
                <div className={styles.receiptRow}><span>Email</span><strong>{clientEmail}</strong></div>
                {shop && <div className={styles.receiptRow}><span>Sede</span><strong>{shop.name}</strong></div>}
                <div className={styles.receiptRow}><span>Servizio</span><strong>{service?.name}</strong></div>
                <div className={styles.receiptRow}><span>Data e ora</span><strong>{selectedDate.getDate()} {MONTHS[selectedDate.getMonth()]} · {activeTime}</strong></div>
                <div className={styles.receiptRow}><span>Barbiere</span><strong>{barberLabel}</strong></div>
                <div className={styles.receiptRow}><span>Prezzo</span><strong className={styles.priceHighlight}>{servicePriceLabel(service)}</strong></div>
                <div className={styles.receiptRow}><span>Pagamento</span><strong>{payment}</strong></div>
              </div>

              {shopAddress && (
              <div className={styles.mapSection}>
                <div className={styles.mapHeader}>
                  <MapPin size={16} className={styles.mapPin} aria-hidden="true" />
                  <span>{shopAddress}</span>
                </div>
                <iframe
                  src={mapsSrc}
                  title={`Posizione di ${shop?.name || 'Franco Barber Studio'}`}
                  className={styles.mapFrame}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
              )}
            </div>

            <button type="button" className={`btn btn-primary ${styles.closeBtn}`} onClick={closeAll}>
              Chiudi
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
