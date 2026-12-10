import { checkAdminAuth, getAdminProjects } from './actions'
import { getAdminCategories, getAdminTechnologies } from './catalogActions'
import AdminPanel from './AdminPanel'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Panel Admin | Daiana Del Grecco',
  robots: {
    index: false,
    follow: false,
  },
}

export default async function AdminPage() {
  const isAuth = await checkAdminAuth()

  const [initialProjects, initialTechnologies, initialCategories] = isAuth
    ? await Promise.all([
        getAdminProjects(),
        getAdminTechnologies(),
        getAdminCategories(),
      ])
    : [[], [], []]

  return (
    <AdminPanel
      initialAuth={isAuth}
      initialProjects={initialProjects}
      initialTechnologies={initialTechnologies}
      initialCategories={initialCategories}
    />
  )
}
