import { Document, documentHead } from '../../../components/Document'

export const head = documentHead('one-page')
export default function Page() {
  return <Document name="one-page" />
}
