import Swal from 'sweetalert2'

// SweetAlert2 themed with the dashboard's CSS variables (see .swal-* rules in styles.css).
const base = Swal.mixin({
  buttonsStyling: false,
  reverseButtons: true,
  focusCancel: true,
  customClass: {
    popup: 'swal-popup',
    title: 'swal-title',
    htmlContainer: 'swal-text',
    confirmButton: 'btn primary',
    cancelButton: 'btn',
    actions: 'swal-actions',
  },
})

const toastMixin = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  timer: 2600,
  timerProgressBar: true,
  customClass: { popup: 'swal-toast' },
})

export async function confirmDelete(text = 'Delete this permanently?') {
  const r = await base.fire({
    icon: 'warning',
    title: 'Are you sure?',
    text,
    showCancelButton: true,
    confirmButtonText: 'Delete',
    cancelButtonText: 'Keep it',
    customClass: { popup: 'swal-popup', title: 'swal-title', htmlContainer: 'swal-text', confirmButton: 'btn danger-solid', cancelButton: 'btn', actions: 'swal-actions' },
  })
  return r.isConfirmed
}

export function alertError(message, title = 'Something went wrong') {
  return base.fire({ icon: 'error', title, text: String(message || 'Try again.'), confirmButtonText: 'OK' })
}

export function toast(title, icon = 'success') {
  return toastMixin.fire({ icon, title })
}
