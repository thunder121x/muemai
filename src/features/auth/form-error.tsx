export function FormError({ message }: { message?: string }) {
  if (!message) return null

  return (
    <p role="alert" className="mm-note mm-note--danger">
      {message}
    </p>
  )
}
