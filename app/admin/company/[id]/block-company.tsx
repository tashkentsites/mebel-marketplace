'use client'

import { useState } from 'react'
import { setCompanyStatus } from '@/app/admin/actions'
import { SubmitButton } from '@/components/submit-button'
import { Modal } from '@/components/ui/modal'

/** Скрыть мастерскую из каталога с объяснением для мастера. */
export function BlockCompany({ id, name }: { id: number; name: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="btn btn-danger" onClick={() => setOpen(true)}>Скрыть из каталога</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Скрыть мастерскую?" subtitle={name} width="30rem">
        <form action={async (data) => { await setCompanyStatus(data); setOpen(false) }}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="back" value={`/admin/company/${id}`} />
          <input type="hidden" name="status" value="blocked" />
          <label className="block">
            <span className="label">Что исправить</span>
            <textarea name="note" rows={3} maxLength={1000} className="field" />
            <span className="hint">Мастер увидит это в кабинете и в Telegram.</span>
          </label>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <button type="button" className="btn btn-glass" onClick={() => setOpen(false)}>Отмена</button>
            <SubmitButton className="btn btn-danger">Скрыть</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  )
}
