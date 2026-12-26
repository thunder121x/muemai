import { randomUUID } from 'node:crypto'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'

type FakeSession = {
  id: string
  object: 'checkout.session'
  url: string | null
  status: 'open' | 'complete' | 'expired'
  payment_status: 'unpaid' | 'paid'
  payment_intent: string | null
  amount_total: number
  currency: string
  expires_at: number
  metadata: Record<string, string>
}

type StoredSession = { session: FakeSession; request: URLSearchParams }

const MIN_SESSION_SECONDS = 30 * 60
const MAX_SESSION_SECONDS = 24 * 60 * 60

async function readForm(request: IncomingMessage) {
  const chunks: Buffer[] = []
  for await (const chunk of request) chunks.push(chunk as Buffer)
  return new URLSearchParams(Buffer.concat(chunks).toString())
}

function send(response: ServerResponse, status: number, body: object) {
  response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body))
}

const refuse = (response: ServerResponse, message: string, code?: string) =>
  send(response, 400, { error: { type: 'invalid_request_error', message, code } })

/**
 * Stands in for Stripe in tests: the few calls this app makes, and a payment page with one button.
 * The app talks to it with the real Stripe library, so requests are built and read as usual.
 */
export function createFakeStripe() {
  const sessions = new Map<string, StoredSession>()
  const refunds: string[] = []
  let isDown = false
  let refundStatus: 'succeeded' | 'failed' | 'unreachable' = 'succeeded'
  let origin = ''

  function change(id: string, update: Partial<FakeSession>) {
    const stored = sessions.get(id)
    if (!stored) throw new Error(`No session ${id}`)
    sessions.set(id, { ...stored, session: { ...stored.session, ...update } })
  }

  const pay = (id: string) =>
    change(id, {
      status: 'complete',
      payment_status: 'paid',
      payment_intent: `pi_${id}`,
      url: null,
    })

  function createSession(form: URLSearchParams, response: ServerResponse) {
    const secondsOpen = Number(form.get('expires_at')) - Date.now() / 1000
    if (secondsOpen < MIN_SESSION_SECONDS || secondsOpen > MAX_SESSION_SECONDS) {
      return refuse(response, 'expires_at must be 30 minutes to 24 hours from now')
    }
    const id = `cs_test_${randomUUID()}`
    const session: FakeSession = {
      id,
      object: 'checkout.session',
      url: `${origin}/pay/${id}`,
      status: 'open',
      payment_status: 'unpaid',
      payment_intent: null,
      amount_total:
        Number(form.get('line_items[0][price_data][unit_amount]')) *
        Number(form.get('line_items[0][quantity]')),
      currency: form.get('line_items[0][price_data][currency]') ?? '',
      expires_at: Number(form.get('expires_at')),
      metadata: { bookingId: form.get('metadata[bookingId]') ?? '' },
    }
    sessions.set(id, { session, request: form })
    send(response, 200, session)
  }

  function refund(form: URLSearchParams, response: ServerResponse) {
    if (refundStatus === 'unreachable') return refuse(response, 'No refunds right now')
    const paymentIntent = form.get('payment_intent') ?? ''
    if (refunds.includes(paymentIntent)) {
      return refuse(response, 'Already refunded', 'charge_already_refunded')
    }
    refunds.push(paymentIntent)
    send(response, 200, { id: `re_${paymentIntent}`, object: 'refund', status: refundStatus })
  }

  function showPaymentPage(stored: StoredSession, response: ServerResponse) {
    const { session, request } = stored
    response.writeHead(200, { 'content-type': 'text/html' }).end(`<!doctype html>
      <title>Fake Stripe</title><h1>Fake Stripe</h1>
      <p>${session.amount_total} ${session.currency}</p>
      <form method="post"><button>Pay</button></form>
      <a href="${request.get('cancel_url')}">Back</a>`)
  }

  function payOnPage(stored: StoredSession, response: ServerResponse) {
    pay(stored.session.id)
    response.writeHead(303, { location: stored.request.get('success_url') ?? '' }).end()
  }

  async function handle(request: IncomingMessage, response: ServerResponse) {
    const form = await readForm(request)
    const route = `${request.method} ${request.url}`
    if (route === 'GET /health') return send(response, 200, {})
    if (isDown) return send(response, 500, { error: { type: 'api_error', message: 'Down' } })
    if (route === 'POST /v1/checkout/sessions') return createSession(form, response)
    if (route === 'POST /v1/refunds') return refund(form, response)

    const [, method, area, id = '', action] =
      /^(\w+) \/(v1\/checkout\/sessions|pay)\/([\w-]+)(\/expire)?$/.exec(route) ?? []
    const stored = sessions.get(id)
    if (!stored) return refuse(response, `Not found: ${route}`, 'resource_missing')
    if (area === 'pay') return (method === 'POST' ? payOnPage : showPaymentPage)(stored, response)
    if (action) {
      if (stored.session.status !== 'open') return refuse(response, 'The session is not open')
      change(id, { status: 'expired', url: null })
    }
    send(response, 200, sessions.get(id)!.session)
  }

  const server = createServer((request, response) => {
    handle(request, response).catch((error: unknown) => refuse(response, String(error)))
  })

  return {
    pay,
    /** The payments that were given back, in order. */
    refunds: refunds as readonly string[],
    sessions: () => [...sessions.values()],
    setDown: (value: boolean) => {
      isDown = value
    },
    setRefundStatus: (value: typeof refundStatus) => {
      refundStatus = value
    },
    reset: () => {
      refundStatus = 'succeeded'
      sessions.clear()
      refunds.length = 0
      isDown = false
    },
    async listen(port: number) {
      await new Promise<void>((resolve) => server.listen(port, '127.0.0.1', resolve))
      origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
    },
    close: () => new Promise((resolve) => server.close(resolve)),
  }
}
