/** A setting counts as filled in only when it is not a placeholder such as "[телефон]". */
export const filled = (v?: string | null) => (v && !v.trim().startsWith('[') ? v.trim() : '')
