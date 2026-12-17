"use strict";

const main = document.querySelector("#content");
const notice = document.querySelector("#notice");
const asset = name => "assets/" + name;
const getFilm = id => films.find(film => film.id === id);
const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[character]);

let profile = { name: "", saved: [], votes: {} };
try {
  const stored = JSON.parse(localStorage.getItem("vecher.profile.v1"));
  if (stored && Array.isArray(stored.saved) && stored.votes) profile = { ...profile, ...stored };
} catch {}

let filters = [0, 0, 0, 0, 0, 0];
let step = 0;
let round = null;
let room = null;
let noticeTimer;
let menuOpen = false;
let query = "";
let catalogGenre = "";
let savedScroll = 0;
let detailBack = "library";

const moodArt = [
  ["f34d3c40f38b3910.png", 346, 230, -239, -130],
  ["d0ebb20e1873b848.png", 261, 174, 4, 2],
  ["f34d3c40f38b3910.png", 307, 204, -108, -7],
  ["d0ebb20e1873b848.png", 261, 174, -171, 0],
  ["f34d3c40f38b3910.png", 307, 204, -6, -102],
  ["f34d3c40f38b3910.png", 330, 220, -121, -115]
];

const genreArt = [
  moodArt[0],
  ["0ddcfd960602604a.png", 666, 420, -444, -20],
  ["0ddcfd960602604a.png", 612, 388, -117, -11],
  ["0ddcfd960602604a.png", 722, 420, -256, -24],
  ["0ddcfd960602604a.png", 666, 466, -334, -26],
  ["0ddcfd960602604a.png", 666, 420, -545, -20]
];

const questions = [
  ["Настроение", "Какой сегодня вечер?", ["Не знаю", "Лёгкий", "Весёлый", "Напряжённый", "Романтичный", "Вдумчивый"], moodArt],
  ["Продолжительность", "Сколько времени есть?", ["Неважно", "До 1 часа", "До 1,5 часа", "До 2 часов", "Более 2 часов"]],
  ["Жанр", "Что хочется?", ["Не знаю", "Боевик", "Комедия", "Драма", "Мелодрама", "Ужасы", "Фантастика", "Фэнтези", "Приключения", "Триллер"], genreArt],
  ["Год выпуска", "Как насчёт классики?", ["Неважно", "Хочу новинки", "После 2020", "После 2010", "После 2000", "После 1990", "После 1980", "После 1970"]],
  ["Франшизы", "Хочется знакомой истории?", ["Неважно", "Можно франшизы", "Только самостоятельные истории"]],
  ["Рейтинг", "Насколько придирчивы сегодня?", ["Неважно", "От 8", "От 7", "От 6"]]
];

