import * as demo from './demoApi'
import { isDemo } from './supabase'
import * as real from './supabaseApi'

export { AppError, isAdminAuthError, isAuthError } from './errors'

const impl: typeof real = isDemo ? demo : real

export const {
  listParticipants,
  getParticipant,
  getItems,
  login,
  whoami,
  logout,
  updateProfile,
  addItem,
  updateItem,
  deleteItem,
  getMyChats,
  getSantaChat,
  sendAsSanta,
  getGrandchildChat,
  sendAsGrandchild,
  adminLogin,
  adminLogout,
  adminCreateParticipant,
  adminResetPin,
  adminDeleteParticipant,
} = impl
