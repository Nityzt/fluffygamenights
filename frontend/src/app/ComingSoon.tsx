import { Card } from '../ui'

export function ComingSoon({ title }: { title: string }) {
  return (
    <Card className="mx-auto max-w-lg text-center">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-ink-soft">Coming soon</p>
    </Card>
  )
}
