// Mock catalogue — in a real backend this would come from a database.
// poster/backdrop images come from Lorem Picsum (picsum.photos), a free
// stock-photo placeholder service — seeded so each movie always gets the
// same image. Swap these URLs for real assets if you host your own.
function posterUrl(seed) { return `https://picsum.photos/seed/${seed}/500/750`; }
function backdropUrl(seed) { return `https://picsum.photos/seed/${seed}-wide/900/500`; }

const MOVIES = [
  {
    id: "m1",
    title: "Echoes of Tomorrow",
    genre: "Sci-Fi",
    duration: "2h 18m",
    rating: "UA",
    grade: 8.4,
    trending: true,
    synopsis: "A signal from deep space forces a research crew to choose between the mission and each other, as time itself starts behaving differently on board.",
    gradient: ["#3E8E7E", "#1D1B29"],
    poster: posterUrl("echoes-tomorrow"),
    backdrop: backdropUrl("echoes-tomorrow"),
    theatres: [
      { name: "Galaxy Cinemas — City Centre", showtimes: ["10:30 AM", "2:15 PM", "6:00 PM", "9:45 PM"] },
      { name: "PVR Orion Mall", showtimes: ["11:00 AM", "4:30 PM", "8:15 PM"] }
    ],
    price: 220
  },
  {
    id: "m2",
    title: "The Last Monsoon",
    genre: "Drama",
    duration: "2h 05m",
    rating: "U",
    grade: 9.1,
    trending: false,
    synopsis: "Three generations of a coastal family return to their childhood home one final time before the sea takes it, and old wounds surface with the tide.",
    gradient: ["#E14B4B", "#1D1B29"],
    poster: posterUrl("last-monsoon"),
    backdrop: backdropUrl("last-monsoon"),
    theatres: [
      { name: "INOX Metro Central", showtimes: ["9:45 AM", "1:00 PM", "5:30 PM"] },
      { name: "Galaxy Cinemas — City Centre", showtimes: ["12:15 PM", "7:00 PM"] }
    ],
    price: 180
  },
  {
    id: "m3",
    title: "Midnight Heist Club",
    genre: "Thriller",
    duration: "1h 58m",
    rating: "UA",
    grade: 7.8,
    trending: true,
    synopsis: "Five strangers with nothing in common are recruited for one impossible night — rob the city's most guarded vault before the clock runs out.",
    gradient: ["#E8B34C", "#1D1B29"],
    poster: posterUrl("midnight-heist"),
    backdrop: backdropUrl("midnight-heist"),
    theatres: [
      { name: "PVR Orion Mall", showtimes: ["10:00 AM", "1:45 PM", "6:30 PM", "10:00 PM"] }
    ],
    price: 250
  },
  {
    id: "m4",
    title: "Two Left Feet",
    genre: "Comedy",
    duration: "1h 47m",
    rating: "U",
    grade: 7.2,
    trending: false,
    synopsis: "A hopeless dancer enters a national competition on a dare — and accidentally becomes the underdog the whole country starts rooting for.",
    gradient: ["#8E6EE1", "#1D1B29"],
    poster: posterUrl("two-left-feet"),
    backdrop: backdropUrl("two-left-feet"),
    theatres: [
      { name: "INOX Metro Central", showtimes: ["11:30 AM", "3:00 PM", "7:15 PM"] },
      { name: "Galaxy Cinemas — City Centre", showtimes: ["9:30 AM", "5:00 PM"] }
    ],
    price: 190
  },
  {
    id: "m5",
    title: "Ashfall",
    genre: "Action",
    duration: "2h 24m",
    rating: "A",
    grade: 8.0,
    trending: true,
    synopsis: "When a volcanic fault line reactivates beneath the capital, one evacuation officer has six hours to move two million people — and no working plan.",
    gradient: ["#D9723F", "#1D1B29"],
    poster: posterUrl("ashfall"),
    backdrop: backdropUrl("ashfall"),
    theatres: [
      { name: "PVR Orion Mall", showtimes: ["10:15 AM", "2:00 PM", "6:45 PM", "10:15 PM"] }
    ],
    price: 260
  },
  {
    id: "m6",
    title: "Paper Boats",
    genre: "Family",
    duration: "1h 39m",
    rating: "U",
    grade: 8.6,
    trending: false,
    synopsis: "A shy nine-year-old and her grandfather build a fleet of paper boats to send messages downriver to the mother she barely remembers.",
    gradient: ["#4C8EE8", "#1D1B29"],
    poster: posterUrl("paper-boats"),
    backdrop: backdropUrl("paper-boats"),
    theatres: [
      { name: "INOX Metro Central", showtimes: ["9:00 AM", "12:30 PM", "4:00 PM"] }
    ],
    price: 170
  }
];

const GENRES = ["All", ...new Set(MOVIES.map(m => m.genre))];