const genres = [...new Set(films.flatMap(film => film.genres))].sort((a, b) => a.localeCompare(b, "ru"));
const travel = (route = "home") => "#/" + route;
const current = () => (location.hash.match(/^#\/([^/]+)(?:\/(.+))?/) || [null, "home"]).slice(1);
const icon = (file, classes = "") => `<img class="${classes}" src="${asset(file)}" alt="" draggable="false">`;
const link = (route, title, type = "primary") => `<a class="button ${type}" href="${travel(route)}">${title}</a>`;
const logo = () => `<a class="brand" href="${travel()}" aria-label="Vecher, главная">${icon("ad2e18f7d6d9b929.svg")}</a>`;
const bookmark = film => {
  const saved = profile.saved.includes(film.id);
  const label = saved ? "Убрать из сохранённых" : "Сохранить фильм";
  return `<button class="bookmark ${saved ? "active" : ""}" type="button" data-save="${film.id}" aria-pressed="${saved}" aria-label="${label}" title="${label}">${icon("9aea53d1a48482ad.svg")}</button>`;
};
const rating = film => `<span class="rating" aria-label="Рейтинг ${film.score}">${film.score.toFixed(1)}</span>`;
const meta = film => `${film.year} · ${film.genres.slice(0, 2).join(", ").toLowerCase()} · ${film.time} мин`;

function persist() {
  try {
    localStorage.setItem("vecher.profile.v1", JSON.stringify(profile));
  } catch {
    flash("Хранилище браузера недоступно. Данные сохранятся до закрытия страницы.");
  }
}

function flash(message) {
  clearTimeout(noticeTimer);
  notice.textContent = message;
  notice.classList.add("shown");
  noticeTimer = setTimeout(() => notice.classList.remove("shown"), 2600);
}

function header() {
  document.querySelector("#header").innerHTML = `
    <a class="mobile-search icon-button" href="${travel("library")}" aria-label="Поиск фильмов">${icon("6ae2051be5c0f115.svg")}</a>
    <nav class="nav-pills" aria-label="О Vecher">
      <a href="#/home/about">О Vecher</a><a href="#/room">Совместный просмотр</a><a href="#/home/new">Новинки</a><a href="#/home/reviews">Отзывы</a>
    </nav>${logo()}
    <nav class="account-nav" aria-label="Сервис">
      <a class="icon-button" href="#/library" aria-label="Поиск фильмов" title="Поиск фильмов">${icon("6ae2051be5c0f115.svg")}</a>
      <a href="#/room">Создать комнату</a><a href="#/profile">${profile.name ? "Профиль" : "Мой профиль"}</a>
      ${link("profile", profile.name ? "Моё избранное" : "Настроить профиль", "outline")}
    </nav>
    <button class="mobile-menu icon-button" type="button" data-menu aria-expanded="${menuOpen}" aria-controls="mobile-nav" aria-label="Меню">${icon("bb36264e57d21d5b.svg")}</button>
    <nav id="mobile-nav" class="mobile-nav" aria-label="Меню Vecher" ${menuOpen ? "" : "hidden"}>
      <a href="#/home/about">О Vecher</a><a href="#/filters">Подобрать фильм</a><a href="#/library">Библиотека</a><a href="#/room">Совместный просмотр</a><a href="#/home/new">Новинки</a><a href="#/home/reviews">Отзывы</a><a href="#/profile">Мой профиль</a>
    </nav>`;
}

document.querySelector("#footer").innerHTML = `
  <div class="footer-grid wrap">
    <div>${logo()}<p>Меньше времени на выбор.<br>Больше времени на кино.</p></div>
    <div><h3>О сервисе</h3><a href="#/home/about">Как работает Vecher</a><a href="#/home">О проекте</a></div>
    <div><h3>Сценарии</h3><a href="#/filters">Подобрать фильм</a><a href="#/room">Смотреть вместе</a><a href="#/library">Поиск фильмов</a><a href="#/profile">Моё избранное</a></div>
  </div>
  <div class="footer-end wrap"><span>© Vecher</span><span>Сделано для хороших вечеров.</span></div>`;

function posterCard(film) {
  return `<article class="poster-card"><div class="poster-image">
    <a href="#/film/${film.id}" aria-label="${film.title}"><img src="${asset(film.poster)}" alt="Постер фильма «${film.title}»" loading="lazy"></a>
    ${rating(film)}${bookmark(film)}
  </div><a class="poster-title" href="#/film/${film.id}">${film.title}</a><p class="meta">${meta(film)}</p></article>`;
}

function posterGrid(list, size = "") {
  return `<div class="poster-grid ${size}">${list.map(posterCard).join("")}</div>`;
}

function sectionTitle(title, route, action) {
  return `<div class="section-title"><h2>${title}</h2>${route ? `<a class="arrow-link" href="#/${route}">${action} <span aria-hidden="true">⟶</span></a>` : ""}</div>`;
}

function home() {
  const pain = [
    ["Слишком много вариантов", "Смотришь на десятки постеров и не знаешь, с чего начать.", -3, -7, 308, 107],
    ["Ничего не цепляет", "Список растёт, а фильм на вечер так и не выбран.", -103, -10, 314, 109],
    ["Сложно договориться", "У каждого свой вкус, а вечер хочется провести вместе.", -185, 0, 288, 100]
  ];
  const news = [
    ["a4beeb5e5ee46680.png", "Новинки недели", "Свежие фильмы в каталоге Vecher.", "library/new"],
    ["2c599a1a03168bea.png", "Статьи", "Как выбрать кино для разного настроения.", "home/about"],
    ["1cdc9e134e9fa0b3.png", "Подборки", "Найди фильмы для своего вечера.", "filters"]
  ];
  return `<div class="home">
  <section class="hero wrap">
    <div class="hero-copy"><h1>Хватит выбирать.<br>Пора смотреть!</h1><p class="lead">Vecher подберёт фильмы, которые подойдут именно тебе</p>${link("filters", "Подобрать фильм")}</div>
    <img class="hero-art" src="${asset("12db04e9d2ae9a29.png")}" alt="">
    <ol class="hero-steps glass">
      <li><span>01</span><h3>Расскажи о вечере</h3><p>Выбери настроение, жанр и время.</p></li>
      <li><span>02</span><h3>Оцени подборку</h3><p>Листай карточки и отмечай, что нравится.</p></li>
      <li><span>03</span><h3>Начни смотреть</h3><p>Выбери фильм на этот вечер.</p></li>
    </ol>
  </section>
  <section id="about" class="home-section wrap intro">
    <div><h2>Знакомо? Полчаса выбираешь, а потом уже не хочется смотреть</h2><p class="lead">Десятки фильмов в избранном, сотни рекомендаций и бесконечные споры о том, что включить. Вечер должен начинаться с хорошего кино.</p></div>
    <div class="pain-list">${pain.map(([title, copy, x, y, w, h]) => `<article class="glass pain-card"><div><h3>${title}</h3><p>${copy}</p></div><span class="sprite" aria-hidden="true"><img src="${asset("af7c2815a3e9b125.png")}" alt="" style="--x:${x}%;--y:${y}%;--w:${w}%;--h:${h}%"></span></article>`).join("")}</div>
  </section>
  <section id="new" class="home-section wrap home-new">
    <div><h2>Новые фильмы — твои фильмы</h2><p class="lead">Добавляй фильмы в избранное и возвращайся к ним, когда захочется кино.</p>${link("library/new", "Открыть библиотеку", "outline")}</div>${posterGrid(films.slice(0, 3), "three")}
  </section>
  <section class="home-section wrap together">
    <div class="together-art"><img src="${asset("e2d149d1116f8a84.png")}" alt=""><img src="${asset("73dcd948718792c2.png")}" alt="" loading="lazy"></div>
    <div><h2>Разные вкусы. Один идеальный вечер</h2><p class="lead">Ты любишь фантастику, а твой партнёр — комедии? Выберите понравившиеся фильмы независимо друг от друга, а Vecher найдёт совпадения.</p>${link("room", "Создать комнату")}</div>
  </section>
  <section id="reviews" class="home-section wrap"><h2 class="narrow">Вечер, который не потратили на поиски</h2>
    <div class="reviews">${[
      ["fc07adfc7d646e94.png", "Иван", 10, "Один из тех фильмов, которые остаются в голове ещё долго после просмотра."],
      ["7895a43672efbefb.png", "Анна", 9, "Это многослойный фильм, который постепенно раскрывается по прошествии времени."],
      ["d2eab1e4cd820d31.png", "Владимир", 10, "Это многослойный фильм, который постепенно раскрывается по прошествии времени."],
      ["5641675eaa2cbd0d.png", "Настя", 8, "Уникальный фильм по откровению на века. Шедевр."]
    ].map(([photo, name, score, copy]) => `<article class="glass review"><div><img src="${asset(photo)}" alt=""><strong>${name}</strong></div><span>★ ${score}/10</span><p>${copy}</p></article>`).join("")}</div>
  </section>
  <section class="home-section wrap feature"><div><h2>Узнай, где смотреть, прежде чем выбирать</h2><p class="lead">Открой карточку фильма, чтобы прочитать описание и перейти к поиску площадок.</p></div>${featureFilm(getFilm("interstellar"), false, true)}</section>
  <section class="home-section wrap"><h2 class="narrow">Что нового в мире кино?</h2><p class="lead narrow">Премьеры, интересные новинки и подборки для вечера.</p>
  <div class="news-grid">${news.map(([photo, title, copy, route]) => `<a href="#/${route}" class="news-card"><img src="${asset(photo)}" alt="" loading="lazy"><h3>${title}</h3><p>${copy}</p></a>`).join("")}</div></section>
  <section class="home-section wrap final-cta"><div><h2>Хороший вечер начинается с правильного фильма.</h2><p class="lead">Расскажи Vecher, чего хочется сегодня, и переходи к просмотру.</p>${link("filters", "Подобрать фильм")}</div>
    <div class="closing-art"><img src="${asset("66d4bcd3abe23e97.png")}" alt="" loading="lazy"><span class="sprite"><img src="${asset("7ba39c4177ae2453.png")}" alt="" style="--x:-15.71%;--y:0%;--w:217.67%;--h:100%"></span><span class="sprite remote"><img src="${asset("7ba39c4177ae2453.png")}" alt="" style="--x:-148.52%;--y:0%;--w:268.21%;--h:100%"></span></div>
  </section></div>`;
}

function filterPage() {
  return `<div class="wrap filters-page page-space"><h1>Что хочется<br>посмотреть сегодня?</h1>
    <p class="lead narrow">Расскажи немного о сегодняшнем вечере — подберём несколько подходящих вариантов</p>
    <div class="filter-progress mobile-only">${progress(step + 1, questions.length)}</div>
    ${questions.map(([label, question, options, art], group) => `
      <fieldset class="filter-group ${group === step ? "mobile-current" : ""}"><legend><span>${label}</span><strong>${question}</strong></legend>
        <div class="${art ? "illustrated-options" : "compact-options"}">
        ${options.map((option, index) => {
          const image = art?.[index];
          return `<label class="filter-option"><input type="radio" name="filter-${group}" value="${index}" data-filter="${group}" ${filters[group] === index ? "checked" : ""}><span class="choice">
          ${image ? `<span class="sprite"><img src="${asset(image[0])}" alt="" style="--w:${image[1]}%;--h:${image[2]}%;--x:${image[3]}%;--y:${image[4]}%"></span>` : ""}
          ${option}</span></label>`;
        }).join("")}</div>
      </fieldset>`).join("")}
    <button type="button" class="button primary wide desktop-only" data-start>Подобрать фильм</button>
    <div class="mobile-only filter-actions"><button class="button primary wide" data-next-step>${step === questions.length - 1 ? "Подобрать фильм" : "Дальше"}</button>
    <button class="text-button" data-skip-step>Пропустить</button>${step > 0 ? '<button class="text-button" data-prev-step>Назад</button>' : ""}</div>
  </div>`;
}

function affinity() {
  const points = {};
  for (const film of films) {
    const vote = profile.votes[film.id] || 0;
    for (const tag of [...film.genres, ...film.moods]) points[tag] = (points[tag] || 0) + vote;
  }
  return points;
}

function rank(selection = filters, preferTaste = true) {
  const [mood, time, genre, year, franchise, score] = selection;
  const taste = preferTaste ? affinity() : {};
  const minYear = [0, Math.max(...films.map(film => film.year)) - 1, 2021, 2011, 2001, 1991, 1981, 1971][year];
  const rankScore = film => {
    const learning = [...film.genres, ...film.moods].reduce((sum, tag) => sum + (taste[tag] || 0), 0);
    return film.score + Math.max(-2, Math.min(2, learning / 5)) + (preferTaste && profile.votes[film.id] < 0 ? -2 : 0);
  };
  const byScore = (a, b) => rankScore(b) - rankScore(a);
  const conditions = [
    film => !mood || film.moods.includes(questions[0][2][mood]),
    film => !time || (time === 4 ? film.time > 120 : film.time <= [0, 60, 90, 120][time]),
    film => !genre || film.genres.includes(questions[2][2][genre]),
    film => !year || film.year >= minYear,
    film => franchise !== 2 || !film.franchise,
    film => !score || film.score >= [0, 8, 7, 6][score]
  ];
  const exact = films.filter(film => conditions.every(matches => matches(film))).sort(byScore);
  return exact.length
    ? { list: exact, exact: true }
    : { list: [...films].sort((a, b) => conditions.filter(test => test(b)).length - conditions.filter(test => test(a)).length || byScore(a, b)), exact: false };
}

function startRound(preferTaste = true) {
  const { list, exact } = rank(filters, preferTaste);
  round = { list, exact, index: 0, votes: {} };
  location.hash = travel("pick");
}

function progress(value, max) {
  return `<div class="progress"><strong>${value}/${max}</strong><progress value="${value}" max="${max}" aria-label="Прогресс"></progress></div>`;
}

const controls = [
  [-1, "Дизлайк", "3c605ac8c0f1aca4.svg"],
  [2, "Суперлайк", "bfe5c4d7552e247f.svg"],
  [1, "Лайк", "717755a9af3088a3.svg"]
];

const voteButtons = () => `<div class="vote-controls">${controls.map(([vote, name, file]) => `<button type="button" class="vote-button icon-button" data-vote="${vote}" aria-label="${name}" title="${name}">${icon(file)}</button>`).join("")}</div>`;

function swipePage() {
  if (!round?.list.length) return `<div class="wrap page-space"><h1>Подбор фильма</h1><p class="lead">Выбери параметры вечера, чтобы начать.</p>${link("filters", "К фильтрам")}</div>`;
  const { list, index, exact } = round;
  const film = list[index];
  return `<div class="swipe-page wrap">
    <a class="close icon-button" href="#/results" aria-label="Завершить подбор">×</a>
    ${progress(index + 1, list.length)}
    ${exact ? "" : '<p class="nearby">Точных совпадений нет. Показываем ближайшие варианты.</p>'}
    <div class="deck" role="region" aria-label="Лента фильмов">
      ${list.map((item, position) => `<article class="swipe-card" data-deck-card="${position}">
        <img class="swipe-poster" src="${asset(item.poster)}" alt="" draggable="false">
        <div class="swipe-copy" inert>
          <div class="card-tools">${rating(item)}${bookmark(item)}</div>
          <div><h2 tabindex="-1">${item.title}</h2><p>${item.description}</p>
            <a class="arrow-link" href="#/film/${item.id}">Подробнее о фильме <span aria-hidden="true">⟶</span></a>
          </div>
        </div>
        <button class="deck-jump" type="button" data-deck-jump="${position}" aria-label="${item.title}" hidden>
          <span class="deck-jump-title">${item.title}</span>
        </button>
        <span class="deck-vote" data-vote-tag aria-hidden="true" hidden></span>
      </article>`).join("")}
    </div>
    <p class="screen-reader-text" data-deck-status role="status"></p>
    ${voteButtons()}
    <div class="deck-actions">
      <a class="button outline" data-deck-watch href="#/watch/${film.id}">Смотреть этот фильм</a>
      <a class="button primary" data-deck-results href="#/results" hidden>К результатам</a>
    </div>
  </div>`;
}

function updateDeck(deck, focusCard = false) {
  const { index, list, votes } = round;
  const slots = ["left-far", "left-near", "current", "right-near", "right-far"];
  const activeFilm = list[index];
  for (const card of deck.querySelectorAll("[data-deck-card]")) {
    const position = Number(card.dataset.deckCard);
    const offset = position - index;
    const focused = offset === 0;
    const film = list[position];
    const label = controls.find(([value]) => value === votes[film.id])?.[1];
    const jump = card.querySelector("[data-deck-jump]");
    const tag = card.querySelector("[data-vote-tag]");
    card.dataset.slot = slots[offset + 2] || (offset < 0 ? "off-left" : "off-right");
    card.toggleAttribute("data-active-card", focused);
    card.querySelector(".swipe-copy").inert = !focused;
    jump.hidden = focused || Math.abs(offset) > 2;
    jump.setAttribute("aria-label", `Выбрать фильм «${film.title}»${label ? ". Оценка: " + label : ""}`);
    tag.hidden = !label;
    tag.textContent = label || "";
    tag.dataset.reaction = votes[film.id] || "";
  }
  const page = deck.closest(".swipe-page");
  page.querySelector(".progress strong").textContent = `${index + 1}/${list.length}`;
  page.querySelector("progress").value = index + 1;
  page.querySelector("[data-deck-watch]").href = travel("watch/" + activeFilm.id);
  page.querySelector("[data-deck-results]").hidden = !list.every(film => film.id in votes);
  for (const button of page.querySelectorAll("[data-vote]")) {
    button.setAttribute("aria-pressed", String(votes[activeFilm.id] === Number(button.dataset.vote)));
  }
  if (focusCard) deck.querySelector("[data-active-card] h2").focus({ preventScroll: true });
}

function vote(value) {
  const deck = main.querySelector(".deck");
  if (!deck) return;
  const film = round.list[round.index];
  round.votes[film.id] = value;
  if (!room?.active) {
    profile.votes[film.id] = value;
    persist();
  }
  deck.classList.remove("deck-opening");
  const next = round.index + 1;
  const pending = round.list.findIndex(item => !(item.id in round.votes));
  if (next < round.list.length) round.index = next;
  else if (pending !== -1) round.index = pending;
  updateDeck(deck);
  deck.closest(".swipe-page").querySelector("[data-deck-status]").textContent =
    `${film.title}: ${controls.find(([reaction]) => reaction === value)[1]}. ${round.list[round.index].title}, ${round.index + 1} из ${round.list.length}.`;
}

function wireSwipe() {
  const deck = main.querySelector(".deck");
  if (!deck) return;
  updateDeck(deck);
  if (!round.opened) {
    round.opened = true;
    deck.classList.add("deck-opening");
  }

  deck.addEventListener("click", event => {
    const jump = event.target.closest("[data-deck-jump]");
    if (!jump || jump.hidden) return;
    deck.classList.remove("deck-opening");
    round.index = Number(jump.dataset.deckJump);
    updateDeck(deck, true);
  });

  let drag = null;
  deck.addEventListener("pointerdown", event => {
    const card = event.target.closest("[data-active-card]");
    if (drag || !card || !event.isPrimary || event.button !== 0 || event.target.closest("a,button")) return;
    deck.classList.remove("deck-opening");
    drag = { x: event.clientX, id: event.pointerId, card };
    card.classList.add("dragging");
    card.setPointerCapture(event.pointerId);
  });
  deck.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;
    drag.card.style.setProperty("--drag-x", `${(event.clientX - drag.x) * .34}px`);
  });
  const release = event => {
    if (drag?.id !== event.pointerId) return;
    const delta = event.clientX - drag.x;
    const card = drag.card;
    drag = null;
    card.classList.remove("dragging");
    card.style.removeProperty("--drag-x");
    if (event.type === "pointerup" && card.hasAttribute("data-active-card") && Math.abs(delta) >= 52) vote(delta > 0 ? 1 : -1);
  };
  deck.addEventListener("pointerup", release);
  deck.addEventListener("pointercancel", release);
  deck.addEventListener("lostpointercapture", release);
}

