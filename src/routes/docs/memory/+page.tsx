import { Document, documentHead } from '../../../components/Document'

export const head = documentHead('memory')
export default function Page() {
  return <Document name="memory" />
}
