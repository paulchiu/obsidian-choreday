import { App, TFile, normalizePath, parseYaml, type TAbstractFile } from 'obsidian'
import { readChoreNote, type Chore, type ParseResult } from '../domain/chore'
import { applyChoreEdits, newChoreEdits } from '../domain/chore-edits'
import {
  emptyRegistry,
  put,
  remove,
  rename,
  type BrokenChore,
  type Registry,
  type RegistryUpdate,
} from '../domain/chore-registry'
import { editFrontmatter, fieldEdits, readFrontmatter } from '../domain/frontmatter'
import { findChore, nameTaken, notePath, parentFolder, type ChoreMatch } from '../domain/names'
import type { Written } from '../domain/undo-history'
import { markdownFilesInFolder } from './folder-scan'

/**
 * Chore notes in the configured folder, kept current from the metadata cache, and from the note
 * itself when an action reads it and writes nothing. Notes are the only store: every write goes
 * through `vault.process` and is re-read from the cache afterwards.
 */
export class ChoreIndex {
  private registry: Registry = emptyRegistry()
  private listeners = new Set<() => void>()
  /** The configured folder, normalised; `/` means the vault root. */
  private folder: string

  constructor(
    private app: App,
    folder: string,
  ) {
    this.folder = normalizePath(folder)
  }

  all(): Chore[] {
    return [...this.registry.chores.values()]
  }

  problems(): BrokenChore[] {
    return [...this.registry.broken.values()].sort((a, b) => a.name.localeCompare(b.name))
  }

  get(path: string): Chore | undefined {
    return this.registry.chores.get(path)
  }

  /** Resolves a code block's `chore:` reference by name or folder path. */
  find(ref: string): ChoreMatch {
    return findChore(this.all(), ref)
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  /** Rebuilds from scratch; used on load and when the folder setting changes. */
  rescan(requestedFolder = this.folder): void {
    const folder = normalizePath(requestedFolder)
    let registry = emptyRegistry()
    for (const file of markdownFilesInFolder(this.app, folder))
      registry = put(registry, file.path, file.basename, this.parse(file, folder)).next
    this.folder = folder
    this.registry = registry
    this.notify()
  }

  /** Re-reads the note; listeners hear about it only when `put` reports a change. */
  onChanged(file: TFile): void {
    this.record(file, this.parse(file))
  }

  onDeleted(file: TAbstractFile): void {
    this.apply(remove(this.registry, file.path))
  }

  /** A folder rename also renames each file in it, and those events update the index. */
  onRenamed(file: TAbstractFile, oldPath: string): void {
    this.apply(
      file instanceof TFile
        ? rename(this.registry, oldPath, file.path, file.basename, this.parse(file))
        : remove(this.registry, oldPath),
    )
  }

  /**
   * Re-reads the note's current text, applies `fn`, and writes back only the keys that changed.
   * Returns the chore before and after, or undefined when the note is gone or not a readable chore.
   * A note left as it was sends no cache event, so the index takes what was read, in case the cache
   * missed an edit.
   */
  async update(path: string, fn: (c: Chore) => Chore): Promise<Written | undefined> {
    const file = this.app.vault.getFileByPath(path)
    if (!file) return undefined
    let written: Written | undefined
    let unwritten: { read: ParseResult | null } | undefined
    await this.app.vault.process(file, (text) => {
      const fm = parseFrontmatter(text)
      const read = readChoreNote(file.path, file.basename, fm ?? undefined, this.folder)
      written = read?.ok ? { before: read.chore, after: fn(read.chore) } : undefined
      const next = written ? applyChoreEdits(text, written.before, written.after) : text
      unwritten = next === text ? { read } : undefined
      return next
    })
    if (unwritten) this.record(file, unwritten.read)
    return written
  }

  /** Creates the note for `draft`; returns its path, or null if the name is taken. */
  async create(draft: Chore): Promise<string | null> {
    const path = notePath(this.folder, draft.name)
    if (this.taken(path)) return null
    const dir = parentFolder(path)
    if (dir && !this.app.vault.getFolderByPath(dir)) await this.app.vault.createFolder(dir)
    const file = await this.app.vault.create(
      path,
      editFrontmatter('', fieldEdits(newChoreEdits(draft))) + '\n',
    )
    return file.path
  }

  /** Renames the note to `name` in its current folder; returns the new path or null if taken. */
  async rename(path: string, name: string): Promise<string | null> {
    const file = this.app.vault.getFileByPath(path)
    if (!file) return null
    const dir = file.parent?.path ?? ''
    const next = notePath(dir === '/' ? '' : dir, name)
    if (next === path) return path
    const fm = parseFrontmatter(await this.app.vault.read(file))
    const read = readChoreNote(file.path, file.basename, fm ?? undefined, this.folder)
    if (!read?.ok) {
      this.record(file, read)
      return null
    }
    if (this.taken(next, path)) return null
    await this.app.fileManager.renameFile(file, next)
    return next
  }

  /** Whether another file in `path`'s folder already has its name, ignoring case. */
  private taken(path: string, self?: string): boolean {
    const dir = parentFolder(path)
    const folder = dir ? this.app.vault.getFolderByPath(dir) : this.app.vault.getRoot()
    const siblings = folder?.children.map((f) => f.path) ?? []
    return nameTaken(siblings, path, self)
  }

  /** Reads the note as the metadata cache sees it; null when it is not a chore in the folder. */
  private parse(file: TFile, folder = this.folder): ParseResult | null {
    const fm = this.app.metadataCache.getFileCache(file)?.frontmatter
    return readChoreNote(file.path, file.basename, fm, folder)
  }

  /** Puts the note in the index as read, or drops it when it is not a chore. */
  private record(file: TFile, read: ParseResult | null): void {
    this.apply(put(this.registry, file.path, file.basename, read))
  }

  private apply({ next, changed }: RegistryUpdate): void {
    this.registry = next
    if (changed) this.notify()
  }

  /** Tells subscribers to redraw from the facts already indexed. */
  notify(): void {
    this.listeners.forEach((fn) => fn())
  }
}

function parseFrontmatter(text: string): Record<string, unknown> | null {
  const fm = readFrontmatter(text)
  if (!fm.fenced) return null
  const parsed: unknown = parseYaml(fm.lines.join('\n'))
  return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null
}
