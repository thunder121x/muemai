'use client'

import { useEffect } from 'react'
import { authClient } from './auth-client'
import { callAuth } from './call-auth'

/**
 * Keeps active visitors logged in. Pages read the session on the server, where the
 * cookie can't be renewed, so the browser asks for the renewal.
 */
export function SessionRefresh() {
  useEffect(() => {
    void callAuth(() => authClient.getSession())
  }, [])

  return null
}
