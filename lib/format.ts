export const money = (n: number | string | null | undefined) =>
  '€ ' + Number(n ?? 0).toLocaleString('bg-BG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const tz = 'Europe/Sofia'
export const dateTime = (d: Date | string) =>
  new Date(d).toLocaleString('bg-BG', { timeZone: tz, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
export const date = (d: Date | string) =>
  new Date(d).toLocaleDateString('bg-BG', { timeZone: tz, day: '2-digit', month: '2-digit', year: 'numeric' })
export const shortWhen = (d: Date | string) => {
  const x = new Date(d)
  const now = new Date()
  const day = (v: Date) => v.toLocaleDateString('bg-BG', { timeZone: tz })
  if (day(x) === day(now)) return x.toLocaleTimeString('bg-BG', { timeZone: tz, hour: '2-digit', minute: '2-digit' })
  const y = new Date(now.getTime() - 864e5)
  if (day(x) === day(y)) return 'вчера'
  return x.toLocaleDateString('bg-BG', { timeZone: tz, day: '2-digit', month: '2-digit' })
}

export const ordinal = (n: number) => `${n}-${n === 1 ? 'ва' : n === 2 ? 'ра' : 'та'} поръчка`

export const CATEGORY: Record<string, string> = { beans: 'На зърна', ground: 'Мляно', capsules: 'Капсули', tea: 'Чай', machines: 'Кафемашини', accessories: 'Аксесоари' }
export const KIND: Record<string, string> = { beans: 'на зърна', ground: 'мляно', capsules: 'капсули', tea: 'чай', machines: 'кафемашина', accessories: 'аксесоар' }
export const STATUS: Record<string, [string, string]> = {
  new: ['Нова', 'brown'], processing: ['Обработва се', 'blue'], shipped: ['Изпратена', 'blue'],
  delivered: ['Доставена', 'grey'], returned: ['Върната', 'red'], cancelled: ['Отказана', 'red']
}
export const PAY: Record<string, string> = { card: 'Карта', apple_pay: 'Apple Pay', google_pay: 'Google Pay', cod: 'Наложен платеж', bank: 'Банков път' }
export const PAY_STATUS: Record<string, [string, string]> = { pending: ['Чака плащане', 'brown'], paid: ['Платена', 'green'], failed: ['Неуспешно', 'red'], refunded: ['Възстановена', 'grey'] }
export const DELIVERY: Record<string, string> = { econt_office: 'Еконт – до офис', speedy_office: 'Спиди – до офис', address: 'До адрес' }
export const REQ_STATUS: Record<string, [string, string]> = {
  new: ['Нова', 'brown'], personal: ['Персонална', 'dark'], sent: ['Оферта изпратена', 'blue'],
  paid: ['Платена', 'green'], expired: ['Изтекла', 'grey'], rejected: ['Отказана', 'red']
}
