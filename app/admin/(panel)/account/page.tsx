import { requireUser, ROLE_LABEL } from '@/lib/auth'
import { Top } from '@/components/admin/ui'
import Form from './Form'
export default async function Account() {
  const me = await requireUser()
  return (<><Top title="Моят профил" sub={`${me.name} · ${me.email} · ${ROLE_LABEL[me.role]}`} /><Form /></>)
}
