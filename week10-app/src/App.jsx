import { memo, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { useDestinations } from "./api/useDestinations";
import {
  activityAdded, activityMoved, activityMovedToDay, activityRemoved, activityNoteChanged,
  selectActivities, selectDays, selectTotalSpent,
} from "./features/itinerary/itinerarySlice";
import {
  budgetSet, selectBudgetTotal, selectRemaining, selectIsOverBudget, selectPercentUsed,
} from "./features/budget/budgetSlice";
import {
  travellerDetailsSaved, checkoutStepChanged, bookingReset, selectBooking,
} from "./features/booking/bookingSlice";
import { bookingSubmitted } from "./features/booking/bookingThunks";
import { themeToggled, currencyChanged, selectTheme, selectCurrency, formatMoney } from "./features/ui/uiSlice";

const dayLabel = (id) => `Day ${id.split("-")[1]}`;

function Header() {
  const dispatch = useDispatch();
  const theme = useSelector(selectTheme);
  const currency = useSelector(selectCurrency);
  const { user, login, logout } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);

  return (
    <header className="top">
      <h1>Rwanda Explorer Trips</h1>
      <div className="row">
        <button onClick={() => dispatch(themeToggled())} aria-label="Toggle light or dark theme">
          {theme === "light" ? "Dark" : "Light"} mode
        </button>
        <label>
          <span className="muted">Currency</span>
          <select value={currency} onChange={(e) => dispatch(currencyChanged(e.target.value))}>
            <option>RWF</option><option>USD</option>
          </select>
        </label>
        {user ? (
          <div className="row">
            <span>Hi, <strong>{user.name}</strong></span>
            <button onClick={logout}>Log out</button>
          </div>
        ) : (
          <div className="row">
            <label>Name<input value={name} onChange={(e) => setName(e.target.value)} /></label>
            <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <button className="primary" disabled={!name || !email} onClick={() => login(name, email)}>Log in</button>
          </div>
        )}
      </div>
    </header>
  );
}

const DestinationCard = memo(function DestinationCard({ d, dayId, currency, onAdd }) {
  return (
    <article className="card">
      <h3>{d.name}</h3>
      <div><span className="tag">{d.region}</span><span className="tag">{d.type}</span></div>
      <p className="muted">{d.description}</p>
      {d.activities.map((a) => (
        <div className="act" key={a.name}>
          <span className="name">{a.name}<br /><span className="muted">{formatMoney(a.cost, currency)}</span></span>
          <button onClick={() => onAdd(dayId, a.name, a.cost)} aria-label={`Add ${a.name} to ${dayLabel(dayId)}`}>Add</button>
        </div>
      ))}
    </article>
  );
});

function SearchBox({ value, onChange }) {
  return (
    <label>Search destinations
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder="e.g. Kigali" />
    </label>
  );
}

