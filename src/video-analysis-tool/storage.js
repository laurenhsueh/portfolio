// Saved items and drafts live on this device only (no accounts).
import { useCallback, useEffect, useState } from 'react'

const SAVED = 'motif:saved'
const PROJECTS = 'motif:projects'
export const BRAND = 'motif:brand'
export const NAV = 'motif:nav'
const MAX_PROJECTS = 30

export function readJson(store, key, fallback) {
  try {
    const v = store.getItem(key)
    return v ? JSON.parse(v) : fallback
  } catch {
    return fallback
  }
}

/** Returns false when the browser is out of room (saved breakdowns carry a few small images). */
export function writeJson(store, key, value) {
  try {
    store.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

/** Saved breakdowns and scripts, kept in sync across tabs. */
export function useSaved() {
  const [items, setItems] = useState(() => readJson(localStorage, SAVED, []))
  useEffect(() => {
    const onStorage = (e) => e.key === SAVED && setItems(readJson(localStorage, SAVED, []))
    addEventListener('storage', onStorage)
    return () => removeEventListener('storage', onStorage)
  }, [])
  const commit = useCallback((next) => {
    const ok = writeJson(localStorage, SAVED, next)
    if (ok) setItems(next)
    return ok
  }, [])
  const has = (id) => items.some((i) => i.id === id)
  const add = (item) => commit([{ ...item, savedAt: Date.now() }, ...items.filter((i) => i.id !== item.id)])
  const remove = (id) => commit(items.filter((i) => i.id !== id))
  const restore = (item) =>
    commit([item, ...items.filter((i) => i.id !== item.id)].sort((a, b) => b.savedAt - a.savedAt))
  const update = (id, patch) => commit(items.map((i) => (i.id === id ? { ...i, ...patch } : i)))
  return { items, has, add, remove, restore, update }
}

/**
 * Every reference link becomes a project: its breakdown job and result, then its scripts job and result.
 * Kept on this device so work in progress survives closing the tab (the server keeps running the jobs).
 * When storage fills up, the oldest finished projects go first.
 */
export function useProjects() {
  const [projects, setProjects] = useState(() => readJson(localStorage, PROJECTS, []))
  useEffect(() => {
    let keep = projects.slice(0, MAX_PROJECTS)
    while (!writeJson(localStorage, PROJECTS, keep) && keep.length > 1) {
      const busy = (p) => ['pending', 'running'].includes(p.bd.status) || ['pending', 'running'].includes(p.sc.status)
      const oldest = keep.findLastIndex((p) => !busy(p))
      keep = keep.filter((_, i) => i !== (oldest === -1 ? keep.length - 1 : oldest))
    }
  }, [projects])
  /** fn gets the project and returns the changes to merge in. */
  const update = useCallback(
    (id, fn) =>
      setProjects((ps) =>
        ps.map((p) => (p.id === id ? { ...p, ...(typeof fn === 'function' ? fn(p) : fn), updatedAt: Date.now() } : p)),
      ),
    [],
  )
  const add = useCallback((list) => setProjects((ps) => [...list, ...ps]), [])
  const remove = useCallback((id) => setProjects((ps) => ps.filter((p) => p.id !== id)), [])
  const restore = useCallback(
    (p) => setProjects((ps) => [p, ...ps.filter((x) => x.id !== p.id)].sort((a, b) => b.createdAt - a.createdAt)),
    [],
  )
  return { projects, update, add, remove, restore }
}

export const isBusy = (job) => job?.status === 'pending' || job?.status === 'running'

const BRANDS = 'motif:brands'

/** Brands the user saved, newest first. Each one is the brand form's fields plus id and updatedAt. */
export function useBrands() {
  const [brands, setBrands] = useState(() => readJson(localStorage, BRANDS, []))
  useEffect(() => {
    const onStorage = (e) => e.key === BRANDS && setBrands(readJson(localStorage, BRANDS, []))
    addEventListener('storage', onStorage)
    return () => removeEventListener('storage', onStorage)
  }, [])
  useEffect(() => void writeJson(localStorage, BRANDS, brands), [brands])
  const save = useCallback((b) => {
    const brand = { ...b, id: b.id || crypto.randomUUID(), updatedAt: Date.now() }
    setBrands((bs) => [brand, ...bs.filter((x) => x.id !== brand.id)])
    return brand
  }, [])
  const remove = useCallback((id) => setBrands((bs) => bs.filter((b) => b.id !== id)), [])
  const restore = useCallback(
    (b) => setBrands((bs) => [b, ...bs.filter((x) => x.id !== b.id)].sort((x, y) => y.updatedAt - x.updatedAt)),
    [],
  )
  return { brands, save, remove, restore }
}
