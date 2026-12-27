/** What the Prompt Master row above the prompt box is showing. */
export type View =
  | { phase: 'idle' }
  /** A field to type the rough prompt into: the prompt box was empty. */
  | { phase: 'ask' }
  | { phase: 'busy'; rough: string }
  /** The rewrite is in the prompt box; `rough` is what Undo puts back. */
  | { phase: 'filled'; rough: string; better: string }
  /** The rewrite could not go in the prompt box: shown in the row instead. */
  | { phase: 'ready'; rough: string; better: string }
  | { phase: 'error'; rough: string; note: string }

declare module 'claude-code' {
  interface PluginState {
    'prompt-master': { view: Shaped<View> }
  }
}
