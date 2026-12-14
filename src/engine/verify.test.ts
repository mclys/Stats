// @vitest-environment node
import { createHash } from 'node:crypto'
import { expect, test } from 'vitest'
import { checkFile, describeError, type Expected } from './verify'

const body = new TextEncoder().encode('inhoud van het bestand')
const expected: Expected = { size: body.length, sha256: createHash('sha256').update(body).digest('hex') }
const respond = (response: Response) => () => Promise.resolve(response)

test('an intact file has no problem', async () => {
  expect(await checkFile('pyodide.asm.wasm', expected, respond(new Response(body)))).toBeNull()
})

test('a refused file names the file and the HTTP status', async () => {
  const problem = await checkFile('pyodide.asm.wasm', expected, respond(new Response('nee', { status: 403 })))
  expect(problem).toBe('het bestand pyodide.asm.wasm kon niet worden opgehaald (HTTP 403)')
})

test('a dropped connection names the file', async () => {
  const problem = await checkFile('scipy.whl', expected, () => Promise.reject(new TypeError('Failed to fetch')))
  expect(problem).toBe('het bestand scipy.whl kon niet worden opgehaald (geen verbinding of geblokkeerd)')
})

test('a block page served instead of the file is recognised', async () => {
  const page = new Response('<!DOCTYPE html><html><body>Geblokkeerd door de firewall</body></html>')
  expect(await checkFile('pyodide.asm.wasm', expected, respond(page))).toBe(
    'het bestand pyodide.asm.wasm is onderweg geblokkeerd of beschadigd',
  )
})

test('a truncated file is recognised', async () => {
  const half = new Response(body.slice(0, 5))
  expect(await checkFile('python_stdlib.zip', expected, respond(half))).toBe(
    'het bestand python_stdlib.zip is onderweg geblokkeerd of beschadigd',
  )
})

test('a file of the right size but with other content is recognised', async () => {
  const other = new Response(new Uint8Array(body.length))
  expect(await checkFile('x.whl', expected, respond(other))).toBe(
    'het bestand x.whl is onderweg geblokkeerd of beschadigd',
  )
})

test('a body that breaks off while reading is reported as not retrievable', async () => {
  const broken = { ok: true, status: 200, arrayBuffer: () => Promise.reject(new TypeError('network error')) }
  expect(await checkFile('x.whl', expected, respond(broken as unknown as Response))).toBe(
    'het bestand x.whl kon niet worden opgehaald (geen verbinding of geblokkeerd)',
  )
})

test('describeError never yields [object Object]', () => {
  expect(describeError(new Error('kapot'))).toBe('kapot')
  expect(describeError({ message: 'uit een object' })).toBe('uit een object')
  expect(describeError({ code: 7 })).toBe('{"code":7}')
  expect(describeError('tekst')).toBe('tekst')
})
