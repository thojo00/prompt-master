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

type Reply =
  | { isAnswered: true; text: string; usage: typeof USAGE }
  | { isAnswered: false; reason: 'aborted'; usage: typeof USAGE }
  | {
      isAnswered: false
      reason: 'api-error'
      status: number
      error: 'overloaded' | 'authentication_failed'
      usage: typeof USAGE
    }

const answer = (text: string): Reply => ({ isAnswered: true, text, usage: USAGE })

/**
 * As `engine`, with a model whose replies the test gives when it wants to
 * (`calls[n].answer`) and a box that refuses in the way `fill` names.
 */
const held = (
  on: On,
  box: { text: string },
  how: { fill?: 'dialog' | 'unanswered' | 'throws'; isDropped?: boolean } = {},
) => {
  const calls: { model: string; answer: (reply: Reply) => void }[] = []
  const toasts: string[] = []
  const waiting: (() => void)[] = []

  on('command.register', () => ({ value: { command: 'prompt-master' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.messages', () => ({ value: [] }))
  on('ui.toast', (_, e) => {
    toasts.push(e.text)

    return { value: undefined }
  })
  on('prompt.read', () => ({ value: { text: box.text, cursor: box.text.length } }))
  on('prompt.fill', (_, e) => {
    if (how.fill === 'throws') {
      throw new Error('no box')
    }

    if (how.fill === 'dialog') {
      return { isFilled: false, refusal: 'dialog' }
    }

    box.text = e.text

    return how.fill === 'unanswered'
      ? { isFilled: false, refusal: 'unanswered' }
      : { isFilled: true }
  })
  on('prompt.submit', (_, e) => (how.isDropped ? { drop: 'stopped' } : { text: e.text }))
  on('model.complete', async (_, e) => ({
    value: await new Promise<Reply>(resolve => {
      calls.push({ model: e.model, answer: resolve })
      waiting.splice(0).forEach(wake => wake())
    }),
  }))

  const call = async (n: number) => {
    let found = calls[n]

    while (found === undefined) {
      await new Promise<void>(resolve => {
        waiting.push(resolve)
      })
      found = calls[n]
    }

    return found
  }

  return { calls, toasts, call }
}

const ROW = { ...BAND, surface: 'desktop' } as const

test('a draft that starts with a path is rewritten, not taken for a command', async ($, on) => {
  const box = { text: '/home/me/app.ts crashes, fix it', isFillable: true }
  engine(on, box, BETTER)

  const ui = await $.ui.mount(ROW)
  await ui.press({ key: 'run' })

  expect(box.text).toBe(BETTER)
  await ui.unmount()
})

test('a model that hangs or is busy is given up for the other one', async ($, on) => {
  const box = { text: ROUGH }
  const { calls, call } = held(on, box)

  const ui = await $.ui.mount(ROW)
  const pressed = ui.press({ key: 'run' })
  const first = await call(0)
  first.answer({ isAnswered: false, reason: 'aborted', usage: USAGE })
  const second = await call(1)
  second.answer(answer(BETTER))
  await pressed

  expect(calls.map(each => each.model)).toEqual(['sonnet', 'haiku'])
  expect(box.text).toBe(BETTER)
  await ui.unmount()
})

test('a sign-in that ran out is named, and not tried twice', async ($, on) => {
  const { calls, call } = held(on, { text: ROUGH })

  const ui = await $.ui.mount(ROW)
  const pressed = ui.press({ key: 'run' })
  const first = await call(0)
  first.answer({
    isAnswered: false,
    reason: 'api-error',
    status: 401,
    error: 'authentication_failed',
    usage: USAGE,
  })
  await pressed

  expect(calls.length).toBe(1)
  expect(await ui.find({ type: 'Text', text: /\/login/ })).toBeDefined()
  await ui.unmount()
})

test('Cancel frees the row at once, and the late reply changes nothing', async ($, on) => {
  const box = { text: ROUGH }
  const { call } = held(on, box)

  const ui = await $.ui.mount(ROW)
  const pressed = ui.press({ key: 'run' })
  const first = await call(0)
  await ui.press({ key: 'cancel' })
  expect(await ui.find({ key: 'run' })).toBeDefined()

  first.answer(answer(BETTER))
  await pressed

  expect(box.text).toBe(ROUGH)
  expect(await ui.find({ key: 'run' })).toBeDefined()
  expect(await ui.find({ key: 'undo' })).toBeUndefined()
  await ui.unmount()
})

test('sending the draft while it is being rewritten drops the rewrite', async ($, on) => {
  const box = { text: ROUGH }
  const { call } = held(on, box)

  const ui = await $.ui.mount(ROW)
  const pressed = ui.press({ key: 'run' })
  const first = await call(0)
  box.text = ''
  await $.prompt.submit({ text: ROUGH, wait: false, origin: { kind: 'composer' } })
  first.answer(answer(BETTER))
  await pressed

  expect(box.text).toBe('')
  expect(await ui.find({ key: 'run' })).toBeDefined()
  expect(await ui.find({ key: 'undo' })).toBeUndefined()
  await ui.unmount()
})

test('of two rewrites at once, the newer one gets the row', async ($, on) => {
  const box = { text: 'first' }
  const { call } = held(on, box)

  const ui = await $.ui.mount(ROW)
  const pressed = ui.press({ key: 'run' })
  const first = await call(0)
  box.text = ''
  const ran = $.command.run({
    command: 'prompt-master',
    args: ROUGH,
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 80 },
  })
  const second = await call(1)
  second.answer(answer(BETTER))
  await ran
  first.answer(answer('old'))
  await pressed

  expect(box.text).toBe(BETTER)
  expect(await ui.find({ key: 'undo' })).toBeDefined()
  await ui.unmount()
})

test('a box that fails never leaves the row spinning', async ($, on) => {
  const { call } = held(on, { text: ROUGH }, { fill: 'throws' })

  const ui = await $.ui.mount(ROW)
  const pressed = ui.press({ key: 'run' })
  const first = await call(0)
  first.answer(answer(BETTER))
  await pressed

  expect(await ui.find({ type: 'Progress' })).toBeUndefined()
  expect(await ui.find({ key: 'send' })).toBeDefined()
  await ui.unmount()
})

test('a box that took the text without saying so counts as filled', async ($, on) => {
  const box = { text: ROUGH }
  const { call } = held(on, box, { fill: 'unanswered' })

  const ui = await $.ui.mount(ROW)
  const pressed = ui.press({ key: 'run' })
  const first = await call(0)
  first.answer(answer(BETTER))
  await pressed

  expect(box.text).toBe(BETTER)
  expect(await ui.find({ key: 'undo' })).toBeDefined()
  await ui.unmount()
})

test('a Send that does not go through keeps the rewrite', async ($, on) => {
  const { call, toasts } = held(on, { text: ROUGH }, { fill: 'dialog', isDropped: true })

  const ui = await $.ui.mount(ROW)
  const pressed = ui.press({ key: 'run' })
  const first = await call(0)
  first.answer(answer(BETTER))
  await pressed
  await ui.press({ key: 'send' })

  expect(await ui.find({ key: 'send' })).toBeDefined()
  expect(toasts.length).toBe(1)
  await ui.unmount()
})

test('an attachment the model dropped is put back', async ($, on) => {
  const paste = '[Pasted text #1 +20 lines]'
  const box = { text: `${ROUGH} ${paste}`, isFillable: true }
  engine(on, box, BETTER)

  const ui = await $.ui.mount(ROW)
  await ui.press({ key: 'run' })

  expect(box.text).toBe(`${BETTER}\n\n${paste}`)
  await ui.unmount()
})

test('sending the rewrite clears Undo; what a background task submits does not', async ($, on) => {
  const box = { text: ROUGH, isFillable: true }
  engine(on, box, BETTER)

  const ui = await $.ui.mount(ROW)
  await ui.press({ key: 'run' })
  await $.prompt.submit({ text: 'done', wait: false, origin: { kind: 'task-notification' } })
  expect(await ui.find({ key: 'undo' })).toBeDefined()

  await $.prompt.submit({ text: BETTER, wait: false, origin: { kind: 'composer' } })
  expect(await ui.find({ key: 'undo' })).toBeUndefined()
  await ui.unmount()
})