function featureFilm(film, full = false, compact = false) {
  return `<article class="feature-film glass ${compact ? "feature-small" : ""} ${film.backdrop ? "" : "portrait-feature"}">
    <div class="feature-copy"><p class="meta">${meta(film)}</p><div class="film-title"><h${full ? 1 : 2}>${film.title}</h${full ? 1 : 2}>${rating(film)}</div>
    <p class="description">${film.description}</p>
    <div class="film-actions">${link("watch/" + film.id, "Смотреть фильм")}${bookmark(film)}${compact ? link("film/" + film.id, "Подробнее", "outline") : ""}</div></div>
    <img class="feature-image" src="${asset(compact ? film.poster : film.backdrop || film.poster)}" alt="Кадр или постер фильма «${film.title}»">
  </article>`;
}

function resultsPage() {
  if (room?.active && round) return roomResult();
  if (!round?.list.length) return `<div class="wrap page-space"><h1>Твоя подборка</h1>${link("filters", "Подобрать фильм")}</div>`;
  const list = [...round.list].sort((a, b) => (round.votes[b.id] || 0) - (round.votes[a.id] || 0));
  const recommended = list.filter(film => round.votes[film.id] !== -1);
  const [top, ...rest] = recommended;
  return `<div class="wrap results page-space">
    <h1>${top ? "Подходит больше всех" : "Попробуем другую подборку?"}</h1>
    ${round.exact ? "" : '<p class="nearby">Точных совпадений нет. Это ближайшие варианты из каталога.</p>'}
    ${top ? featureFilm(top) : '<p class="lead">Ты пропустил все фильмы в этой подборке. Попробуй изменить параметры вечера.</p>'}
    ${rest.length ? `<section class="inner-section">${sectionTitle("Также тебе могут подойти эти фильмы")}${posterGrid(rest, "four")}</section>` : ""}
    <div class="inner-section">${link("filters", "Запустить новую подборку", "outline wide")}</div>
  </div>`;
}

