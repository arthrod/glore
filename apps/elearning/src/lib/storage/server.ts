'use server'

import { cookies } from 'next/headers'

import { decodeAsync, encodeAsync } from '@repo/utils'

import { RESET_COOKIES } from './config'
import { type Cookie, type CookieKeyOptions, type CookieOptions, type CookieValue } from './types'
import { decrypt, encrypt, parseCookieKey } from './utils'

/**
 * Gets a cookie server-side by its name.
 */
export const getCookie = async <T extends Cookie>(cookie: T, options?: CookieKeyOptions) => {
  const { get } = await cookies()
  const { value } = get(parseCookieKey(cookie, options)) ?? {}
  if (!value) return undefined

  try {
    return JSON.parse(value) as CookieValue<T>
  } catch {
    return value as CookieValue<T>
  }
}

/**
 * Gets an encrypted cookie value by its name.
 */
export const getEncryptedCookie = async <T extends Cookie>(cookie: T) => {
  const decrypted = decrypt(await getCookie(cookie))
  return JSON.parse(await decodeAsync(decrypted)) as CookieValue<T>
}

/**
 * Sets an encrypted cookie with the specified name, value and options.
 */
export const setEncryptedCookie = async <T extends Cookie>(cookie: T, value: CookieValue<T>) => {
  const encoded = await encodeAsync(value)
  await setCookie(cookie, encrypt(encoded) as CookieValue<T>)
}

/**
 * Sets a cookie server-side using the specified name, value and options.
 */
export const setCookie = async <T extends Cookie>(cookie: T, value: CookieValue<T>, options?: CookieOptions) => {
  const { set } = await cookies()
  const { prefix, separator, ...cookieOptions } = options || {}
  const cookieKey = parseCookieKey(cookie, { prefix, separator })
  const cookieValue = typeof value === 'string' ? value : JSON.stringify(value)
  set(cookieKey, cookieValue, cookieOptions)
}

/**
 * Removes a cookie by its name.
 */
export const deleteCookie = async (cookie: Cookie, options?: CookieKeyOptions) => {
  const { delete: _delete } = await cookies()
  _delete(parseCookieKey(cookie, options))
}

/**
 * Deletes the specified cookies or the ones defined by `RESET_COOKIES`.
 */
export const deleteAllCookies = async (cookies: Cookie[] = RESET_COOKIES) => {
  for (const cookie of cookies) {
    await deleteCookie(cookie)
  }
}

/**
 * Checks if a cookie exists.
 */
export const hasCookie = async (cookie: Cookie, options?: CookieKeyOptions) => {
  const { has } = await cookies()
  return has(parseCookieKey(cookie, options))
}
