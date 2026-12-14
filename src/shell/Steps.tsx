const STEPS = ['Data', 'Vraag', 'Uitkomst']

/** De drie stappen van de app. In deze versie nog niet beschikbaar. */
export function Steps() {
  return (
    <ol className="steps" aria-label="De drie stappen van de app, nog niet beschikbaar">
      {STEPS.map((name, index) => (
        <li key={name} className="step">
          <span className="step-number">{index + 1}</span>
          <span className="step-name">{name}</span>
        </li>
      ))}
    </ol>
  )
}
