import { useEffect, useRef } from 'react'

const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href]'

// Keyboard behavior of an overlay dialog: Escape closes it, it takes the focus while open, Tab
// stays inside, and closing hands the focus back to the button that opened it. Put the returned
// ref on the dialog element (tabIndex={-1}).
export function useModalDialog(open: boolean, onClose: () => void) {
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const opener = document.activeElement
    dialogRef.current?.focus({ preventScroll: true })
    return () => {
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true })
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return }
      const dialog = dialogRef.current
      if (e.key !== 'Tab' || !dialog) return
      const items = dialog.querySelectorAll<HTMLElement>(FOCUSABLE)
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      const outside = active === dialog || !dialog.contains(active)
      if (e.shiftKey && (outside || active === first)) { e.preventDefault(); last?.focus() }
      else if (!e.shiftKey && (outside || active === last)) { e.preventDefault(); first?.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return dialogRef
}