function Browse({ dayId, setDayId }) {
  const dispatch = useDispatch();
  const days = useSelector(selectDays);
  const currency = useSelector(selectCurrency);
  const { data, isLoading, isError, refetch } = useDestinations();
  const [search, setSearch] = useState(""); // local state: only this component cares
  const [params, setParams] = useSearchParams(); // URL state: shareable filters
  const region = params.get("region") ?? "";
  const type = params.get("type") ?? "";

  const setParam = (key, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(key, v); else next.delete(key);
    setParams(next);
  };

  const regions = useMemo(() => [...new Set((data ?? []).map((d) => d.region))], [data]);
  const types = useMemo(() => [...new Set((data ?? []).map((d) => d.type))], [data]);
  const filtered = useMemo(
    () => (data ?? []).filter((d) =>
      d.name.toLowerCase().includes(search.toLowerCase()) &&
      (!region || d.region === region) && (!type || d.type === type)),
    [data, search, region, type]
  );
  const onAdd = (d, name, cost) => dispatch(activityAdded({ dayId: d, name, cost }));

  return (
    <section aria-labelledby="browse-h">
      <h2 id="browse-h">Browse destinations</h2>
      <div className="row" style={{ marginBottom: 10 }}>
        <SearchBox value={search} onChange={setSearch} />
        <label>Region
          <select value={region} onChange={(e) => setParam("region", e.target.value)}>
            <option value="">All</option>{regions.map((r) => <option key={r}>{r}</option>)}
          </select>
        </label>
        <label>Type
          <select value={type} onChange={(e) => setParam("type", e.target.value)}>
            <option value="">All</option>{types.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label>Add to
          <select value={dayId} onChange={(e) => setDayId(e.target.value)}>
            {days.map((d) => <option key={d} value={d}>{dayLabel(d)}</option>)}
          </select>
        </label>
      </div>
      {isLoading && <p role="status">Loading destinations…</p>}
      {isError && <p className="err" role="alert">Could not load destinations. <button onClick={() => refetch()}>Retry</button></p>}
      {!isLoading && !isError && filtered.length === 0 && <p>No destinations match your filters.</p>}
      <div className="grid">
        {filtered.map((d) => <DestinationCard key={d.id} d={d} dayId={dayId} currency={currency} onAdd={onAdd} />)}
      </div>
    </section>
  );
}

function Activity({ a, index, count, days, currency }) {
  const dispatch = useDispatch();
  return (
    <div className="act">
      <span className="name">{a.name}<br /><span className="muted">{formatMoney(a.cost, currency)}</span></span>
      <button disabled={index === 0} onClick={() => dispatch(activityMoved({ id: a.id, direction: -1 }))} aria-label={`Move ${a.name} up`}>↑</button>
      <button disabled={index === count - 1} onClick={() => dispatch(activityMoved({ id: a.id, direction: 1 }))} aria-label={`Move ${a.name} down`}>↓</button>
      <select value={a.dayId} aria-label={`Move ${a.name} to another day`}
        onChange={(e) => dispatch(activityMovedToDay({ id: a.id, dayId: e.target.value }))}>
        {days.map((d) => <option key={d} value={d}>{dayLabel(d)}</option>)}
      </select>
      <button onClick={() => dispatch(activityRemoved(a.id))} aria-label={`Remove ${a.name}`}>Remove</button>
      <input style={{ flexBasis: "100%" }} aria-label={`Notes for ${a.name}`} placeholder="Add a note"
        value={a.notes} onChange={(e) => dispatch(activityNoteChanged({ id: a.id, notes: e.target.value }))} />
    </div>
  );
}

function Itinerary() {
  const days = useSelector(selectDays);
  const all = useSelector(selectActivities);
  const currency = useSelector(selectCurrency);
  return (
    <section aria-labelledby="it-h">
      <h2 id="it-h">Your itinerary</h2>
      {days.map((dayId) => {
        const list = all.filter((a) => a.dayId === dayId).sort((a, b) => a.order - b.order);
        return (
          <div key={dayId}>
            <h3>{dayLabel(dayId)}</h3>
            {list.length === 0 && <p className="muted">Nothing planned yet.</p>}
            {list.map((a, i) => <Activity key={a.id} a={a} index={i} count={list.length} days={days} currency={currency} />)}
          </div>
        );
      })}
    </section>
  );
}

function Budget() {
  const dispatch = useDispatch();
  const total = useSelector(selectBudgetTotal);
  const spent = useSelector(selectTotalSpent);
  const remaining = useSelector(selectRemaining);
  const over = useSelector(selectIsOverBudget);
  const pct = useSelector(selectPercentUsed);
  const currency = useSelector(selectCurrency);
  return (
    <section aria-labelledby="bud-h">
      <h2 id="bud-h">Budget</h2>
      <label>Total budget (RWF)
        <input type="number" min="0" value={total} onChange={(e) => dispatch(budgetSet(e.target.value))} />
      </label>
      <p>Spent: <strong>{formatMoney(spent, currency)}</strong> · Remaining: <strong>{formatMoney(remaining, currency)}</strong></p>
      <div className={`bar ${over ? "over" : ""}`} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Budget used">
        <div style={{ width: `${pct}%` }} />
      </div>
      <p className="muted">{pct}% used</p>
      <p className="warn" role="alert" aria-live="assertive">{over ? "Over budget! Remove an activity or raise your budget." : ""}</p>
    </section>
  );
}

function Checkout() {
  const dispatch = useDispatch();
  const { user } = useAuth();
  const { step, status, traveller, reference, error } = useSelector(selectBooking);
  const count = useSelector(selectActivities).length;
  const spent = useSelector(selectTotalSpent);
  const currency = useSelector(selectCurrency);
  const [form, setForm] = useState({ name: user?.name ?? "", email: user?.email ?? "", phone: "" });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <section aria-labelledby="co-h">
      <h2 id="co-h">Checkout</h2>
      <p className="muted">Step: {step} · Status: {status}</p>
      <p role="status" aria-live="polite" className={status === "failed" ? "err" : status === "succeeded" ? "ok" : ""}>
        {status === "submitting" && "Submitting your booking…"}
        {status === "failed" && `Booking failed: ${error}`}
        {status === "succeeded" && `Booking confirmed! Reference ${reference}`}
      </p>

      {step === "details" && (
        <div className="row" style={{ alignItems: "flex-end" }}>
          <label>Full name<input value={form.name} onChange={set("name")} /></label>
          <label>Email<input type="email" value={form.email} onChange={set("email")} /></label>
          <label>Phone<input value={form.phone} onChange={set("phone")} /></label>
          <button className="primary" disabled={!form.name || !form.email}
            onClick={() => dispatch(travellerDetailsSaved(form))}>Review</button>
        </div>
      )}

      {step === "review" && (
        <div>
          <p>{traveller.name} · {traveller.email}</p>
          <p>{count} activities · Total {formatMoney(spent, currency)}</p>
          <div className="row">
            <button onClick={() => dispatch(checkoutStepChanged("details"))}>Back</button>
            <button className="primary" disabled={status === "submitting" || count === 0}
              onClick={() => dispatch(bookingSubmitted())}>
              {status === "failed" ? "Retry booking" : "Confirm booking"}
            </button>
          </div>
          {count === 0 && <p className="muted">Add at least one activity to book.</p>}
        </div>
      )}

      {step === "confirm" && (
        <button onClick={() => dispatch(bookingReset())}>Plan another trip</button>
      )}
    </section>
  );
}

export default function App() {
  const [dayId, setDayId] = useState("day-1");
  return (
    <>
      <Header />
      <main className="layout">
        <Browse dayId={dayId} setDayId={setDayId} />
        <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
          <Budget />
          <Itinerary />
          <Checkout />
        </div>
      </main>
    </>
  );
}
