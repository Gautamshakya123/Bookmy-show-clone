// ===== State =====
const state = {
  view: "home",
  movieId: null,
  showtime: null, // { theatre, time }
  selectedSeats: [],
  lastBooking: null,
  searchTerm: "",
  genreFilter: "All"
};

const app = document.getElementById("app");
const STORAGE_KEY = "cinebook_bookings";
const TAKEN_KEY_PREFIX = "cinebook_taken_"; // per showtime taken-seat cache
const USERS_KEY = "cinebook_users";
const SESSION_KEY = "cinebook_session";

// ===== Utilities =====
function initials(title) {
  return title.split(" ").map(w => w[0]).join("").slice(0, 3).toUpperCase();
}

function posterStyle(movie) {
  return `background: linear-gradient(155deg, ${movie.gradient[0]}, ${movie.gradient[1]});`;
}

function getBookings() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}

function saveBooking(b) {
  const all = getBookings();
  all.unshift(b);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}

function showtimeKey(movieId, theatre, time) {
  return `${TAKEN_KEY_PREFIX}${movieId}_${theatre}_${time}`.replace(/\s+/g, "_");
}

// Deterministically "pre-book" a handful of seats per showtime so the map
// isn't empty on first visit, and remember any seats the user books.
function getTakenSeats(key, allSeats) {
  let taken = JSON.parse(localStorage.getItem(key) || "null");
  if (!taken) {
    taken = [];
    const count = 6 + Math.floor(Math.random() * 10);
    const pool = [...allSeats];
    for (let i = 0; i < count && pool.length; i++) {
      const idx = Math.floor(Math.random() * pool.length);
      taken.push(pool.splice(idx, 1)[0]);
    }
    localStorage.setItem(key, JSON.stringify(taken));
  }
  return taken;
}

function addTakenSeats(key, seats) {
  const current = JSON.parse(localStorage.getItem(key) || "[]");
  localStorage.setItem(key, JSON.stringify([...current, ...seats]));
}

function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove("show"), 2200);
}

function money(n) { return `₹${n.toLocaleString("en-IN")}`; }

// ===== Auth (demo only — plain localStorage, not real security) =====
function getUsers() {
  try { return JSON.parse(localStorage.getItem(USERS_KEY)) || []; }
  catch { return []; }
}
function currentUser() {
  const email = localStorage.getItem(SESSION_KEY);
  if (!email) return null;
  return getUsers().find(u => u.email === email) || null;
}
function setSession(email) { localStorage.setItem(SESSION_KEY, email); }
function clearSession() { localStorage.removeItem(SESSION_KEY); }

function updateUserChip() {
  const chip = document.getElementById("userChip");
  const user = currentUser();
  if (user) {
    chip.textContent = `Hi, ${user.name.split(" ")[0]} · Sign out`;
    chip.classList.add("signed-in");
  } else {
    chip.textContent = "Sign in";
    chip.classList.remove("signed-in");
  }
}

function openAuthModal(tab = "login") {
  document.getElementById("authBackdrop").hidden = false;
  switchAuthTab(tab);
}
function closeAuthModal() {
  document.getElementById("authBackdrop").hidden = true;
  document.getElementById("loginError").textContent = "";
  document.getElementById("signupError").textContent = "";
}
function switchAuthTab(tab) {
  document.querySelectorAll(".auth-tab").forEach(b => b.classList.toggle("active", b.dataset.authtab === tab));
  document.getElementById("loginForm").hidden = tab !== "login";
  document.getElementById("signupForm").hidden = tab !== "signup";
}

function initAuth() {
  const chip = document.getElementById("userChip");
  chip.addEventListener("click", () => {
    if (currentUser()) {
      clearSession();
      updateUserChip();
      toast("Signed out");
    } else {
      openAuthModal("login");
    }
  });

  document.getElementById("authClose").addEventListener("click", closeAuthModal);
  document.getElementById("authBackdrop").addEventListener("click", e => {
    if (e.target.id === "authBackdrop") closeAuthModal();
  });
  document.querySelectorAll(".auth-tab").forEach(tabBtn => {
    tabBtn.addEventListener("click", () => switchAuthTab(tabBtn.dataset.authtab));
  });

  document.getElementById("signupForm").addEventListener("submit", e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const name = f.get("name").trim();
    const email = f.get("email").trim().toLowerCase();
    const password = f.get("password");
    const errorEl = document.getElementById("signupError");

    if (getUsers().some(u => u.email === email)) {
      errorEl.textContent = "An account with this email already exists.";
      return;
    }
    const users = getUsers();
    users.push({ name, email, password });
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    setSession(email);
    updateUserChip();
    closeAuthModal();
    toast(`Welcome, ${name.split(" ")[0]}!`);
    e.target.reset();
  });

  document.getElementById("loginForm").addEventListener("submit", e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const email = f.get("email").trim().toLowerCase();
    const password = f.get("password");
    const errorEl = document.getElementById("loginError");

    const user = getUsers().find(u => u.email === email && u.password === password);
    if (!user) {
      errorEl.textContent = "No account matches that email and password.";
      return;
    }
    setSession(email);
    updateUserChip();
    closeAuthModal();
    toast(`Welcome back, ${user.name.split(" ")[0]}!`);
    e.target.reset();
  });
}

