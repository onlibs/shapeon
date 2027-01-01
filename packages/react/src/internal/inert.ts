import { version } from 'react'

/**
 * React 19 takes `inert` for a yes or a no, React 18 for a word it puts on the page as it is: each
 * gets the one that makes a part inert.
 */
export const inert = (Number.parseInt(version, 10) >= 19 ? true : '') as boolean
