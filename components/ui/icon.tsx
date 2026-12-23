import sprite from 'public/icons.svg'

export type IconName =
  'download' | 'email' | 'github' | 'globe' | 'linkedin' | 'new-tab' | 'resume' | 'x'

interface IconProps {
  className?: string
  name: IconName
}

/**
 * References one cached sprite. Inlining the paths would send each of them twice,
 * as HTML and as the React payload, which pushes pages past the first 14 KB
 * that a new connection can deliver in a single round trip.
 */
const Icon = ({ className, name }: IconProps) => (
  <svg aria-hidden="true" className={className}>
    <use href={`${sprite.src}#${name}`} />
  </svg>
)

export default Icon
