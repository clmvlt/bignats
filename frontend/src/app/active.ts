import { createContext, useContext } from 'react'

/** Vrai quand l'onglet qui contient le composant est affiché : les autres restent montés mais masqués. */
export const TabActive = createContext(true)
export const useTabActive = () => useContext(TabActive)
