/** The drawn monsters' ink and fur colours, shared by Feed the Monster (live) and the player's own monster. */
export const INK = '#33284a'

/** Every monster of a stage has its own colours. */
export const skins = [
  { body: '#8364e4', light: '#ab90f6', dark: '#5a3fc0', belly: '#d6c8fb', bellyLight: '#e6dcfd', horn: '#f08aa6' },
  { body: '#3fb0a8', light: '#7fd6c8', dark: '#23807c', belly: '#c9f0e6', bellyLight: '#e2f9f2', horn: '#f2c14e' },
  { body: '#e2607e', light: '#f79ab0', dark: '#b63c5c', belly: '#fbd3dc', bellyLight: '#fde6ea', horn: '#f2c14e' },
  { body: '#f0a646', light: '#f8cf7c', dark: '#c97a22', belly: '#fde8c0', bellyLight: '#fef3da', horn: '#e2607e' },
  { body: '#6aa84a', light: '#a4d476', dark: '#44802f', belly: '#dbf0c4', bellyLight: '#ecf8de', horn: '#f08aa6' },
]
export type Skin = (typeof skins)[number]