function libraryPage(mode) {
  return `<div class="wrap page-space library"><h1>${mode === "new" ? "Новинки" : "Библиотека фильмов"}</h1>
    <div class="catalog-controls"><label class="search-box">${icon("6ae2051be5c0f115.svg")}<input id="search" type="search" placeholder="Найти фильм" aria-label="Название фильма" value="${escapeHtml(query)}"></label>
    <label class="select-box"><span>Жанр</span><select id="genre"><option value="">Все жанры</option>${genres.map(genre => `<option ${genre === catalogGenre ? "selected" : ""}>${genre}</option>`).join("")}</select></label></div>
    <p id="count" class="meta catalog-count" aria-live="polite"></p><div id="catalog-results"></div></div>`;
}

function updateCatalog() {
  const container = document.querySelector("#catalog-results");
  if (!container) return;
  const normalized = value => value.toLowerCase().replaceAll("ё", "е").trim();
  const needle = normalized(query);
  const mode = current()[1];
  const ordered = mode === "new" ? [...films].sort((a, b) => b.year - a.year) : films;
  const list = ordered.filter(film => (!catalogGenre || film.genres.includes(catalogGenre)) &&
    (normalized(film.title).includes(needle) || normalized(film.original).includes(needle) || String(film.year).includes(needle)));
  document.querySelector("#count").textContent = `Фильмов в подборке · ${list.length}`;
  container.innerHTML = list.length ? posterGrid(list) : '<p class="empty">По этому запросу ничего не нашлось.</p>';
}

