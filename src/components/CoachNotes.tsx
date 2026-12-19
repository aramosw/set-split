// DASH-13: the coach's advice for one planned session, on its card before the session and in its
// logger, where it can be edited.
import { useState } from 'react'
import { setCoachNote } from '../db/logging'
import type { PlannedSession } from '../db/types'
import { noteLines } from '../lib/coachNote'

interface Props {
  planned: PlannedSession
  /** In the logger: an Edit button, or Add Coach Notes when there are none. */
  editable?: boolean
}

export function CoachNotes({ planned, editable = false }: Props) {
  const [draft, setDraft] = useState<string>()
  const lines = noteLines(planned.coachNote)

  if (draft !== undefined) {
    return (
      <div className="coach-notes coach-notes--editing">
        <label className="coach-notes__label" htmlFor={`coach-note-${planned.id}`}>
          Coach Notes
        </label>
        <textarea
          id={`coach-note-${planned.id}`}
          className="input coach-notes__input"
          rows={Math.max(3, draft.split('\n').length + 1)}
          value={draft}
          placeholder="One point per line"
          onChange={(e) => setDraft(e.target.value)}
        />
        <div className="coach-notes__actions">
          <button
            className="small-button"
            onClick={async () => {
              await setCoachNote(planned.id, draft)
              setDraft(undefined)
            }}
          >
            Save
          </button>
          <button className="link-button" onClick={() => setDraft(undefined)}>
            Cancel
          </button>
        </div>
      </div>
    )
  }

  if (lines.length === 0) {
    return editable ? (
      <button className="link-button coach-notes__add" onClick={() => setDraft('')}>
        Add Coach Notes
      </button>
    ) : null
  }

  return (
    <div className="coach-notes">
      <div className="coach-notes__head">
        <span className="coach-notes__label">Coach Notes</span>
        {editable && (
          <button className="link-button" onClick={() => setDraft(lines.join('\n'))}>
            Edit
          </button>
        )}
      </div>
      <ul className="coach-notes__list">
        {lines.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ul>
    </div>
  )
}
