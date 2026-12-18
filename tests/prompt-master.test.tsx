import { expect, test } from 'claude-code/testing'
import type { On } from 'claude-code'

const BAND = {
  plugin: 'prompt-master',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 12,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 11 },
    view: {},
  },
} as const

const USAGE = {
  input_tokens: 1,
  output_tokens: 1,
  cache_read_input_tokens: 0,
  cache_creation_input_tokens: 0,
}

const ROUGH = 'fix login bug'
const BETTER = 'Find and fix the bug that stops users logging in, then run the tests.'

/**
 * Stands for the engine beneath the mod: a prompt box that holds `box.text`,
 * a model that answers `reply`, and a record of what was asked and written.
 */
const engine = (
  on: On,
  box: { text: string; isFillable: boolean },
  reply: string | null,
) => {
  const seen = { asked: [] as string[], sent: [] as string[], toasts: 0 }

  on('command.register', () => ({ value: { command: 'prompt-master' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.messages', () => ({ value: [] }))
  on('ui.toast', () => {
    seen.toasts += 1

    return { value: undefined }
  })
  on('prompt.read', () => ({
    value: { text: box.text, cursor: box.text.length },
  }))
  on('prompt.fill', (_, e) => {
    if (!box.isFillable) {
      return { isFilled: false, refusal: 'no_composer' }
    }

    box.text = e.text

    return { isFilled: true }
  })
  on('prompt.submit', (_, e) => {
    seen.sent.push(e.text)

    return { text: e.text }
  })
  on('model.complete', (_, e) => {
    seen.asked.push(e.prompt)

    return {
      value:
        reply === null
          ? { isAnswered: false, reason: 'empty-reply', usage: USAGE }
          : { isAnswered: true, text: reply, usage: USAGE },
    }
  })

  return seen
}

test('the button rewrites the draft in the prompt box, and Undo puts it back', async ($, on) => {
  const box = { text: ROUGH, isFillable: true }
  const seen = engine(on, box, `\`\`\`\n${BETTER}\n\`\`\``)

  for (const surface of ['terminal', 'desktop', 'mobile'] as const) {
    box.text = ROUGH
    const ui = await $.ui.mount({ ...BAND, surface })
    await ui.press({ key: 'run' })

    expect(box.text).toBe(BETTER)
    expect(seen.asked.at(-1)).toContain(`<rough_prompt>\n${ROUGH}\n</rough_prompt>`)

    await ui.press({ key: 'undo' })
    expect(box.text).toBe(ROUGH)
    expect(await ui.find({ key: 'undo' })).toBeUndefined()
    await ui.unmount()
  }
})

test('with an empty box it asks for the rough prompt in the row', async ($, on) => {
  const box = { text: '', isFillable: true }
  engine(on, box, BETTER)

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'run' })
  await ui.input({ key: 'rough', text: ROUGH })

  expect(box.text).toBe(BETTER)
  await ui.unmount()
})

test('a box that takes no text gets the rewrite in the row, to send', async ($, on) => {
  const box = { text: ROUGH, isFillable: false }
  const seen = engine(on, box, BETTER)

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'run' })

  expect(box.text).toBe(ROUGH)
  expect(await ui.find({ type: 'Text', text: /logging in/ })).toBeDefined()

  await ui.press({ key: 'send' })
  expect(seen.sent).toEqual([BETTER])
  expect(await ui.find({ key: 'run' })).toBeDefined()
  await ui.unmount()
})

test('a failed rewrite leaves the draft alone and offers another try', async ($, on) => {
  const box = { text: ROUGH, isFillable: true }
  engine(on, box, null)

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await ui.press({ key: 'run' })

  expect(box.text).toBe(ROUGH)
  expect(await ui.find({ key: 'retry' })).toBeDefined()
  await ui.press({ key: 'dismiss' })
  expect(await ui.find({ key: 'run' })).toBeDefined()
  await ui.unmount()
})

test('a slash command in the box is left alone', async ($, on) => {
  const box = { text: '/compact', isFillable: true }
  const seen = engine(on, box, BETTER)

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await ui.press({ key: 'run' })

  expect(box.text).toBe('/compact')
  expect(seen.asked).toEqual([])
  expect(seen.toasts).toBe(1)
  await ui.unmount()
})

test('/pm rewrites its arguments into the prompt box', async ($, on) => {
  const box = { text: '', isFillable: true }
  engine(on, box, BETTER)

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ran = await $.command.run({
    command: 'prompt-master',
    args: ROUGH,
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 80 },
  })

  expect(box.text).toBe(BETTER)
  expect(ran.text).toContain('prompt box')
})
