import { expect, test } from 'claude-code/testing'
import type { On, SessionMessage } from 'claude-code'

const SHARED = {
  isCollapsed: false,
  isWorking: false,
  hasSurvey: false,
  maxRows: 12,
  bodyColumns: 80,
  scroll: { offset: 0, bodyRows: 11 },
  view: {},
} as const
const BAND = { plugin: 'catch-up', component: 'AbovePrompt', props: SHARED } as const
const PANE = {
  plugin: 'catch-up',
  component: 'Pane',
  requestId: 'overview',
  props: {
    title: 'Catch Up',
    isFocused: false,
    bodyColumns: 60,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 30 },
    view: {},
  },
} as const

const USAGE = {
  input_tokens: 1,
  output_tokens: 1,
  cache_read_input_tokens: 0,
  cache_creation_input_tokens: 0,
}
const NEXT = 'Kør testene igen.'
const OVERVIEW = '## Lige nu\nLogin virker.\n\n## Mangler\n- Testene er ikke kørt.'
const REPLY = `${OVERVIEW}\n\n<next_prompt>${NEXT}</next_prompt>`

const says = (role: 'user' | 'assistant', text: string): SessionMessage => ({
  role,
  text,
  toolUses: [],
})
const CHAT = [says('user', 'Lav login'), says('assistant', 'Login er lavet.')]

type Answer = string | 'hang' | 'signed-out'

/** Stands for the engine beneath the mod, with what it was asked and told. */
const engine = (
  on: On,
  how: { chat?: SessionMessage[]; hasPane?: boolean; draft?: string; answers?: Answer[] } = {},
) => {
  const seen = {
    asked: [] as { model: string; prompt: string }[],
    toasts: 0,
    closed: 0,
    box: how.draft ?? '',
  }
  const answers = [...(how.answers ?? [])]

  on('command.register', () => ({ value: { command: 'catch-up' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.messages', () => ({ value: how.chat ?? CHAT }))
  on('ui.open', () => ({
    value: how.hasPane === false ? { isPlaced: false, reason: 'none' } : { isPlaced: true },
  }))
  on('ui.close', () => {
    seen.closed += 1

    return { value: undefined }
  })
  on('ui.toast', () => {
    seen.toasts += 1

    return { value: undefined }
  })
  on('prompt.read', () => ({ value: { text: seen.box, cursor: 0 } }))
  on('prompt.fill', (_, e) => {
    seen.box = e.text

    return { isFilled: true }
  })
  on('model.complete', (_, e) => {
    seen.asked.push({ model: e.model, prompt: e.prompt })
    const answer = answers.shift() ?? REPLY

    if (answer === 'hang') {
      return { value: { isAnswered: false, reason: 'aborted', usage: USAGE } }
    }

    if (answer === 'signed-out') {
      return {
        value: {
          isAnswered: false,
          reason: 'api-error',
          status: 401,
          error: 'authentication_failed',
          usage: USAGE,
        },
      }
    }

    return { value: { isAnswered: true, text: answer, usage: USAGE } }
  })

  return seen
}

test('the button writes the overview into the pane, on every surface', async ($, on) => {
  const seen = engine(on)

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    seen.box = ''
    const row = await $.ui.mount({ ...BAND, surface })
    await row.press({ key: 'run' })
    const pane = await $.ui.mount({ ...PANE, surface })

    expect((await pane.find({ type: 'Markdown' }))?.props.text).toBe(OVERVIEW)
    expect(await row.find({ key: 'run' })).toBeDefined()

    await pane.press({ key: 'next' })
    expect(seen.box).toBe(NEXT)

    await pane.press({ key: 'close' })
    expect(await pane.find({ type: 'Markdown' })).toBeUndefined()
    await pane.unmount()
    await row.unmount()
  }

  expect(seen.closed).toBe(4)
  expect(seen.asked[0]?.prompt).toContain('[user] Lav login')
})

test('where no pane can be seated the row shows the overview', async ($, on) => {
  engine(on, { hasPane: false })

  const row = await $.ui.mount({ ...BAND, surface: 'mobile' })
  await row.press({ key: 'run' })
  expect(await row.find({ type: 'Markdown' })).toBeDefined()

  await row.press({ key: 'close' })
  expect(await row.find({ key: 'run' })).toBeDefined()
  await row.unmount()
})

test('a draft in the prompt box is never written over', async ($, on) => {
  const seen = engine(on, { draft: 'half a thought' })

  const row = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await row.press({ key: 'run' })
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await pane.press({ key: 'next' })

  expect(seen.box).toBe('half a thought')
  expect(seen.toasts).toBe(1)
  await pane.unmount()
  await row.unmount()
})

test('an empty chat asks no model', async ($, on) => {
  const seen = engine(on, { chat: [] })

  const row = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await row.press({ key: 'run' })
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })

  expect(seen.asked).toEqual([])
  expect(await pane.find({ type: 'Text', text: /Nothing has happened/ })).toBeDefined()
  await pane.unmount()
  await row.unmount()
})

test('a model that hangs is given up for the other; a lost sign-in is named', async ($, on) => {
  const seen = engine(on, { answers: ['hang', REPLY, 'signed-out'] })

  const row = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await row.press({ key: 'run' })
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(seen.asked.map(each => each.model)).toEqual(['sonnet', 'haiku'])
  expect(await pane.find({ type: 'Markdown' })).toBeDefined()

  await pane.press({ key: 'again' })
  expect(seen.asked.length).toBe(3)
  expect(await pane.find({ type: 'Text', text: /\/login/ })).toBeDefined()
  await pane.unmount()
  await row.unmount()
})

test('a long chat keeps how it began and how it ended, within bounds', async ($, on) => {
  const middle = Array.from({ length: 400 }, (_, i) => says('assistant', `${i} ${'x'.repeat(3000)}`))
  const seen = engine(on, {
    chat: [says('user', 'THE GOAL'), ...middle, says('user', 'THE LATEST ASK')],
  })

  const row = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await row.press({ key: 'run' })
  const prompt = seen.asked[0]?.prompt ?? ''

  expect(prompt).toContain('THE GOAL')
  expect(prompt).toContain('THE LATEST ASK')
  expect(prompt).toContain('messages in between are left out')
  expect(prompt.length < 100_000).toBe(true)
  await row.unmount()
})

test('/catch-up gives the overview as text where there is no pane', async ($, on) => {
  engine(on, { hasPane: false })

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ran = await $.command.run({
    command: 'catch-up',
    args: '',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 80 },
  })

  expect(ran.text).toBe(OVERVIEW)
})
