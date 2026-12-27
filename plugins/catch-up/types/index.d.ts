/** An overview of the chat, as the pane shows it. */
export type Overview = {
  /** Markdown, in the language the person writes in. */
  text: string
  /** A prompt that takes the next step, when there is one to suggest. */
  nextPrompt?: string
  /** How many messages it was written from. */
  messages: number
}

export type View =
  | { phase: 'idle' }
  /** `isInRow`: no pane could be seated, so the row above the prompt box shows it. */
  | { phase: 'busy'; isInRow: boolean }
  /** `isOld`: the chat has gone on since. */
  | { phase: 'shown'; isInRow: boolean; isOld: boolean; overview: Overview }
  | { phase: 'error'; isInRow: boolean; note: string }

declare module 'claude-code' {
  interface PluginState {
    'catch-up': { view: Shaped<View> }
  }
}
