import { CircleAlert } from 'lucide-react'

type ErrorMessageProps = {
  message: string
}

export function ErrorMessage({ message }: ErrorMessageProps) {
  return (
    <div className="flex gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
      <CircleAlert className="mt-0.5 shrink-0" size={17} aria-hidden="true" />
      <p>{message}</p>
    </div>
  )
}
