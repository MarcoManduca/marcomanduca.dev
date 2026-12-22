import { useState, type FormEvent } from 'react'

import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { useUnlockOnMount } from '@/hooks/useUnlockOnMount'
import { useSendContactMutation } from '@/services/contactApi'

import { ConsentCheckbox } from './ConsentCheckbox'
import { contactErrorKey } from './contactErrorKey'
import { HONEYPOT_FIELD, HoneypotField } from './HoneypotField'

/** Mirrors the backend limits (ContactRequest in backend/src/schemas/contact.py). */
const MAX_LENGTH = { name: 120, email: 254, message: 5000 }

/** A submitted field without the spaces around it, as the backend reads it. */
const trimmed = (data: FormData, field: string): string =>
  String(data.get(field)).trim()

export const ContactForm = () => {
  const { t } = useTranslation()
  const [sendContact, { isLoading, isSuccess, isError, error }] =
    useSendContactMutation()
  const [honeypotTriggered, setHoneypotTriggered] = useState(false)
  const [consent, setConsent] = useState(false)
  const [isBlank, setIsBlank] = useState(false)
  useUnlockOnMount('contact', isSuccess)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)

    // Honeypot: bots fill the hidden "website" field. Pretend success.
    if (data.get(HONEYPOT_FIELD)) {
      setHoneypotTriggered(true)
      return
    }

    const name = trimmed(data, 'name')
    const message = trimmed(data, 'message')
    // `required` accepts a field holding only spaces.
    const blank = !name || !message
    setIsBlank(blank)
    if (blank) return

    await sendContact({
      name,
      email: trimmed(data, 'email'),
      message,
      website: '',
    })
  }

  if (isSuccess || honeypotTriggered) {
    return (
      <p role="status" className="rounded-lg bg-success/15 p-4 text-success">
        {t('contacts.success')}
      </p>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-xl flex-col gap-4">
      <Input
        label={t('contacts.nameLabel')}
        name="name"
        autoComplete="name"
        maxLength={MAX_LENGTH.name}
        required
      />
      <Input
        label={t('contacts.emailLabel')}
        name="email"
        type="email"
        autoComplete="email"
        maxLength={MAX_LENGTH.email}
        required
      />
      <Textarea
        label={t('contacts.messageLabel')}
        name="message"
        maxLength={MAX_LENGTH.message}
        required
      />
      <HoneypotField />
      <ConsentCheckbox checked={consent} onChange={setConsent} />
      {(isBlank || isError) && (
        <p role="alert" className="rounded-lg bg-danger/15 p-4 text-danger">
          {t(isBlank ? 'contacts.errors.blank' : contactErrorKey(error))}
        </p>
      )}
      <Button
        type="submit"
        disabled={isLoading || !consent}
        className="self-start"
      >
        {isLoading ? t('contacts.sending') : t('contacts.submit')}
      </Button>
    </form>
  )
}
