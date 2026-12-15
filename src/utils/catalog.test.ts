import test from 'node:test';
import assert from 'node:assert/strict';
import { DRAMAS } from '../data/dramas';
import {
  buildCountryGenreIndex,
  buildDailyFeed,
  buildRatingDistribution,
  countByRegion,
  dramaMatchesCountry,
  filterAndSortDramas,
  getDailyPick,
  getUniqueGenres,
  matchesEraFilter,
  normalizeWatchlistEntry,
  parseCountries,
} from './catalog';
import {
  formatBroadcastDaysAndTime,
  formatCountdownParts,
  getNextBroadcastCountdown,
  getNextDailyPickCountdown,
  getNextUpcomingDrama,
} from './schedule';
import { isSafeMediaUrl } from './selfHealing';
import {
  buildDramaDedupeKey,
  buildExistingDramaKeys,
  normalizeTvMazeShow,
} from './webArchive';

test('expanded catalog contains 120 curated dramas across Pakistani, Turkish, and Middle Eastern regions with 100% artwork coverage', () => {
  assert.equal(DRAMAS.length, 120);
  const counts = countByRegion(DRAMAS);
  assert.equal(counts.All, 120);
  assert.equal(counts.Pakistani, 41);
  assert.equal(counts.Turkish, 41);
  assert.equal(counts['Middle Eastern'], 38);

  // Includes 2025–2026 latest releases as well as classics
  const latest = DRAMAS.filter((d) => d.year >= 2025);
  assert.ok(latest.length >= 12, `Expected >= 12 2025–2026 releases, got ${latest.length}`);
  assert.ok(DRAMAS.some((d) => d.year === 2026), 'Expected 2026 releases in catalog');

  // Every curated drama has a unique ID, unique title, safe media URLs, and at least one poster or editorial still
  const ids = new Set(DRAMAS.map((d) => d.id));
  assert.equal(ids.size, DRAMAS.length);
  const titleKeys = new Set(DRAMAS.map((d) => buildDramaDedupeKey(d.title)));
  assert.equal(titleKeys.size, DRAMAS.length);

  for (const d of DRAMAS) {
    assert.ok(Boolean(d.posterUrl || d.imageUrl), `Missing artwork/poster on ${d.id}`);
    assert.equal(isSafeMediaUrl(d.posterUrl), true, `Unsafe posterUrl on ${d.id}`);
    assert.equal(isSafeMediaUrl(d.imageUrl), true, `Unsafe imageUrl on ${d.id}`);
  }
});

test('getDailyPick is deterministic for a date and advances cleanly with dayOffset', () => {
  const ref = new Date(2026, 11, 15);
  const pickTodayA = getDailyPick(DRAMAS, ref, 0);
  const pickTodayB = getDailyPick(DRAMAS, ref, 0);
  const pickYesterday = getDailyPick(DRAMAS, ref, -1);
  const pickTomorrow = getDailyPick(DRAMAS, ref, 1);

  assert.equal(pickTodayA.id, pickTodayB.id);
  assert.notEqual(pickTodayA.id, pickYesterday.id);
  assert.notEqual(pickTodayA.id, pickTomorrow.id);
});

test('buildRatingDistribution produces accurate histogram buckets summing to total catalog', () => {
  const dist = buildRatingDistribution(DRAMAS);
  assert.equal(dist.buckets.length, 4);
  const sum = dist.buckets.reduce((acc, b) => acc + b.count, 0);
  assert.equal(sum, DRAMAS.length);
  assert.ok(dist.meanRating >= 8.5 && dist.meanRating <= 9.2);
  assert.equal(dist.highestRating, 9.4);
});