// ===== Router =====
function navigate(view, payload = {}) {
  state.view = view;
  Object.assign(state, payload);
  document.querySelectorAll(".navlink").forEach(b => {
    b.classList.toggle("active", b.dataset.nav === view || (view !== "home" && view !== "bookings" && b.dataset.nav === "home"));
  });
  render();
  window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
}

document.querySelectorAll("[data-nav]").forEach(el => {
  el.addEventListener("click", () => navigate(el.dataset.nav));
});

// ===== Render dispatch =====
function render() {
  app.innerHTML = "";
  if (state.view === "home") renderHome();
  else if (state.view === "detail") renderDetail();
  else if (state.view === "seats") renderSeats();
  else if (state.view === "ticket") renderTicket();
  else if (state.view === "bookings") renderBookings();
}

// ===== Home =====
function renderHome() {
  const tpl = document.getElementById("tpl-home").content.cloneNode(true);
  app.appendChild(tpl);

  const chipRow = document.getElementById("genreChips");
  GENRES.forEach(g => {
    const chip = document.createElement("button");
    chip.className = "chip" + (g === state.genreFilter ? " active" : "");
    chip.textContent = g;
    chip.addEventListener("click", () => {
      state.genreFilter = g;
      renderMovieGrid();
      chipRow.querySelectorAll(".chip").forEach(c => c.classList.toggle("active", c.textContent === g));
    });
    chipRow.appendChild(chip);
  });

  const search = document.getElementById("searchInput");
  search.value = state.searchTerm;
  search.addEventListener("input", e => {
    state.searchTerm = e.target.value;
    renderMovieGrid();
  });

  renderTrending();
  renderMovieGrid();
}

function renderTrending() {
  const strip = document.getElementById("trendingStrip");
  if (!strip) return;
  const trending = MOVIES.filter(m => m.trending);
  trending.forEach(movie => {
    const card = document.getElementById("tpl-trending-card").content.cloneNode(true);
    const article = card.querySelector(".trending-card");
    const img = card.querySelector(".trending-img");
    img.src = movie.backdrop;
    img.alt = `${movie.title} backdrop`;
    card.querySelector(".trending-title").textContent = movie.title;
    card.querySelector(".trending-meta").textContent = `${movie.genre} · ${movie.duration} · ★ ${movie.grade}`;
    article.addEventListener("click", () => navigate("detail", { movieId: movie.id }));
    article.addEventListener("keydown", e => { if (e.key === "Enter") navigate("detail", { movieId: movie.id }); });
    strip.appendChild(card);
  });
}

function renderMovieGrid() {
  const grid = document.getElementById("movieGrid");
  if (!grid) return;
  grid.innerHTML = "";
  const term = state.searchTerm.trim().toLowerCase();
  const filtered = MOVIES.filter(m => {
    const matchesGenre = state.genreFilter === "All" || m.genre === state.genreFilter;
    const matchesSearch = !term || m.title.toLowerCase().includes(term);
    return matchesGenre && matchesSearch;
  });

  if (!filtered.length) {
    grid.innerHTML = `<div class="empty-state">No films match "${term}". Try another search.</div>`;
    return;
  }

  filtered.forEach(movie => {
    const card = document.getElementById("tpl-movie-card").content.cloneNode(true);
    const article = card.querySelector(".movie-card");
    const img = card.querySelector(".poster-img");
    img.src = movie.poster;
    img.alt = `${movie.title} poster`;
    img.addEventListener("error", () => img.classList.add("img-error"));
    card.querySelector(".poster-initials").textContent = initials(movie.title);
    card.querySelector(".rating-badge").textContent = movie.rating;
    card.querySelector(".movie-title").textContent = movie.title;
    card.querySelector(".movie-meta").textContent = `${movie.duration} · ★ ${movie.grade}`;
    card.querySelector(".movie-genre").textContent = movie.genre;
    article.addEventListener("click", () => navigate("detail", { movieId: movie.id }));
    article.addEventListener("keydown", e => { if (e.key === "Enter") navigate("detail", { movieId: movie.id }); });
    grid.appendChild(card);
  });
}

