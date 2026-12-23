import { Chip } from 'components/ui/chips'
import Link from 'components/ui/link'
import type { IJourneyEntry } from 'lib/journey'

interface ITimelineEntryProps {
  entry: IJourneyEntry
  index: number
}

const categoryLabels: Record<string, string> = {
  education: 'EDU',
  entrepreneurship: 'BIZ',
  work: 'WORK',
}

const getNodeStyle = (entry: IJourneyEntry): string => {
  if (entry.highlight) {
    return 'border-purple bg-purple-lightest text-purple-dark dark:bg-purple-darker/20 dark:text-purple-light'
  }
  if (entry.category === 'education') {
    return 'border-gray-light bg-white text-gray-dark dark:border-dark-border-highlight dark:bg-dark-surface dark:text-dark-text-muted'
  }
  return 'border-gray-lighter bg-white text-gray-dark dark:border-dark-border dark:bg-dark-surface dark:text-dark-text-muted'
}

const TimelineEntry = ({ entry, index }: ITimelineEntryProps) => {
  const isLeft = index % 2 === 0
  const dateRange = entry.endDate
    ? `${entry.startDate} — ${entry.endDate}`
    : entry.startDate || 'Early career'

  return (
    <div
      className={`group relative flex w-full items-start md:items-center ${isLeft ? '' : 'md:justify-end'}`}
    >
      <div
        className={`z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 font-mono text-[10px] font-bold tracking-tight ${getNodeStyle(entry)}`}
      >
        {categoryLabels[entry.category] ?? '—'}
      </div>

      {/* Always beside the line on mobile, on alternating sides of it on desktop. */}
      <div
        className={`ml-4 flex-1 md:ml-0 md:w-[calc(50%-20px)] md:flex-none ${isLeft ? 'md:order-first md:pr-8' : 'md:pl-8'}`}
      >
        <EntryCard dateRange={dateRange} entry={entry} isLeft={isLeft} />
      </div>
    </div>
  )
}

const EntryCard = ({
  dateRange,
  entry,
  isLeft,
}: {
  dateRange: string
  entry: IJourneyEntry
  isLeft: boolean
}) => (
  <div
    className={`dark:bg-dark-surface dark:hover:bg-dark-surface-hover rounded-lg border bg-white p-5 transition-shadow hover:shadow dark:hover:shadow-none ${
      entry.highlight
        ? 'border-purple-lighter dark:border-purple-darker/50'
        : 'border-gray-lighter dark:border-dark-border'
    } ${isLeft ? 'md:text-right' : ''}`}
  >
    <p className="text-gray-dark dark:text-dark-text-muted mb-1.5 font-mono text-xs tracking-wider">
      {dateRange}
    </p>
    <h3 className="dark:text-dark-text mb-1 text-base font-semibold text-black">{entry.role}</h3>
    <p className="text-gray-darker dark:text-dark-text-secondary mb-2 text-sm">
      {entry.companyUrl ? (
        <Link
          analyticsProperties={{
            click_area: 'journey_company_link',
            company_name: entry.company,
            destination_path: entry.companyUrl,
            link_category: 'company',
            role_name: entry.role,
            source_page: 'journey',
          }}
          className="text-link dark:text-dark-link underline decoration-current underline-offset-2"
          external
          href={entry.companyUrl}
          showIcon="never"
        >
          {entry.company}
        </Link>
      ) : (
        entry.company
      )}
      {entry.location ? (
        <span className="text-gray dark:text-dark-text-muted"> · {entry.location}</span>
      ) : null}
    </p>
    {entry.description ? (
      <p className="text-gray-darker dark:text-dark-text-secondary mb-3 text-sm leading-relaxed">
        {entry.description}
      </p>
    ) : null}
    <div className={`flex flex-wrap gap-1.5 ${isLeft ? 'md:justify-end' : ''}`}>
      {entry.tags.map((tag) => (
        <Chip key={tag}>{tag}</Chip>
      ))}
    </div>
  </div>
)

export default TimelineEntry