function filmPage(film) {
  if (!film) return missing();
  const similar = films.filter(item => item.id !== film.id)
    .sort((a, b) => b.genres.filter(genre => film.genres.includes(genre)).length - a.genres.filter(genre => film.genres.includes(genre)).length).slice(0, 4);
  const actors = [
    ["8f00f031dc27cb52.png", "Мэттью Макконахи", "Джозеф Купер"],
    ["6396254f48e5eb97.png", "Джессика Честейн", "Мёрфи Купер"],
    ["42775c5aec0b9a34.png", "Энн Хэтэуэй", "Амелия Брэнд"],
    ["4bda4e55b0623ca2.png", "Маккензи Фой", "Мёрфи в детстве"],
    ["e78b8de514118e8e.png", "Мэтт Деймон", "Доктор Манн"],
    ["f248399e2ff05a4a.png", "Майкл Кейн", "Профессор Брэнд"],
    ["5e7408f62e2b688e.png", "Кейси Аффлек", "Том Купер"],
    ["4150d936a88dd20c.png", "Тимоти Шаламе", "Том в юности"],
    ["9bac2fbdb72885f8.png", "Джон Литгоу", "Дональд"]
  ];
  return `<div class="wrap page-space film-page"><a class="arrow-link back-link" href="#/${detailBack}">← Назад</a>${featureFilm(film, true)}
    ${film.id === "interstellar" ? `<section class="inner-section"><h2>Актёры</h2><div class="cast">${actors.map(([photo, name, role]) => `<article><img src="${asset(photo)}" alt="" loading="lazy"><strong>${name}</strong><p class="meta">${role}</p></article>`).join("")}</div></section>
    <section class="inner-section"><h2>Что тебя ждёт в этом фильме?</h2><p class="lead narrow">Научная фантастика, масштабное космическое путешествие и история об отношениях отца и дочери.</p>
      <div class="film-stills"><img src="${asset("cd9511463035c1ed.png")}" alt="Кадр из фильма" loading="lazy"><img src="${asset("794684f412522ec5.png")}" alt="Кадр из фильма" loading="lazy"></div></section>` : ""}
    <section class="inner-section"><h2>Твоя оценка</h2><div class="film-votes" data-film-votes="${film.id}">${voteButtons()}</div><p id="film-vote-status" class="meta">${voteLabel(profile.votes[film.id])}</p></section>
    <section class="inner-section">${sectionTitle("Похожие фильмы")}${posterGrid(similar, "four")}</section>
  </div>`;
}

