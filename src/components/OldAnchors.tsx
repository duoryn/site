import { onMount } from 'fyrqo'

// All guides stood on one page before. Its anchors, such as /docs#language-contracts,
// lead to the page of the guide.
export function OldAnchors() {
  onMount(() => {
    const [, guide, chapter] =
      /^#(overview|language|memory|architecture)(?:-(.+))?$/.exec(location.hash) ?? []
    if (guide) location.replace('/docs/' + guide + (chapter ? '#' + chapter : ''))
  })
  return null
}
