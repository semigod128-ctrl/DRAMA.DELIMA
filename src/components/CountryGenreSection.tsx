import { useState } from 'react';
import { ArrowDownRight } from 'lucide-react';
import type { CountryGenreSummary, Drama } from '../types/drama';

interface CountryGenreSectionProps {
  countrySummaries: CountryGenreSummary[];
  activeCountry: string;
  activeGenre: string;
  onSelectCountryGenre: (country: string, genre: string) => void;
  onClearCountry: () => void;
  onOpenDetail: (drama: Drama) => void;
}

export function CountryGenreSection({
  countrySummaries,
  activeCountry,
  activeGenre,
  onSelectCountryGenre,
  onClearCountry,
  onOpenDetail,
}: CountryGenreSectionProps) {
  const [focusedCountry, setFocusedCountry] = useState<string>('All');

  const activeSummary =
    focusedCountry === 'All'
      ? null
      : countrySummaries.find((item) => item.country === focusedCountry) ?? null;

  const handleChooseCountryGenre = (country: string, genre: string) => {
    onSelectCountryGenre(country, genre);
    const catalogEl = document.getElementById('catalog');
    if (catalogEl) {
      catalogEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="country-genres"
      data-testid="country-genre-section"
      aria-labelledby="country-genre-heading"
      className="border-t border-stone-200 dark:border-stone-800 pt-9 pb-10 sm:pt-10 sm:pb-12"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs tracking-[0.14em] uppercase text-[#7C5620] dark:text-[#D4A96A]">
            Country-Wise Genre Index
          </p>
          <h2
            id="country-genre-heading"
            className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-stone-950 dark:text-stone-100 headline-balance"
          >
            Genres by Country
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-stone-600 dark:text-stone-400">
            Browse signature genres across {countrySummaries.length} countries—from Pakistani social drama and Turkish historical epics to Egyptian mystery and Levantine family sagas.
          </p>
        </div>

        {activeCountry !== 'All' && (
          <div className="flex items-center gap-3 text-xs">
            <span className="text-stone-600 dark:text-stone-400">
              Active filter:{' '}
              <strong className="font-medium text-stone-900 dark:text-stone-100">
                {activeCountry}
                {activeGenre !== 'All' ? ` · ${activeGenre}` : ''}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setFocusedCountry('All');
                onClearCountry();
              }}
              className="min-h-[36px] sm:min-h-0 font-medium text-[#1D3A72] dark:text-[#8AB0F4] hover:underline whitespace-nowrap"
            >
              Clear country
            </button>
          </div>
        )}
      </div>

      {/* Country Selector Tabs — swipeable single row on phone, wrapped on desktop */}
      <div
        role="group"
        aria-label="Inspect genres by country"
        className="mt-4 sm:mt-5 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-stone-200 dark:border-stone-800 pb-3 sm:pb-3.5 sm:flex-wrap sm:overflow-visible"
      >
        <button
          type="button"
          aria-pressed={focusedCountry === 'All'}
          onClick={() => setFocusedCountry('All')}
          className={`min-h-[44px] sm:min-h-0 px-3.5 py-2 text-sm font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 ${
            focusedCountry === 'All'
              ? 'bg-[#1D3A72] text-white dark:bg-[#8AB0F4] dark:text-[#0E131D]'
              : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800'
          }`}
        >
          <span>All Countries</span>
          <span
            className={`ml-1.5 font-mono text-xs tabular-nums ${
              focusedCountry === 'All'
                ? 'text-white/80 dark:text-[#0E131D]/80'
                : 'text-stone-500 dark:text-stone-400'
            }`}
          >
            {countrySummaries.length}
          </span>
        </button>

        {countrySummaries.map((item) => {
          const selected = focusedCountry === item.country;
          return (
            <button
              key={item.country}
              type="button"
              aria-pressed={selected}
              onClick={() => setFocusedCountry(item.country)}
              className={`min-h-[44px] sm:min-h-0 px-3.5 py-2 text-sm font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 ${
                selected
                  ? 'bg-[#1D3A72] text-white dark:bg-[#8AB0F4] dark:text-[#0E131D]'
                  : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800'
              }`}
            >
              <span>{item.country}</span>
              <span
                className={`ml-1.5 font-mono text-xs tabular-nums ${
                  selected
                    ? 'text-white/80 dark:text-[#0E131D]/80'
                    : 'text-stone-500 dark:text-stone-400'
                }`}
              >
                {item.totalShows}
              </span>
            </button>
          );
        })}
      </div>

      {/* Mode A: All Countries Editorial Directory — horizontal snap-scroll carousel on phone, grid on tablet/desktop */}
      {!activeSummary ? (
        <div className="mt-4 sm:mt-6">
          <p className="sm:hidden mb-2 text-[11px] font-mono text-stone-500 dark:text-stone-400">
            Swipe across {countrySummaries.length} countries →
          </p>
          <div
            data-testid="country-genre-grid"
            className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3.5 -mx-4 px-4 pb-1 sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-5 sm:overflow-visible"
          >
            {countrySummaries.map((countryItem) => {
              const isCountryActive = activeCountry === countryItem.country;
              return (
                <article
                  key={countryItem.country}
                  data-testid={`country-card-${countryItem.country.toLowerCase().replace(/\s+/g, '-')}`}
                  className={`flex flex-col w-[82vw] max-w-[304px] shrink-0 snap-start sm:w-auto sm:max-w-none rounded-md border bg-white dark:bg-[#181A1E] p-4 sm:p-5 transition-colors ${
                    isCountryActive
                      ? 'border-[#1D3A72] dark:border-[#8AB0F4]'
                      : 'border-stone-200 dark:border-stone-800'
                  }`}
                >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      <span>{countryItem.region}</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span className="font-mono tabular-nums">
                        Avg {countryItem.avgRating.toFixed(1)}/10
                      </span>
                    </p>
                    <h3 className="mt-1 font-serif text-xl font-semibold text-stone-950 dark:text-stone-100">
                      <button
                        type="button"
                        onClick={() => setFocusedCountry(countryItem.country)}
                        className="text-left hover:text-[#1D3A72] dark:hover:text-[#8AB0F4] transition-colors"
                      >
                        {countryItem.country}
                      </button>
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleChooseCountryGenre(countryItem.country, 'All')}
                    className="min-h-[36px] sm:min-h-0 inline-flex items-center gap-1 text-xs font-medium text-[#1D3A72] dark:text-[#8AB0F4] hover:underline whitespace-nowrap shrink-0"
                  >
                    <span className="font-mono tabular-nums">
                      {countryItem.totalShows} {countryItem.totalShows === 1 ? 'title' : 'titles'}
                    </span>
                    <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                {/* Country-wise interactive genre selector buttons */}
                <div
                  role="group"
                  aria-label={`${countryItem.country} genres`}
                  className="mt-4 flex flex-wrap gap-1.5"
                >
                  {countryItem.genres.map((g) => {
                    const isSelectedPair =
                      activeCountry === countryItem.country && activeGenre === g.genre;
                    return (
                      <button
                        key={`${countryItem.country}-${g.genre}`}
                        type="button"
                        aria-pressed={isSelectedPair}
                        onClick={() => handleChooseCountryGenre(countryItem.country, g.genre)}
                        className={`min-h-[40px] sm:min-h-0 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                          isSelectedPair
                            ? 'border-[#1D3A72] bg-[#1D3A72] text-white dark:border-[#8AB0F4] dark:bg-[#8AB0F4] dark:text-[#0E131D]'
                            : 'border-stone-200 dark:border-stone-800 bg-[#F9F8F4] dark:bg-[#111214] text-stone-700 dark:text-stone-300 hover:border-[#1D3A72]/60 dark:hover:border-[#8AB0F4]/60'
                        }`}
                      >
                        <span>{g.genre}</span>
                        <span
                          className={`ml-1.5 font-mono text-[11px] tabular-nums ${
                            isSelectedPair
                              ? 'text-white/80 dark:text-[#0E131D]/80'
                              : 'text-stone-500 dark:text-stone-400'
                          }`}
                        >
                          {g.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <p className="mt-auto pt-3.5 border-t border-stone-200/70 dark:border-stone-800/80 text-xs text-stone-500 dark:text-stone-400 truncate">
                  Lead pick:{' '}
                  <button
                    type="button"
                    onClick={() => onOpenDetail(countryItem.genres[0].topDrama)}
                    className="font-medium text-stone-800 dark:text-stone-200 hover:text-[#1D3A72] dark:hover:text-[#8AB0F4] hover:underline"
                  >
                    {countryItem.genres[0].topDrama.title}
                  </button>
                </p>
              </article>
            );
          })}
          </div>
        </div>
      ) : (
        /* Mode B: Focused Single-Country Genre Dossier */
        <div
          data-testid="country-genre-detail"
          className="mt-6 rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
            <div>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                <span>{activeSummary.region}</span>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span className="font-mono tabular-nums">
                  {activeSummary.totalShows}{' '}
                  {activeSummary.totalShows === 1 ? 'title' : 'titles'}
                </span>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span className="font-mono tabular-nums">
                  {activeSummary.genres.length}{' '}
                  {activeSummary.genres.length === 1 ? 'genre' : 'genres'}
                </span>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span className="font-mono tabular-nums">
                  Avg {activeSummary.avgRating.toFixed(2)} / 10
                </span>
              </p>
              <h3 className="mt-1 font-serif text-2xl font-semibold text-stone-950 dark:text-stone-100">
                {activeSummary.country} — Genre Breakdown
              </h3>
            </div>

            <button
              type="button"
              onClick={() => handleChooseCountryGenre(activeSummary.country, 'All')}
              className="min-h-[44px] sm:min-h-0 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#1D3A72] hover:bg-[#162D59] dark:bg-[#8AB0F4] dark:text-[#0E131D] rounded-md transition-colors whitespace-nowrap"
            >
              View all {activeSummary.country} dramas
            </button>
          </div>

          <ul className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-x-8 divide-y divide-stone-200/80 dark:divide-stone-800/80">
            {activeSummary.genres.map((g) => {
              const isSelectedPair =
                activeCountry === activeSummary.country && activeGenre === g.genre;
              return (
                <li key={g.genre} className="py-3.5 first:pt-2">
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => handleChooseCountryGenre(activeSummary.country, g.genre)}
                      className={`text-left text-sm font-semibold transition-colors ${
                        isSelectedPair
                          ? 'text-[#1D3A72] dark:text-[#8AB0F4] underline underline-offset-4'
                          : 'text-stone-900 dark:text-stone-100 hover:text-[#1D3A72] dark:hover:text-[#8AB0F4]'
                      }`}
                    >
                      {g.genre}
                    </button>

                    <span className="font-mono text-xs tabular-nums text-stone-600 dark:text-stone-400">
                      {g.count} {g.count === 1 ? 'title' : 'titles'} ({g.sharePct}%)
                    </span>
                  </div>

                  {/* Proportional Share Bar */}
                  <div
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-full overflow-hidden rounded-xs bg-stone-200/80 dark:bg-stone-800"
                  >
                    <div
                      className="h-full bg-[#1D3A72] dark:bg-[#8AB0F4]"
                      style={{ width: `${Math.max(8, g.sharePct)}%` }}
                    />
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                    <span className="truncate">
                      Notable: {g.sampleTitles.join(', ')}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenDetail(g.topDrama)}
                      className="font-medium text-[#7C5620] dark:text-[#D4A96A] hover:underline whitespace-nowrap shrink-0"
                    >
                      Top pick ({g.topDrama.rating.toFixed(1)})
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