function voteLabel(value) {
  return ({ "-1": "Оценка: пропущен", "1": "Оценка: нравится", "2": "Оценка: в любимых" })[value] || "Оцени фильм, чтобы уточнить рекомендации.";
}

function watchPage(film) {
  if (!film) return missing();
  const queryString = encodeURIComponent(film.title);
  return `<div class="wrap page-space watch-page"><a href="#/film/${film.id}" class="arrow-link">← К фильму</a><h1>Где смотреть</h1><p class="lead">${film.title}</p>
    <div class="provider-links">
      <a class="button outline" href="https://www.kinopoisk.ru/index.php?kp_query=${queryString}" target="_blank" rel="noopener">Искать на Кинопоиске ↗</a>
      <a class="button outline" href="https://www.justwatch.com/us/search?q=${encodeURIComponent(film.original)}" target="_blank" rel="noopener">Искать на JustWatch ↗</a>
    </div><p class="meta">Доступность фильма зависит от страны и подписки.</p></div>`;
}

function profilePage() {
  const taste = Object.entries(affinity()).filter(([key, points]) => points > 0 && genres.includes(key)).sort((a, b) => b[1] - a[1]);
  const favorite = films.filter(film => profile.votes[film.id] === 2);
  const saved = profile.saved.map(getFilm).filter(Boolean);
  const description = taste.length ? "Чаще всего тебе нравятся фильмы в жанрах «" + taste.slice(0, 3).map(([tag]) => tag.toLowerCase()).join("», «") + "»." : "Оцени несколько фильмов, чтобы Vecher смог составить твой кинопортрет.";
  return `<div class="wrap page-space profile-page">
    <section class="profile-intro"><div><h1>${profile.name ? "Привет, " + escapeHtml(profile.name) + "!" : "Твой профиль"}</h1>
      <form id="profile-form" class="profile-form"><label for="profile-name">Как тебя зовут?</label><div><input id="profile-name" name="name" maxlength="40" placeholder="Твоё имя" value="${escapeHtml(profile.name)}" required><button class="button outline" type="submit">Сохранить</button></div></form>
      <article class="glass portrait"><p class="lead">Твой кинопортрет</p><h2>${taste[0]?.[0] === "Фантастика" ? "Мечтательный исследователь" : taste.length ? "Твой вкус в кино" : "Кинопортрет формируется"}</h2>
      <p>${description}</p><button class="button primary" type="button" data-taste>Подобрать по моим вкусам</button></article></div>
      <img src="${asset("dde6cdf38b45f286.png")}" alt=""></section>
    <section class="inner-section">${sectionTitle("Сохранённые фильмы", "library", "Открыть библиотеку")}${saved.length ? posterGrid(saved) : '<p class="empty">Здесь появятся фильмы, которые ты сохранишь.</p>'}</section>
    <section class="inner-section">${sectionTitle("Любимые фильмы")}${favorite.length ? posterGrid(favorite) : '<p class="empty">Нажми на сердечко в подборке или в карточке фильма, чтобы добавить его сюда.</p>'}</section>
  </div>`;
}

