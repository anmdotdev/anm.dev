import CopyPageMenu from './copy-page-menu'
import Reactions from './reactions'
import ShareButton from './share-button'

interface PostActionsProps {
  slug: string
  title: string
}

const PostActions = ({ slug, title }: PostActionsProps) => (
  <div className="flex shrink-0 items-center gap-1.5">
    <Reactions />
    <ShareButton slug={slug} title={title} />
    <CopyPageMenu slug={slug} title={title} />
  </div>
)

export default PostActions
