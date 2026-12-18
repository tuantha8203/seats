import type { ReactNode } from 'react'

type PeopleListProps = {
  icon: ReactNode
  title: string
  emptyText: string
  people: { name: string; position: number }[]
}

export function PeopleList({
  icon,
  title,
  emptyText,
  people,
}: Readonly<PeopleListProps>) {
  return (
    <section className="card section-gap">
      <h2 className="stack">
        {icon}
        {title} ({people.length})
      </h2>
      {people.length === 0 ? (
        <p className="muted">{emptyText}</p>
      ) : (
        <ol className="attendee-list">
          {people.map((p) => (
            <li key={p.position}>
              <span className="index">{p.position}</span>
              {p.name}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
