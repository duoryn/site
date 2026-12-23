import { Document, documentHead } from '../../../components/Document'

export const head = documentHead('production')
export default function Page() {
  return <Document name="production" />
}