// ===== Detail =====
function renderDetail() {
  const movie = MOVIES.find(m => m.id === state.movieId);
  if (!movie) return navigate("home");

  const tpl = document.getElementById("tpl-detail").content.cloneNode(true);
  const detailPoster = tpl.querySelector(".detail-poster");
  const detailImg = document.createElement("img");
  detailImg.src = movie.poster;
  detailImg.alt = `${movie.title} poster`;
  detailImg.addEventListener("error", () => {
    detailImg.remove();
    detailPoster.querySelector(".poster-initials").style.display = "block";
  });
  detailPoster.prepend(detailImg);
  tpl.querySelector(".detail-poster .poster-initials").textContent = initials(movie.title);
  tpl.querySelector("#dGenre").textContent = `${movie.genre} · ${movie.rating}`;
  tpl.querySelector("#dTitle").textContent = movie.title;
  tpl.querySelector("#dMeta").textContent = `${movie.duration}  ·  ★ ${movie.grade} / 10  ·  from ${money(movie.price)}`;
  tpl.querySelector("#dSynopsis").textContent = movie.synopsis;
  tpl.querySelector("[data-back]").addEventListener("click", () => navigate("home"));

  const list = tpl.querySelector("#theatreList");
  movie.theatres.forEach(t => {
    const card = document.createElement("div");
    card.className = "theatre-card";
    const row = document.createElement("div");
    row.className = "showtime-row";
    t.showtimes.forEach(time => {
      const btn = document.createElement("button");
      btn.className = "showtime-btn";
      btn.textContent = time;
      btn.addEventListener("click", () => {
        navigate("seats", { showtime: { theatre: t.name, time } });
      });
      row.appendChild(btn);
    });
    card.innerHTML = `<p class="theatre-name">${t.name}</p>`;
    card.appendChild(row);
    list.appendChild(card);
  });

  app.appendChild(tpl);
}

// ===== Seats =====
const ROWS = ["A", "B", "C", "D", "E", "F"];
const SEATS_PER_ROW = 10;

function allSeatIds() {
  const ids = [];
  ROWS.forEach(r => { for (let i = 1; i <= SEATS_PER_ROW; i++) ids.push(`${r}${i}`); });
  return ids;
}

function renderSeats() {
  const movie = MOVIES.find(m => m.id === state.movieId);
  if (!movie || !state.showtime) return navigate("home");

  state.selectedSeats = [];
  const key = showtimeKey(movie.id, state.showtime.theatre, state.showtime.time);
  const taken = getTakenSeats(key, allSeatIds());

  const tpl = document.getElementById("tpl-seats").content.cloneNode(true);
  tpl.querySelector("[data-back]").addEventListener("click", () => navigate("detail", { movieId: movie.id }));
  tpl.querySelector("#showSummary").innerHTML =
    `<strong>${movie.title}</strong> · ${state.showtime.theatre} · ${state.showtime.time} · ${money(movie.price)} / seat`;

  const seatMap = tpl.querySelector("#seatMap");
  ROWS.forEach(r => {
    const rowEl = document.createElement("div");
    rowEl.className = "seat-row";
    const label = document.createElement("span");
    label.className = "row-label";
    label.textContent = r;
    rowEl.appendChild(label);

    for (let i = 1; i <= SEATS_PER_ROW; i++) {
      if (i === 6) { const gap = document.createElement("span"); gap.className = "aisle-gap"; rowEl.appendChild(gap); }
      const id = `${r}${i}`;
      const seat = document.createElement("button");
      seat.className = "seat " + (taken.includes(id) ? "taken" : "avail");
      seat.textContent = i;
      seat.dataset.id = id;
      if (!taken.includes(id)) {
        seat.addEventListener("click", () => toggleSeat(seat, movie));
      } else {
        seat.disabled = true;
      }
      rowEl.appendChild(seat);
    }
    seatMap.appendChild(rowEl);
  });

  app.appendChild(tpl);

  document.getElementById("confirmBtn").addEventListener("click", () => confirmBooking(movie, key));
  updateBookingBar(movie);
}

