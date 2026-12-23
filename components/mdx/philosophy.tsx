import Callout from './callout'

interface PhilosophyProps {
  children: React.ReactNode
}

const Philosophy = ({ children }: PhilosophyProps) => (
  <Callout type="philosophy">{children}</Callout>
)

export default Philosophy