test('filterAndSortDramas filters accurately by region, country, dub language, genre, ratingRange, and multi-token search', () => {
  const turkishUrdu = filterAndSortDramas(DRAMAS, {
    query: '',
    region: 'Turkish',
    country: 'All',
    dub: 'Urdu Dubbed',
    genre: 'All',
    ratingRange: 'All',
    sort: 'editorial',
  });
  assert.ok(turkishUrdu.length >= 10);
  assert.ok(turkishUrdu.every((d) => d.region === 'Turkish' && d.dubs.includes('Urdu Dubbed')));

  const egyptMystery = filterAndSortDramas(DRAMAS, {
    query: '',
    region: 'All',
    country: 'Egypt',
    dub: 'All',
    genre: 'Mystery',
    ratingRange: 'All',
    sort: 'rating',
  });
  assert.ok(egyptMystery.length >= 1);
  assert.ok(egyptMystery.every((d) => dramaMatchesCountry(d, 'Egypt') && d.genres.includes('Mystery')));

  const topTier = filterAndSortDramas(DRAMAS, {
    query: '',
    region: 'All',
    country: 'All',
    dub: 'All',
    genre: 'All',
    ratingRange: '9.2+',
    sort: 'rating',
  });
  assert.ok(topTier.length >= 5);
  assert.ok(topTier.every((d) => d.rating >= 9.2));

  const queryMatch = filterAndSortDramas(DRAMAS, {
    query: 'ertugrul kayi',
    region: 'All',
    country: 'All',
    dub: 'All',
    genre: 'All',
    ratingRange: 'All',
    sort: 'editorial',
  });
  assert.equal(queryMatch.length, 1);
  assert.equal(queryMatch[0].id, 'dirilis-ertugrul');
});

test('buildCountryGenreIndex groups dramas by country (including co-productions) with per-genre counts', () => {
  assert.deepEqual(parseCountries('Lebanon / Syria / UAE'), ['Lebanon', 'Syria', 'UAE']);

  const index = buildCountryGenreIndex(DRAMAS);
  assert.ok(index.length >= 8);
  const pakistan = index.find((item) => item.country === 'Pakistan');
  const turkey = index.find((item) => item.country === 'Turkey');
  const egypt = index.find((item) => item.country === 'Egypt');
  const syria = index.find((item) => item.country === 'Syria');

  assert.ok(pakistan && pakistan.totalShows === 42);
  assert.ok(turkey && turkey.totalShows === 41);
  assert.ok(egypt && egypt.totalShows >= 12);
  assert.ok(syria && syria.totalShows >= 7);
  assert.ok(pakistan.genres.length >= 5);
  assert.ok(pakistan.genres[0].count >= pakistan.genres[pakistan.genres.length - 1].count);
  assert.ok(pakistan.genres[0].topDrama.title.length > 0);
});

test('matchesEraFilter and filterAndSortDramas accurately filter by 2025-2026, 2020-2024, 2010-2019, and classic eras', () => {
  assert.equal(matchesEraFilter(2026, '2025-2026'), true);
  assert.equal(matchesEraFilter(2025, '2025-2026'), true);
  assert.equal(matchesEraFilter(2024, '2025-2026'), false);
  assert.equal(matchesEraFilter(2000, 'classic'), true);
  assert.equal(matchesEraFilter(2015, '2010-2019'), true);

  const latestOnly = filterAndSortDramas(DRAMAS, {
    query: '',
    region: 'All',
    country: 'All',
    dub: 'All',
    genre: 'All',
    era: '2025-2026',
    ratingRange: 'All',
    sort: 'newest',
  });
  assert.ok(latestOnly.length >= 12);
  assert.ok(latestOnly.every((d) => d.year >= 2025));
  assert.equal(latestOnly[0].year, 2026);

  const keys = buildExistingDramaKeys(DRAMAS);
  assert.ok(keys.has(buildDramaDedupeKey('Uzak Şehir')));
  assert.ok(keys.has(buildDramaDedupeKey('Far Away')));
});

test('filterAndSortDramas sorts by rating, newest, shortest, and title', () => {
  const byRating = filterAndSortDramas(DRAMAS, {
    query: '',
    region: 'All',
    country: 'All',
    dub: 'All',
    genre: 'All',
    ratingRange: 'All',
    sort: 'rating',
  });
  assert.ok(byRating[0].rating >= byRating[1].rating);

  const byShortest = filterAndSortDramas(DRAMAS, {
    query: '',
    region: 'All',
    country: 'All',
    dub: 'All',
    genre: 'All',
    ratingRange: 'All',
    sort: 'shortest',
  });
  assert.ok(byShortest[0].episodes <= byShortest[byShortest.length - 1].episodes);
});

test('buildDailyFeed orders reverse-chronologically and includes broadcast slots', () => {
  const ref = new Date(2026, 11, 15);
  const feed = buildDailyFeed(DRAMAS, 'All', ref);
  assert.equal(feed.length, DRAMAS.length);
  assert.equal(feed[0].dateLabel, 'Today');
  assert.ok(feed[0].broadcastSlot.time24.includes(':'));
});