function roomPage() {
  return `<div class="wrap page-space room-page"><h1>Разные вкусы.<br>Один идеальный вечер</h1><p class="lead narrow">Отметьте понравившиеся фильмы по очереди на этом устройстве. Vecher найдёт совпадения.</p>
    <form id="room-form" class="glass room-form"><label>Первый участник<input name="first" maxlength="30" placeholder="Имя"></label><label>Второй участник<input name="second" maxlength="30" placeholder="Имя"></label><button class="button primary wide">Начать совместный выбор</button></form></div>`;
}

function roomResult() {
  if (room.stage === 0) return `<div class="wrap page-space"><h1>Передай экран</h1><p class="lead">Теперь выбирает ${escapeHtml(room.names[1])}.</p><button class="button primary" data-room-next>Начать выбор</button></div>`;
  const positive = film => room.first[film.id] > 0 && round.votes[film.id] > 0;
  const mutual = room.list.filter(positive);
  const bothRated = room.list.filter(film => film.id in room.first && film.id in round.votes);
  const alternatives = bothRated.filter(film => (room.first[film.id] || 0) + (round.votes[film.id] || 0) > 0);
  return `<div class="wrap page-space"><h1>${mutual.length ? "Вы выбрали вместе" : "Совпадений пока нет"}</h1>
    ${mutual.length ? posterGrid(mutual) : alternatives.length ? `<p class="lead">Варианты для компромисса</p>${posterGrid(alternatives)}` : '<p class="lead">Попробуйте новую подборку.</p>'}
    <div class="inner-section">${link("room", "Выбрать ещё", "outline")}</div></div>`;
}

function missing() {
  return `<div class="wrap page-space"><h1>Страница не найдена</h1>${link("library", "К библиотеке")}</div>`;
}