function toggleSeat(seatEl, movie) {
  const id = seatEl.dataset.id;
  const i = state.selectedSeats.indexOf(id);
  if (i >= 0) {
    state.selectedSeats.splice(i, 1);
    seatEl.classList.remove("selected");
    seatEl.classList.add("avail");
  } else {
    if (state.selectedSeats.length >= 8) { toast("Maximum 8 seats per booking"); return; }
    state.selectedSeats.push(id);
    seatEl.classList.remove("avail");
    seatEl.classList.add("selected");
  }
  updateBookingBar(movie);
}

function updateBookingBar(movie) {
  const n = state.selectedSeats.length;
  document.getElementById("seatCount").textContent = `${n} seat${n === 1 ? "" : "s"}`;
  document.getElementById("seatList").textContent = state.selectedSeats.slice().sort().join(", ");
  document.getElementById("seatTotal").textContent = money(n * movie.price);
  document.getElementById("confirmBtn").disabled = n === 0;
}

function confirmBooking(movie, key) {
  if (!state.selectedSeats.length) return;

  if (!currentUser()) {
    toast("Sign in to confirm your booking");
    openAuthModal("login");
    return;
  }

  addTakenSeats(key, state.selectedSeats);

  const booking = {
    id: "CB" + Math.random().toString(36).slice(2, 9).toUpperCase(),
    movieTitle: movie.title,
    theatre: state.showtime.theatre,
    time: state.showtime.time,
    seats: [...state.selectedSeats].sort(),
    total: state.selectedSeats.length * movie.price,
    bookedAt: new Date().toISOString(),
    bookedBy: currentUser().email
  };
  saveBooking(booking);
  state.lastBooking = booking;
  toast("Booking confirmed!");
  navigate("ticket");
}

// ===== Ticket =====
function renderTicket() {
  const b = state.lastBooking;
  if (!b) return navigate("home");
  const tpl = document.getElementById("tpl-ticket").content.cloneNode(true);
  tpl.querySelector("#tTitle").textContent = b.movieTitle;
  tpl.querySelector("#tTheatre").textContent = b.theatre;
  tpl.querySelector("#tTime").textContent = b.time;
  tpl.querySelector("#tSeats").textContent = b.seats.join(", ");
  tpl.querySelector("#tTotal").textContent = money(b.total);
  tpl.querySelector("#tId").textContent = b.id;
  app.appendChild(tpl);
}

// ===== Bookings list =====
function renderBookings() {
  const tpl = document.getElementById("tpl-bookings").content.cloneNode(true);
  const list = tpl.querySelector("#bookingsList");
  const user = currentUser();

  if (!user) {
    list.innerHTML = `<div class="empty-state">Sign in to see your bookings. <button class="btn-ghost" id="bookingsSignIn" style="border:none;">Sign in →</button></div>`;
    app.appendChild(tpl);
    document.getElementById("bookingsSignIn").addEventListener("click", () => openAuthModal("login"));
    document.querySelectorAll("[data-nav]").forEach(el => el.addEventListener("click", () => navigate(el.dataset.nav)));
    return;
  }

  const all = getBookings().filter(b => b.bookedBy === user.email);

  if (!all.length) {
    list.innerHTML = `<div class="empty-state">No bookings yet. <button class="btn-ghost" data-nav="home" style="border:none;">Browse now showing →</button></div>`;
  } else {
    all.forEach(b => {
      const item = document.createElement("div");
      item.className = "booking-item";
      const date = new Date(b.bookedAt);
      item.innerHTML = `
        <div>
          <h4>${b.movieTitle}</h4>
          <p>${b.theatre} · ${b.time} · Seats ${b.seats.join(", ")}</p>
          <p class="booking-id">${b.id}</p>
        </div>
        <div style="text-align:right;">
          <strong>${money(b.total)}</strong>
          <p>${date.toLocaleDateString()}</p>
        </div>`;
      list.appendChild(item);
    });
  }
  app.appendChild(tpl);
  tpl.querySelectorAll ? null : null;
  document.querySelectorAll("[data-nav]").forEach(el => {
    el.addEventListener("click", () => navigate(el.dataset.nav));
  });
}

// ===== Init =====
initAuth();
updateUserChip();
navigate("home");