test('schedule countdown utilities compute deterministic positive durations and upcoming drama', () => {
  const fixedNow = new Date('2026-12-15T16:30:00.000Z');
  const pickCountdown = getNextDailyPickCountdown(fixedNow);
  assert.ok(pickCountdown.totalMs > 0);
  assert.match(pickCountdown.formatted, /\d{2}h \d{2}m \d{2}s/);

  const slot = DRAMAS[0].broadcastSlot;
  const cd = getNextBroadcastCountdown(slot, fixedNow);
  assert.ok(cd.totalMs > 0);
  assert.match(formatBroadcastDaysAndTime(slot), /TRT/);

  const parts = formatCountdownParts(90_061_000); // 1d 1h 1m 1s
  assert.equal(parts.days, 1);
  assert.equal(parts.hours, 1);
  assert.equal(parts.minutes, 1);
  assert.equal(parts.seconds, 1);

  const upcoming = getNextUpcomingDrama(DRAMAS, fixedNow);
  assert.ok(upcoming !== null);
  assert.ok(upcoming.countdown.totalMs > 0);
});

test('isSafeMediaUrl blocks unsafe schemes and untrusted hosts while allowing verified posters', () => {
  assert.equal(isSafeMediaUrl('https://static.tvmaze.com/uploads/images/medium_portrait/1/1.jpg'), true);
  assert.equal(isSafeMediaUrl('/src/assets/images/hero.jpg'), true);
  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
  assert.equal(isSafeMediaUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeMediaUrl('http://static.tvmaze.com/insecure.jpg'), false);
  assert.equal(isSafeMediaUrl('https://evil.example.com/poster.jpg'), false);
});

test('normalizeTvMazeShow maps Turkish/Urdu/Arabic shows safely and rejects non-regional shows', () => {
  const turkish = normalizeTvMazeShow({
    id: 99999,
    name: 'Test Turkish Drama',
    language: 'Turkish',
    genres: ['Drama', 'History'],
    status: 'Running',
    premiered: '2024-09-12',
    summary: '<p>A <b>bold</b> story.</p>',
    rating: { average: 8.8 },
    schedule: { time: '20:00', days: ['Wednesday'] },
    network: { name: 'TRT 1', country: { name: 'Turkey', code: 'TR' } },
    image: { medium: 'https://static.tvmaze.com/uploads/images/medium_portrait/1/2.jpg' },
  });
  assert.ok(turkish !== null);
  assert.equal(turkish.region, 'Turkish');
  assert.equal(turkish.synopsis, 'A bold story.');
  assert.equal(turkish.posterUrl, 'https://static.tvmaze.com/uploads/images/medium_portrait/1/2.jpg');

  const unrelated = normalizeTvMazeShow({
    id: 10001,
    name: 'US Sitcom',
    language: 'English',
    network: { name: 'NBC', country: { name: 'United States', code: 'US' } },
  });
  assert.equal(unrelated, null);

  const talkShow = normalizeTvMazeShow({
    id: 10002,
    name: 'Turkish Late Night Talk',
    type: 'Talk Show',
    language: 'Turkish',
    network: { name: 'Kanal D', country: { name: 'Turkey', code: 'TR' } },
  });
  assert.equal(talkShow, null);
});

test('getUniqueGenres returns sorted unique genres and normalizeWatchlistEntry enforces blueprint boundaries', () => {
  const genres = getUniqueGenres(DRAMAS);
  assert.ok(genres.includes('Historical'));
  assert.ok(genres.includes('Romance'));
  const sortedCopy = genres.slice().sort((a, b) => a.localeCompare(b));
  assert.deepEqual(genres, sortedCopy);

  const byId = new Map(DRAMAS.map((d) => [d.id, d]));
  const normalized = normalizeWatchlistEntry(
    {
      dramaId: 'humsafar',
      watchStatus: 'completed',
      userRating: 14,
      episodesWatched: 0,
      notes: 'x'.repeat(700),
    },
    byId
  );

  assert.ok(normalized);
  assert.equal(normalized.dramaId, 'humsafar');
  assert.equal(normalized.userRating, 10);
  assert.equal(normalized.episodesWatched, 23);
  assert.equal(normalized.notes.length, 500);
});