function render(focus = false) {
  const [page, argument] = current();
  const views = {
    home, filters: filterPage, library: () => libraryPage(argument), pick: swipePage,
    results: resultsPage, film: () => filmPage(getFilm(argument)), watch: () => watchPage(getFilm(argument)),
    profile: profilePage, room: roomPage
  };
  main.dataset.page = page;
  main.innerHTML = (views[page] || missing)();
  header();
  if (page === "library") updateCatalog();
  if (page === "pick") wireSwipe();
  if (focus) {
    scrollTo(0, 0);
    if (argument && page === "home") document.getElementById(argument)?.scrollIntoView();
    main.focus({ preventScroll: true });
  }
}

document.addEventListener("click", event => {
  if (event.target.closest(".skip-link")) {
    event.preventDefault();
    main.focus();
    return;
  }
  const anchor = event.target.closest('a[href^="#/"]');
  if (anchor) {
    if (anchor.hash.startsWith("#/film/") && current()[0] !== "film" && current()[0] !== "watch") {
      detailBack = current().join("/");
      savedScroll = window.scrollY;
    }
    if (anchor.classList.contains("back-link") && anchor.hash === travel(detailBack)) {
      requestAnimationFrame(() => requestAnimationFrame(() => scrollTo(0, savedScroll)));
    }
    if (menuOpen) {
      menuOpen = false;
      if (anchor.hash === location.hash) header();
    }
  }
  const button = event.target.closest("button");
  if (!button) return;
  const data = button.dataset;
  if ("menu" in data) {
    menuOpen = !menuOpen;
    button.setAttribute("aria-expanded", String(menuOpen));
    document.querySelector("#mobile-nav").hidden = !menuOpen;
  }
  if (data.save) {
    const id = data.save;
    const removing = profile.saved.includes(id);
    profile.saved = removing ? profile.saved.filter(item => item !== id) : [...profile.saved, id];
    persist();
    if (current()[0] === "profile") render();
    else {
      for (const element of main.querySelectorAll(`[data-save="${id}"]`)) {
        element.classList.toggle("active", !removing);
        element.setAttribute("aria-pressed", String(!removing));
        const label = removing ? "Сохранить фильм" : "Убрать из сохранённых";
        element.setAttribute("aria-label", label);
        element.title = label;
      }
    }
    flash(removing ? "Фильм убран из сохранённых" : "Фильм сохранён");
  }
  if ("start" in data || "taste" in data) {
    room = null;
    if ("taste" in data) filters = filters.map(() => 0);
    startRound();
  }
  if ("nextStep" in data || "skipStep" in data || "prevStep" in data) {
    if ("skipStep" in data) filters[step] = 0;
    if (step === questions.length - 1 && !("prevStep" in data)) {
      room = null;
      startRound();
    } else {
      step += "prevStep" in data ? -1 : 1;
      render(true);
    }
  }
  if ("vote" in data) {
    const id = button.closest("[data-film-votes]")?.dataset.filmVotes;
    if (id) {
      profile.votes[id] = Number(data.vote);
      persist();
      document.querySelector("#film-vote-status").textContent = voteLabel(profile.votes[id]);
    } else vote(Number(data.vote));
  }
  if ("roomNext" in data) {
    room.first = { ...round.votes };
    room.stage = 1;
    round = { list: room.list, exact: true, index: 0, votes: {} };
    location.hash = travel("pick");
  }
});

document.addEventListener("change", event => {
  if (event.target.matches("[data-filter]")) filters[Number(event.target.dataset.filter)] = Number(event.target.value);
  if (event.target.id === "genre") {
    catalogGenre = event.target.value;
    updateCatalog();
  }
});

document.addEventListener("input", event => {
  if (event.target.id === "search") {
    query = event.target.value;
    updateCatalog();
  }
});

document.addEventListener("submit", event => {
  const form = event.target;
  if (form.id === "profile-form") {
    event.preventDefault();
    const name = new FormData(form).get("name").trim();
    if (!name) return;
    profile.name = name;
    persist();
    render();
    flash("Имя сохранено");
  }
  if (form.id === "room-form") {
    event.preventDefault();
    const data = new FormData(form);
    room = { active: true, stage: 0, names: [data.get("first").trim() || "Первый участник", data.get("second").trim() || "Второй участник"], list: [...films] };
    round = { list: room.list, exact: true, index: 0, votes: {} };
    location.hash = travel("pick");
  }
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menuOpen) {
    menuOpen = false;
    header();
    document.querySelector("[data-menu]")?.focus();
  }
  if (current()[0] !== "pick" || event.target.closest("input,select,textarea")) return;
  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
    event.preventDefault();
    vote(event.key === "ArrowRight" ? 1 : -1);
  }
});

addEventListener("hashchange", () => {
  menuOpen = false;
  if (current()[0] === "filters") step = 0;
  render(true);
});

render(Boolean(location.hash));
