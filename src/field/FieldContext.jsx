// The open field (plan 21): a page with no rack. These two contexts tell a module it is drawn on the field.
import { createContext, useContext } from 'react'

/* on the field at all: `Module.jsx` draws the outline frame, and a module with an outline body uses it */
export const FieldContext = createContext(false)
export const useField = () => useContext(FieldContext)

/* this card: `{ id, onGrab(event) }`, the frame's name is the handle the card is dragged by */
export const FieldCardContext = createContext(null)
export const useFieldCard = () => useContext(FieldCardContext)

/* this card's place in the levels (plan 21 W3): `compact` while it sits in a closed unit and draws only its
   shown parts, `marking` while its unit is entered and each part carries a dot that marks it as shown.
   `{ compact, marking, shown: Set of part keys, onMark(key) }` */
export const FieldUnitContext = createContext(null)
export const useFieldUnit = () => useContext(FieldUnitContext)
