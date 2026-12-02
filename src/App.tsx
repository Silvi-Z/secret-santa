import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { Ornament } from './components/Decor'
import { Layout } from './components/Layout'
import { EmptyState } from './components/States'
import { ChatsProvider } from './lib/chats'
import { SessionProvider } from './lib/session'
import { isConfigured } from './lib/supabase'
import { AdminPage } from './pages/AdminPage'
import { ChatPage } from './pages/ChatPage'
import { HomePage } from './pages/HomePage'
import { MyWishlistPage } from './pages/MyWishlistPage'
import { ParticipantsPage } from './pages/ParticipantsPage'
import { WishlistPage } from './pages/WishlistPage'

function NotFound() {
  return (
    <div className="container section">
      <EmptyState
        title="Այս էջը չի գտնվել"
        action={
          <Link to="/" className="btn btn--ghost">
            Գլխավոր էջ
          </Link>
        }
      >
        Գուցե այն թաքնվել է տոնածառի տակ։
      </EmptyState>
    </div>
  )
}

function NotConfigured() {
  return (
    <div className="setup">
      <Ornament size={34} />
      <h1>Secret Santa</h1>
      <p>
        Կայքը դեռ միացված չէ Supabase-ին։ Ստեղծիր <code>.env</code> ֆայլ՝ <code>.env.example</code>-ի հիման վրա, և
        վերագործարկիր սերվերը։
      </p>
    </div>
  )
}

export default function App() {
  if (!isConfigured) return <NotConfigured />
  return (
    <SessionProvider>
      <BrowserRouter>
        <ChatsProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="participants" element={<ParticipantsPage />} />
              <Route path="admin" element={<AdminPage />} />
              <Route path="me" element={<MyWishlistPage />} />
              <Route path="chat" element={<ChatPage />} />
              <Route path="w/:id" element={<WishlistPage />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </ChatsProvider>
      </BrowserRouter>
    </SessionProvider>
  )
}
