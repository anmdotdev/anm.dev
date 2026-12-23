import { JOURNEY_ENTRIES, JOURNEY_ERAS } from 'lib/journey'

import TimelineEntry from './timeline-entry'

const Timeline = () => (
  <section className="mx-auto w-full max-w-5xl px-6 pt-10 pb-16">
    {/* Header */}
    <h1 className="dark:text-dark-text mb-12 text-center text-4xl font-bold text-black">
      My Journey
    </h1>
    <p className="text-gray-dark dark:text-dark-text-secondary mx-auto mb-12 max-w-3xl text-center text-sm leading-relaxed">
      A timeline of the roles, projects, and career shifts that shaped my path from game development
      into frontend architecture, AI-native product work, and product-focused technical leadership.
    </p>

    {/* Timeline */}
    <div className="relative">
      {/* Vertical line — centered on desktop, left-aligned on mobile */}
      <div className="bg-gray-lighter dark:bg-dark-border absolute top-0 bottom-0 left-[19px] w-px md:left-1/2 md:-translate-x-px" />

      {JOURNEY_ERAS.map((era, eraIndex) => {
        const entries = JOURNEY_ENTRIES.slice(era.startIndex, era.endIndex + 1)

        return (
          <div className="mb-4" key={era.label}>
            {/* Era marker */}
            <div className="relative z-10 mb-8 flex items-center max-md:ml-12 md:justify-center">
              <div className="border-gray-lighter dark:border-dark-border dark:bg-dark-surface rounded-full border bg-white px-5 py-2.5 shadow-sm">
                <h2 className="dark:text-dark-text text-sm font-semibold text-black">
                  {era.label}
                </h2>
                <p className="text-gray dark:text-dark-text-muted text-center font-mono text-xs tracking-wider">
                  {era.years}
                </p>
              </div>
            </div>

            {/* Era description */}
            <div className="relative z-10 mb-8 flex max-md:ml-12 md:justify-center">
              <p className="bg-gray-lightest text-gray-dark dark:bg-dark-bg dark:text-dark-text-muted px-4 text-center text-sm italic max-md:text-left">
                {era.description}
              </p>
            </div>

            {/* Entries */}
            <div className="space-y-8">
              {entries.map((entry, i) => (
                <TimelineEntry
                  entry={entry}
                  index={era.startIndex + i}
                  key={`${entry.company}-${entry.role}`}
                />
              ))}
            </div>

            {/* Era divider */}
            {eraIndex < JOURNEY_ERAS.length - 1 && (
              <div className="relative z-10 my-10 flex items-center max-md:ml-12 md:justify-center">
                <div className="bg-gray-lighter dark:bg-dark-border h-px w-32" />
              </div>
            )}
          </div>
        )
      })}

      {/* Terminal dot at bottom */}
      <div className="relative z-10 flex max-md:justify-start md:justify-center">
        <div className="bg-gray-lighter dark:bg-dark-border ml-[15px] h-2.5 w-2.5 rounded-full md:ml-0" />
      </div>
    </div>
  </section>
)

export default Timeline
