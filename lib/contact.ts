export const TOPICS = { order: 'Поръчка', product: 'Продукт', b2b: 'Цени на едро', other: 'Друго' } as const
export type ContactState = {
  ok?: boolean
  ticket?: string
  email?: string
  topic?: string
  error?: string
  fields?: Record<string, string>
}
