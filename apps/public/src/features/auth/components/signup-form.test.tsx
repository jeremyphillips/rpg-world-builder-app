import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { expectFieldDescribedBy, expectFieldsInvalid, fillSignupFields } from './auth-test-utils'

const { register, login } = vi.hoisted(() => ({ register: vi.fn(), login: vi.fn() }))

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
}))

vi.mock('../api/auth-client', () => ({
  register,
  login,
  ApiError: class ApiError extends Error {
    status = 0
    code = 'error'
  },
}))

import { SignupForm } from './signup-form'

describe('SignupForm', () => {
  beforeEach(() => {
    register.mockReset()
    login.mockReset()
  })

  it('validates all fields and does not call the API for invalid input', async () => {
    render(<SignupForm onSuccess={vi.fn()} />)

    await userEvent.click(screen.getByRole('button', { name: /create account/i }))

    await expectFieldsInvalid(/display name/i, /email/i, /password/i)
    await expectFieldDescribedBy(/email/i)
    expect(
      screen.queryByText(/Unable to create your account\. Please try again\./i),
    ).not.toBeInTheDocument()
    expect(register).not.toHaveBeenCalled()
  })

  it('rejects a too-short password', async () => {
    render(<SignupForm onSuccess={vi.fn()} />)

    await fillSignupFields('Game Master', 'dm@example.com', 'short')
    await userEvent.click(screen.getByRole('button', { name: /create account/i }))

    await expectFieldsInvalid(/password/i)
    await expectFieldDescribedBy(/password/i)
    expect(
      screen.queryByText(/Unable to create your account\. Please try again\./i),
    ).not.toBeInTheDocument()
    expect(register).not.toHaveBeenCalled()
  })

  it('registers, logs in, and invokes onSuccess for valid input', async () => {
    register.mockResolvedValueOnce({ user: { id: '1' } })
    login.mockResolvedValueOnce({ user: { id: '1' } })
    const onSuccess = vi.fn()
    render(<SignupForm onSuccess={onSuccess} />)

    await fillSignupFields('Game Master', 'dm@example.com', 'supersecret')
    await userEvent.click(screen.getByRole('button', { name: /create account/i }))

    await waitFor(() => {
      expect(register).toHaveBeenCalledWith({
        displayName: 'Game Master',
        email: 'dm@example.com',
        password: 'supersecret',
      })
    })
    await waitFor(() => expect(login).toHaveBeenCalledOnce())
    await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce())
  })

  it('does not complete signup when register succeeds but login fails (R16)', async () => {
    register.mockResolvedValueOnce({ user: { id: 'user-1' } })
    login.mockRejectedValueOnce(new Error('login failed'))
    const onSuccess = vi.fn()
    render(<SignupForm onSuccess={onSuccess} />)

    await fillSignupFields('Game Master', 'dm@example.com', 'supersecret')
    await userEvent.click(screen.getByRole('button', { name: /create account/i }))

    await waitFor(() => {
      expect(register).toHaveBeenCalledOnce()
      expect(login).toHaveBeenCalledOnce()
    })
    await waitFor(() => {
      expect(
        screen.getByText(/Unable to create your account\. Please try again\./i),
      ).toBeInTheDocument()
    })
    expect(onSuccess).not.toHaveBeenCalled()
  })
})
