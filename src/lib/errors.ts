/** Error with a message that is safe to show to people. */
export class AppError extends Error {}

export const MESSAGES: Record<string, string> = {
  NAME_TAKEN: 'Այս անունով մասնակից արդեն կա։ Փորձիր ավելացնել ազգանվանդ առաջին տառը։',
  INVALID_PIN: 'PIN-ը պետք է լինի 4–8 թվանշան։',
  WRONG_PIN: 'PIN-ը սխալ է։ Փորձիր նորից։',
  LOCKED: 'Չափազանց շատ փորձեր։ Սպասիր 10 րոպե և նորից փորձիր։',
  NOT_FOUND: 'Մասնակիցը չի գտնվել։',
  NOT_AUTHORIZED: 'Քո մուտքի ժամկետն անցել է։ Մուտք գործիր նորից։',
  TOO_MANY_ITEMS: 'Wishlist-ում կարող է լինել առավելագույնը 30 նվեր։',
  WRONG_PASSWORD: 'Գաղտնաբառը սխալ է։',
  ADMIN_NOT_SET: 'Ադմինի գաղտնաբառը դեռ սահմանված չէ։ Տես README-ի «Admin» բաժինը։',
  ADMIN_AUTH: 'Ադմինի մուտքի ժամկետն անցել է։ Մուտք գործիր նորից։',
  INVALID_MESSAGE: 'Հաղորդագրությունը պետք է լինի 1–1000 նիշ։',
  CHAT_FULL: 'Այս զրույցում արդեն շատ հաղորդագրություններ կան։',
  SELF_CHAT: 'Չես կարող գրել ինքդ քեզ։',
  NO_SUCH_CHAT: 'Զրույցը չի գտնվել։',
  SANTA_TAKEN: 'Դու արդեն գրում ես քո թոռնիկին։ Սանտան կարող է գրել միայն մեկ մարդու։',
}

export function isAuthError(e: unknown) {
  return e instanceof AppError && e.message === MESSAGES.NOT_AUTHORIZED
}

export function isAdminAuthError(e: unknown) {
  return e instanceof AppError && e.message === MESSAGES.ADMIN_AUTH
}
